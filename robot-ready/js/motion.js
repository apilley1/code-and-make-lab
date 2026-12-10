// Robot Ready: smooth joint motion with bump checks and gripping.
import { JOINTS, ARM_JOINTS, MAX_SPEED_DEG_S, DEFAULT_SPEED, GRIPPER_CONTACT } from './config.js';

export class StopSignal extends Error { constructor() { super('stopped'); this.name = 'StopSignal'; } }

export class Motion {
  constructor(sim, hooks = {}) {
    this.sim = sim;
    this.speed = DEFAULT_SPEED;          // 1..100
    this.speedCapDegS = null;            // set by the real-arm link (deg/s), null = no cap
    this.timeScale = 1;                  // test hook only
    this.stopped = false;
    this.busy = false;
    this.onJoints = hooks.onJoints || (() => {});   // called with q after every applied step
    this.onBump = hooks.onBump || (() => {});
    this.onGrip = hooks.onGrip || (() => {});
    this.lastBump = null;
  }

  degPerSec() {
    let v = MAX_SPEED_DEG_S * this.speed / 100;
    if (this.speedCapDegS) v = Math.min(v, this.speedCapDegS);
    return Math.max(0.5, v) * this.timeScale;
  }

  stop() { this.stopped = true; }
  clearStop() { this.stopped = false; }

  // Instantly set joints (sliders). Refuses a pose that bumps. Returns null or bump text.
  setInstant(partial) {
    const sim = this.sim;
    const before = { ...sim.q };
    const target = { ...sim.q, ...partial };
    for (const k in target) target[k] = sim.clampJoint(k, target[k]);
    // gripper rules for instant changes
    const gripResult = this._gripTransition(before.gripper, target.gripper);
    if (gripResult.stopAt != null) target.gripper = gripResult.stopAt;
    // walk there in small steps so we do not jump through things
    sim.ignoreBlock = gripResult.grasp || null;
    const res = this._walk(before, target, null);
    sim.ignoreBlock = null;
    if (gripResult.grasp && !res.bump) { sim.grasp(gripResult.grasp); this.onGrip('grip', gripResult.grasp); }
    if (res.bump) { this.onBump(res.bump); return res.bump; }
    return null;
  }

  // decide what happens to the gripper when going from a to b
  _gripTransition(a, b) {
    const sim = this.sim;
    if (b == null || a == null || Math.abs(a - b) < 1e-9) return {};
    if (sim.held && b > GRIPPER_CONTACT + 0.5) {
      const c = sim.release(); this.onGrip('release', c);
      sim.settle(true);
      return {};
    }
    if (!sim.held && b < a && a > GRIPPER_CONTACT + 0.5 && b < GRIPPER_CONTACT) {
      const c = sim.graspCandidate();
      if (c) return { stopAt: GRIPPER_CONTACT, grasp: c };
    }
    if (sim.held && b < GRIPPER_CONTACT) return { stopAt: Math.min(a, GRIPPER_CONTACT) };
    return {};
  }

  // Step from `from` towards `to` in increments of at most 0.5 degrees; stop before a bump.
  _walk(from, to, upto /* 0..1 fraction or null for 1 */) {
    const sim = this.sim;
    const f = upto == null ? 1 : upto;
    let maxD = 0;
    for (const k in to) maxD = Math.max(maxD, Math.abs(to[k] - from[k]));
    const n = Math.max(1, Math.ceil(maxD * f / 0.5));
    let last = { ...from };
    for (let i = 1; i <= n; i++) {
      const s = f * i / n;
      const q = {};
      for (const k in to) q[k] = from[k] + (to[k] - from[k]) * s;
      sim.setJoints(q);
      const bump = sim.checkBump();
      if (bump) { sim.setJoints(last); this.onJoints(sim.q); return { bump, q: last }; }
      last = q;
    }
    this.onJoints(sim.q);
    return { q: last };
  }

  // Animated move of any subset of joints. Resolves { bump } or {}. Rejects with StopSignal.
  async moveTo(partial) {
    const sim = this.sim;
    const start = { ...sim.q };
    const target = { ...sim.q };
    for (const k in partial) target[k] = sim.clampJoint(k, partial[k]);
    const grip = this._gripTransition(start.gripper, target.gripper);
    if (grip.stopAt != null) target.gripper = grip.stopAt;
    let maxD = 0;
    for (const k in target) maxD = Math.max(maxD, Math.abs(target[k] - start[k]));
    this.busy = true;
    sim.ignoreBlock = grip.grasp || null;
    try {
      if (maxD < 1e-6) { await this._sleep(30); }
      else {
        // smoothstep profile: peak speed is 1.5x the average, so stretch the time a little
        const dur = Math.max(0.15, maxD / this.degPerSec() * 1.25) * 1000;
        const t0 = performance.now();
        let s = 0, cur = { ...start };
        while (s < 1) {
          await this._frame();
          if (this.stopped) throw new StopSignal();
          const t = Math.min(1, (performance.now() - t0) / dur);
          const sNew = t * t * (3 - 2 * t);
          // interpolate between start and target at parameter sNew, checked in small steps
          const goal = {};
          for (const k in target) goal[k] = start[k] + (target[k] - start[k]) * sNew;
          const r = this._walk(cur, goal, null);
          if (r.bump) { this.onBump(r.bump); return { bump: r.bump }; }
          cur = goal; s = t;
        }
      }
      if (grip.grasp) {
        sim.grasp(grip.grasp);
        this.onGrip('grip', grip.grasp);
        return { gripped: grip.grasp };
      }
      return {};
    } finally {
      sim.ignoreBlock = null;
      this.busy = false;
    }
  }

  _frame() {
    return new Promise(r => setTimeout(r, 16));
  }
  async _sleep(ms) {
    const end = performance.now() + ms / this.timeScale;
    while (performance.now() < end) {
      if (this.stopped) throw new StopSignal();
      await new Promise(r => setTimeout(r, Math.min(50, end - performance.now())));
    }
    if (this.stopped) throw new StopSignal();
  }
  async wait(seconds) { await this._sleep(seconds * 1000); }
}

export { ARM_JOINTS, JOINTS };
