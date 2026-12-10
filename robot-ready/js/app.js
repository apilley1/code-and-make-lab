// Robot Ready: main application.
import { Sim } from './scene.js';
import { Motion } from './motion.js';
import { Editor } from './editor.js';
import { Runner, RobotError, closest } from './python.js';
import { CHALLENGES, checkChallenge, EXAMPLE_PROGRAM } from './challenges.js';
import { RealArm, serialSupported, BAUD, CENTRE } from './realarm.js';
import {
  APP_NAME, APP_VERSION, FILE_FORMAT, JOINTS, ARM_JOINTS, BUILTIN_POSES, GRIPPER_OPEN, GRIPPER_CLOSED,
  DEFAULT_SPEED, MAX_SPEED_DEG_S,
} from './config.js';
import { renderCredits } from './credits.js';
import { school } from '../../site/school.js';
import { initAiTutor } from './aitutor.js';
import { loadProfile } from './ailog.js';
import { createMission, WORLDS, worldOffsets } from './mission.js';

const $ = (id) => document.getElementById(id);
const JOINT_HELP = {
  base: 'turns the arm left and right', shoulder: 'leans the upper arm', elbow: 'bends the forearm',
  wrist: 'tilts the gripper up and down', wrist_roll: 'twists the gripper', gripper: 'opens and closes the jaws',
};

// ---------- safe storage (works without localStorage) ----------
const store = {
  get(k) { try { return window.localStorage ? localStorage.getItem(k) : null; } catch (_) { return null; } },
  set(k, v) { try { if (window.localStorage) localStorage.setItem(k, v); } catch (_) {} },
};

// ---------- state ----------
const state = {
  challenge: 'free',
  userPoses: {},
  running: false,
  lastStarter: null,
  c3: { passed: { with: false, without: false }, codeKey: null },
  forceRedCase: null,      // test hook: true / false / null (random)
  redPresent: true,
  calls: {},
};

// ---------- output ----------
const out = $('output');
function print(kind, text) {
  const d = document.createElement('div'); d.className = kind; d.textContent = text; out.appendChild(d);
  out.scrollTop = out.scrollHeight;
}
function clearOutput() { out.innerHTML = ''; }
let toastTimer = null;
function toast(text) {
  const t = $('bumpToast'); t.textContent = text; t.hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 3500);
}

// ---------- scene, motion ----------
const realArm = new RealArm((m) => teacherLog(m));
let slidersBuilt = false;
const sim = new Sim($('view'), {
  onLoad: () => {
    $('loading').hidden = true;
    buildSliders();
    resetScene(true);
    document.body.dataset.ready = '1';
  },
});
const motion = new Motion(sim, {
  onJoints: (q) => { updateSliders(q); if (realArm.mirror) realArm.sendTargets(sim.held ? { ...q, gripper: GRIPPER_CLOSED } : q); },
  onBump: (what) => {
    cmdEvents?.push({ type: 'bump', what });
    const line = runner.running && runner.currentLine ? `Line ${runner.currentLine}: ` : '';
    const msg = `Bump! The arm touched ${what}, so it stopped there.`;
    toast(msg);
    if (runner.running) { print('warn', line + msg); state.calls.bumps = (state.calls.bumps || 0) + 1; }
  },
  onGrip: (kind, c) => { cmdEvents?.push({ type: kind, colour: c }); if (kind === 'grip') state.calls.gripped = (state.calls.gripped || 0) + 1; },
});

// ---------- mission log (filled in as each robot command finishes) ----------
let cmdEvents = null;

// ---------- editor ----------
const editor = new Editor({ textarea: $('code'), hl: $('codeHl'), gutter: $('gutter'), runLine: $('runLine'), scroller: $('editor') });
editor.onChange = () => { store.set('rr.code', editor.value); editor.clearMark(); };

// ---------- poses ----------
function allPoses() { return { ...BUILTIN_POSES, ...state.userPoses }; }
function poseNames() { return Object.keys(allPoses()); }
function savePosesToStore() { store.set('rr.poses', JSON.stringify(state.userPoses)); }

function renderPoses() {
  const ul = $('poseList'); ul.innerHTML = '';
  const add = (name, p, builtin) => {
    const li = document.createElement('li'); if (builtin) li.className = 'builtin';
    const go = document.createElement('button'); go.className = 'pose-go'; go.textContent = name;
    go.title = `Go to ${name}: ` + ARM_JOINTS.map(j => `${j} ${p[j]}`).join(', ');
    go.addEventListener('click', () => goToPose(name));
    li.appendChild(go);
    if (builtin) { const t = document.createElement('span'); t.className = 'pose-tag'; t.textContent = 'built-in'; li.appendChild(t); }
    else {
      const del = document.createElement('button'); del.className = 'pose-del'; del.textContent = 'Delete';
      del.setAttribute('aria-label', `Delete pose ${name}`);
      del.addEventListener('click', () => { delete state.userPoses[name]; savePosesToStore(); renderPoses(); poseMsg(`Deleted "${name}".`); });
      li.appendChild(del);
    }
    ul.appendChild(li);
  };
  for (const [n, p] of Object.entries(state.userPoses)) add(n, p, false);
  for (const [n, p] of Object.entries(BUILTIN_POSES)) add(n, p, true);
}
function poseMsg(t, err = false) { const m = $('poseMsg'); m.textContent = t; m.classList.toggle('err', err); }

async function goToPose(name) {
  if (state.running || motion.busy) return;
  const p = allPoses()[name];
  motion.clearStop();
  try { await motion.moveTo(p); } catch (_) {}
}

