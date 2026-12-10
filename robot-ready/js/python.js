// Robot Ready: runs student Python with Skulpt (a Python interpreter written in JavaScript).
// Robot commands are JavaScript functions that return promises; Skulpt suspends the Python
// program while the arm moves, so the code reads like ordinary, step-by-step Python.

const Sk = window.Sk;

export class RobotError extends Error {
  constructor(msg) { super(msg); this.name = 'RobotError'; }
}
class StopRun extends Error { constructor() { super('stopped'); this.name = 'StopRun'; } }

const COMMANDS = ['home', 'move_to', 'move_joint', 'open_gripper', 'close_gripper', 'wait', 'set_speed', 'block_detected', 'say'];
const PY_WORDS = ['for', 'in', 'range', 'if', 'else', 'elif', 'while', 'def', 'return', 'True', 'False', 'and', 'or', 'not', 'print', 'len', 'str', 'int', 'break', 'continue', 'pass'];

function lev(a, b) {
  const m = a.length, n = b.length; const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++)
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[m][n];
}
export function closest(word, options, maxDist = 3) {
  let best = null, bd = 99;
  for (const o of options) {
    const d = lev(word.toLowerCase(), o.toLowerCase());
    if (d < bd) { bd = d; best = o; }
  }
  return bd <= Math.max(1, Math.min(maxDist, Math.floor(word.length / 2))) ? best : null;
}

function lineOfSuspension(s) {
  let ln;
  while (s) { if (s.$lineno !== undefined && (!s.$filename || /stdin/.test(s.$filename))) ln = s.$lineno; s = s.child; }
  return ln;
}

export class Runner {
  // api: { [command]: (args, line) => value | Promise }   poseNames(): string[]
  constructor({ api, poseNames, onLine, onOutput }) {
    this.api = api;
    this.poseNames = poseNames;
    this.onLine = onLine || (() => {});
    this.onOutput = onOutput || (() => {});
    this.running = false;
    this.stepMode = false;
    this._stepResolve = null;
    this.currentLine = null;
  }

  _builtins() {
    const self = this;
    const wrap = (name) => new Sk.builtin.func(function (...args) {
      const jsArgs = args.map(a => Sk.ffi.remapToJs(a));
      self._spin = 0;
      let prep;
      try {
        prep = self.api[name](jsArgs, args.map(a => a && a.tp$name));   // checks the arguments now
      } catch (e) {
        if (e instanceof RobotError) throw new Sk.builtin.RuntimeError('ROBOT:' + e.message);
        throw e;
      }
      const toPy = v => (v === undefined || v === null) ? Sk.builtin.none.none$ : Sk.ffi.remapToPy(v);
      const p = (async () => {
        await new Promise(r => setTimeout(r, 0)); // let the suspension handler record the line number first
        await self.gate(self.currentLine);
        return typeof prep === 'function' ? await prep(self.currentLine) : prep;
      })().then(toPy);
      return Sk.misceval.promiseToSuspension(p);
    });
    const b = {};
    for (const c of COMMANDS) b[c] = wrap(c);
    return b;
  }

  // Robot commands call this before acting: tracks the line and waits in step mode.
  async gate(line) {
    if (line != null) { this.currentLine = line; this.onLine(line); }
    if (this.stepMode) {
      await new Promise((res, rej) => { this._stepResolve = res; this._stepReject = rej; });
      this._stepResolve = null;
    }
    if (this._stop) throw new StopRun();
  }

  step() { if (this._stepResolve) this._stepResolve(); }
  continueRun() { this.stepMode = false; this.step(); }
  stop() {
    this._stop = true;
    if (this._stepReject) { const r = this._stepReject; this._stepReject = null; this._stepResolve = null; r(new StopRun()); }
  }

