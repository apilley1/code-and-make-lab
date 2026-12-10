// Robot Ready: the mission log and "Test it in 10 worlds".
// The mission log records every robot command in a run, with a snapshot of the
// scene, so students can replay the run step by step and see why it failed.
// The test worlds nudge the blocks a little off their spots (and, in
// Challenge 3, take the red block away in some), to show why engineers test
// a program in many simulated worlds before it goes onto a real robot.
import { SPOTS, PAN_AXIS, GRIPPER_CONTACT } from './config.js';

// ---------- the 10 test worlds ----------
// Offsets are in millimetres: "away" is further from the robot, "side" is to the
// robot's left (+) or right (-). The jaws can take a block about 6 mm off centre.
export const WORLDS = [
  { desc: 'Everything exactly on its spot', redThere: true },
  { desc: 'All blocks 3 mm further away', all: [3, 0], redThere: false },
  { desc: 'All blocks 3 mm closer', all: [-3, 0], redThere: true },
  { desc: 'Red block 4 mm to the left, blue block 4 mm to the right', red: [0, 4], blue: [0, -4], redThere: false },
  { desc: 'Yellow block 5 mm closer, blue block 4 mm further away', yellow: [-5, 0], blue: [4, 0], redThere: true },
  { desc: 'Each block 4 mm off in a different direction', red: [3, -3], blue: [-3, 3], yellow: [3, 3], redThere: false },
  { desc: 'Red block 5 mm to the right', red: [0, -5], redThere: true },
  { desc: 'Blue block 6 mm further away, yellow 3 mm to the left', blue: [6, 0], yellow: [0, 3], redThere: false },
  { desc: 'Red block 11 mm further away (someone bumped the bench)', red: [11, 0], redThere: true },
  { desc: 'Yellow block 12 mm to the left, blue 10 mm closer', yellow: [0, 12], blue: [-10, 0], redThere: true },
];

// World offsets in metres, for sim.resetBlocks({ offsets }).
export function worldOffsets(w) {
  const out = {};
  for (const c of ['red', 'blue', 'yellow']) {
    const [away, side] = w[c] ?? w.all ?? [0, 0];
    const [x, y] = SPOTS[c];
    const len = Math.hypot(x - PAN_AXIS[0], y - PAN_AXIS[1]);
    const ux = (x - PAN_AXIS[0]) / len, uy = (y - PAN_AXIS[1]) / len; // away from the robot
    const lx = -uy, ly = ux;                                            // to the robot's left
    out[c] = [(away * ux + side * lx) / 1000, (away * uy + side * ly) / 1000];
  }
  return out;
}
export const worldShift = (w, c) => { const [a, s] = w?.[c] ?? w?.all ?? [0, 0]; return Math.round(Math.hypot(a, s)); };

// ---------- explanations ----------
function bumpWhy(what, holding) {
  if (/tray/.test(what)) return 'The arm went through the tray wall. Go to above_tray first, then down into the tray.';
  if (/bench/.test(what)) return holding
    ? 'The block it was carrying hit the bench. Carrying a block makes the arm reach lower: lift up (an above_ pose) before moving.'
    : 'This pose is too low, or the arm swung down on the way. Check the pose, or go through an above_ pose first.';
  return holding
    ? `The block it was carrying hit ${what}. Lift up to an above_ pose before moving sideways.`
    : `The arm hit ${what}. Lift up to an above_ pose before moving sideways.`;
}