$('poseForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('poseName').value.trim();
  if (!name) return poseMsg('Type a name for the pose first.', true);
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) return poseMsg('Use letters, numbers and _ only (no spaces), starting with a letter. Example: over_tray', true);
  if (BUILTIN_POSES[name]) return poseMsg(`"${name}" is a built-in pose. Choose a different name.`, true);
  const p = {};
  for (const j of ARM_JOINTS) p[j] = Math.round(sim.q[j] * 10) / 10;
  const existed = !!state.userPoses[name];
  state.userPoses[name] = p;
  savePosesToStore(); renderPoses();
  poseMsg(`${existed ? 'Updated' : 'Saved'} pose "${name}". Use it with move_to("${name}")`);
  $('poseName').value = '';
});

// ---------- sliders ----------
function buildSliders() {
  const box = $('sliders'); box.innerHTML = '';
  for (const j of JOINTS) {
    const L = sim.limits[j.name];
    const min = Math.ceil(L.lower), max = Math.floor(L.upper);
    const row = document.createElement('div'); row.className = 'joint';
    row.innerHTML = `<label for="s_${j.name}"><code>${j.name}</code><small>${JOINT_HELP[j.name]}</small></label>
      <input type="range" id="s_${j.name}" min="${min}" max="${max}" step="1" value="0" aria-describedby="n_${j.name}">
      <div class="num"><input type="number" id="n_${j.name}" min="${min}" max="${max}" step="1" value="0" aria-label="${j.name} angle in degrees"><span>&deg;</span></div>`;
    box.appendChild(row);
    const r = row.querySelector('input[type=range]'), n = row.querySelector('input[type=number]');
    r.title = `${j.name}: ${min} to ${max} degrees`;
    const apply = (v) => {
      if (state.running || motion.busy) { updateSliders(sim.q); return; }
      const bump = motion.setInstant({ [j.name]: Number(v) });
      if (bump) updateSliders(sim.q);
    };
    r.addEventListener('input', () => { n.value = r.value; apply(r.value); });
    n.addEventListener('change', () => { const v = Math.min(max, Math.max(min, Number(n.value) || 0)); n.value = v; r.value = v; apply(v); });
  }
  slidersBuilt = true;
  updateSliders(sim.q);
}
function updateSliders(q) {
  if (!slidersBuilt) return;
  for (const j of JOINTS) {
    const v = Math.round(q[j.name]);
    const r = $('s_' + j.name), n = $('n_' + j.name);
    if (document.activeElement !== n) n.value = v;
    r.value = v;
  }
}
function setControlsEnabled(on) {
  for (const el of document.querySelectorAll('#sliders input, .gripper-row button, .pose-go, .pose-del, #poseForm button')) el.disabled = !on;
}

$('btnOpen').addEventListener('click', async () => { motion.clearStop(); try { await motion.moveTo({ gripper: GRIPPER_OPEN }); } catch (_) {} });
$('btnClose').addEventListener('click', async () => { motion.clearStop(); try { await motion.moveTo({ gripper: GRIPPER_CLOSED }); } catch (_) {} });
$('btnHome').addEventListener('click', () => goToPose('home'));

// ---------- scene reset ----------
function startPose() { return { ...BUILTIN_POSES.home, gripper: GRIPPER_CLOSED }; }
function resetScene(instant = true, world = null) {
  const opts = {};
  if (world) opts.offsets = worldOffsets(world);
  if (state.challenge === 'c3') {
    state.redPresent = world ? world.redThere : state.forceRedCase === null ? Math.random() < 0.5 : !!state.forceRedCase;
    opts.red = state.redPresent;
  } else state.redPresent = true;
  sim.resetBlocks(opts);
  if (instant) { sim.setJoints(startPose()); updateSliders(sim.q); }
}
$('btnResetScene').addEventListener('click', async () => {
  if (state.running) return;
  if (realArm.mirror) { motion.clearStop(); sim.resetBlocks(); try { await motion.moveTo(startPose()); } catch (_) {} resetScene(false); }
  else resetScene(true);
  $('result').hidden = true;
  print('info', state.challenge === 'c3' ? `Scene reset. Red block ${state.redPresent ? 'is' : 'is NOT'} on its spot this time.` : 'Scene reset.');
});
$('btnResetView').addEventListener('click', () => sim.resetView());

// ---------- robot command API (the student command set) ----------
function need(cond, msg) { if (!cond) throw new RobotError(msg); }
function isNum(v) { return typeof v === 'number' && isFinite(v); }
function lineTag() { return runner.currentLine ? `Line ${runner.currentLine}: ` : ''; }
const STUDENT_JOINTS = JOINTS.map(j => j.name);

