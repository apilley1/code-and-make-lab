// Robot Ready: builds the prompt a student pastes into the AI tutor.
// The page never sends anything to the AI itself. Modelled on js/prompt.js in
// the micro:bit coding page so both behave the same.
import { JOINTS, BUILTIN_POSES } from './config.js';

const countWords = (s) => (String(s ?? '').trim().match(/\S+/g) ?? []).length;

// "Fix it for me" style questions are refused with a friendly message.
const DO_IT_FOR_ME = /\b(fix (it|this|my code|my program)( for me)?|write (it|the code|my code|the program|my program)( for me)?|do it for me|make it work|give me the (answer|code|solution)|what('s| is) the answer|tell me the answer|solve (it|this))\b/i;

export const COMMANDS = 'home(), move_to("pose"), move_joint("joint", angle), open_gripper(), close_gripper(), wait(seconds), set_speed(1 to 100), block_detected("colour"), say("text")';

export function withLineNumbers(code) {
  const lines = String(code ?? '').replace(/\s+$/, '').split('\n');
  const w = String(lines.length).length;
  return lines.map((l, i) => `${String(i + 1).padStart(w, ' ')} | ${l}`).join('\n');
}

// Returns a list of { field, message } problems. An empty list means ready.
export function checkAsk(ask, code) {
  const problems = [];
  if (!String(code ?? '').trim()) {
    problems.push({ field: 'code', message: 'Your program is empty. Write some code (or press Starter code) before asking.' });
  }
  if (countWords(ask.explain) < 8) {
    problems.push({ field: 'ask-explain', message: 'Explain what your program is meant to do in at least one full sentence (8 words or more).' });
  }
  if (countWords(ask.happening) < 5) {
    problems.push({ field: 'ask-happening', message: 'Say what the robot does instead. Use "Add the last message" if there was an error, a bump or a challenge message.' });
  }
  if (countWords(ask.tried) < 4) {
    problems.push({ field: 'ask-tried', message: "Say what you have already tried. 'Nothing yet' is not enough: try one thing first, like Step mode." });
  }
  if (countWords(ask.question) < 5) {
    problems.push({ field: 'ask-question', message: 'Write one precise question (5 words or more) that the AI can answer.' });
  } else if (DO_IT_FOR_ME.test(ask.question)) {
    problems.push({ field: 'ask-question', message: "Good try! The AI tutor won't do it for you, so ask about the idea you are stuck on instead. For example: 'Why does my gripper close before the arm reaches the block?'" });
  }
  return problems;
}

export function contextLine() {
  return `I am a Year 7 student using Robot Ready, a browser simulator of the SO-101 robot arm, programmed in Python. The nine robot commands are: ${COMMANDS}. Joints: ${JOINTS.map(j => j.name).join(', ')}. Built-in poses: ${Object.keys(BUILTIN_POSES).join(', ')}.`;
}

// info: { code, challenge: { id, title, text }, poses: { name: {...} }, output: [lines], result: 'text' }
export function buildPrompt(ask, info) {
  const p = [];
  p.push(contextLine());
  if (info.challenge && info.challenge.id !== 'free') p.push(`I am working on ${info.challenge.title}. The task: ${info.challenge.text}`);
  else p.push('I am in Free play (no challenge).');
  p.push('');
  p.push(`What my program is meant to do: ${ask.explain.trim()}`);
  p.push(`What is happening instead: ${ask.happening.trim()}`);
  p.push(`What I have already tried: ${ask.tried.trim()}`);
  p.push(`My question: ${ask.question.trim()}`);
  p.push('');
  const poses = Object.entries(info.poses || {});
  if (poses.length) {
    p.push('Poses I saved myself (degrees):');
    for (const [n, q] of poses) p.push(`- ${n}: ` + Object.entries(q).map(([j, v]) => `${j} ${v}`).join(', '));
    p.push('');
  }
  p.push('My code (with line numbers):');
  p.push('```python');
  p.push(withLineNumbers(info.code));
  p.push('```');
  const out = (info.output || []).filter(Boolean);
  if (out.length || info.result) {
    p.push('');
    p.push('The last messages from the simulator:');
    p.push('```');
    for (const l of out) p.push(l);
    if (info.result) p.push(`Challenge check: ${info.result}`);
    p.push('```');
  }
  p.push('');
  p.push('Please help me like a tutor: explain the idea and ask me guiding questions, point to the line numbers you mean, and do not write the finished program for me.');
  return p.join('\n');
}