// ---------- the log ----------
export function createMission({ sim, editor, listEl, noteEl, onReplay }) {
  let entries = [];
  let world = null;
  let viewing = null;      // index being replayed, or null when showing the live scene
  let liveState = null;    // the scene at the end of the run

  const fmtArgs = (args) => args.map((a) => (typeof a === 'string' ? `"${a}"` : String(a))).join(', ');

  function begin(w) {
    entries = [];
    world = w ?? null;
    viewing = null;
    liveState = null;
    entries.push({ kind: 'info', cmd: 'Start', text: w ? `World: ${w.desc}.` : 'Every run starts from the same scene.', why: '', snap: sim.saveState() });
    render();
  }

  // One robot command has finished. ev = { name, args, strs, line, before, events, result }
  function record(ev) {
    const { name, args, strs, line, before, events, result } = ev;
    const e = { line, cmd: name === 'say' ? `say(${strs.map((s) => JSON.stringify(s)).join(', ')})` : `${name}(${fmtArgs(args)})`, kind: 'ok', text: '', why: '' };
    const bump = events.find((x) => x.type === 'bump');
    const grip = events.find((x) => x.type === 'grip');
    const release = events.find((x) => x.type === 'release');
    if (bump) {
      e.kind = 'problem';
      e.text = `Bump! The arm touched ${bump.what} and stopped.`;
      const hitColour = (bump.what.match(/the (red|blue|yellow) block/) ?? [])[1];
      const shift = hitColour ? worldShift(world, hitColour) : 0;
      e.why = name === 'move_to' && /^at_/.test(args[0]) && hitColour && shift && before.q.gripper >= GRIPPER_CONTACT + 0.5
        ? `In this world the ${hitColour} block was ${shift} mm off its spot, so the open jaws came down on top of it instead of around it. The program is right for the normal world, but the real world is never exactly the same.`
        : name === 'move_to' && /^at_/.test(args[0]) && !before.held && before.q.gripper < GRIPPER_CONTACT + 0.5 && /block/.test(bump.what)
        ? 'Wrong order: the gripper was closed, so its jaws hit the block on the way down. Use open_gripper() before moving to an at_ pose.'
        : bumpWhy(bump.what, !!before.held);
    } else if (name === 'close_gripper' || (name === 'move_joint' && args[0] === 'gripper' && args[1] < GRIPPER_CONTACT)) {
      if (grip) e.text = `Gripped the ${grip.colour} block.`;
      else if (before.held) e.text = `Still holding the ${before.held} block.`;
      else {
        e.kind = 'problem';
        e.text = 'Missed grip: the jaws closed on nothing.';
        const near = before.near;
        if (before.q.gripper < GRIPPER_CONTACT + 0.5) e.why = 'The gripper was already closed, so it couldn\'t close around a block. Use open_gripper() before you move down to the block.';
        else if (!near || near.mm > 25) e.why = 'No block was between the jaws. Move to the block\'s at_ pose (like at_red) before close_gripper().';
        else {
          const shift = worldShift(world, near.colour);
          e.why = `The ${near.colour} block was ${near.mm} mm from the middle of the jaws, so they missed it.` + (shift
            ? ` In this world it was ${shift} mm off its spot. Real blocks are never placed perfectly, so a real robot meets this all the time.`
            : ' Check that the arm went to the right at_ pose.');
        }
      }
    } else if (release) {
      const c = release.colour;
      if (sim.blockInTray(c)) e.text = `Let go of the ${c} block. It landed in the tray.`;
      else {
        e.kind = 'warn';
        e.text = `Let go of the ${c} block, but it landed outside the tray.`;
        e.why = 'The arm wasn\'t above the tray when the gripper opened. Go to above_tray (or in_tray) before open_gripper().';
      }
    } else if (name === 'move_to' && /^at_/.test(args[0]) && !before.held && before.q.gripper < GRIPPER_CONTACT + 0.5) {
      e.kind = 'warn';
      e.text = `Moved to ${args[0]} with the gripper closed.`;
      e.why = 'Wrong order: with the jaws closed, the gripper can\'t go around the block. Use open_gripper() first.';
    } else if (name === 'block_detected') {
      e.text = `Checked the ${args[0]} spot: ${result ? 'the block is there (True).' : 'no block (False).'}`;
    } else if (name === 'move_to' || name === 'home') {
      e.text = before.held ? `Moved, carrying the ${before.held} block.` : 'Moved.';
    } else if (name === 'say') e.text = 'Showed a message.';
    else e.text = 'Done.';
    e.snap = sim.saveState();
    entries.push(e);
  }

  // The end of the run: an error, a stop, or the challenge result.
  function finish({ error, line, result }) {
    if (error) entries.push({ kind: 'problem', line, cmd: 'Error', text: error, why: 'Python stopped at this line. Fix it, then run again.', snap: sim.saveState() });
    if (result) entries.push({ kind: result.pass ? 'pass' : 'problem', cmd: result.pass ? 'Result: PASS' : 'Result: NOT YET', text: result.text, why: '', snap: sim.saveState() });
    liveState = sim.saveState();
    render();
  }

  const firstProblem = () => entries.findIndex((e) => e.kind === 'problem' || e.kind === 'warn');
  const problems = () => entries.filter((e) => e.kind === 'problem');

  function show(i) {
    if (!entries[i]?.snap) return;
    viewing = i;
    sim.loadState(entries[i].snap);
    if (entries[i].line) editor.markLine(entries[i].line); else editor.clearMark();
    render();
    onReplay?.(true);
  }
  function backToLive() {
    if (liveState) sim.loadState(liveState);
    viewing = null;
    editor.clearMark();
    render();
    onReplay?.(false);
  }

  function render() {
    listEl.innerHTML = '';
    if (entries.length <= 1) {
      noteEl.textContent = 'Run your program, then come here to replay it one step at a time.';
      return;
    }
    const p = firstProblem();
    noteEl.textContent = viewing != null
      ? `Replaying step ${viewing} of ${entries.length - 1}. The arm and blocks show that moment.`
      : p > 0 ? `First problem: step ${p}${entries[p].line ? `, line ${entries[p].line}` : ''}. Click a step to replay it.` : 'No problems found. Click a step to replay it.';
    entries.forEach((e, i) => {
      const li = document.createElement('li');
      li.className = `ml-${e.kind}${i === viewing ? ' current' : ''}`;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ml-step';
      b.innerHTML = `<span class="ml-n">${i === 0 ? '▶' : i}</span><span class="ml-body"><span class="ml-cmd"></span><span class="ml-text"></span></span>`;
      b.querySelector('.ml-cmd').textContent = `${e.line ? `Line ${e.line}: ` : ''}${e.cmd}`;
      b.querySelector('.ml-text').textContent = e.text;
      b.addEventListener('click', () => show(i));
      li.appendChild(b);
      if (e.why) {
        const why = document.createElement('p');
        why.className = 'ml-why';
        why.textContent = `Why: ${e.why}`;
        li.appendChild(why);
      }
      listEl.appendChild(li);
    });
    if (viewing != null) {
      const row = document.createElement('li');
      row.className = 'ml-controls';
      const mk = (label, fn, dis) => { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn small'; x.textContent = label; x.disabled = !!dis; x.addEventListener('click', fn); return x; };
      row.append(
        mk('◀ Back a step', () => show(viewing - 1), viewing <= 0),
        mk('Next step ▶', () => show(viewing + 1), viewing >= entries.length - 1),
        mk('Show the end', backToLive),
      );
      listEl.prepend(row);
    }
    listEl.querySelector('.current')?.scrollIntoView({ block: 'nearest' });
  }

  return {
    begin, record, finish, show, backToLive, render,
    firstProblem, problems,
    get entries() { return entries; },
    load(saved) { entries = saved.entries; world = saved.world; liveState = saved.liveState; viewing = null; render(); },
    save() { return { entries, world, liveState }; },
    get replaying() { return viewing != null; },
  };
}