  async run(code, { stepMode = false } = {}) {
    this.running = true; this._stop = false; this.stepMode = stepMode; this.currentLine = null;
    this.calls = {};
    this._spin = 0;
    const self = this;
    Sk.configure({
      output: (t) => { const s = String(t).replace(/\n$/, ''); if (s.length) self.onOutput('say', s); },
      read: (x) => {
        if (Sk.builtinFiles && Sk.builtinFiles.files[x] !== undefined) return Sk.builtinFiles.files[x];
        throw new Error("File not found: '" + x + "'");
      },
      __future__: Sk.python3,
      yieldLimit: 30,
      killableWhile: true,
      killableFor: true,
      execLimit: null,
    });
    Object.assign(Sk.builtins, this._builtins());
    const handlers = {
      '*': (r) => {
        if (self._stop) return Promise.reject(new StopRun());
        if (r.data && r.data.type === 'Sk.promise') {
          const ln = lineOfSuspension(r);
          if (ln != null) { self.currentLine = ln; }
          return new Promise((res, rej) => {
            self._rejectWait = rej;
            r.data.promise.then(
              (x) => { r.data.result = x; try { res(r.resume()); } catch (e) { rej(e); } },
              (e) => { if (e && (e.name === 'StopSignal' || e.name === 'StopRun')) rej(new StopRun()); else if (e instanceof RobotError) rej(e); else { r.data.error = e; try { res(r.resume()); } catch (e2) { rej(e2); } } },
            );
          });
        }
        if (++self._spin > 3000000) {
          const ln = lineOfSuspension(r);
          return Promise.reject(new RobotError(`Line ${ln || '?'}: This loop seems to run forever without moving the robot. Check the loop's condition, or press Stop.`));
        }
        return null;
      },
    };
    try {
      await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<stdin>', false, code, true), handlers);
      return { ok: true };
    } catch (e) {
      if (e instanceof StopRun || (e && e.name === 'StopSignal')) return { ok: false, stopped: true };
      if (e instanceof RobotError) return { ok: false, error: e.message, line: parseInt((e.message.match(/^Line (\d+)/) || [])[1]) || null };
      return { ok: false, ...this.friendlyError(e, code) };
    } finally {
      this.running = false;
      this.stepMode = false;
    }
  }

  friendlyError(e, code) {
    const lines = code.split('\n');
    let line = null, type = '', msg = '';
    if (e && e.traceback && e.traceback.length) line = e.traceback[0].lineno;
    if (e && e.tp$name) {
      type = e.tp$name;
      try { msg = e.args ? String(Sk.ffi.remapToJs(e.args)[0]) : ''; } catch (_) { msg = String(e); }
    } else {
      return { error: `Something went wrong inside the simulator: ${e && e.message ? e.message : e}`, line };
    }
    if (msg.startsWith('ROBOT:')) return { error: `Line ${line}: ${msg.slice(6)}`, line };
    const src = line && lines[line - 1] != null ? lines[line - 1] : '';
    const L = line ? `Line ${line}: ` : '';
    const poses = this.poseNames();

    if (type === 'NameError') {
      const name = (msg.match(/name '([^']+)'/) || [])[1] || '';
      if (poses.includes(name)) return { error: `${L}Put quote marks around the pose name, like this: move_to("${name}")`, line };
      if (['red', 'blue', 'yellow'].includes(name)) return { error: `${L}Put quote marks around the colour, like this: "${name}"`, line };
      if (['base', 'shoulder', 'elbow', 'wrist', 'wrist_roll', 'gripper'].includes(name)) return { error: `${L}Put quote marks around the joint name, like this: move_joint("${name}", 45)`, line };
      if (name === 'true' || name === 'false') return { error: `${L}Python needs a capital letter here: ${name === 'true' ? 'True' : 'False'}`, line };
      const guess = closest(name, COMMANDS.concat(PY_WORDS));
      const hint = guess ? ` Did you mean ${guess}?` : ' Check the spelling, or make sure the variable has a value before this line.';
      return { error: `${L}I don't know what '${name}' means.${hint}`, line };
    }
    if (type === 'SyntaxError' || type === 'IndentationError' || type === 'TokenError') {
      return this._syntaxHelp(msg, line, lines);
    }
    if (type === 'TypeError') {
      const m = msg.match(/<native JS>\(\) takes no keyword arguments/);
      if (m) return { error: `${L}Robot commands don't use name=value inside the brackets. Example: set_speed(50)`, line };
      if (/concatenate|unsupported operand|must be str/.test(msg)) return { error: `${L}You can't join words and numbers with + directly. Use str(), for example: say("Block " + str(i))`, line };
      if (/not callable/.test(msg)) return { error: `${L}Something here is not a command. Check the brackets and the name before them.`, line };
      return { error: `${L}${msg}`, line };
    }
    if (type === 'ZeroDivisionError') return { error: `${L}You can't divide by zero.`, line };
    if (type === 'IndexError') return { error: `${L}That list doesn't have that many items. Remember the first item is number 0.`, line };
    if (type === 'ImportError') return { error: `${L}That module isn't available in the simulator. You don't need to import anything to use the robot commands.`, line };
    return { error: `${L}${type}: ${msg}`, line };
  }

