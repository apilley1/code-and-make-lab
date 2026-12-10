// Builds the message a student pastes into the class AI assistant.
import { MAIN_FILE, withLineNumbers } from "./project.js";

export const SITUATIONS = {
  error: "I get an error message",
  wrong: "It runs, but does not do what I expected",
  stuck: "I don't know how to do the next step",
  check: "It works, and I want to check I understand it",
};

const countWords = (s) => (s.trim().match(/\S+/g) ?? []).length;

// Returns a list of { field, message } problems. Empty list means ready.
export function checkAsk(ask, files) {
  const problems = [];
  if (!files || !Object.values(files).some((t) => String(t ?? "").trim())) {
    problems.push({ field: "code", message: "Your code hasn't reached this page yet. Type something in the editor and wait a second." });
  }
  if (countWords(ask.explain) < 8) {
    problems.push({ field: "explain", message: "Explain what your program is meant to do in at least one full sentence (8 words or more)." });
  }
  if (!ask.situation) {
    problems.push({ field: "situation", message: "Choose what is happening." });
  }
  if (ask.situation === "error" && !ask.error.trim()) {
    problems.push({ field: "error", message: "Copy the error message exactly as the editor shows it, including the line number." });
  }
  if ((ask.situation === "wrong") && countWords(ask.happened) < 5) {
    problems.push({ field: "happened", message: "Describe what your program actually does, and what you expected instead." });
  }
  if (countWords(ask.tried) < 4) {
    problems.push({ field: "tried", message: "Say what you have already tried. 'Nothing yet' is not enough: try one thing first." });
  }
  if (countWords(ask.question) < 5) {
    problems.push({ field: "question", message: "Write a precise question (5 words or more) that the AI can answer." });
  } else if (/\b(fix (it|this|my code)|write (it|the code|my code)|do it for me|make it work)\b/i.test(ask.question)) {
    problems.push({ field: "question", message: "Ask about the idea you are stuck on, not for the AI to fix or write it. For example: 'Why does my loop stop after one go?'" });
  }
  return problems;
}

export function buildPrompt(ask, files, task, context = "", blocks = false) {
  const parts = [];
  parts.push(blocks
    ? "I am a Year 7 student coding the BBC micro:bit with MakeCode blocks. My code below is MakeCode's JavaScript version of my blocks: please talk about the blocks (their names and categories), not JavaScript."
    : "I am a Year 7 student learning Python on the BBC micro:bit (MicroPython, in the micro:bit Python Editor).");
  if (context) parts.push(context);
  else if (task && task.id !== "free") parts.push(`Task I'm working on: ${task.title}. ${task.goal}`);
  parts.push("");
  parts.push(`What my program is meant to do: ${ask.explain.trim()}`);
  parts.push(`What is happening: ${SITUATIONS[ask.situation] ?? ask.situation}.`);
  if (ask.happened.trim()) parts.push(`Details: ${ask.happened.trim()}`);
  if (ask.error.trim()) {
    parts.push("Error message (copied exactly):");
    parts.push("```");
    parts.push(ask.error.trim());
    parts.push("```");
  }
  parts.push(`What I have already tried: ${ask.tried.trim()}`);
  parts.push(`My question: ${ask.question.trim()}`);
  parts.push("");
  const names = Object.keys(files).sort((a, b) => (a === MAIN_FILE ? -1 : b === MAIN_FILE ? 1 : a.localeCompare(b)));
  for (const name of names) {
    parts.push(`My code (${name}, with line numbers):`);
    parts.push(name.endsWith(".py") ? "```python" : "```javascript");
    parts.push(withLineNumbers(files[name]));
    parts.push("```");
  }
  parts.push("");
  parts.push("Please help me like a tutor: explain the idea, give me a hint or a question to think about, and don't write the finished code for me.");
  return parts.join("\n");
}
