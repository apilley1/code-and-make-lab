// Checks each virtual pet tutorial step against a model answer (should pass) and the
// starter (should fail with a hint). Run: node tests/guided-checks.mjs
import { PIXEL_PET, checkStep } from "../js/guided.js";
const head = "from microbit import *\n";
const S = {};
S[1] = `${head}display.show(Image.DUCK)\n`;
S[2] = `${head}while True:\n    if button_a.is_pressed():\n        display.show(Image.HAPPY)\n    else:\n        display.show(Image.DUCK)\n`;
S[3] = `${head}while True:\n    if button_a.is_pressed():\n        display.show(Image.HAPPY)\n    elif button_b.is_pressed():\n        display.show(Image.SILLY)\n    else:\n        display.show(Image.DUCK)\n`;
S[4] = `${head}while True:\n    if button_a.is_pressed() and button_b.is_pressed():\n        display.show(Image.CONFUSED)\n    elif button_a.is_pressed():\n        display.show(Image.HAPPY)\n    elif button_b.is_pressed():\n        display.show(Image.SILLY)\n    else:\n        display.show(Image.DUCK)\n`;
S[5] = S[4].replace("while True:", "hunger = 0\nwhile True:").replace("display.show(Image.HAPPY)\n", "display.show(Image.HAPPY)\n        hunger = 0\n");
S[6] = S[5].replace("hunger = 0\nwhile True:\n", "hunger = 0\nlast_tick = running_time()\nwhile True:\n    if running_time() - last_tick > 5000:\n        hunger = hunger + 1\n        last_tick = running_time()\n");
S[7] = S[6].replace("    else:\n        display.show(Image.DUCK)\n", "    elif hunger < 3:\n        display.show(Image.DUCK)\n    elif hunger < 6:\n        display.show(Image.SAD)\n    else:\n        display.show(Image.ANGRY)\n");
S[8] = S[7].replace("hunger = 0\nlast_tick", "hunger = 0\nhappiness = 5\nlast_tick");
let fails = 0;
const check = (name, ok) => { if (!ok) fails++; console.log(`${ok ? "PASS" : "FAIL"} ${name}`); };
PIXEL_PET.steps.forEach((step, i) => {
  if (!step.checks.length) return;
  const good = checkStep(step, S[i]);
  const bad = checkStep(step, PIXEL_PET.starter);
  const goodOk = good.every((r) => r.pass);
  check(`step ${i} ${step.title}${goodOk ? "" : " model answer failed: " + good.filter((r) => !r.pass).map((r) => r.text).join(" | ")}`, goodOk && bad.some((r) => !r.pass));
  // The finished pet should still pass every earlier-or-equal step that doesn't need a specific old shape.
});
// Commented-out code must not count.
check("comments ignored", checkStep(PIXEL_PET.steps[1], `${head}# display.show(Image.DUCK)\n`).some((r) => !r.pass));
// A hash inside a string isn't a comment.
check("hash inside string kept", checkStep(PIXEL_PET.steps[3], S[3].replace("display.show(Image.SILLY)", 'display.scroll("#1 pet")')).every((r) => r.pass));
// Step 6: a long sleep instead of running_time should get a hint.
check("long sleep gets a hint", checkStep(PIXEL_PET.steps[6], S[5].replace("while True:\n", "while True:\n    sleep(5000)\n    hunger = hunger + 1\n")).some((r) => !r.pass));
// Step 4: A checked before both-buttons gets the order hint.
const wrongOrder = `${head}while True:\n    if button_a.is_pressed():\n        display.show(Image.HAPPY)\n    elif button_a.is_pressed() and button_b.is_pressed():\n        display.show(Image.CONFUSED)\n    else:\n        display.show(Image.DUCK)\n`;
check("both-buttons order gets a hint", checkStep(PIXEL_PET.steps[4], wrongOrder).some((r) => !r.pass));
// Step 2 without a loop gets the loop hint.
check("no loop gets a hint", checkStep(PIXEL_PET.steps[2], `${head}if button_a.is_pressed():\n    display.show(Image.HAPPY)\n`).some((r) => !r.pass && /loop/.test(r.text)));
// The finished program passes every step from 2 on.
const allSteps = PIXEL_PET.steps.slice(2, 8).every((s) => checkStep(s, S[7]).every((r) => r.pass));
check("finished pet passes steps 3 to 8", allSteps);
process.exit(fails ? 1 : 0);