  _syntaxHelp(msg, line, lines) {
    if (/EOF in multi-line/.test(msg)) {
      // find the last line with more ( than )
      let depth = 0, at = null;
      lines.forEach((l, i) => {
        const s = l.replace(/#.*$/, '').replace(/"[^"]*"|'[^']*'/g, '');
        for (const ch of s) { if ('([{'.includes(ch)) { if (depth === 0) at = i + 1; depth++; } if (')]}'.includes(ch)) depth--; }
      });
      line = at || line;
      return { error: `Line ${line}: A bracket is opened here but never closed. Every ( needs a matching ).`, line };
    }
    const src = (lines[line - 1] || '');
    const code = src.replace(/#.*$/, '');
    const L = `Line ${line}: `;
    const prev = (() => { for (let i = line - 2; i >= 0; i--) { if (lines[i].trim() && !lines[i].trim().startsWith('#')) return lines[i]; } return ''; })();
    const indent = s => s.match(/^\s*/)[0].replace(/\t/g, '    ').length;
    const unbalanced = s => { const t = s.replace(/#.*$/, '').replace(/"[^"]*"|'[^']*'/g, ''); return (t.match(/[([{]/g) || []).length !== (t.match(/[)\]}]/g) || []).length; };
    for (let i = line - 2; i >= 0 && i >= line - 3; i--) {
      if (lines[i].trim() && unbalanced(lines[i]) && !unbalanced(src)) return { error: `Line ${i + 1}: Check your brackets. Every ( needs a matching ).`, line: i + 1 };
    }
    if (/unindent does not match/.test(msg)) return { error: `${L}The spaces at the start of this line don't line up with the lines above. Use 4 spaces for each level.`, line };
    if (/^\s*(for|if|elif|else|while|def)\b/.test(code) && !/:\s*$/.test(code)) return { error: `${L}This line needs a colon : at the end.`, line };
    const q1 = (code.match(/"/g) || []).length, q2 = (code.match(/'/g) || []).length;
    if (q1 % 2 || q2 % 2) return { error: `${L}A quote mark is missing. Text needs quote marks at both ends, like "above_red".`, line };
    const opens = (code.match(/\(/g) || []).length, closes = (code.match(/\)/g) || []).length;
    if (opens !== closes) return { error: `${L}Check your brackets. Every ( needs a matching ).`, line };
    if (/:\s*(#.*)?$/.test(prev) && indent(src) <= indent(prev)) return { error: `${L}This line should be indented (moved in 4 spaces) because it belongs to the line above it.`, line };
    if (prev && indent(src) > indent(prev) && !/:\s*(#.*)?$/.test(prev)) return { error: `${L}This line is indented but it shouldn't be. Line it up with the line above.`, line };
    if (/^\s*(else|elif)\b/.test(code)) return { error: `${L}This else needs an if above it, lined up at the same indent.`, line };
    if (/\b(For|If|While|Def|Else)\b/.test(code)) return { error: `${L}Python words are lower case: for, if, else, while, def.`, line };
    if (/=\s*=|==/.test(code) === false && /^\s*if\b.*[^=!<>]=[^=]/.test(code)) return { error: `${L}To compare two things use == (two equals signs).`, line };
    return { error: `${L}Python could not understand this line. Check the spelling, brackets ( ), quote marks and colons.`, line };
  }
}

export { COMMANDS };
