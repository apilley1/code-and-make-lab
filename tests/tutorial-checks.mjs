// Checks every step-by-step tutorial against a worked answer (Python, and blocks
// where a step has blocks checks), and that the starter code doesn't pass everything.
// Run: node tests/tutorial-checks.mjs
import { TASKS } from "../js/tasks.js";
import { checkStep } from "../js/guided.js";

const PY = {
  "ipo-name-badge": `# Task 1: Name badge
# INPUT:   button A or B is pressed
# PROCESS: the program chooses what to show
# OUTPUT:  my name or a picture on the LEDs
from microbit import *

while True:
    if button_a.was_pressed():
        display.scroll("Sam")
    if button_b.was_pressed():
        display.show(Image.GHOST)
`,
  "algorithm-animation": `# Task 2: Animation
# My algorithm:
# 1. Show a big heart
# 2. Wait half a second
# 3. Show a small heart
# 4. Wait half a second
from microbit import *

while True:
    display.show(Image.HEART)
    sleep(500)
    display.show(Image.HEART_SMALL)
    sleep(500)
    display.show(Image.DIAMOND)
    sleep(500)
    display.show(Image.DIAMOND_SMALL)
    sleep(500)
# A smaller sleep makes it faster
`,
  "selection-mood": `# Task 3: Mood meter
# Prediction: A and B together shows happy
# The both test must be first because Python stops at the first True test
from microbit import *

while True:
    if button_a.is_pressed() and button_b.is_pressed():
        display.show(Image.SURPRISED)
    elif button_a.is_pressed():
        display.show(Image.HAPPY)
    elif button_b.is_pressed():
        display.show(Image.SAD)
    else:
        display.show(Image.MEH)
`,
  "iteration-counter": `# Task 4: Step counter
from microbit import *

steps = 0

while True:  # the loop repeats so it keeps checking
    if accelerometer.was_gesture("shake"):
        steps = steps + 1
    if button_a.was_pressed():
        display.scroll(steps)
    if button_b.was_pressed():
        steps = 0
`,
  "review-dice": `# Task 5: Review this dice program
# My prediction (before running):
# It shows a number when I shake it
from microbit import *
import random

while True:
    if accelerometer.was_gesture("shake"):  # Bug 1: missing colon
        roll = random.randint(1, 6)  # Bug 3: 0 is not on a dice
        display.show(roll)  # Bug 2: rol was spelt wrong
`,
  "guided-night-light": `# Night light
from microbit import *
threshold = 50
# Test: room lights on -> 120 -> off (correct)
# Test: hand over it -> 10 -> on (correct)
while True:
    display.scroll(display.read_light_level())
    if button_a.was_pressed():
        threshold = threshold + 10
    if display.read_light_level() < threshold:
        display.show(Image("99999:" * 5))
    else:
        display.clear()
`,
  "guided-reaction-game": `# Reaction game
from microbit import *
import random
best = 99999
while True:
    display.show(Image.ASLEEP)
    sleep(random.randint(1000, 4000))
    if button_a.is_pressed():
        display.show(Image.NO)
        continue
    display.show(Image.TARGET)
    start = running_time()
    while not button_a.is_pressed():
        pass
    reaction = running_time() - start
    display.scroll(reaction)
    if reaction < best:
        best = reaction
        display.show(Image.HAPPY)
`,
  "guided-radio": `# Radio messages
from microbit import *
import radio
radio.config(group=23)
radio.on()
while True:
    if button_a.was_pressed():
        radio.send("heart")
    if button_b.was_pressed():
        radio.send("wave")
    if accelerometer.was_gesture("shake"):
        radio.send("help")
    message = radio.receive()
    if message == "heart":
        display.show(Image.HEART)
`,
};

const TS = {
  "ipo-name-badge": `input.onButtonPressed(Button.A, function () {\n    basic.showString("Sam")\n})\ninput.onButtonPressed(Button.B, function () {\n    basic.showIcon(IconNames.Ghost)\n})`,
  "iteration-counter": `let steps = 0\ninput.onGesture(Gesture.Shake, function () {\n    steps += 1\n})\ninput.onButtonPressed(Button.A, function () {\n    basic.showNumber(steps)\n})\ninput.onButtonPressed(Button.B, function () {\n    steps = 0\n})`,
  "guided-night-light": `let threshold = 50\nbasic.forever(function () {\n    basic.showNumber(input.lightLevel())\n    if (input.lightLevel() < threshold) {\n        basic.showIcon(IconNames.Heart)\n    } else {\n        basic.clearScreen()\n    }\n})`,
};

let fails = 0;
const ok = (name, pass, info = "") => { console.log(`${pass ? "PASS" : "FAIL"} ${name}${pass ? "" : " " + info}`); if (!pass) fails++; };

for (const task of TASKS.filter((t) => t.steps)) {
  if (task.id === "pixel-pet") continue; // covered by guided-checks.mjs
  const answer = PY[task.id];
  ok(`${task.id}: has a worked answer`, !!answer);
  if (!answer) continue;
  let starterAll = true;
  task.steps.forEach((step, i) => {
    const res = checkStep(step, answer);
    const bad = res.filter((r) => !r.pass).map((r) => r.text);
    ok(`${task.id} step ${i + 1} (${step.title})`, bad.length === 0, bad.join(" | "));
    if (checkStep(step, task.starter).some((r) => !r.pass)) starterAll = false;
    if (TS[task.id]) {
      const tres = checkStep(step, TS[task.id], "blocks");
      const tbad = tres.filter((r) => !r.pass).map((r) => r.text);
      ok(`${task.id} step ${i + 1} blocks`, tbad.length === 0, tbad.join(" | "));
    }
  });
  ok(`${task.id}: starter code doesn't pass every step`, !starterAll);
}
console.log(fails ? `${fails} failed` : "All tutorial checks pass");
process.exit(fails ? 1 : 0);
