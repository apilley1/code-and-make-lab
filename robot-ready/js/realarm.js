// Robot Ready: EXPERIMENTAL link to a real SO-101 follower arm over Web Serial.
// NOT TESTED ON HARDWARE. Written from the public Feetech STS/SMS serial protocol, with register
// addresses cross-checked against feetech.js (timqian/bambot, Apache-2.0/MIT) and the motor id
// mapping from huggingface/lerobot (Apache-2.0). No code was copied from either project.
//
// Packet: 0xFF 0xFF ID LEN INSTR PARAM... CHECKSUM, LEN = params + 2, CHECKSUM = ~(ID+LEN+INSTR+params) & 0xFF
// STS3215 registers used (RAM area): 33 Operating mode (read only here), 40 Torque enable, 41 Acceleration,
// 42-43 Goal position, 44-45 Goal time, 46-47 Goal speed, 48-49 Torque limit, 56-57 Present position.
import { JOINTS } from './config.js';

const INST_PING = 0x01, INST_READ = 0x02, INST_WRITE = 0x03, INST_SYNC_WRITE = 0x83;
const ADDR = { MODE: 33, TORQUE: 40, ACC: 41, GOAL_POS: 42, GOAL_TIME: 44, GOAL_SPEED: 46, TORQUE_LIMIT: 48, PRESENT_POS: 56 };
export const BAUD = 1000000;
export const STEPS_PER_REV = 4096;
export const CENTRE = 2048;   // assumed raw position at sim angle 0 (LeRobot calibration puts mid-range at about 2047)

export function serialSupported() { return typeof navigator !== 'undefined' && 'serial' in navigator; }

function checksum(bytes) { let s = 0; for (const b of bytes) s += b; return (~s) & 0xff; }
function packet(id, instr, params = []) {
  const body = [id, params.length + 2, instr, ...params];
  return new Uint8Array([0xff, 0xff, ...body, checksum(body)]);
}
const lo = v => v & 0xff, hi = v => (v >> 8) & 0xff;

export class FeetechBus {
  constructor(log) { this.log = log || (() => {}); this.port = null; this.rx = []; this.reading = false; this.lock = Promise.resolve(); }

  async open() {
    this.port = await navigator.serial.requestPort();
    await this.port.open({ baudRate: BAUD, dataBits: 8, stopBits: 1, parity: 'none', flowControl: 'none' });
    this.writer = this.port.writable.getWriter();
    this.reader = this.port.readable.getReader();
    this.reading = true;
    (async () => {
      try {
        while (this.reading) {
          const { value, done } = await this.reader.read();
          if (done) break;
          if (value) for (const b of value) this.rx.push(b);
        }
      } catch (e) { this.log('Serial read stopped: ' + e.message); }
    })();
  }

  async close() {
    this.reading = false;
    try { await this.reader.cancel(); } catch (_) {}
    try { this.reader.releaseLock(); } catch (_) {}
    try { this.writer.releaseLock(); } catch (_) {}
    try { await this.port.close(); } catch (_) {}
    this.port = null;
  }

  // serialise transactions so replies don't get mixed up
  _exclusive(fn) { const p = this.lock.then(fn, fn); this.lock = p.catch(() => {}); return p; }

  async _send(bytes) { await this.writer.write(bytes); }

  async _readStatus(id, timeoutMs = 60) {
    const end = performance.now() + timeoutMs;
    while (performance.now() < end) {
      // find header
      while (this.rx.length >= 2 && !(this.rx[0] === 0xff && this.rx[1] === 0xff)) this.rx.shift();
      if (this.rx.length >= 6) {
        const len = this.rx[3];
        if (this.rx.length >= 4 + len) {
          const pkt = this.rx.splice(0, 4 + len);
          const body = pkt.slice(2, pkt.length - 1);
          if (checksum(body) !== pkt[pkt.length - 1]) throw new Error('checksum error');
          if (pkt[2] !== id) continue;
          return { id: pkt[2], error: pkt[4], params: pkt.slice(5, pkt.length - 1) };
        }
      }
      await new Promise(r => setTimeout(r, 2));
    }
    throw new Error(`no reply from motor ${id}`);
  }

  ping(id) { return this._exclusive(async () => { this.rx = []; await this._send(packet(id, INST_PING)); return this._readStatus(id); }); }
  read(id, addr, n) {
    return this._exclusive(async () => {
      this.rx = []; await this._send(packet(id, INST_READ, [addr, n]));
      const s = await this._readStatus(id); return s.params;
    });
  }
  async readWord(id, addr) { const p = await this.read(id, addr, 2); return p[0] | (p[1] << 8); }
  writeBytes(id, addr, data) {
    return this._exclusive(async () => { this.rx = []; await this._send(packet(id, INST_WRITE, [addr, ...data])); return this._readStatus(id); });
  }
  // sync write has no reply
  syncWrite(addr, dataLen, entries /* [[id, [bytes]]] */) {
    const params = [addr, dataLen];
    for (const [id, d] of entries) params.push(id, ...d);
    return this._exclusive(() => this._send(packet(0xfe, INST_SYNC_WRITE, params)));
  }
}

