// Guided tutorials: short notes, a small coding goal, then "Check my code".
// Checks read the student's code as text (comments removed) and give a hint for
// the first thing that's missing. They can't run the code, so they look for the
// ideas the step teaches; the student still tests it in the simulator.

// Remove # comments (but not a # inside a string).
export function stripComments(code) {
  return code
    .split("\n")
    .map((line) => {
      let inStr = null;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (inStr) {
          if (ch === "\\") i++;
          else if (ch === inStr) inStr = null;
        } else if (ch === '"' || ch === "'") inStr = ch;
        else if (ch === "#") return line.slice(0, i);
      }
      return line;
    })
    .join("\n");
}

// Each check: { test: (code) => boolean, ok: "what's right", hint: "what to try" }
export const has = (re) => (code) => re.test(code);
export const all = (...fns) => (code) => fns.every((f) => f(code));

// Does a line matching `inner` appear indented under a line matching `outer`?
export const nestedUnder = (outer, inner) => (code) => {
  const lines = code.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (!outer.test(lines[i])) continue;
    const indent = lines[i].match(/^\s*/)[0].length;
    for (let j = i + 1; j < lines.length; j++) {
      if (!lines[j].trim()) continue;
      const ind = lines[j].match(/^\s*/)[0].length;
      if (ind <= indent) break;
      if (inner.test(lines[j])) return true;
    }
  }
  return false;
};

// Is `name` given a value before the first `while True:`?
export const setBeforeLoop = (name) => (code) => {
  const loop = code.search(/^\s*while\s+True\s*:/m);
  const before = loop === -1 ? code : code.slice(0, loop);
  return new RegExp(`^${name}\\s*=`, "m").test(before);
};

export const IMPORT = { test: has(/^from\s+microbit\s+import\s+\*/m), ok: "You import the micro:bit library.", hint: "Keep the first line: from microbit import *" };
export const LOOP = { test: has(/^while\s+True\s*:/m), ok: "Your code runs in a forever loop.", hint: "Put your code inside a forever loop: while True: then indent the lines under it." };