const api = {
  home(args) {
    need(args.length === 0, 'home() does not need anything in the brackets.');
    return async () => { await motion.moveTo(BUILTIN_POSES.home); };
  },
  move_to(args, types) {
    need(args.length === 1, 'move_to needs one thing in the brackets: a pose name in quote marks, like move_to("above_red")');
    const name = args[0];
    need(typeof name === 'string', `move_to needs a pose name in quote marks, like move_to("above_red"). You gave ${types[0] === 'int' || types[0] === 'float' ? 'a number' : 'something else'}.`);
    const poses = allPoses();
    if (!poses[name]) {
      const guess = closest(name, Object.keys(poses), 4);
      throw new RobotError(`I don't know a pose called '${name}'.${guess ? ` Did you mean '${guess}'?` : ''} Saved poses are: ${Object.keys(poses).join(', ')}`);
    }
    return async () => {
      if (/red/.test(name)) state.calls.moved_to_red = (state.calls.moved_to_red || 0) + 1;
      await motion.moveTo(poses[name]);
    };
  },
  move_joint(args) {
    need(args.length === 2, 'move_joint needs two things: a joint name in quote marks and an angle, like move_joint("elbow", 45)');
    const [name, angle] = args;
    need(typeof name === 'string', 'The joint name needs quote marks, like move_joint("elbow", 45)');
    if (!STUDENT_JOINTS.includes(name)) {
      const guess = closest(name, STUDENT_JOINTS, 4);
      throw new RobotError(`There is no joint called '${name}'.${guess ? ` Did you mean '${guess}'?` : ''} The joints are: ${STUDENT_JOINTS.join(', ')}`);
    }
    need(isNum(angle), `The angle must be a number of degrees, like move_joint("${name}", 45)`);
    return async (line) => {
      const L = sim.limits[name];
      let a = angle;
      const lo = Math.ceil(L.lower), hi = Math.floor(L.upper);
      if (a < lo || a > hi) {
        a = Math.min(hi, Math.max(lo, a));
        print('warn', `Line ${line}: The ${name} can only move between ${lo} and ${hi} degrees, so it went to ${a}.`);
      }
      if (name === 'gripper' && a < 7.7) state.calls.close_gripper_total = (state.calls.close_gripper_total || 0) + 1;
      const r = await motion.moveTo({ [name]: a });
      if (name === 'gripper' && a < 7.7 && !r.gripped && !sim.held) state.calls.close_gripper_empty = (state.calls.close_gripper_empty || 0) + 1;
    };
  },
  open_gripper(args) {
    need(args.length === 0, 'open_gripper() does not need anything in the brackets.');
    return async () => { await motion.moveTo({ gripper: GRIPPER_OPEN }); };
  },
  close_gripper(args) {
    need(args.length === 0, 'close_gripper() does not need anything in the brackets.');
    return async () => {
      state.calls.close_gripper_total = (state.calls.close_gripper_total || 0) + 1;
      const wasHeld = !!sim.held;
      const r = await motion.moveTo({ gripper: GRIPPER_CLOSED });
      if (!r.gripped && !wasHeld) state.calls.close_gripper_empty = (state.calls.close_gripper_empty || 0) + 1;
    };
  },
  wait(args) {
    need(args.length === 1 && isNum(args[0]), 'wait needs a number of seconds, like wait(1)');
    need(args[0] >= 0, 'wait needs a number of seconds that is 0 or more.');
    return async (line) => {
      let s = args[0];
      if (s > 30) { print('warn', `Line ${line}: wait is limited to 30 seconds in the simulator.`); s = 30; }
      await motion.wait(s);
    };
  },
  set_speed(args) {
    need(args.length === 1 && isNum(args[0]), 'set_speed needs a number from 1 to 100, like set_speed(50)');
    return async (line) => {
      let v = args[0];
      if (v < 1 || v > 100) { v = Math.min(100, Math.max(1, v)); print('warn', `Line ${line}: Speed must be from 1 to 100, so it was set to ${v}.`); }
      motion.speed = v;
    };
  },
  block_detected(args) {
    need(args.length === 1, 'block_detected needs a colour in quote marks, like block_detected("red")');
    const c = args[0];
    need(typeof c === 'string', 'The colour needs quote marks, like block_detected("red")');
    need(['red', 'blue', 'yellow'].includes(c), `There is no '${c}' block. The colours are: red, blue, yellow`);
    return async () => {
      state.calls['block_detected_' + c] = (state.calls['block_detected_' + c] || 0) + 1;
      await motion.wait(0.05);
      return sim.blockAtSpot(c);
    };
  },
  say(args, types, strs) {
    return async () => { print('say', strs.join(' ')); await motion.wait(0.05); };
  },
};

// Every command records a mission log step when it finishes.
const mission = createMission({
  sim, editor, listEl: $('missionList'), noteEl: $('missionNote'),
  onReplay: (on) => { $('replayBadge').hidden = !on; },
});
for (const name of Object.keys(api)) {
  const orig = api[name];
  api[name] = (args, types, strs) => {
    const r = orig(args, types, strs);
    if (typeof r !== 'function') return r;
    return async (line) => {
      const before = { q: { ...sim.q }, held: sim.held, near: sim.nearestToGrip() };
      cmdEvents = [];
      let result;
      try { result = await r(line); return result; }
      finally {
        const events = cmdEvents; cmdEvents = null;
        mission.record({ name, args, strs: strs ?? [], line, before, events, result });
      }
    };
  };
}

const runner = new Runner({
  api,
  poseNames,
  onLine: (n) => editor.markLine(n),
  onOutput: (kind, text) => print(kind, text),
});
// pass Python str() of each argument for say()
{
  const origBuiltins = runner._builtins.bind(runner);
  runner._builtins = function () {
    const b = origBuiltins();
    const Sk = window.Sk;
    const sayFn = api.say;
    b.say = new Sk.builtin.func(function (...args) {
      const strs = args.map(a => (a instanceof Sk.builtin.str) ? a.v : new Sk.builtin.str(a).v);
      runner._spin = 0;
      const p = (async () => {
        await new Promise(r => setTimeout(r, 0));
        await runner.gate(runner.currentLine);
        await sayFn([], [], strs)();
      })().then(() => Sk.builtin.none.none$);
      return Sk.misceval.promiseToSuspension(p);
    });
    b.print = b.say;
    return b;
  };
}

