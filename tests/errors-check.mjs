// Plain-English error help (js/errors.js). Run: node tests/errors-check.mjs
import { explainError } from "../js/errors.js";
const cases = [
  ['Traceback (most recent call last):\n  File "main.py", line 5, in <module>\nNameError: name \'rol\' isn\'t defined', /rol/, 5],
  ['  File "main.py", line 7\nSyntaxError: invalid syntax', /can't read/, 7],
  ["IndentationError: unexpected indent", /too far/, null],
  ["IndentationError: expected an indented block", /missing under a colon/, null],
  ["TypeError: can't convert 'int' object to str implicitly", /words and numbers/, null],
  ["AttributeError: 'MicroBitButton' object has no attribute 'waspressed'", /waspressed/, null],
  ["ImportError: no module named 'Radio'", /library/, null],
  ["ZeroDivisionError: divide by zero", /zero/i, null],
];
let fails = 0;
for (const [text, title, line] of cases) {
  const r = explainError(text);
  const pass = r && title.test(r.title) && r.line === line && r.check.length > 0;
  console.log(`${pass ? "PASS" : "FAIL"} ${text.split("\n").pop()}`);
  if (!pass) fails++;
}
if (explainError("hello there") !== null) { console.log("FAIL unknown text should give nothing"); fails++; }
console.log(fails ? `${fails} failed` : "All error-help checks pass");
process.exit(fails ? 1 : 0);
