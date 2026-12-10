// The design project, in four design process stages (stage 4 is split into
// testing and evaluating).

export const PROJECT_TASK = "project";

export const STAGES = [
  {
    id: "brief",
    title: "1. Identifying and defining",
    heading: "Your design proposal and success criteria",
    guide: "Explain who your micro:bit is for, the problem it solves (or how it entertains) and what makes your idea creative. Then write your success criteria: the checklist you'll test against at the end, so make each one something you can see happen.",
    fields: [
      { id: "audience", label: "Who is your project for?", placeholder: "My little brother, who forgets to drink water", rows: 2 },
      { id: "need", label: "What problem does it solve, or what is it for? Use your own words.", rows: 2 },
      { id: "idea", label: "Your idea in one sentence (a game, quiz, simulation or virtual pet)", placeholder: "A water reminder that…", rows: 2 },
      { id: "innovation", label: "What makes your idea new or creative?", rows: 2 },
      { id: "criteria", label: "Success criteria (one per line). Start each with “My project must…”", placeholder: "My project must show a water drop every 30 minutes\nMy project must stop the reminder when I press A", rows: 4, list: true },
    ],
    checks: ["My proposal says who it's for and the problem it solves", "I have at least three success criteria", "Each criterion is something I can test"],
  },
  {
    id: "plan",
    title: "2. Researching and planning",
    heading: "Plan with IPO and algorithms",
    guide: "List every input, process and output. Then write an algorithm for four functions in your program, as numbered steps in natural language or pseudocode (you can draw them as flowcharts on paper). Use “if” for decisions and “repeat” for loops. Put your plan into your code as comments before you start coding.",
    fields: [
      { id: "inputs", label: "Inputs (buttons, shake, light, temperature, pins…)", rows: 3, list: true },
      { id: "processes", label: "Processes (decisions, counting, timing, random…)", rows: 3, list: true },
      { id: "outputs", label: "Outputs (LEDs, sound, radio, pins…)", rows: 3, list: true },
      { id: "algorithm", label: "Algorithms for four functions: numbered steps for each", placeholder: "Function 1: Count drinks\n1. Set count to 0\n2. Repeat forever:\n3.   If button A is pressed, add 1 to count\nFunction 2: …", rows: 8, list: true },
    ],
    checks: ["Every input in my plan is used in my algorithms", "I wrote algorithms for four functions, with a decision (if) and a loop (repeat)", "I put my plan into my code as comments"],
    action: "plan-to-code",
  },
  {
    id: "build",
    title: "3. Producing and implementing",
    heading: "Build one function at a time",
    guide: "Pick one success criterion. Code just enough to make it work, test it in the simulator, then on the micro:bit. Tick it off and move to the next. Add comments that explain how your data is stored (for example, what each variable holds). If you get stuck, ask the AI about that one function.",
    fields: [
      { id: "building", label: "The function I'm building now", rows: 2 },
    ],
    criteriaChecklist: "Working and tested on the micro:bit:",
    checks: ["My code has comments that explain how the data is stored", "I saved a copy of my program (Save in the editor) after each working function"],
  },
  {
    id: "test",
    title: "4a. Testing",
    heading: "Test against your success criteria",
    guide: "Write each test before you run it: what you'll do and what should happen. Then record what actually happened. A failed test is useful: it tells you what to fix. Ask a classmate to try it and give you TAG feedback (tell, ask, give).",
    testTable: true,
    checks: ["I have a test for every success criterion", "I fixed something because of a failed test", "Someone else tested my project and gave me TAG feedback"],
  },
  {
    id: "evaluate",
    title: "4b. Evaluating",
    heading: "Evaluate your project",
    guide: "Judge your project against each success criterion, honestly. Then answer the questions below, including how the AI tutor helped.",
    criteriaReview: true,
    fields: [
      { id: "challenges", label: "What was hardest about this project, and why?", rows: 3 },
      { id: "overcome", label: "How did you get past those problems?", rows: 3 },
      { id: "strengths", label: "What does your finished project do well? Give reasons.", rows: 3 },
      { id: "managed", label: "How well did you plan your work and use your time?", rows: 3 },
      { id: "aiUse", label: "How did the AI tutor help? Was it ever wrong, and how did you find out?", rows: 3 },
    ],
    checks: ["I judged every criterion", "I gave a reason for each judgement", "I printed or saved my portfolio"],
  },
];

export const stageById = (id) => STAGES.find((s) => s.id === id) ?? STAGES[0];

export const lines = (text) =>
  String(text ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

export const PLAN_START = "# ---- My plan ----";
export const PLAN_END = "# ---- End of plan ----";

// Turn the plan into Python comments for the top of the student's code.
export function planComments(plan) {
  const f = plan.fields ?? {};
  const out = [PLAN_START];
  if (f.idea) out.push(`# Idea: ${lines(f.idea).join(" ")}`);
  if (f.audience) out.push(`# For: ${lines(f.audience).join(" ")}`);
  const section = (title, text) => {
    const l = lines(text);
    if (!l.length) return;
    out.push(`# ${title}:`);
    for (const x of l) out.push(`#   ${x}`);
  };
  section("Success criteria", f.criteria);
  section("INPUTS", f.inputs);
  section("PROCESSES", f.processes);
  section("OUTPUTS", f.outputs);
  section("Algorithm", f.algorithm);
  out.push(PLAN_END);
  return out.join("\n");
}

// Put the plan at the top of the code, replacing an earlier plan block if there is one.
export function withPlan(code, plan) {
  const block = planComments(plan);
  const start = code.indexOf(PLAN_START);
  const end = code.indexOf(PLAN_END);
  if (start !== -1 && end > start) {
    return code.slice(0, start) + block + code.slice(end + PLAN_END.length);
  }
  return `${block}\n${code}`;
}

// A short summary of the project for the AI prompt.
export function projectContext(plan, stage) {
  const f = plan.fields ?? {};
  const parts = [];
  parts.push(`I'm working on my micro:bit project, at the "${stage.title} ${stage.heading}" stage.`);
  if (f.idea) parts.push(`My project idea: ${lines(f.idea).join(" ")}`);
  const crit = lines(f.criteria);
  if (crit.length) parts.push(`My success criteria:\n${crit.map((c) => `- ${c}`).join("\n")}`);
  if (stage.id === "build" && f.building) parts.push(`The function I'm building now: ${lines(f.building).join(" ")}`);
  return parts.join("\n");
}