// ---------- run / step / stop ----------
function setRunUI(running, stepMode = false) {
  state.running = running;
  $('btnRun').textContent = running && stepMode ? 'Continue' : 'Run';
  $('btnRun').disabled = running && !stepMode;
  $('btnWorlds').disabled = running;
  $('btnStep').disabled = running && !stepMode;
  $('btnStop').disabled = !running;
  $('challengeSelect').disabled = running;
  $('btnLoad').disabled = running;
  $('btnResetScene').disabled = running;
  $('btnStarter').disabled = running;
  editor.readOnly = running;
  setControlsEnabled(!running);
  $('runState').textContent = running ? (stepMode ? 'Step mode: press Step for the next command' : 'Running...') : 'Ready';
}

let stepModeActive = false;
async function runProgram(stepMode = false, { world = null, keepRunning = false } = {}) {
  if (state.running && !keepRunning) {
    if (stepModeActive) { if (stepMode) runner.step(); else { stepModeActive = false; runner.continueRun(); setRunUI(true, false); } }
    return null;
  }
  if (!sim.loaded) return null;
  if (mission.replaying) mission.backToLive();
  stepModeActive = stepMode;
  clearOutput();
  editor.clearMark();
  $('result').hidden = true;
  state.calls = {};
  motion.clearStop();
  motion.speed = DEFAULT_SPEED;
  setRunUI(true, stepMode);
  // every run starts from the same scene
  if (realArm.mirror) {
    sim.resetBlocks(); try { await motion.moveTo(startPose()); } catch (_) {}
    resetScene(false, world);
  } else resetScene(true, world);
  mission.begin(world);
  print('info', 'Program started.' + (world ? ` World: ${world.desc}.` : '') + (state.challenge === 'c3' ? ` (This time the red block ${state.redPresent ? 'IS' : 'is NOT'} on its spot.)` : ''));
  const code = editor.value;
  const res = await runner.run(code, { stepMode });
  stepModeActive = false;
  // let any falling block land
  await new Promise(r => setTimeout(r, world ? 120 : 400));
  if (!keepRunning) setRunUI(false);
  if (res.stopped) { print('info', 'Program stopped.'); editor.clearMark(); mission.finish({}); return { stopped: true }; }
  if (!res.ok) {
    print('error', res.error);
    if (res.line) editor.markLine(res.line, 'error'); else editor.clearMark();
    mission.finish({ error: res.error, line: res.line });
    if (state.challenge !== 'free' && !world) showResult('fail', 'NOT YET', 'Your program stopped with an error. Read the red message below the code, fix that line and run it again.');
    return { pass: false, error: true };
  }
  editor.clearMark();
  print('info', 'Program finished.' + (state.calls.bumps ? ` There ${state.calls.bumps === 1 ? 'was 1 bump' : `were ${state.calls.bumps} bumps`}.` : ''));
  if (world) {
    // In a test world each run is judged on its own (Challenge 3: just this world's case).
    const r = state.challenge === 'free' ? null : checkChallenge(state.challenge, sim, { code, calls: state.calls, redPresent: state.redPresent });
    mission.finish({ result: r });
    const clean = !mission.problems().length;
    return { pass: r ? r.pass : clean, text: r?.text ?? (clean ? 'No bumps or missed grips.' : '') };
  }
  const r = evaluate(code);
  mission.finish({ result: r && state.challenge !== 'c3' ? r : null });
  return r;
}

function showResult(kind, tag, text, small) {
  const r = $('result');
  r.className = 'result ' + kind;
  r.innerHTML = '';
  const t = document.createElement('span'); t.className = 'tag'; t.textContent = tag; r.appendChild(t);
  r.appendChild(document.createTextNode(text));
  if (small) { const s = document.createElement('small'); s.textContent = small; r.appendChild(s); }
  // Point to the first problem in the mission log.
  setTimeout(() => {
    const p = mission.firstProblem();
    if (kind === 'pass' || p <= 0 || r.querySelector('.ml-link')) return;
    const a = document.createElement('button');
    a.type = 'button'; a.className = 'ml-link';
    a.textContent = `Replay step ${p} in the mission log`;
    a.addEventListener('click', () => { showOutTab('mission'); mission.show(p); });
    r.appendChild(a);
  }, 0);
  r.hidden = false;
  r.dataset.status = kind;
}

function evaluate(code) {
  const id = state.challenge;
  if (id === 'free') return null;
  const res = checkChallenge(id, sim, { code, calls: state.calls, redPresent: state.redPresent });
  if (id === 'c3') {
    const key = code.trim();
    if (state.c3.codeKey !== key) { state.c3 = { passed: { with: false, without: false }, codeKey: key }; }
    if (res.pass) state.c3.passed[res.caseName] = true;
    const p = state.c3.passed;
    const tally = `Block there: ${p.with ? 'passed' : 'not passed yet'}. No block: ${p.without ? 'passed' : 'not passed yet'}.`;
    if (p.with && p.without) { showResult('pass', 'PASS', 'Challenge passed! Your program does the right thing in both cases.', tally); print('info', 'Challenge 3 passed (both cases).'); }
    else if (res.pass) showResult('part', 'HALFWAY', res.text + ' Press Run again to test the other case.', tally);
    else showResult('fail', 'NOT YET', res.text, tally);
    return res;
  }
  if (res.pass) { showResult('pass', 'PASS', 'Challenge passed! ' + res.text); print('info', `${CHALLENGES[id].title}: passed.`); }
  else showResult(res.part ? 'part' : 'fail', 'NOT YET', res.text);
  return res;
}

