// Plain-English help for common micro:bit Python error messages. Shown under the
// error box in Ask the AI, so students can try a fix themselves before asking.
// It explains; it never rewrites the student's code.
const RULES = [
  { re: /IndentationError:\s*unexpected indent/i, title: "A line is pushed in too far",
    explain: "Python uses indents (spaces at the start of a line) to group code. This line is indented, but nothing above it starts a block.",
    check: ["Line it up with the line above it.", "Only lines under something ending in a colon (if, else, while, for, def) get pushed in."] },
  { re: /IndentationError:\s*expected an indented block/i, title: "Something is missing under a colon",
    explain: "A line ending in a colon (if, else, while, for, def) must have at least one indented line under it.",
    check: ["Push the next line in with Tab.", "If you haven't written that part yet, put pass there for now."] },
  { re: /IndentationError:\s*unindent does not match/i, title: "Indents don't line up",
    explain: "This line's indent doesn't match any line above it. Python can't tell which block it belongs to.",
    check: ["Line it up exactly with if, else or the other lines in the same block.", "Use Tab (4 spaces) every time, not a mix of spaces."] },
  { re: /SyntaxError:\s*invalid syntax/i, title: "Python can't read this line",
    explain: "Something is spelt or punctuated in a way Python doesn't understand. Often the real mistake is at the end of the line above.",
    check: ["Lines with if, elif, else, while, for and def end with a colon (:).", "Every ( has a ), and every \" has a closing \".", "Comparisons use == (two equals signs)."] },
  { re: /SyntaxError/i, title: "A typing mistake (syntax error)",
    explain: "Python stopped because something on this line (or the one above) isn't written the way Python expects.",
    check: ["Check for a missing colon, bracket or quote mark.", "Check the spelling of keywords like while, elif and import."] },
  { re: /NameError:\s*name '([^']+)' (?:isn't|is not) defined/i, title: (m) => `Python doesn't know the name "${m[1]}"`,
    explain: (m) => `"${m[1]}" is used before it has been created, or it's spelt differently somewhere else. Names are case-sensitive: Score and score are different.`,
    check: (m) => [`Search your code for ${m[1]}: is it spelt the same everywhere?`, "Is the variable given a value (name = …) before this line runs?", "If it's part of the micro:bit (like display or button_a), is from microbit import * at the top?"] },
  { re: /TypeError:.*can't convert '?(\w+)'? object to str/i, title: "Mixing words and numbers",
    explain: "You tried to join text and a number with +. Python won't guess how to join them.",
    check: ["Turn the number into text with str(), for example \"Score: \" + str(score).", "Or show the number on its own: display.scroll(score)."] },
  { re: /TypeError:.*unsupported types? for/i, title: "These values can't be used together",
    explain: "You used + - * or / with two kinds of values that don't mix, like text and a number.",
    check: ["Check what each variable holds at that moment.", "Use int() to turn text into a number, or str() to turn a number into text."] },
  { re: /TypeError:.*(takes|expected) (\d+) (positional )?arguments?/i, title: "Wrong number of values in the brackets",
    explain: "A function was given more or fewer values in its brackets than it needs.",
    check: ["Look the function up in the editor's Reference.", "Count the values between the commas."] },
  { re: /TypeError:.*object (isn't|is not) callable/i, title: "Brackets after something that isn't a function",
    explain: "You put ( ) after a name that holds a value, not a function. Maybe a variable has the same name as a function.",
    check: ["Check you haven't named a variable the same as a function (for example display or sleep)."] },
  { re: /AttributeError:.*'(\w+)' object has no attribute '(\w+)'/i, title: (m) => `"${m[2]}" isn't part of ${m[1]}`,
    explain: (m) => `There is no ${m[2]} on a ${m[1]}. It's usually a spelling or capital letter mistake.`,
    check: ["Check the spelling and capitals: button_a.was_pressed(), display.scroll(), Image.HEART.", "Use the editor's Reference to see the right name."] },
  { re: /(ImportError|ModuleNotFoundError|no module named)\s*:?\s*'?(\w+)?/i, title: "A library name is wrong",
    explain: "The import line names a library the micro:bit doesn't have.",
    check: ["Use from microbit import * for the micro:bit.", "Other libraries: import random, import music, import radio, import speech (all lower case)."] },
  { re: /ZeroDivisionError/i, title: "Dividing by zero",
    explain: "A number was divided by 0, which can't be done.",
    check: ["Find the / on that line. What is the value under it at that moment?", "Check it isn't 0 before dividing, using an if."] },
  { re: /IndexError/i, title: "Asking for a list item that isn't there",
    explain: "Lists start at position 0, so a list of 3 things has positions 0, 1 and 2. You asked for one past the end.",
    check: ["Check the number in the square brackets.", "len(my_list) tells you how many items there are."] },
  { re: /ValueError/i, title: "The right kind of value, but not allowed",
    explain: "The value is the right type but outside what's allowed: for example a brightness above 9, or a pixel position above 4.",
    check: ["LED x and y go from 0 to 4. Brightness goes from 0 to 9.", "int() only works on text that looks like a whole number."] },
  { re: /MemoryError/i, title: "The micro:bit ran out of memory",
    explain: "The program is too big, or it keeps making things (like a list that grows for ever).",
    check: ["Look for a list that keeps getting longer inside a loop.", "Shorten long strings or remove code you don't use."] },
];

// Returns { title, explain, check[], line } for the first rule that matches, or null.
export function explainError(text) {
  const t = String(text ?? "");
  if (!t.trim()) return null;
  const lineMatch = [...t.matchAll(/line (\d+)/gi)].pop();
  for (const r of RULES) {
    const m = t.match(r.re);
    if (!m) continue;
    const pick = (v) => (typeof v === "function" ? v(m) : v);
    return { title: pick(r.title), explain: pick(r.explain), check: pick(r.check), line: lineMatch ? Number(lineMatch[1]) : null };
  }
  return null;
}
