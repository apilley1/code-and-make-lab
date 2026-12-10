// Step-by-step tutorials for the skills tasks, and extra guided micro:bit projects.
// Each step: notes, a goal, hints shown one at a time, optional blocks notes, and
// checks for "Check my code". A check's `test` reads Python; its optional `ts`
// reads MakeCode's JavaScript copy of the blocks (blocks mode). Original wording.
import { has, nestedUnder, setBeforeLoop, IMPORT, LOOP } from "./guided.js";

// Checks that read comments get the code with comments left in.
const hasRaw = (re) => (code, raw) => re.test(raw);

const SHOW = /display\.(show|scroll)\(/;
const btn = (b) => new RegExp(`(el)?if\\s+button_${b}\\.(is|was)_pressed\\(\\)\\s*:`);
const tsBtn = (b) => new RegExp(`input\\.onButtonPressed\\(Button\\.${b}\\b`);
const tsLoop = { ts: /basic\.forever\(/, tsOk: "You use a forever block.", tsHint: "Drag a forever block from the Basic drawer." };

// ---------------- Task 1: Name badge (IPO) ----------------
export const STEPS_NAME_BADGE = [
  {
    title: "Input, process, output",
    notes: [
      { p: "Every digital system does three things. An INPUT is information going in (a button press). The PROCESS is what the program decides to do with it. The OUTPUT is what comes out (letters scrolling on the LEDs)." },
      { p: "Your badge: pressing A (input) makes the program choose your name (process), which scrolls on the LEDs (output)." },
    ],
    goal: "Fill in the three comment lines at the top of the starter code: INPUT, PROCESS and OUTPUT.",
    hints: ["The input is something the user does with the micro:bit.", "The output is something you can see or hear.", "Example: # INPUT: button A is pressed"],
    checks: [
      { test: hasRaw(/#[ \t]*INPUT[ \t]*:[ \t]*\S[^\n]{2,}/i), ok: "You described the input.", hint: "After # INPUT: write what goes in, for example: button A is pressed." },
      { test: hasRaw(/#[ \t]*PROCESS[ \t]*:[ \t]*\S[^\n]{2,}/i), ok: "You described the process.", hint: "After # PROCESS: write what the program decides to do." },
      { test: hasRaw(/#[ \t]*OUTPUT[ \t]*:[ \t]*\S[^\n]{2,}/i), ok: "You described the output.", hint: "After # OUTPUT: write what you'll see on the LEDs." },
    ],
    blocks: "In blocks, add your IPO as comments: right-click a block and choose Add Comment.",
  },
  {
    title: "Scroll your name on A",
    notes: [
      { p: "Change \"Your name\" to your own name (keep the quote marks: text in quotes is called a string). Run it in the simulator and press A." },
      { p: "was_pressed() is True once for each press, so your name scrolls once each time you press, not over and over." },
    ],
    goal: "Pressing A scrolls your own name.",
    hints: ["Only change the words inside the quote marks.", "If nothing happens, check the line is still indented under the if."],
    checks: [
      IMPORT, LOOP,
      { test: nestedUnder(btn("a"), /display\.scroll\(\s*["'](?!Your name)[^"']{2,}["']/), ok: "Your name scrolls when A is pressed.", hint: "Under if button_a.was_pressed():, put your name inside display.scroll(\"...\").",
        ts: /onButtonPressed\(Button\.A[\s\S]*?basic\.showString\(\s*"(?!Your name)[^"]{2,}"/, tsOk: "Your name scrolls when A is pressed.", tsHint: "Use on button A pressed (Input) with show string (Basic), and type your name." },
    ],
    blocks: "Blocks: Input > on button A pressed, then Basic > show string inside it.",
  },
  {
    title: "A picture on B",
    notes: [
      { p: "Add a second test for button B, lined up with the first if. Under it, show a built-in picture:" },
      { code: "    if button_b.was_pressed():\n        display.show(Image.HEART)" },
      { p: "Pick a picture that suits you, for example Image.DIAMOND, Image.MUSIC_QUAVER, Image.GHOST or Image.SWORD. Type Image. in the editor to see the whole list." },
    ],
    goal: "Pressing B shows a picture.",
    hints: ["Your new if must line up with the if for button A.", "The display line is indented one more step than the if."],
    checks: [
      { test: has(btn("b")), ok: "You check button B.", hint: "Add if button_b.was_pressed(): lined up with the button A test.", ts: tsBtn("B"), tsOk: "You use on button B pressed.", tsHint: "Add another on button A pressed block and change A to B." },
      { test: nestedUnder(btn("b"), /display\.show\(\s*Image\.[A-Z_]+/), ok: "A picture shows on B.", hint: "Under the button B test, indent display.show(Image.HEART) (or another picture).", ts: /onButtonPressed\(Button\.B[\s\S]*?basic\.show(Icon|Leds)\(/, tsOk: "A picture shows on B.", tsHint: "Put show icon (Basic) inside on button B pressed." },
    ],
    blocks: "Blocks: duplicate on button A pressed, change it to B, and use show icon.",
  },
  {
    title: "Test it, then label it",
    notes: [
      { p: "Testing means checking each thing it should do, one at a time. Press A. Press B. Press A twice. Then, if you have one, send it to a real micro:bit and wear it!" },
      { p: "Look back at your comments. Do they still match the finished program? Update them if your input or output changed." },
    ],
    goal: "Tick the checkpoints below when you've tested each one.",
    hints: ["Send to micro:bit is at the bottom left of the editor.", "Help > Connecting your micro:bit has fixes if it won't send."],
    checks: [],
  },
];

// ---------------- Task 2: Animation (algorithms and sequence) ----------------
export const STEPS_ANIMATION = [
  {
    title: "Write the algorithm first",
    notes: [
      { p: "An algorithm is a list of steps in order, written so that someone (or something) can follow it exactly. Before you code, plan your animation in plain English in the comments." },
      { p: "Example for a beating heart: 1. Show a big heart. 2. Wait half a second. 3. Show a small heart. 4. Wait half a second." },
      { p: "Choose your own animation: a blinking eye, a bouncing dot, a growing square, a spinning arrow…" },
    ],
    goal: "Write at least four numbered steps after # 1. to # 4. in the comments.",
    hints: ["Each frame needs a show step and a wait step.", "Keep steps short: one action per step."],
    checks: [
      { test: (c, raw) => [1, 2, 3, 4].every((n) => new RegExp(`#[ \\t]*${n}\\.[ \\t]*\\S[^\\n]{2,}`).test(raw)), ok: "Your algorithm has four steps.", hint: "Write something after each of # 1. # 2. # 3. # 4." },
    ],
  },
  {
    title: "Code it in order (sequence)",
    notes: [
      { p: "Now turn each step into a line of code, in the same order. A computer runs code from top to bottom: that's called sequence." },
      { p: "sleep(500) waits for 500 milliseconds (half a second). Without waits, the frames change too fast to see." },
      { p: "To draw your own frame, use a picture made of five rows of numbers (0 = off, 9 = brightest):" },
      { code: "frame1 = Image(\"00000:\"\n               \"00900:\"\n               \"09990:\"\n               \"00900:\"\n               \"00000\")\ndisplay.show(frame1)" },
    ],
    goal: "Your animation has at least four frames, each followed by a sleep().",
    hints: ["Count your display.show() lines: you need four.", "Put sleep(…) after every show."],
    checks: [
      IMPORT,
      { test: (c) => (c.match(/display\.show\(/g) ?? []).length >= 4, ok: "You show at least four frames.", hint: "Add more display.show(…) lines until you have four frames.", ts: (c) => (c.match(/basic\.show(Icon|Leds|String|Number)\(/g) ?? []).length >= 4, tsOk: "You show at least four frames.", tsHint: "Use four show icon or show leds blocks." },
      { test: (c) => (c.match(/sleep\(\s*\d+\s*\)/g) ?? []).length >= 3, ok: "You wait between frames.", hint: "Put sleep(500) after each frame so you can see it.", ts: (c) => (c.match(/basic\.pause\(/g) ?? []).length >= 3, tsOk: "You pause between frames.", tsHint: "Put a pause (ms) block between frames." },
    ],
    blocks: "Blocks: use show leds (Basic) to draw frames, with pause (ms) between them.",
  },
  {
    title: "Make it repeat",
    notes: [
      { p: "Right now it plays once. Put the frames inside while True: so it loops for ever. Every line inside the loop is indented 4 spaces." },
      { p: "Tip: select the lines and press Tab to indent them all at once." },
    ],
    goal: "Your animation plays over and over.",
    hints: ["while True: goes above the first frame.", "All the frame and sleep lines go underneath, indented."],
    checks: [
      LOOP,
      { test: nestedUnder(/^while\s+True\s*:/, /display\.show\(/), ok: "The frames are inside the loop.", hint: "Indent your display.show and sleep lines under while True:.", ...tsLoop },
    ],
    blocks: "Blocks: drag the frames out of on start and into a forever block.",
  },
  {
    title: "Change the timing",
    notes: [
      { p: "Experiment: change one sleep() to 100, then to 2000. What happens? Write what you notice in a comment, for example: # A smaller sleep makes it faster because…" },
    ],
    goal: "Add a comment that explains what sleep() does to your animation.",
    hints: ["Mention speed or how long each frame stays on."],
    checks: [
      { test: hasRaw(/#.*(sleep|faster|slower|speed|millisecond|second)/i), ok: "You explained the timing.", hint: "Add a comment that mentions sleep, speed, or seconds." },
    ],
  },
];

// ---------------- Task 3: Mood meter (selection) ----------------
export const STEPS_MOOD = [
  {
    title: "Read the starter code",
    notes: [
      { p: "Selection means the program chooses what to do. if checks a condition. elif (else if) checks another one only when the first was False. else runs when nothing above was True." },
      { p: "Run the starter code. Press A, then B, then nothing. Predict: what happens if you press A and B together? Try it (the A+B button in the simulator)." },
    ],
    goal: "Run it, and write your prediction for A+B as a comment.",
    hints: ["Python checks from the top and stops at the first True test."],
    checks: [{ test: hasRaw(/#.*predict/i), ok: "You wrote a prediction.", hint: "Add a comment like: # Prediction: pressing A and B together will…" }],
  },
  {
    title: "Add a test for both buttons",
    notes: [
      { p: "and joins two conditions: both must be True. Add a test at the TOP of the if chain:" },
      { code: "    if button_a.is_pressed() and button_b.is_pressed():\n        display.show(Image.SURPRISED)" },
      { p: "Then change the old if button_a line into elif. There can only be one if at the start of a chain." },
    ],
    goal: "Both buttons together show a third face.",
    hints: ["Your new test must come before the button A test.", "Change if button_a… to elif button_a…"],
    checks: [
      { test: has(/if\s+button_[ab]\.is_pressed\(\)\s+and\s+button_[ab]\.is_pressed\(\)\s*:/), ok: "You test both buttons with and.", hint: "Add if button_a.is_pressed() and button_b.is_pressed(): at the top of the chain.", ts: /onButtonPressed\(Button\.AB\b|Button\.A\)\s*&&\s*input\.buttonIsPressed\(Button\.B/, tsOk: "You handle both buttons.", tsHint: "Use on button A+B pressed (Input)." },
      { test: (c) => { const both = c.search(/button_[ab]\.is_pressed\(\)\s+and/); const a = c.search(/elif\s+button_a\.is_pressed\(\)/); return both !== -1 && a !== -1 && both < a; }, ok: "The order is right.", hint: "The both-buttons test goes first, then elif for A on its own." },
    ],
    blocks: "Blocks: Input > on button A+B pressed, with show icon inside.",
  },
  {
    title: "Explain the order",
    notes: [{ p: "Swap your tests so button A comes first and try A+B again. What happens? Put them back, then explain in a comment why the both-buttons test must be first." }],
    goal: "A comment explains why the order of the tests matters.",
    hints: ["Think about which test Python checks first, and what it does when a test is True."],
    checks: [{ test: hasRaw(/#.*(first|order|stops|before)/i), ok: "You explained the order.", hint: "Write a comment using the word first or order." }],
  },
];

// ---------------- Task 4: Step counter (iteration and variables) ----------------
export const STEPS_COUNTER = [
  {
    title: "A variable that counts",
    notes: [
      { p: "A variable is a named box that stores a value. steps = 0 makes a box called steps with 0 in it. steps = steps + 1 takes what's in the box, adds 1, and puts it back." },
      { p: "The loop (while True:) is iteration: it runs again and again, checking for a shake each time." },
    ],
    goal: "Run the starter code and shake the simulator (use the shake button under the micro:bit). Nothing shows yet: that's next.",
    hints: ["The shake button is in the simulator's panel under the micro:bit picture."],
    checks: [
      { test: setBeforeLoop("steps"), ok: "steps starts at 0 before the loop.", hint: "Keep steps = 0 above while True:.", ts: /let\s+\w+\s*=\s*0/, tsOk: "You made a variable.", tsHint: "Variables > Make a Variable, then set it to 0 in on start." },
      { test: has(/steps\s*(\+=\s*1|=\s*steps\s*\+\s*1)/), ok: "Shaking adds 1.", hint: "Keep steps = steps + 1 under the shake test.", ts: /\w+\s*\+=\s*1/, tsOk: "Shaking adds 1.", tsHint: "Use on shake (Input) with change … by 1 (Variables)." },
    ],
    blocks: "Blocks: Input > on shake, then Variables > change steps by 1.",
  },
  {
    title: "Show the count on A",
    notes: [{ p: "Add a test for button A that scrolls the number in steps. Don't put the number in quotes: you want the value of the variable, not the word." }, { code: "    if button_a.was_pressed():\n        display.scroll(steps)" }],
    goal: "Shake a few times, press A, and see the count.",
    hints: ["display.scroll(steps), not display.scroll(\"steps\")."],
    checks: [{ test: nestedUnder(btn("a"), /display\.(scroll|show)\(\s*steps\s*\)/), ok: "Button A shows the count.", hint: "Under if button_a.was_pressed():, add display.scroll(steps).", ts: /onButtonPressed\(Button\.A[\s\S]*?basic\.showNumber\(\s*\w+\s*\)/, tsOk: "Button A shows the count.", tsHint: "on button A pressed with show number and your variable." }],
  },
  {
    title: "Reset on B",
    notes: [{ p: "Button B should set steps back to 0. Then show 0, so the user knows it worked." }],
    goal: "Press B, then A: the count shows 0.",
    hints: ["Under the button B test: steps = 0"],
    checks: [{ test: nestedUnder(btn("b"), /steps\s*=\s*0\b/), ok: "Button B resets the count.", hint: "Add if button_b.was_pressed(): and indent steps = 0 under it.", ts: /onButtonPressed\(Button\.B[\s\S]*?\w+\s*=\s*0/, tsOk: "Button B resets the count.", tsHint: "on button B pressed with set … to 0." }],
  },
  {
    title: "Explain the loop",
    notes: [{ p: "In a comment next to while True:, explain why the loop must run for ever. What would happen to the step counter without it?" }],
    goal: "Add your explanation as a comment.",
    hints: ["Without the loop, how many times would the program check for a shake?"],
    checks: [{ test: hasRaw(/#.*(forever|for ever|repeat|again|loop|once)/i), ok: "You explained the loop.", hint: "Write a comment that mentions the loop or repeating." }],
  },
];

// ---------------- Task 5: Review code you didn't write ----------------
export const STEPS_REVIEW = [
  {
    title: "Predict first",
    notes: [{ p: "Good testers read code before they run it. Read every line of the dice program. Under # My prediction, write what you think it will do when you shake it. Don't run it yet!" }],
    goal: "Write your prediction in a comment.",
    hints: ["Look at what roll can be, and what gets shown."],
    checks: [{ test: hasRaw(/#[ \t]*My prediction.*\n#[ \t]*\S[^\n]{2,}|#[ \t]*My prediction[^\n]*:[ \t]*\S[^\n]{2,}/i), ok: "You wrote a prediction.", hint: "On the line under # My prediction (before running):, write # and your prediction." }],
  },
  {
    title: "Bug 1: the error message",
    notes: [{ p: "Now run it. The editor underlines a problem. Read the error message and the line number. Error messages are clues, not failures." }, { p: "Fix it, and add a comment saying what was wrong, for example: # Bug 1: …" }],
    goal: "Fix the first bug and explain it.",
    hints: ["Look at the end of the if line.", "Every if line ends with a colon."],
    checks: [{ test: has(/if\s+accelerometer\.was_gesture\(\s*["']shake["']\s*\)\s*:/), ok: "Bug 1 is fixed.", hint: "The if line needs something at the end." }, { test: hasRaw(/#[ \t]*Bug 1[ \t]*:?[ \t]*\S[^\n]{2,}/i), ok: "You explained bug 1.", hint: "Add a comment: # Bug 1: …" }],
  },
  {
    title: "Bug 2: a name that doesn't exist",
    notes: [{ p: "Run it again and shake. A new error appears. Variable names must be spelt exactly the same every time." }],
    goal: "Fix the second bug and explain it.",
    hints: ["Compare the name on the roll = line with the name in display.show()."],
    checks: [{ test: has(/display\.show\(\s*roll\s*\)/), ok: "Bug 2 is fixed.", hint: "Check the spelling inside display.show(…)." }, { test: hasRaw(/#[ \t]*Bug 2[ \t]*:?[ \t]*\S[^\n]{2,}/i), ok: "You explained bug 2.", hint: "Add a comment: # Bug 2: …" }],
  },
  {
    title: "Bug 3: no error, still wrong",
    notes: [{ p: "Some bugs don't make an error: the program runs but does the wrong thing. Shake it 20 times and watch the numbers. Does a real dice ever show that?" }],
    goal: "Fix the third bug and explain it. The dice should only show 1 to 6.",
    hints: ["randint(a, b) can give any whole number from a to b, including both.", "What's the smallest number on a dice?"],
    checks: [{ test: has(/random\.randint\(\s*1\s*,\s*6\s*\)/), ok: "Bug 3 is fixed: 1 to 6.", hint: "Look closely at the two numbers in random.randint(…)." }, { test: hasRaw(/#[ \t]*Bug 3[ \t]*:?[ \t]*\S[^\n]{2,}/i), ok: "You explained bug 3.", hint: "Add a comment: # Bug 3: …" }],
  },
];

// ---------------- New guided project: Night light ----------------
export const NIGHT_LIGHT = {
  id: "guided-night-light",
  group: "guided",
  title: "Guided: Night light (light sensor)",
  skill: "Guided project: sensors, selection and testing",
  goal: "Make a light that switches itself on when the room gets dark, then tune it so it works in your room.",
  towardsProject: "In your project: a sensor plus if/else is the heart of many good projects (a plant monitor, a bike light, a fridge alarm).",
  starter: "# Night light\nfrom microbit import *\n\n",
  steps: [
    {
      title: "Measure the light",
      notes: [
        { p: "The micro:bit's LEDs can also sense light. display.read_light_level() gives a number from 0 (dark) to 255 (very bright). Let's see the number first:" },
        { code: "while True:\n    display.scroll(display.read_light_level())\n    sleep(500)" },
        { p: "In the simulator, a light slider appears beside the micro:bit. Move it and watch the number change." },
      ],
      goal: "Scroll the light level over and over.",
      hints: ["Put the scroll inside while True:.", "In blocks: Basic > show number with Input > light level."],
      checks: [IMPORT, LOOP, { test: nestedUnder(/^while\s+True\s*:/, /display\.read_light_level\(\)/), ok: "You read the light level in the loop.", hint: "Inside the loop, use display.read_light_level().", ts: /input\.lightLevel\(\)/, tsOk: "You read the light level.", tsHint: "Use light level from the Input drawer." }],
      blocks: "Blocks: forever, with show number (Basic) and light level (Input) inside.",
    },
    {
      title: "Decide: dark or light?",
      notes: [
        { p: "A threshold is the number where the decision flips. Start with 50: below 50 counts as dark." },
        { code: "    if display.read_light_level() < 50:\n        display.show(Image(\"99999:\" * 5))\n    else:\n        display.clear()" },
        { p: "Replace your scroll line with this. Image(\"99999:\" * 5) turns every LED fully on." },
      ],
      goal: "The LEDs turn on in the dark and off in the light.",
      hints: ["< means less than.", "else: lines up with if."],
      checks: [
        { test: has(/if\s+display\.read_light_level\(\)\s*<\s*(\d+|threshold)\s*:/), ok: "You compare the light level to a threshold.", hint: "Add if display.read_light_level() < 50:", ts: /if\s*\(\s*input\.lightLevel\(\)\s*<\s*(\d+|threshold)/, tsOk: "You compare light level to a threshold.", tsHint: "Use if (Logic) with light level < 50." },
        { test: nestedUnder(/^\s*else\s*:/, /display\.clear\(\)/), ok: "The light turns off when it's bright.", hint: "Under else:, add display.clear().", ts: /basic\.clearScreen\(\)/, tsOk: "The light turns off when it's bright.", tsHint: "Put clear screen (Basic) in the else part." },
      ],
      blocks: "Blocks: Logic > if then else, with a comparison: light level < 50.",
    },
    {
      title: "Use a variable for the threshold",
      notes: [
        { p: "Good programs name their important numbers. Make a variable before the loop, then use it in the test. Now there's only one place to change it." },
        { code: "threshold = 50\n\nwhile True:\n    if display.read_light_level() < threshold:" },
      ],
      goal: "Your test uses a threshold variable.",
      hints: ["Set threshold = 50 above while True:."],
      checks: [
        { test: setBeforeLoop("threshold"), ok: "threshold is set before the loop.", hint: "Add threshold = 50 before while True:.", ts: /let\s+threshold\s*=/, tsOk: "You made a threshold variable.", tsHint: "Make a variable called threshold and set it to 50 in on start." },
        { test: has(/read_light_level\(\)\s*<\s*threshold/), ok: "Your test uses the variable.", hint: "Change 50 in your if to threshold.", ts: /lightLevel\(\)\s*<\s*threshold/, tsOk: "Your test uses the variable.", tsHint: "Drag the threshold variable into the comparison." },
      ],
    },
    {
      title: "Test and tune",
      notes: [
        { p: "Testing with real data: on a real micro:bit, scroll the light level in your classroom, then cover it with your hand. Choose a threshold between the two numbers." },
        { p: "Record your tests in a comment like this:" },
        { code: "# Test: room lights on  -> level 120 -> LEDs off (correct)\n# Test: hand over it    -> level 10  -> LEDs on  (correct)" },
      ],
      goal: "Add at least two test results as comments.",
      hints: ["Write what you did, the number, what happened, and whether it was right."],
      checks: [{ test: (c, raw) => (String(raw).match(/#\s*Test/gi) ?? []).length >= 2, ok: "You recorded two tests.", hint: "Add two comments that start with # Test:" }],
    },
    {
      title: "Make it better",
      notes: [{ p: "Ideas: dim the LEDs as it gets lighter (set_pixel with brightness 0 to 9). Show a moon picture in the dark. Use button A to raise the threshold and B to lower it, so the user can set it." }],
      goal: "Add one improvement of your own and test it.",
      hints: ["A button that changes threshold is a good first improvement."],
      checks: [{ test: has(/threshold\s*(\+|-)?=\s*threshold\s*[+-]|threshold\s*[+-]=|set_pixel|Image\.[A-Z_]+/), ok: "You added an improvement.", hint: "Try changing threshold with a button, or show a picture in the dark." }],
    },
  ],
};

// wait = random.randint(1000, 4000) then sleep(wait) is fine too.
function randomWaitVar(code) {
  const m = code.match(/(\w+)\s*=\s*random\.randint\(/);
  return !!m && new RegExp(`sleep\\(\\s*${m[1]}\\s*\\)`).test(code);
}

// ---------------- New guided project: Reaction game ----------------
export const REACTION_GAME = {
  id: "guided-reaction-game",
  group: "guided",
  title: "Guided: Reaction game (timing and random)",
  skill: "Guided project: random numbers, timing and variables",
  goal: "Make a game: wait for a random time, then a picture appears. Press A as fast as you can. Your reaction time shows in milliseconds.",
  towardsProject: "In your project: games need random events, timers and scores. These same ideas work in many project ideas.",
  starter: "# Reaction game\nfrom microbit import *\nimport random\n\n",
  steps: [
    {
      title: "Wait a random time",
      notes: [
        { p: "If the picture came after the same wait every time, players could guess. random.randint(1000, 4000) picks a whole number of milliseconds between 1 and 4 seconds." },
        { code: "display.show(Image.ASLEEP)\nsleep(random.randint(1000, 4000))\ndisplay.show(Image.TARGET)" },
      ],
      goal: "After a random wait, a target appears.",
      hints: ["Keep import random at the top."],
      checks: [
        { test: has(/^import\s+random/m), ok: "You import random.", hint: "Add import random under the first line." },
        { test: (c) => /sleep\(\s*random\.randint\(/.test(c) || randomWaitVar(c), ok: "The wait is random.", hint: "Use sleep(random.randint(1000, 4000)).", ts: /basic\.pause\(\s*randint\(/, tsOk: "The wait is random.", tsHint: "Put pick random (Math) inside pause (ms)." },
      ],
      blocks: "Blocks: pause (ms) with Math > pick random 1000 to 4000 inside.",
    },
    {
      title: "Start the clock",
      notes: [
        { p: "running_time() is the number of milliseconds since the micro:bit started. Save it in a variable the moment the target appears:" },
        { code: "display.show(Image.TARGET)\nstart = running_time()" },
      ],
      goal: "Save the time when the target appears.",
      hints: ["The start = line goes straight after showing the target."],
      checks: [{ test: has(/start\s*=\s*running_time\(\)/), ok: "You save the start time.", hint: "Add start = running_time() after showing the target.", ts: /=\s*input\.runningTime\(\)/, tsOk: "You save the start time.", tsHint: "set start to running time (ms) (Input > more)." }],
    },
    {
      title: "Wait for the press",
      notes: [
        { p: "Now wait until A is pressed. This while loop repeats doing nothing (pass) as long as A is NOT pressed:" },
        { code: "while not button_a.is_pressed():\n    pass\nreaction = running_time() - start\ndisplay.scroll(reaction)" },
        { p: "Subtracting the start time from the time now gives how long the player took." },
      ],
      goal: "Your reaction time scrolls after you press A.",
      hints: ["not flips True and False.", "reaction = running_time() - start"],
      checks: [
        { test: has(/while\s+(not\s+button_a\.(is|was)_pressed\(\)|button_a\.(is|was)_pressed\(\)\s*==\s*False)\s*:/), ok: "You wait for button A.", hint: "Add while not button_a.is_pressed(): with pass indented under it." },
        { test: has(/running_time\(\)\s*-\s*start/), ok: "You work out the reaction time.", hint: "reaction = running_time() - start", ts: /input\.runningTime\(\)\s*-\s*start/, tsOk: "You work out the reaction time.", tsHint: "Use Math > minus: running time - start." },
      ],
    },
    {
      title: "Play again and keep the best",
      notes: [
        { p: "Wrap the game in while True: so it restarts. Keep a best score in a variable before the loop, starting at a big number. After each round:" },
        { code: "    if reaction < best:\n        best = reaction\n        display.show(Image.HAPPY)" },
      ],
      goal: "The game repeats and remembers the best time.",
      hints: ["best = 99999 before while True:.", "Everything else goes inside the loop."],
      checks: [
        LOOP,
        { test: setBeforeLoop("best"), ok: "best is set before the loop.", hint: "Add best = 99999 before while True:." },
        { test: has(/if\s+reaction\s*<\s*best\s*:/), ok: "You compare with the best.", hint: "Add if reaction < best: and set best = reaction under it." },
      ],
    },
    {
      title: "Stop the cheats",
      notes: [{ p: "Test like a tester: what if someone holds A down the whole time? They'd get 0! Add a check before the target appears: if A is already pressed, show Image.NO and start the round again. Write your test results as comments." }],
      goal: "Holding A early doesn't give a perfect score.",
      hints: ["Check button_a.is_pressed() just before showing the target."],
      checks: [{ test: (c) => (c.match(/button_a\.(is|was)_pressed\(\)/g) ?? []).length >= 2, ok: "You check for an early press.", hint: "Add another button_a.is_pressed() check before the target appears." }],
    },
  ],
};

// ---------------- New guided project: Radio messages ----------------
export const RADIO_MESSAGES = {
  id: "guided-radio",
  group: "guided",
  title: "Guided: Radio messages (networks)",
  skill: "Guided project: sending and receiving data",
  goal: "Send pictures and messages between two micro:bits by radio. Work with a partner (the simulator can't show two micro:bits, so test on real ones).",
  towardsProject: "In your project: radio lets micro:bits work together (a doorbell, a team buzzer, a vote counter).",
  starter: "# Radio messages\nfrom microbit import *\nimport radio\n\n",
  steps: [
    {
      title: "Turn the radio on",
      notes: [
        { p: "micro:bits can talk to each other by radio. They only hear messages from the same group number (0 to 255). Agree on a group with your partner that no one else is using." },
        { code: "radio.config(group=23)\nradio.on()" },
      ],
      goal: "Set a group and turn the radio on.",
      hints: ["Both micro:bits need exactly the same group."],
      checks: [
        { test: has(/^import\s+radio/m), ok: "You import radio.", hint: "Add import radio near the top." },
        { test: has(/radio\.config\(\s*group\s*=\s*\d+/), ok: "You set a group.", hint: "Add radio.config(group=23) (use your own number).", ts: /radio\.setGroup\(\s*\d+/, tsOk: "You set a group.", tsHint: "Radio > radio set group, in on start." },
        { test: has(/radio\.on\(\)/), ok: "The radio is on.", hint: "Add radio.on()." },
      ],
      blocks: "Blocks: on start, with radio set group (Radio drawer).",
    },
    {
      title: "Send with button A",
      notes: [{ p: "radio.send() sends a string (text). Send a short code word, not a long sentence:" }, { code: "while True:\n    if button_a.was_pressed():\n        radio.send(\"heart\")" }],
      goal: "Pressing A sends a message.",
      hints: ["The message must be in quote marks."],
      checks: [LOOP, { test: nestedUnder(btn("a"), /radio\.send\(\s*["'][^"']+["']\s*\)/), ok: "A sends a message.", hint: "Under if button_a.was_pressed():, add radio.send(\"heart\").", ts: /onButtonPressed\(Button\.A[\s\S]*?radio\.sendString\(/, tsOk: "A sends a message.", tsHint: "on button A pressed with radio send string." }],
    },
    {
      title: "Receive and react",
      notes: [
        { p: "radio.receive() gives the next message, or None if nothing has arrived. Check it every time round the loop:" },
        { code: "    message = radio.receive()\n    if message == \"heart\":\n        display.show(Image.HEART)" },
      ],
      goal: "When the heart message arrives, show a heart. Test it with your partner.",
      hints: ["== compares. = stores.", "This goes inside the loop, lined up with the button test."],
      checks: [
        { test: has(/=\s*radio\.receive\(\)/), ok: "You receive messages.", hint: "Add message = radio.receive() inside the loop.", ts: /radio\.onReceivedString\(/, tsOk: "You receive messages.", tsHint: "Radio > on radio received receivedString." },
        { test: has(/if\s+\w+\s*==\s*["'][^"']+["']\s*:/), ok: "You react to a message.", hint: "Add if message == \"heart\": and show a picture under it." },
      ],
    },
    {
      title: "A little language",
      notes: [{ p: "Design your own code: button B sends \"wave\", shake sends \"help\"… Each message shows something different when it arrives. Write your codes in a table as comments: # heart -> Image.HEART" }],
      goal: "Send and receive at least three different messages.",
      hints: ["Use elif for each message you receive."],
      checks: [{ test: (c) => (c.match(/radio\.send\(/g) ?? []).length >= 3, ok: "You send three kinds of message.", hint: "Add more radio.send(…) calls, for example on button B and on shake." }],
    },
  ],
};