function stopProgram() {
  if (!state.running) return;
  state.stopWorlds = true;
  runner.stop(); motion.stop();
}
$('btnRun').addEventListener('click', () => runProgram(false));
$('btnStep').addEventListener('click', () => runProgram(true));
$('btnStop').addEventListener('click', stopProgram);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && state.running) stopProgram();
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !aiTutor.isDialogOpen()) { e.preventDefault(); runProgram(false); }
});

// ---------- Messages / Mission log / Test in 10 worlds tabs ----------
const OUT_TABS = { output: 'tabOut', mission: 'tabMission', worlds: 'tabWorlds' };
function showOutTab(which) {
  for (const [k, id] of Object.entries(OUT_TABS)) {
    const on = k === which;
    $(id).setAttribute('aria-selected', String(on));
    $(k === 'output' ? 'output' : `${k}Panel`).hidden = !on;
  }
  if (which !== 'mission' && mission.replaying) mission.backToLive();
}
$('tabOut').addEventListener('click', () => showOutTab('output'));
$('tabMission').addEventListener('click', () => showOutTab('mission'));
$('tabWorlds').addEventListener('click', () => showOutTab('worlds'));
mission.render();

// Runs the program in 10 slightly different worlds, quickly, and lists which pass.
let worldLogs = [];
async function runWorlds() {
  if (state.running || !sim.loaded) return;
  if (realArm.mirror) { toast('Turn off "mirror to the real arm" first: test worlds run in the simulator only.'); return; }
  state.stopWorlds = false;
  setRunUI(true);
  $('runState').textContent = 'Testing in 10 worlds…';
  $('result').hidden = true;
  const list = $('worldsList');
  list.innerHTML = '';
  $('worldsSummary').textContent = '';
  worldLogs = [];
  const oldScale = motion.timeScale;
  motion.timeScale = 6;
  const results = [];
  for (let i = 0; i < WORLDS.length && !state.stopWorlds; i++) {
    $('runState').textContent = `Testing world ${i + 1} of ${WORLDS.length}…`;
    state.calls = {};
    motion.clearStop();
    motion.speed = DEFAULT_SPEED;
    const r = await runProgram(false, { world: WORLDS[i], keepRunning: true });
    if (!r || r.stopped) break;
    worldLogs[i] = mission.save();
    const p = mission.firstProblem();
    const first = p > 0 ? mission.entries[p] : null;
    results.push(r.pass);
    const li = document.createElement('li');
    li.className = r.pass ? 'w-pass' : 'w-fail';
    const why = r.pass ? (r.text || 'Passed.') : first ? `${first.line ? `Line ${first.line}: ` : ''}${first.text}` : (r.text || 'Not passed.');
    li.innerHTML = `<span class="w-tag"></span><span class="w-body"><strong></strong><span class="w-why"></span></span>`;
    li.querySelector('.w-tag').textContent = r.pass ? 'PASS' : 'NOT YET';
    li.querySelector('strong').textContent = `World ${i + 1}: ${WORLDS[i].desc}${state.challenge === 'c3' ? (WORLDS[i].redThere ? ' (red block there)' : ' (no red block)') : ''}`;
    li.querySelector('.w-why').textContent = why;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'btn small'; b.textContent = 'Replay';
    b.addEventListener('click', () => { mission.load(worldLogs[i]); showOutTab('mission'); mission.show(p > 0 ? p : 1); });
    li.appendChild(b);
    list.appendChild(li);
  }
  motion.timeScale = oldScale;
  setRunUI(false);
  const passed = results.filter(Boolean).length;
  const n = results.length;
  let msg;
  if (n < WORLDS.length) msg = `Stopped after ${n} world${n === 1 ? '' : 's'}.`;
  else if (passed === n) msg = `Passed in all ${n} worlds. Your program copes when things aren't perfectly in place: a good sign it's ready for a real robot.`;
  else if (passed === 0) msg = `Passed in 0 of ${n} worlds. It fails even when everything is exactly in place, so the problem is in the program. Fix it in world 1 first (use the mission log).`;
  else msg = `Passed in ${passed} of ${n} worlds. It works when everything is in place, but not when things move a little. That's exactly what happens with real robots, and why we test in simulation first. Replay a failed world to see why.`;
  $('worldsSummary').textContent = msg;
  print('info', `Test in 10 worlds: ${passed} of ${n} passed.`);
  // Put the normal scene back.
  resetScene(true);
  if (worldLogs.length) mission.load(worldLogs[worldLogs.length - 1]);
}
$('btnWorlds').addEventListener('click', runWorlds);

// ---------- challenges ----------
function setChallenge(id, { loadStarter = 'auto' } = {}) {
  state.challenge = id;
  document.body.classList.toggle('challenge-c3', id === 'c3');
  $('challengeSelect').value = id;
  const c = CHALLENGES[id];
  $('challengeTitle').textContent = c.title;
  $('challengeText').textContent = c.text;
  const booklet = school?.robotBooklet?.[id];
  $('challengeBooklet').textContent = booklet ?? '';
  $('challengeBooklet').hidden = !booklet;
  $('result').hidden = true;
  state.c3 = { passed: { with: false, without: false }, codeKey: null };
  const current = editor.value.trim();
  const isStarter = !current || Object.values(CHALLENGES).some(ch => ch.starter.trim() === current);
  if (loadStarter === true || (loadStarter === 'auto' && isStarter)) { editor.value = c.starter; store.set('rr.code', editor.value); }
  else if (loadStarter === 'auto') print('info', `Your code was kept. Press "Starter code" if you want the starter code for ${c.title}.`);
  store.set('rr.challenge', id);
  if (sim.loaded) resetScene(true);
}
$('challengeSelect').addEventListener('change', (e) => setChallenge(e.target.value));
let starterArmed = null;
$('btnStarter').addEventListener('click', () => {
  const btn = $('btnStarter');
  const current = editor.value.trim();
  const isStarter = !current || Object.values(CHALLENGES).some(ch => ch.starter.trim() === current);
  if (isStarter || starterArmed) {
    clearTimeout(starterArmed); starterArmed = null; btn.textContent = 'Starter code';
    editor.value = CHALLENGES[state.challenge].starter; store.set('rr.code', editor.value);
    return;
  }
  btn.textContent = 'Replace my code?';
  starterArmed = setTimeout(() => { btn.textContent = 'Starter code'; starterArmed = null; }, 4000);
});