export const PIXEL_PET = {
  id: "pixel-pet",
  title: "Guided: Virtual pet",
  skill: "Guided tutorial: variables, selection and loops",
  goal: "Build a pet that lives on the LEDs, step by step. It gets hungry, you feed it and play with it, and it shows how it feels.",
  externalCourse: {
    label: "Optional warm-up: Grok Learning Hour of Code, Virtual Pet. You don't need it for this tutorial",
    url: "https://groklearning.com/learn/hoc-virtual-pet/intro/0/",
  },
  towardsProject: "In your project: your virtual pet can grow into your project. Write a design brief for it in the Project tab, or use the same steps for your own idea.",
  starter: `# Virtual pet
from microbit import *

`,
  steps: [
    {
      title: "Meet your pet",
      notes: [
        { p: "A virtual pet is a tiny creature that lives on a screen and needs looking after. Yours will live on the micro:bit's 5 × 5 LEDs. You'll use button A to feed it and button B to play with it, and it will show how it feels." },
        { p: "You don't need a real micro:bit to start: the simulator in the editor works the same way. If you do have one, you can send your code to it at any time." },
        { p: "Each step has some notes, then a small goal. Write the code in the editor, run it in the simulator, then press Check my code. If something's missing, you'll get a hint. Your code is saved in this browser as you go." },
      ],
      goal: "Read the notes, then press Next step.",
      checks: [],
    },
    {
      title: "Choose and show your pet",
      notes: [
        { p: "Line 1 of every micro:bit program is from microbit import *. It loads the microbit library (the code that controls the LEDs and buttons). The * means \"bring in everything\". Never delete it." },
        { p: "The micro:bit has built-in pictures, and display.show() puts one on the LEDs:" },
        { code: "from microbit import *\n\ndisplay.show(Image.TORTOISE)" },
        { p: "Pets to choose from: Image.RABBIT, Image.COW, Image.DUCK, Image.TORTOISE, Image.BUTTERFLY, Image.GIRAFFE, Image.SNAKE. Try a few. Change the name, run it, and see what it looks like. Names are in CAPITALS." },
      ],
      goal: "Pick your pet and show it on the LEDs. Run it in the simulator.",
      checks: [
        IMPORT,
        { test: has(/display\.show\(\s*Image\.[A-Z_]+\s*\)/), ok: "You show a picture.", hint: "Use display.show(Image.SOMETHING), with the picture's name in capitals." },
      ],
    },
    {
      title: "Feed it with button A",
      notes: [
        { p: "Feeding makes your pet happy. An if statement runs code only when something is True. button_a.is_pressed() is True while A is held down." },
        { p: "Try this first: write if button_a.is_pressed(): with display.show(Image.HAPPY) indented under it, then run it and press A. Nothing happens! The program checks the button once, straight away, then finishes before you can press it." },
        { p: "The fix is a loop that never ends, so the micro:bit keeps checking. Add else: for the other choice, so your pet shows when you're not feeding it:" },
        { code: "while True:\n    if button_a.is_pressed():\n        display.show(Image.HAPPY)\n    else:\n        display.show(Image.TORTOISE)" },
        { p: "Watch the indents (4 spaces each). Everything inside the loop is indented once. The code inside the if and the else is indented twice. if and else line up, because they're two answers to the same question." },
      ],
      goal: "Your pet shows on the LEDs, and changes to a happy face while you hold A.",
      checks: [
        IMPORT,
        LOOP,
        { test: has(/if\s+button_a\.(is|was)_pressed\(\)\s*:/), ok: "You check button A.", hint: "Inside the loop, add if button_a.is_pressed(): (don't forget the colon)." },
        { test: nestedUnder(/if\s+button_a\.(is|was)_pressed\(\)\s*:/, /display\.(show|scroll)\(/), ok: "Something shows when A is pressed.", hint: "Under your if button_a line, indent display.show(Image.HAPPY)." },
        { test: nestedUnder(/^\s*else\s*:/, /display\.show\(\s*Image\.[A-Z_]+\s*\)/), ok: "Your pet shows the rest of the time (else).", hint: "Add else: lined up with your if, and indent display.show(...) with your pet under it." },
      ],
    },
    {
      title: "Play with button B",
      notes: [
        { p: "Now a third choice: playing. elif means \"else if\". It goes after the if and before the else, lined up with them. Python checks from the top and runs the first one that's True." },
        { code: "    if button_a.is_pressed():\n        display.show(Image.HAPPY)\n    elif button_b.is_pressed():\n        display.show(Image.SILLY)\n    else:\n        display.show(Image.TORTOISE)" },
        { p: "Faces for feelings: Image.HAPPY, Image.SAD, Image.SILLY, Image.CONFUSED, Image.ANGRY, Image.ASLEEP, Image.SURPRISED, Image.FABULOUS, Image.MEH, Image.HEART. Pick the ones that suit your pet." },
      ],
      goal: "Hold B and your pet shows a playful face that's different from feeding.",
      checks: [
        LOOP,
        { test: has(/elif\s+button_b\.(is|was)_pressed\(\)\s*:/), ok: "You check button B with elif.", hint: "Between your if and your else, add elif button_b.is_pressed():" },
        { test: nestedUnder(/elif\s+button_b\.(is|was)_pressed\(\)\s*:/, /display\.(show|scroll)\(/), ok: "Something shows when B is pressed.", hint: "Under your elif button_b line, indent a display.show(...) with a playful face." },
      ],
    },
    {
      title: "Feed and play at once",
      notes: [
        { p: "What if someone presses both buttons? and joins two tests: the whole thing is True only when both parts are True." },
        { code: "    if button_a.is_pressed() and button_b.is_pressed():\n        display.show(Image.CONFUSED)" },
        { p: "Make this the first test, then change the old if button_a line to elif. Why first? Python stops at the first True test. If button A were checked first, it would win and the confused face would never show." },
        { p: "In the simulator you can press A and B together (or press the A+B button)." },
      ],
      goal: "Four cases work: both buttons, only A, only B, and no buttons.",
      checks: [
        { test: has(/if\s+button_[ab]\.(is|was)_pressed\(\)\s+and\s+button_[ab]\.(is|was)_pressed\(\)\s*:/), ok: "You test both buttons with and.", hint: "Add if button_a.is_pressed() and button_b.is_pressed(): as your first test." },
        { test: (c) => { const both = c.search(/button_[ab]\.(is|was)_pressed\(\)\s+and\s+button_[ab]/); const a = c.search(/elif\s+button_a\.(is|was)_pressed\(\)\s*:/); return both !== -1 && a !== -1 && both < a; }, ok: "Both buttons are checked before A on its own.", hint: "Put the both-buttons test first, and change if button_a.is_pressed(): to elif button_a.is_pressed():" },
        { test: has(/^\s*else\s*:/m), ok: "Your pet still shows when no button is pressed.", hint: "Keep the else: that shows your pet at the end." },
      ],
    },
    {
      title: "Remember how hungry it is",
      notes: [
        { p: "Now let's make your pet need you. A variable is a named box that remembers a value. Make one called hunger before the loop, starting at 0 (not hungry):" },
        { code: "hunger = 0\n\nwhile True:" },
        { p: "Feeding should empty the tummy-meter, so inside your button A code (under elif button_a...), set hunger back to 0." },
      ],
      goal: "Create hunger = 0 before the loop, and set it back to 0 when you feed your pet.",
      checks: [
        { test: setBeforeLoop("hunger"), ok: "hunger is set up before the loop.", hint: "Before while True:, add the line hunger = 0 (no indent)." },
        { test: nestedUnder(/(el)?if\s+button_a\.(is|was)_pressed\(\)\s*:/, /hunger\s*=\s*0\b/), ok: "Feeding resets hunger.", hint: "Under elif button_a.is_pressed():, add hunger = 0 (indented to match the line above it)." },
      ],
    },
    {
      title: "Time passes",
      notes: [
        { p: "Real pets get hungry over time. running_time() tells you how many milliseconds since the micro:bit started (1000 ms = 1 second). Remember when the last tick happened, and every 5 seconds add 1 to hunger:" },
        { code: "last_tick = running_time()\n\nwhile True:\n    if running_time() - last_tick > 5000:\n        hunger = hunger + 1\n        last_tick = running_time()" },
        { p: "Put this at the top of the loop, before your button tests. Why not just sleep(5000)? While the micro:bit sleeps it can't notice the buttons. Checking the time keeps your pet responsive." },
      ],
      goal: "Every few seconds, hunger goes up by 1, and the buttons still work.",
      checks: [
        { test: has(/running_time\(\)/), ok: "You use running_time().", hint: "Use running_time() to see how long has passed." },
        { test: has(/hunger\s*(\+=\s*1\b|=\s*hunger\s*\+\s*1\b)/), ok: "hunger goes up by 1.", hint: "Add 1 to hunger with hunger = hunger + 1." },
      ],
    },
    {
      title: "Show its mood",
      notes: [
        { p: "When no button is pressed, your pet should show how it feels. Replace the else at the end with more elif tests on hunger:" },
        { code: "    elif hunger < 3:\n        display.show(Image.TORTOISE)\n    elif hunger < 6:\n        display.show(Image.SAD)\n    else:\n        display.show(Image.ANGRY)" },
        { p: "Test it: wait and watch the mood change, then feed it with A. Think: why does hunger < 3 have to come before hunger < 6?" },
      ],
      goal: "Your pet shows at least three moods, depending on hunger, and the buttons still work.",
      checks: [
        { test: (c) => (c.match(/(el)?if\s+hunger\s*[<>]=?\s*\d+\s*:/g) ?? []).length >= 2, ok: "You test hunger at least twice.", hint: "Add elif hunger < 3: and elif hunger < 6: (or your own numbers) after the button tests." },
        { test: nestedUnder(/^\s*else\s*:/, /display\.show\(/), ok: "You have an else for the hungriest mood.", hint: "Finish with else: and an unhappy face for a very hungry pet." },
        { test: has(/button_a\.(is|was)_pressed\(\)/), ok: "Feeding still works.", hint: "Keep your button A and B tests above the hunger tests." },
      ],
    },
    {
      title: "Make it yours",
      notes: [
        { p: "Your pet works. Now make it yours. Ideas:" },
        { p: "• Add a happiness variable that goes up when you play and down over time.\n• Make a sound with music.play(music.BA_DING) (add import music at the top).\n• Shake to wake it up: accelerometer.was_gesture(\"shake\").\n• Let it fall asleep (Image.ASLEEP) if it's ignored for too long." },
        { p: "This is how a project starts. In the Project tab, write a design brief for your pet: who it's for, and what it must do." },
      ],
      goal: "Add at least one new feature of your own, then test it.",
      checks: [
        { test: (c) => (c.match(/^\s*[a-z_][a-z0-9_]*\s*=/gim) ?? []).map((l) => l.split("=")[0].trim()).filter((n) => !["hunger", "last_tick"].includes(n)).length > 0 || /music\.|accelerometer\.|pin\d|radio\./.test(c), ok: "You added something new.", hint: "Add a new variable (like happiness), a sound, or a shake reaction." },
      ],
    },
  ],
};

// Run a step's checks. Returns [{ pass, text }], with hints for failures.
// In blocks mode the code is MakeCode's JavaScript copy of the blocks, and only
// checks with a \`ts\` test (and \`tsOk\` / \`tsHint\` wording) are used.
export function checkStep(step, rawCode, mode = "python") {
  const blocks = mode === "blocks";
  const code = blocks ? String(rawCode).replace(/\/\/.*$/gm, "") : stripComments(rawCode);
  const list = blocks ? step.checks.filter((c) => c.ts) : step.checks;
  return list.map((c) => {
    let pass = false;
    try {
      const t = blocks ? c.ts : c.test;
      pass = t instanceof RegExp ? t.test(code) : !!t(code, String(rawCode));
    } catch {
      pass = false;
    }
    const ok = blocks ? (c.tsOk ?? c.ok) : c.ok;
    const hint = blocks ? (c.tsHint ?? c.hint) : c.hint;
    return { pass, text: pass ? ok : hint };
  });
}

// Does a step have any checks for this mode?
export const hasChecks = (step, mode = "python") =>
  (mode === "blocks" ? step.checks.filter((c) => c.ts) : step.checks).length > 0;
