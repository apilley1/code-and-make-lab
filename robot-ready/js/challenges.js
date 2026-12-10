// Robot Ready: challenges, starter code and pass checks.
import { BLOCK, TRAY } from './config.js';

export const EXAMPLE_PROGRAM = `home()
open_gripper()
move_to("above_red")
move_to("at_red")
close_gripper()
move_to("above_tray")
open_gripper()
home()
`;

export const CHALLENGES = {
  free: {
    title: 'Free play',
    text: 'Try anything you like. Move the joints with the sliders, save poses, then write a program and press Run. Every run starts from the same starting scene.',
    starter: `# Free play: this is the example first program.
${EXAMPLE_PROGRAM}`,
  },
  c1: {
    title: 'Challenge 1: Pick and place',
    text: 'Pick up the red block (R) and put it in the tray. The starter code is not finished: add the missing commands.',
    starter: `# Challenge 1: Pick and place
# Goal: the red block ends up in the tray.
home()
open_gripper()
move_to("above_red")
move_to("at_red")
# What does the gripper need to do now?

# Where should the arm take the block?

# How does the block get out of the gripper?

home()
`,
  },
  c2: {
    title: 'Challenge 2: Stack three',
    text: 'Stack all three blocks (R, B and Y) on the tray spot, one on top of another. Your program must use a loop (for or while).',
    starter: `# Challenge 2: Stack three
# Goal: all three blocks stacked in the tray. Use a loop!
colours = ["red", "blue", "yellow"]
home()
for colour in colours:
    say("Next block: " + colour)
    # Hint: move_to("above_" + colour) goes above that colour's spot
    # Finish the loop so each block is picked up and dropped on the tray

home()
`,
  },
  c3: {
    title: 'Challenge 3: Only if it is there',
    text: 'Each run, the red block may or may not be on the red spot. Use block_detected("red") so the robot moves the red block to the tray only when it is there. Run it until you have passed both cases.',
    starter: `# Challenge 3: Only if it is there
home()
if block_detected("red"):
    say("I can see the red block")
    # Pick it up and put it in the tray

else:
    say("No red block today")
home()
`,
  },
};

function codeWithoutComments(code) { return code.split('\n').map(l => l.replace(/#.*$/, '')).join('\n'); }
export function usesLoop(code) { return /^\s*(for|while)\b/m.test(codeWithoutComments(code)); }
export function usesIf(code) { return /^\s*if\b/m.test(codeWithoutComments(code)); }

// Each check returns { pass: bool, text: string }
export function checkChallenge(id, sim, ctx) {
  const st = sim.blockState();
  const where = (c) => st[c].held ? 'is still in the gripper' : st[c].inTray ? 'is in the tray' : st[c].atSpot ? 'is still on its spot' : st[c].visible ? 'is on the bench' : 'is not there';
  if (id === 'c1') {
    if (st.red.inTray) return { pass: true, text: 'The red block is in the tray. Well done!' };
    return { pass: false, text: `The red block ${where('red')}. It needs to end up in the tray.` };
  }
  if (id === 'c2') {
    const cols = ['red', 'blue', 'yellow'];
    const inTray = cols.filter(c => st[c].inTray);
    const sorted = cols.map(c => ({ c, ...st[c] })).sort((a, b) => a.z - b.z);
    const levelsOk = sorted.every((b, i) => Math.abs(b.z - (TRAY.floor + BLOCK / 2 + i * BLOCK)) < 0.004);
    const aligned = sorted.every((b, i) => i === 0 || Math.hypot(b.x - sorted[0].x, b.y - sorted[0].y) < 0.012);
    const stacked = inTray.length === 3 && levelsOk && aligned;
    if (stacked && !usesLoop(ctx.code)) return { pass: false, part: true, text: 'The blocks are stacked, but this challenge asks you to use a loop (for or while). Try again with a loop.' };
    if (stacked) return { pass: true, text: 'All three blocks are stacked in the tray, and you used a loop. Excellent!' };
    if (inTray.length < 3) return { pass: false, text: `${inTray.length} of 3 blocks are in the tray. ` + cols.filter(c => !st[c].inTray).map(c => `The ${c} block ${where(c)}.`).join(' ') };
    return { pass: false, text: 'All three blocks are in the tray, but they are not in one neat stack. Drop each block from the same pose.' };
  }
  if (id === 'c3') {
    const present = ctx.redPresent;
    const asked = ctx.calls.block_detected_red > 0;
    if (!asked) return { pass: false, caseName: present ? 'with' : 'without', text: 'Your program must use block_detected("red") to check the red spot.' };
    if (present) {
      if (st.red.inTray) return { pass: true, caseName: 'with', text: 'Case "red block there": your program found it and put it in the tray.' };
      return { pass: false, caseName: 'with', text: `Case "red block there": the red block ${where('red')}. It should be in the tray.` };
    }
    const trayEmpty = !['blue', 'yellow'].some(c => st[c].inTray);
    if (!trayEmpty) return { pass: false, caseName: 'without', text: 'Case "no red block": another block ended up in the tray. Only the red block should be moved.' };
    if (ctx.calls.close_gripper_empty > 0 && ctx.calls.moved_to_red > 0)
      return { pass: false, caseName: 'without', text: 'Case "no red block": the arm still tried to pick up a block that was not there. Use if/else so it only does that when the block is there.' };
    return { pass: true, caseName: 'without', text: 'Case "no red block": your program checked and did not try to pick up a missing block.' };
  }
  return null;
}