// ---------- save / load ----------
function programFile() {
  return {
    app: APP_NAME, version: APP_VERSION, format: FILE_FORMAT,
    saved: new Date().toISOString(),
    challenge: state.challenge,
    code: editor.value,
    poses: state.userPoses,
    aiLog: aiTutor.getLog(),
  };
}
// When the page is hosted as a claude.ai artifact, ordinary downloads are blocked, so use the
// platform's downloads capability if it is there; everywhere else use a normal download link.
let claudeDownloads = null;
try { if (window.claude && window.claude.use) window.claude.use('downloads').then((d) => { claudeDownloads = d; }).catch(() => {}); } catch (e) { /* not an artifact */ }
async function downloadFile(filename, data, type = 'application/json') {
  if (claudeDownloads) { await claudeDownloads.save({ filename, data }); return; }
  const blob = new Blob([data], { type });
  const el = document.createElement('a');
  el.href = URL.createObjectURL(blob);
  el.download = filename;
  document.body.appendChild(el); el.click(); el.remove();
  setTimeout(() => URL.revokeObjectURL(el.href), 2000);
}
$('btnSave').addEventListener('click', async () => {
  const file = programFile();
  const data = JSON.stringify(file, null, 2);
  const tag = state.challenge === 'free' ? 'free-play' : state.challenge.replace('c', 'challenge-');
  const who = loadProfile().name;
  const a = { download: window.site?.niceFileName
    ? window.site.niceFileName([who || 'my', 'robot', tag], 'robot.json')
    : `my-robot-${tag}.robot.json` };
  try { await downloadFile(a.download, data); }
  catch (e) { print('error', 'The file was not saved. Press Save program again and allow the download.'); return; }
  const np = Object.keys(state.userPoses).length, nl = file.aiLog.length;
  print('info', `Saved ${a.download} (your code, ${np} saved pose${np === 1 ? '' : 's'} and ${nl} AI log entr${nl === 1 ? 'y' : 'ies'}). It is in your Downloads folder: move it into your school folder.`);
});
$('btnLoad').addEventListener('click', () => $('fileInput').click());
$('fileInput').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    const added = loadProgramData(d);
    print('info', `Loaded ${f.name}.` + (added ? ` Added ${added} AI log entr${added === 1 ? 'y' : 'ies'}.` : ''));
  } catch (err) {
    print('error', `Could not load that file: ${err.message}`);
  }
});
function loadProgramData(d) {
  if (!d || typeof d !== 'object' || typeof d.code !== 'string') throw new Error('it is not a Robot Ready program file (.robot.json).');
  const poses = {};
  if (d.poses && typeof d.poses === 'object') {
    for (const [n, p] of Object.entries(d.poses)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(n) || BUILTIN_POSES[n] || !p) continue;
      const clean = {};
      for (const j of ARM_JOINTS) clean[j] = isNum(p[j]) ? sim.clampJoint(j, p[j]) : 0;
      poses[n] = clean;
    }
  }
  state.userPoses = poses; savePosesToStore(); renderPoses();
  if (d.challenge && CHALLENGES[d.challenge]) setChallenge(d.challenge, { loadStarter: false });
  editor.value = d.code; store.set('rr.code', editor.value);
  // Format 2 files also carry the AI log; format 1 files have none.
  return Array.isArray(d.aiLog) ? aiTutor.mergeFromFile(d.aiLog) : 0;
}

// ---------- dialogs ----------
for (const dlg of document.querySelectorAll('dialog')) {
  dlg.querySelector('[data-close]').addEventListener('click', () => dlg.close());
}
$('btnCredits').addEventListener('click', () => { $('creditsBody').innerHTML = renderCredits(); $('creditsDlg').showModal(); });