// Converts simulator degrees to servo steps and back using a per-joint calibration.
export class RealArm {
  constructor(log) {
    this.log = log || (() => {});
    this.bus = null;
    this.connected = false;
    this.mirror = false;
    this.torque = false;
    this.speedSteps = 300;    // Goal_Speed register, steps per second (about 26 degrees per second)
    this.acc = 20;            // Acceleration register (gentle)
    this.calib = {};          // name -> { zero: raw at 0 degrees, dir: +1/-1 }
    for (const j of JOINTS) this.calib[j.name] = { zero: CENTRE, dir: 1 };
    this.calibConfirmed = false;
    this.found = {};
    this._last = 0; this._pending = null;
  }
  degToRaw(name, deg) {
    const c = this.calib[name];
    return Math.round(Math.min(4095, Math.max(0, c.zero + c.dir * deg * STEPS_PER_REV / 360)));
  }
  rawToDeg(name, raw) { const c = this.calib[name]; return (raw - c.zero) * c.dir * 360 / STEPS_PER_REV; }
  degPerSec() { return this.speedSteps * 360 / STEPS_PER_REV; }

  async connect() {
    this.bus = new FeetechBus(this.log);
    await this.bus.open();
    this.connected = true;
    this.log(`Port open at ${BAUD} baud.`);
    await this.scan();
  }
  async disconnect() {
    try { if (this.connected) await this.setTorque(false); } catch (_) {}
    if (this.bus) await this.bus.close();
    this.connected = false; this.mirror = false;
    this.log('Disconnected.');
  }
  async scan() {
    this.found = {};
    for (const j of JOINTS) {
      try {
        await this.bus.ping(j.motorId);
        const pos = await this.bus.readWord(j.motorId, ADDR.PRESENT_POS);
        const mode = (await this.bus.read(j.motorId, ADDR.MODE, 1))[0];
        this.found[j.name] = { pos, mode };
        this.log(`Motor ${j.motorId} (${j.name}): found, position ${pos}${mode !== 0 ? `, WARNING operating mode ${mode} (expected 0 = position)` : ''}`);
      } catch (e) {
        this.log(`Motor ${j.motorId} (${j.name}): no reply (${e.message})`);
      }
    }
    return this.found;
  }
  async readPositions() {
    const out = {};
    for (const j of JOINTS) {
      try { out[j.name] = await this.bus.readWord(j.motorId, ADDR.PRESENT_POS); } catch (e) { out[j.name] = null; }
    }
    return out;
  }
  async setTorque(on) {
    const entries = JOINTS.map(j => [j.motorId, [on ? 1 : 0]]);
    await this.bus.syncWrite(ADDR.TORQUE, 1, entries);
    if (on) {
      await this.bus.syncWrite(ADDR.ACC, 1, JOINTS.map(j => [j.motorId, [this.acc]]));
      // gripper: limit torque to 50% (as LeRobot does) so it does not burn out squeezing a block
      try { await this.bus.writeBytes(6, ADDR.TORQUE_LIMIT, [lo(500), hi(500)]); } catch (e) { this.log('Could not set gripper torque limit: ' + e.message); }
    }
    this.torque = on;
    this.log(on ? 'Torque ON: the arm will hold its position.' : 'Torque OFF: the arm is limp and can be moved by hand. It may drop under its own weight.');
  }
  // Capture zero: the arm has been posed by hand to match the simulator's calibration pose (all joints at 0 degrees).
  async captureZero() {
    const pos = await this.readPositions();
    for (const j of JOINTS) if (pos[j.name] != null) this.calib[j.name].zero = pos[j.name];
    this.calibConfirmed = true;
    this.log('Captured zero positions: ' + JOINTS.map(j => `${j.name}=${pos[j.name]}`).join(', '));
    return pos;
  }
  // Send all joint targets (degrees). Throttled to about 25 Hz; the last call always gets through.
  sendTargets(q) {
    if (!this.connected || !this.mirror || !this.torque) return;
    this._pending = { ...q };
    if (this._sending) return;
    this._sending = true;
    const flush = async () => {
      while (this._pending) {
        const qq = this._pending; this._pending = null;
        const entries = JOINTS.map(j => {
          const raw = this.degToRaw(j.name, qq[j.name]);
          const sp = this.speedSteps;
          return [j.motorId, [lo(raw), hi(raw), 0, 0, lo(sp), hi(sp)]];
        });
        try { await this.bus.syncWrite(ADDR.GOAL_POS, 6, entries); } catch (e) { this.log('Write failed: ' + e.message); }
        await new Promise(r => setTimeout(r, 40));
      }
      this._sending = false;
    };
    flush();
  }
  async emergencyStop() {
    this.mirror = false;
    this._pending = null;
    if (!this.connected) return;
    // send torque off twice in case one packet is lost
    for (let i = 0; i < 2; i++) { try { await this.bus.syncWrite(ADDR.TORQUE, 1, JOINTS.map(j => [j.motorId, [0]])); } catch (_) {} }
    this.torque = false;
    this.log('STOP: torque disabled on all motors.');
  }
}

export const _test = { packet, checksum };