// ---------- teacher: real arm ----------
function teacherLog(m) {
  const el = document.getElementById('taLog');
  const line = `[${new Date().toLocaleTimeString('en-AU')}] ${m}`;
  if (el) { el.textContent += line + '\n'; el.scrollTop = el.scrollHeight; }
  console.info('[real arm]', m);
}
function buildTeacher() {
  const b = $('teacherBody');
  const supported = serialSupported();
  b.innerHTML = `
  <div class="warnbox"><strong>Experimental: not yet tested on a real SO-101.</strong> This sends the simulator's joint angles to the
  six STS3215 servos of an SO-101 <em>follower</em> arm over USB (Web Serial). Use it only with the arm clamped to the bench,
  everyone's hands out of the marked zone, safety glasses on, and a teacher next to the power switch.
  The bench, blocks and tray in the simulator will not exactly match the real station, so bump detection does not protect the real arm.</div>
  ${supported ? '' : `<div class="warnbox"><strong>This browser cannot talk to the arm.</strong> The real-arm link needs the Web Serial API, which is only in desktop Chrome or Microsoft Edge (version 89 or later), opened from https:// or a local file server. Everything else in Robot Ready works in this browser.</div>`}
  <div class="ta-section"><h3>1. Connect</h3>
    <p>Assumes: motor ids 1 to 6 (base=1, shoulder=2, elbow=3, wrist=4, wrist_roll=5, gripper=6), baud rate ${BAUD.toLocaleString('en-AU')}, servos in position mode, as set up by LeRobot.</p>
    <div class="ta-row"><button class="btn primary" id="taConnect" ${supported ? '' : 'disabled'}>Connect real arm</button>
    <button class="btn" id="taDisconnect" disabled>Disconnect</button><button class="btn" id="taScan" disabled>Check motors</button></div>
  </div>
  <div class="ta-section"><h3>2. Calibrate (required)</h3>
    <p>The simulator measures every joint from 0&deg; at its calibration pose (the "middle of range" zero used by the SO-101 model).
    The link converts degrees to servo steps with <code>steps = zero + direction &times; degrees &times; 4096 / 360</code>, clamped to 0 to 4095.</p>
    <p><strong>Option A (recommended):</strong> turn torque off, press "Show calibration pose", gently move the real arm by hand to match the simulator, then press "Capture zero".<br>
    <strong>Option B:</strong> if the arm was calibrated with LeRobot, tick "Use assumed calibration": every joint's zero is ${CENTRE} steps.</p>
    <div class="ta-row"><button class="btn" id="taShowCal">Show calibration pose</button><button class="btn" id="taCapture" disabled>Capture zero</button>
    <label><input type="checkbox" id="taAssume"> Use assumed calibration (${CENTRE} = 0&deg;)</label></div>
    <table><thead><tr><th>Joint</th><th>Motor id</th><th>Zero (steps)</th><th>Reverse direction</th><th>Present position</th></tr></thead><tbody id="taCalTable"></tbody></table>
  </div>
  <div class="ta-section"><h3>3. Test one joint at a time</h3>
    <p>With torque on and mirroring on, nudge one joint by 5&deg; and check it moves the same way as the simulator. If it moves the wrong way, press STOP and tick "Reverse direction" for that joint.</p>
    <div class="ta-row"><label>Joint <select id="taJoint">${JOINTS.map(j => `<option>${j.name}</option>`).join('')}</select></label>
    <button class="btn" id="taNudgeMinus">Nudge &minus;5&deg;</button><button class="btn" id="taNudgePlus">Nudge +5&deg;</button></div>
  </div>
  <div class="ta-section"><h3>4. Torque, speed and mirroring</h3>
    <div class="ta-row"><button class="btn" id="taTorqueOn" disabled>Torque on</button><button class="btn" id="taTorqueOff" disabled>Torque off</button>
    <label>Speed cap <input type="range" id="taSpeed" min="100" max="800" step="50" value="300"> <span id="taSpeedVal"></span></label></div>
    <div class="ta-row"><label><input type="checkbox" id="taMirror" disabled> Send the simulator's moves to the real arm (off by default)</label></div>
    <p class="hint">While mirroring, the simulator also slows down to the speed cap so both arms move together.</p>
    <div class="ta-row"><button class="btn stop big-stop" id="taStop">STOP (torque off)</button><span class="hint">Also: Esc key stops the program. Torque off makes the arm go limp: support it if it might fall.</span></div>
  </div>
  <div class="ta-section"><h3>Log</h3><div class="ta-log" id="taLog"></div></div>`;
  const tbl = $('taCalTable');
  const renderCal = (pos = {}) => {
    tbl.innerHTML = JOINTS.map(j => `<tr><td><code>${j.name}</code></td><td>${j.motorId}</td><td>${realArm.calib[j.name].zero}</td>
      <td><input type="checkbox" data-rev="${j.name}" ${realArm.calib[j.name].dir < 0 ? 'checked' : ''} aria-label="Reverse ${j.name}"></td><td>${pos[j.name] ?? (realArm.found[j.name] ? realArm.found[j.name].pos : '-')}</td></tr>`).join('');
    for (const cb of tbl.querySelectorAll('[data-rev]')) cb.addEventListener('change', () => { realArm.calib[cb.dataset.rev].dir = cb.checked ? -1 : 1; });
  };
  renderCal();
  const sp = $('taSpeed'), spv = $('taSpeedVal');
  const showSpeed = () => { realArm.speedSteps = +sp.value; spv.textContent = `${sp.value} steps/s (about ${Math.round(realArm.degPerSec())}°/s)`; if (realArm.mirror) motion.speedCapDegS = realArm.degPerSec(); };
  sp.addEventListener('input', showSpeed); showSpeed();
  const sync = () => {
    const c = realArm.connected;
    $('taConnect').disabled = !supported || c; $('taDisconnect').disabled = !c; $('taScan').disabled = !c;
    $('taCapture').disabled = !c || realArm.torque; $('taTorqueOn').disabled = !c; $('taTorqueOff').disabled = !c;
    $('taMirror').disabled = !c || !realArm.calibConfirmed;
    $('taMirror').checked = realArm.mirror;
    $('btnRealStop').hidden = !c;
  };
  $('taConnect').addEventListener('click', async () => {
    try { await realArm.connect(); renderCal(); } catch (e) { teacherLog('Could not connect: ' + e.message); }
    sync();
  });
  $('taDisconnect').addEventListener('click', async () => { await realArm.disconnect(); motion.speedCapDegS = null; sync(); });
  $('taScan').addEventListener('click', async () => { await realArm.scan(); renderCal(); });
  $('taShowCal').addEventListener('click', () => {
    if (state.running) return;
    const z = {}; for (const j of JOINTS) z[j.name] = 0;
    sim.resetBlocks({ red: false, blue: false, yellow: false });
    sim.setJoints(z); updateSliders(sim.q);
    teacherLog('Simulator shows the calibration pose (all joints 0 degrees). Blocks hidden. Press Reset scene afterwards.');
  });
  $('taCapture').addEventListener('click', async () => { const pos = await realArm.captureZero(); renderCal(pos); sync(); });
  $('taAssume').addEventListener('change', (e) => {
    if (e.target.checked) { for (const j of JOINTS) realArm.calib[j.name].zero = CENTRE; realArm.calibConfirmed = true; teacherLog(`Using assumed calibration: ${CENTRE} steps = 0 degrees for every joint.`); }
    else { realArm.calibConfirmed = false; realArm.mirror = false; }
    renderCal(); sync();
  });
  $('taTorqueOn').addEventListener('click', async () => { try { if (realArm.mirror) realArm.sendTargets(sim.q); await realArm.setTorque(true); } catch (e) { teacherLog(e.message); } sync(); });
  $('taTorqueOff').addEventListener('click', async () => { try { await realArm.setTorque(false); } catch (e) { teacherLog(e.message); } sync(); });
  $('taMirror').addEventListener('change', (e) => {
    realArm.mirror = e.target.checked;
    motion.speedCapDegS = realArm.mirror ? realArm.degPerSec() : null;
    teacherLog(realArm.mirror ? `Mirroring ON. Speed capped at about ${Math.round(realArm.degPerSec())} degrees per second.` : 'Mirroring OFF.');
    if (realArm.mirror && !realArm.torque) teacherLog('Torque is off, so nothing will move until you press Torque on.');
    if (realArm.mirror) realArm.sendTargets(sim.q);
  });
  const nudge = async (d) => {
    if (state.running || motion.busy) return;
    const j = $('taJoint').value; motion.clearStop();
    try { await motion.moveTo({ [j]: sim.q[j] + d }); } catch (_) {}
  };
  $('taNudgeMinus').addEventListener('click', () => nudge(-5));
  $('taNudgePlus').addEventListener('click', () => nudge(5));
  $('taStop').addEventListener('click', emergencyStop);
  sync();
  buildTeacher.sync = sync;
}
async function emergencyStop() {
  stopProgram();
  motion.speedCapDegS = null;
  await realArm.emergencyStop();
  if (buildTeacher.sync) buildTeacher.sync();
}
$('btnRealStop').addEventListener('click', emergencyStop);
$('btnTeacher').addEventListener('click', () => { if (!$('taLog')) buildTeacher(); $('teacherDlg').showModal(); });

// ---------- Ask the AI and the AI log ----------
const aiTutor = initAiTutor({
  getCode: () => editor.value,
  getChallenge: () => ({ id: state.challenge, title: CHALLENGES[state.challenge].title, text: CHALLENGES[state.challenge].text }),
  getPoses: () => state.userPoses,
  download: (name, text, type) => downloadFile(name, text, type).catch(() => {}),
});

// ---------- start up ----------
try { const p = JSON.parse(store.get('rr.poses') || '{}'); if (p && typeof p === 'object') state.userPoses = p; } catch (_) {}
renderPoses();
const savedCode = store.get('rr.code');
const savedChallenge = store.get('rr.challenge');
setChallenge(CHALLENGES[savedChallenge] ? savedChallenge : 'free', { loadStarter: !savedCode });
if (savedCode) editor.value = savedCode;
clearOutput();
print('info', 'Welcome to Robot Ready. Choose a challenge at the top, or try Free play. Press Run to start the program.');
setRunUI(false);

// ---------- site menu links: #free, #c1, #c2, #c3, #log (also when the page opens) ----------
function go(hash) {
  const h = String(hash ?? '').replace(/^#/, '');
  if (CHALLENGES[h]) {
    if (state.running) { print('info', 'Stop the program before changing challenge.'); return; }
    if (h !== state.challenge) setChallenge(h);
  } else if (h === 'log') {
    $('btnLog').click();
  }
}
window.addEventListener('site:go', (e) => go(e.detail));
window.addEventListener('hashchange', () => go(location.hash));
go(location.hash);

// ---------- File menu (in the site menu bar) ----------
let lastSaved = null;
const _onChange = editor.onChange;
editor.onChange = () => { _onChange(); lastSaved = new Date(); };
window.site?.setFileMenu({
  status: () => lastSaved
    ? `✓ Saved in this browser automatically (${lastSaved.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' })}). Download a copy to keep it safe.`
    : '✓ Your program and poses are saved in this browser automatically.',
  items: [
    { label: 'Download my program (.robot.json)', run: () => $('btnSave').click() },
    '-',
    { label: 'Open a program file…', run: () => $('btnLoad').click() },
    '-',
    { label: 'How saving works', run: () => { location.href = '../help/#saving'; } },
  ],
});

// ---------- hooks for automated tests (not used by students) ----------
window.RobotReady = {
  sim, motion, runner, editor, state, realArm,
  version: APP_VERSION,
  setChallenge, loadProgramData, programFile, aiTutor,
  forceRedCase(v) { state.forceRedCase = v; },
  mission, runWorlds, WORLDS,
  timeScale(v) { motion.timeScale = v; },
  constants: { MAX_SPEED_DEG_S, EXAMPLE_PROGRAM },
};
