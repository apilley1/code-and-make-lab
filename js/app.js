import { createPythonEditorURL, PythonEditorFrameDriver } from "./vendor/python-editor-frame-driver.js";
import { config } from "./config.js";
import { MAIN_FILE, projectFromCode, projectToFiles } from "./project.js";
import { SITUATIONS, checkAsk, buildPrompt } from "./prompt.js";
import { TASKS, FREE_TASK, taskById, GROUP_LABELS, stepsKey } from "./tasks.js";
import { checkStep, hasChecks, PIXEL_PET } from "./guided.js";
import { createBlocks } from "./blocks.js";
import { explainError } from "./errors.js";
import { PROJECT_TASK, stageById, projectContext } from "./project-steps.js";
import { createProjectUI } from "./project-ui.js";
import { TASK_ORDER, BADGES, badgeList, renderBadges, taskFinished } from "./badges.js";
import { classSetting } from "../site/class-settings.js";
import { school, schoolCode } from "../site/school.js";
import { focusForFile, mergeFocus } from "../site/focus.js";
import {
  VERDICTS, loadLog, saveLog, loadProfile, saveProfile, newEntry, isComplete,
  formatDate, toCsv, download,
} from "./log.js";

const $ = (id) => document.getElementById(id);
const KEYS = {
  projects: "code-and-make-lab:projects",
  task: "code-and-make-lab:current-task",
  checks: "code-and-make-lab:checks",
};

// ---------- small storage helpers (this browser only) ----------
const read = (key, fallback) => {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage blocked */
  }
};

// ---------- state ----------
let projects = read(KEYS.projects, {});
// Carry over code saved by the first version of this page.
const legacy = read(config.storageKey, null);
if (legacy && !projects[FREE_TASK]) {
  projects[FREE_TASK] = legacy;
  write(KEYS.projects, projects);
}
let currentTaskId = taskById(read(KEYS.task, FREE_TASK)).id;
let checks = read(KEYS.checks, {});
let log = loadLog();
let openEntryId = null;

const starterProject = (taskId) => projectFromCode(taskById(taskId).starter, taskById(taskId).title);
let currentProject = projects[currentTaskId] ?? starterProject(currentTaskId);
let currentFiles = projectToFiles(currentProject);
let lastRead = null;
let blocks = null; // set in the blocks mode section below

function setProject(project) {
  const files = projectToFiles(project);
  currentProject = project;
  currentFiles = files;
  lastRead = new Date();
  projects[currentTaskId] = project;
  write(KEYS.projects, projects);
  showStatus();
}

function showStatus() {
  if (blocks && blocks.mode() === "blocks") {
    const ts = Object.values(blocks.files())[0] ?? "";
    const n = ts.trim() ? ts.trim().split("\n").length : 0;
    $("code-status").textContent = `Blocks mode · ${n} line${n === 1 ? "" : "s"} of MakeCode JavaScript read`;
    $("code-status").classList.add("ok");
    return;
  }
  const main = currentFiles[MAIN_FILE] ?? "";
  const lines = main ? main.replace(/\s+$/, "").split("\n").length : 0;
  const when = lastRead
    ? lastRead.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit", second: "2-digit" })
    : "not yet";
  $("code-status").textContent = `${taskById(currentTaskId).title} · ${lines} line${lines === 1 ? "" : "s"} read from the editor (${when})`;
  $("code-status").classList.toggle("ok", !!lastRead);
}

// ---------- the embedded editor ----------
const iframe = $("editor");
const driver = new PythonEditorFrameDriver(
  {
    controllerId: "code-and-make-lab",
    initialProjects: async () => [currentProject],
    onWorkspaceLoaded: () => {
      lastRead = new Date();
      showStatus();
    },
    // The editor sends the whole project about a second after each change.
    onWorkspaceSave: (event) => setProject(event.project),
  },
  () => iframe
);
driver.initialize();
iframe.src = createPythonEditorURL(config.editorVersion, "en", 1, undefined);

// The editor (v3) doesn't answer import requests, so the promise from
// importProject never settles. Don't await it.
function loadIntoEditor(project) {
  driver.importProject({ project });
  currentProject = project;
  currentFiles = projectToFiles(project);
  projects[currentTaskId] = project;
  write(KEYS.projects, projects);
  lastRead = new Date();
  showStatus();
}

// ---------- tabs ----------
const TABS = ["task", "project", "ask", "log"];
function showTab(name) {
  for (const t of TABS) {
    $(`tab-${t}`).setAttribute("aria-selected", String(t === name));
    $(`panel-${t}`).hidden = t !== name;
  }
  if (name === "log") renderLog();
  if (name === "project") {
    askStage = null;
    projectUI.render();
  }
  if (name === "ask") renderAskContext();
}
for (const t of TABS) $(`tab-${t}`).addEventListener("click", () => showTab(t));

// ---------- tasks ----------
for (const group of ["free", "skills", "guided"]) {
  const og = document.createElement("optgroup");
  og.label = GROUP_LABELS[group];
  for (const t of TASKS.filter((t) => t.id !== PROJECT_TASK && (t.group ?? "skills") === group)) {
    const opt = document.createElement("option");
    opt.value = t.id;
    opt.textContent = t.title;
    og.appendChild(opt);
  }
  $("task-select").appendChild(og);
}

// Teacher pacing: a task opens once the task before it (in TASK_ORDER) is finished.
const pacing = () => classSetting("pacing");
function lockedBy(taskId) {
  if (!pacing()) return null;
  const i = TASK_ORDER.indexOf(taskId);
  if (i <= 0) return null;
  const prev = taskById(TASK_ORDER[i - 1]);
  return taskFinished(prev, checks) ? null : prev;
}
function renderTaskLocks() {
  $("pacing-note").hidden = !pacing();
  for (const opt of $("task-select").querySelectorAll("option")) {
    const t = taskById(opt.value);
    const lock = lockedBy(opt.value);
    opt.disabled = !!lock && opt.value !== currentTaskId;
    opt.textContent = `${lock ? "🔒 " : taskFinished(t, checks) ? "✓ " : ""}${t.title}`;
  }
}
function renderBadgeShelf() {
  renderBadges($("badge-shelf"), badgeList(checks, projectUI?.plan));
  const n = badgeList(checks, projectUI?.plan).filter((b) => b.earned).length;
  $("badge-count").textContent = `${n} of ${Object.keys(BADGES).length}`;
}

function renderTask() {
  const task = taskById(currentTaskId);
  $("task-select").value = task.id === PROJECT_TASK ? "" : task.id;
  $("task-skill").textContent = task.skill;
  $("task-title").textContent = task.title;
  const booklet = school?.booklet?.[task.id];
  $("task-booklet").textContent = booklet ?? "";
  $("task-booklet").hidden = !booklet;
  $("task-goal").textContent = task.goal;
  $("task-towards").textContent = task.towardsProject ?? "";
  $("task-towards").hidden = !task.towardsProject;
  $("task-external").hidden = !task.externalCourse;
  if (task.externalCourse) {
    $("task-external-link").href = task.externalCourse.url;
    $("task-external-link").textContent = `${task.externalCourse.label} (opens in a new tab)`;
  }
  renderGuided(task);
  const list = $("task-checks");
  list.innerHTML = "";
  const state = checks[task.id] ?? [];
  (task.checkpoints ?? []).forEach((text, i) => {
    const li = document.createElement("li");
    const id = `chk-${task.id}-${i}`;
    li.innerHTML = `<input type="checkbox" id="${id}"><label for="${id}"></label>`;
    li.querySelector("label").textContent = text;
    const box = li.querySelector("input");
    box.checked = !!state[i];
    box.addEventListener("change", () => {
      const s = checks[task.id] ?? [];
      s[i] = box.checked;
      checks[task.id] = s;
      write(KEYS.checks, checks);
      renderProgress();
    });
    list.appendChild(li);
  });
  renderProgress();
  renderTaskLocks();
  renderBadgeShelf();
  showStatus();
}

// ---------- guided tutorials ----------
const GUIDED_KEY = "code-and-make-lab:guided-step";
const guidedStep = read(GUIDED_KEY, {});
const hintsShown = {}; // per step, this session: how many hints are showing
// Example code in the narrow panel: long lines wrap, and the wrapped part
// sits deeper than the line's own indent so it can't be mistaken for a new
// line of Python.
function codeNote(code, mk) {
  const pre = mk("pre", "code-note");
  for (const line of code.split("\n")) {
    const lead = line.match(/^ */)[0].length;
    const indent = lead + 4;
    // Non-breaking spaces keep the indent on the same row as the code.
    const span = mk("span", "code-line", "\u00a0".repeat(lead) + line.slice(lead) || " ");
    span.style.paddingLeft = `${indent}ch`;
    span.style.textIndent = `-${indent}ch`;
    pre.appendChild(span);
  }
  // Copying gives ordinary spaces: Python rejects non-breaking ones.
  pre.addEventListener("copy", (e) => {
    const text = String(document.getSelection()).replace(/\u00a0/g, " ");
    e.clipboardData.setData("text/plain", text);
    e.preventDefault();
  });
  return pre;
}
// After a step is done: badges, and (with pacing) the next task opens.
function afterStepDone(task, wasFinished) {
  if (!wasFinished && taskFinished(task, checks)) {
    const b = BADGES[task.id];
    if (b) window.site.toast(`Badge earned: ${b.name}! You finished ${task.title}.`, 7000);
    const nextId = TASK_ORDER[TASK_ORDER.indexOf(task.id) + 1];
    if (pacing() && nextId) setTimeout(() => window.site.toast(`${taskById(nextId).title} is now open.`, 6000), 7200);
  }
  renderTaskLocks();
  renderBadgeShelf();
}

// The Finish button: celebrate, or say which steps are still to do.
function showFinished(task) {
  const done = checks[stepsKey(task)] ?? [];
  const left = task.steps.map((s, i) => (done[i] ? null : i + 1)).filter(Boolean);
  const box = document.createElement("div");
  box.className = left.length ? "finish-box todo" : "finish-box";
  box.setAttribute("role", "status");
  const h = document.createElement("strong");
  const p = document.createElement("p");
  if (left.length) {
    h.textContent = `Almost there: step${left.length > 1 ? "s" : ""} ${left.join(", ")} still to do.`;
    p.textContent = "Click a step number above to go back to it. Check my code ticks a step off when it works.";
  } else {
    const b = BADGES[task.id];
    if (b) {
      const fig = document.createElement("div");
      fig.className = "finish-badge";
      renderBadges(fig, [{ ...b, id: task.id, earned: true, title: task.title }]);
      box.appendChild(fig);
    }
    h.textContent = b ? `Tutorial finished. You earned the ${b.name} badge!` : "Tutorial finished. Well done!";
    p.textContent = "Download your program from the File menu to keep a copy. Then try another guided project from the Coding menu, or use these ideas in your own project.";
  }
  box.append(h, p);
  $("guided").appendChild(box);
}
function renderGuided(task) {
  const box = $("guided");
  box.innerHTML = "";
  box.hidden = !task.steps;
  if (!task.steps) return;
  const key = stepsKey(task);
  const done = checks[key] ?? [];
  // With pacing on, steps open in order: up to the first step not done yet.
  const firstNotDone = task.steps.findIndex((_, i) => !done[i]);
  const firstOpen = firstNotDone === -1 ? task.steps.length - 1 : firstNotDone;
  const stepLocked = (i) => pacing() && i > firstOpen;
  const idx = Math.min(guidedStep[task.id] ?? 0, task.steps.length - 1, pacing() ? firstOpen : Infinity);
  const step = task.steps[idx];
  const mode = blocks?.mode() ?? "python";
  const mk = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };
  if (task.checkpoints?.length) box.appendChild(mk("p", "eyebrow", "Step-by-step tutorial"));
  const doneCount = task.steps.filter((_, i) => done[i]).length;
  const meter = mk("div", "step-meter");
  meter.setAttribute("role", "progressbar");
  meter.setAttribute("aria-label", "Tutorial progress");
  meter.setAttribute("aria-valuemin", "0");
  meter.setAttribute("aria-valuemax", String(task.steps.length));
  meter.setAttribute("aria-valuenow", String(doneCount));
  meter.setAttribute("aria-valuetext", `${doneCount} of ${task.steps.length} steps done`);
  const fill = mk("span", "step-meter-fill");
  fill.style.width = `${Math.round((100 * doneCount) / task.steps.length)}%`;
  meter.appendChild(fill);
  box.appendChild(meter);

  const nav = mk("nav", "stage-nav");
  nav.setAttribute("aria-label", "Tutorial steps");
  task.steps.forEach((s, i) => {
    const locked = stepLocked(i);
    const b = mk("button", `stage-btn${i === idx ? " current" : ""}${done[i] ? " done" : ""}${locked ? " locked" : ""}`, `${done[i] ? "✓ " : locked ? "🔒 " : ""}${i + 1}`);
    b.type = "button";
    b.title = locked ? `${s.title} (opens when the step before passes Check my code)` : s.title;
    b.disabled = locked;
    b.setAttribute("aria-label", `Step ${i + 1}: ${s.title}${done[i] ? " (done)" : locked ? " (locked)" : ""}`);
    b.addEventListener("click", () => { guidedStep[task.id] = i; write(GUIDED_KEY, guidedStep); renderGuided(task); });
    nav.appendChild(b);
  });
  box.appendChild(nav);
  box.appendChild(mk("h3", "", `Step ${idx + 1}: ${step.title}`));
  for (const n of step.notes) {
    if (n.code) box.appendChild(codeNote(n.code, mk));
    else box.appendChild(mk("p", "notes", n.p));
  }
  if (mode === "blocks" && step.blocks) box.appendChild(mk("p", "note blocks-note", step.blocks));
  const goal = mk("div", "goal");
  goal.appendChild(mk("strong", "", "Your turn: "));
  goal.appendChild(document.createTextNode(step.goal));
  box.appendChild(goal);

  // Hints, one at a time, before checking.
  const hintKey = `${task.id}:${idx}`;
  const hints = step.hints ?? [];
  const hintList = mk("ul", "hints");
  const renderHints = () => {
    hintList.innerHTML = "";
    hints.slice(0, hintsShown[hintKey] ?? 0).forEach((h, i) => hintList.appendChild(mk("li", "", `Hint ${i + 1}: ${h}`)));
  };
  renderHints();

  const results = mk("ul", "results");
  results.setAttribute("aria-live", "polite");
  const row = mk("div", "row");
  const markDone = () => {
    const before = taskFinished(task, checks);
    const arr = checks[key] ?? [];
    arr[idx] = true;
    checks[key] = arr;
    write(KEYS.checks, checks);
    afterStepDone(task, before);
  };
  const checkable = hasChecks(step, mode);
  const next = mk("button", "primary", idx < task.steps.length - 1 ? "Next step →" : "Finish");
  next.type = "button";
  const gated = pacing() && checkable && !done[idx];
  if (gated) {
    next.disabled = true;
    next.title = "Press Check my code first. When it passes, the next step opens.";
  }
  next.addEventListener("click", () => {
    if (!checkable) markDone();
    const last = idx === task.steps.length - 1;
    if (!last) guidedStep[task.id] = idx + 1;
    write(GUIDED_KEY, guidedStep);
    renderGuided(task);
    renderProgress();
    if (last) showFinished(task);
    $("guided").scrollIntoView({ block: "start" });
  });
  if (hints.length) {
    const hintBtn = mk("button", "ghost-dark", "");
    hintBtn.type = "button";
    const label = () => {
      const n = hintsShown[hintKey] ?? 0;
      hintBtn.textContent = n < hints.length ? `Show a hint (${n + 1} of ${hints.length})` : "No more hints";
      hintBtn.disabled = n >= hints.length;
    };
    label();
    hintBtn.addEventListener("click", () => {
      hintsShown[hintKey] = Math.min((hintsShown[hintKey] ?? 0) + 1, hints.length);
      renderHints();
      label();
    });
    row.appendChild(hintBtn);
  }
  if (checkable) {
    const check = mk("button", "secondary", mode === "blocks" ? "Check my blocks" : "Check my code");
    check.type = "button";
    check.addEventListener("click", () => {
      // The editor sends code about a second after typing stops.
      check.disabled = true;
      results.innerHTML = "";
      results.appendChild(mk("li", "", "Checking…"));
      setTimeout(() => {
        check.disabled = false;
        results.innerHTML = "";
        const now = blocks?.mode() ?? "python";
        const code = now === "blocks" ? (Object.values(blocks.files())[0] ?? "") : (currentFiles[MAIN_FILE] ?? "");
        const res = checkStep(step, code, now);
        const firstFail = res.findIndex((r) => !r.pass);
        res.forEach((r, i) => {
          if (!r.pass && i !== firstFail) return; // one hint at a time
          results.appendChild(mk("li", r.pass ? "pass" : "fail", `${r.pass ? "✓" : "Hint:"} ${r.text}`));
        });
        if (firstFail === -1) {
          markDone();
          const last = idx === task.steps.length - 1;
          results.appendChild(mk("li", "pass", last
            ? "Step done! Test it in the simulator, then press Finish."
            : "Step done! Test it in the simulator, then go to the next step."));
          nav.children[idx].classList.add("done");
          nav.children[idx].textContent = `✓ ${idx + 1}`;
          next.disabled = false;
          next.title = "";
          const nb = nav.children[idx + 1];
          if (nb?.classList.contains("locked")) { nb.disabled = false; nb.classList.remove("locked"); nb.textContent = String(idx + 2); }
          renderProgress();
        }
      }, 1200);
    });
    row.appendChild(check);
  } else if (mode === "blocks" && step.checks.length) {
    results.appendChild(mk("li", "", "Check this step in the simulator: Check my code reads Python for this one."));
  }
  row.appendChild(next);
  box.appendChild(hintList);
  box.appendChild(row);
  box.appendChild(results);
}

function renderProgress() {
  const task = taskById(currentTaskId);
  const parts = [];
  if (task.steps) {
    const done = (checks[stepsKey(task)] ?? []).filter(Boolean).length;
    parts.push(`${done} of ${task.steps.length} steps done`);
  }
  const n = task.checkpoints?.length ?? 0;
  if (n) {
    const done = (checks[task.id] ?? []).filter(Boolean).length;
    parts.push(`${done} of ${n} checkpoints ticked`);
  }
  $("task-progress").textContent = parts.join(" · ");
}

// The editor sends code about a second after the last keystroke, and an import
// cancels that pending send. So wait a moment before switching, letting the
// last edits of the old task arrive and be saved with it.
const SAVE_SETTLE_MS = 1300;
function switchTask(next, after) {
  const lock = next !== currentTaskId && lockedBy(next);
  if (lock) {
    window.site.toast(`Your teacher has set tasks to open in order. Finish "${lock.title}" first.`, 7000);
    $("task-select").value = currentTaskId === PROJECT_TASK ? "" : currentTaskId;
    return;
  }
  if (next === currentTaskId) {
    after?.();
    return;
  }
  const select = $("task-select");
  select.disabled = true;
  $("code-status").textContent = "Saving your code before switching…";
  setTimeout(() => {
    currentTaskId = next;
    write(KEYS.task, currentTaskId);
    loadIntoEditor(projects[currentTaskId] ?? starterProject(currentTaskId));
    renderTask();
    projectUI.renderStepper();
    select.disabled = false;
    after?.();
  }, SAVE_SETTLE_MS);
}
$("task-select").addEventListener("change", () => switchTask($("task-select").value));

// ---------- project ----------
let askStage = null;
const projectUI = createProjectUI({
  getTaskId: () => currentTaskId,
  getCode: () => currentFiles[MAIN_FILE] ?? "",
  loadCode: (code) => loadIntoEditor(projectFromCode(code, taskById(PROJECT_TASK).title)),
  ensureProjectCode: (after) => switchTask(PROJECT_TASK, after),
  askAboutStage: (stage) => {
    askStage = stage.id;
    showTab("ask");
    $("explain").focus();
  },
});
$("open-project-code").addEventListener("click", () => switchTask(PROJECT_TASK));

function currentStage() {
  return stageById(askStage ?? projectUI.plan.stage);
}

function renderAskContext() {
  const box = $("ask-context");
  if (currentTaskId === PROJECT_TASK) {
    const s = currentStage();
    box.textContent = `Asking about your project, stage ${s.title} ${s.heading}. Your idea and success criteria will be included.`;
    box.hidden = false;
  } else {
    box.textContent = `Asking about: ${taskById(currentTaskId).title}`;
    box.hidden = currentTaskId === FREE_TASK;
  }
}

$("portfolio-print").addEventListener("click", () => {
  projectUI.portfolioHtml($("print-area"), profile, log.filter((e) => e.taskId === PROJECT_TASK), VERDICTS, formatDate);
  window.print();
});

$("reset-btn").addEventListener("click", () => {
  if (!confirm("Replace this task's code with the starter code? Your current code for this task will be lost.")) return;
  loadIntoEditor(starterProject(currentTaskId));
});

// ---------- ask form ----------
const fieldset = $("situation");
for (const [value, label] of Object.entries(SITUATIONS)) {
  const id = `sit-${value}`;
  const wrap = document.createElement("div");
  wrap.className = "radio";
  wrap.innerHTML = `<input type="radio" name="situation" id="${id}" value="${value}"><label for="${id}"></label>`;
  wrap.querySelector("label").textContent = label;
  fieldset.appendChild(wrap);
}
// What an error means, in plain English, before asking the AI.
function renderErrorHelp() {
  const box = $("error-help");
  const help = explainError($("error").value);
  box.hidden = !help;
  if (!help) return;
  box.innerHTML = "";
  const h = document.createElement("strong");
  h.textContent = `What this error means: ${help.title}${help.line ? ` (line ${help.line})` : ""}`;
  const p = document.createElement("p");
  p.textContent = help.explain;
  const ul = document.createElement("ul");
  for (const c of help.check) { const li = document.createElement("li"); li.textContent = c; ul.appendChild(li); }
  const tip = document.createElement("p");
  tip.className = "hint";
  tip.textContent = "Try these first. If it still doesn't work, finish the form and ask the AI, and say what you tried.";
  box.append(h, p, ul, tip);
}
$("error").addEventListener("input", renderErrorHelp);

fieldset.addEventListener("change", () => {
  const s = readAsk().situation;
  $("error-wrap").hidden = s !== "error";
  $("happened-wrap").hidden = s !== "wrong";
});

function readAsk() {
  return {
    explain: $("explain").value,
    situation: document.querySelector('input[name="situation"]:checked')?.value ?? "",
    error: $("error-wrap").hidden ? "" : $("error").value,
    happened: $("happened-wrap").hidden ? "" : $("happened").value,
    tried: $("tried").value,
    question: $("question").value,
  };
}

$("ask-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const ask = readAsk();
  const problems = checkAsk(ask, activeFiles());
  const list = $("problems");
  list.innerHTML = "";
  document.querySelectorAll(".needs-work").forEach((el) => el.classList.remove("needs-work"));
  if (problems.length) {
    for (const p of problems) {
      const li = document.createElement("li");
      li.textContent = p.message;
      list.appendChild(li);
      $(p.field)?.classList.add("needs-work");
    }
    $("result").hidden = true;
    return;
  }
  const context = currentTaskId === PROJECT_TASK ? projectContext(projectUI.plan, currentStage()) : "";
  const isBlocks = blocks.mode() === "blocks";
  $("prompt-out").value = buildPrompt(ask, activeFiles(), taskById(currentTaskId), context, isBlocks);
  $("copy-msg").textContent = "";
  $("result").hidden = false;
  $("result").scrollIntoView({ behavior: "smooth", block: "start" });
});

$("copy-btn").addEventListener("click", async () => {
  const text = $("prompt-out").value;
  logPrompt(text);
  try {
    await navigator.clipboard.writeText(text);
    $("copy-msg").textContent = "Copied, and added to your AI log. Paste it into the AI assistant with Ctrl+V.";
  } catch {
    // Clipboard blocked (for example inside another site's frame): select it instead.
    $("prompt-out").focus();
    $("prompt-out").select();
    $("copy-msg").textContent = "Press Ctrl+C to copy the selected prompt. It has been added to your AI log.";
  }
});

// ---------- AI log ----------
function logPrompt(prompt) {
  let entry = log.find((e) => e.prompt === prompt);
  if (!entry) {
    const task = taskById(currentTaskId);
    const stage = currentStage();
    entry = newEntry({
      prompt,
      question: $("question").value.trim(),
      situation: readAsk().situation,
      taskId: task.id,
      taskTitle: task.id === PROJECT_TASK ? `Project, stage ${stage.title} ${stage.heading}` : task.title,
    });
    log.push(entry);
    saveLog(log);
  }
  openReflect(entry.id);
  updateBadge();
}

for (const [value, label] of Object.entries(VERDICTS)) {
  const id = `v-${value}`;
  const wrap = document.createElement("div");
  wrap.className = "radio";
  wrap.innerHTML = `<input type="radio" name="verdict" id="${id}" value="${value}"><label for="${id}"></label>`;
  wrap.querySelector("label").textContent = label;
  $("r-verdict").appendChild(wrap);
}

const REFLECT_FIELDS = { "r-reply": "aiReply", "r-checked": "checked", "r-why": "verdictWhy", "r-changed": "changed" };

function openReflect(id) {
  const entry = log.find((e) => e.id === id);
  if (!entry) return;
  openEntryId = id;
  for (const [el, key] of Object.entries(REFLECT_FIELDS)) $(el).value = entry[key];
  document.querySelectorAll('input[name="verdict"]').forEach((r) => (r.checked = r.value === entry.verdict));
  $("reflect").hidden = false;
  reflectStatus(entry);
}

function reflectStatus(entry) {
  $("r-status").textContent = isComplete(entry)
    ? "Log entry complete. It's saved in your AI log."
    : "Saved as you type. To complete it, fill in what the AI said, how you checked it, and whether it was right.";
}

function updateEntry() {
  const entry = log.find((e) => e.id === openEntryId);
  if (!entry) return;
  for (const [el, key] of Object.entries(REFLECT_FIELDS)) entry[key] = $(el).value;
  entry.verdict = document.querySelector('input[name="verdict"]:checked')?.value ?? "";
  saveLog(log);
  reflectStatus(entry);
  updateBadge();
}
$("reflect").addEventListener("input", updateEntry);
$("reflect").addEventListener("change", updateEntry);

function updateBadge() {
  const open = log.filter((e) => !isComplete(e)).length;
  $("log-badge").hidden = open === 0;
  $("log-badge").textContent = open ? `${open} to finish` : "";
}

function renderLog() {
  const list = $("log-list");
  list.innerHTML = "";
  $("log-empty").hidden = log.length > 0;
  [...log].reverse().forEach((e) => {
    const li = document.createElement("li");
    li.className = isComplete(e) ? "done" : "open";
    const head = document.createElement("div");
    head.className = "log-head";
    const meta = document.createElement("span");
    meta.className = "hint";
    meta.textContent = `${formatDate(e.created)} · ${e.taskTitle}`;
    const status = document.createElement("span");
    status.className = `pill ${e.verdict || "todo"}`;
    status.textContent = isComplete(e) ? VERDICTS[e.verdict] : "Not finished";
    head.append(meta, status);
    const q = document.createElement("p");
    q.className = "log-q";
    q.textContent = e.question || "(no question)";
    li.append(head, q);
    const details = document.createElement("details");
    const sum = document.createElement("summary");
    sum.textContent = "Show full entry";
    details.appendChild(sum);
    for (const [label, value] of [
      ["Prompt I gave the AI", e.prompt],
      ["What the AI said", e.aiReply],
      ["How I checked it", e.checked],
      ["Why I think so", e.verdictWhy],
      ["What I changed", e.changed],
    ]) {
      const h = document.createElement("h4");
      h.textContent = label;
      const p = document.createElement(label.startsWith("Prompt") ? "pre" : "p");
      p.textContent = value || "–";
      details.append(h, p);
    }
    li.appendChild(details);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = isComplete(e) ? "link" : "primary small";
    btn.textContent = isComplete(e) ? "Edit" : "Finish this entry";
    btn.addEventListener("click", () => {
      showTab("ask");
      openReflect(e.id);
      $("reflect").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    li.appendChild(btn);
    list.appendChild(li);
  });
}

// Profile (name and class, printed on the log)
const profile = loadProfile();
$("p-name").value = profile.name;
$("p-class").value = profile.className;
for (const [id, key] of [["p-name", "name"], ["p-class", "className"]]) {
  $(id).addEventListener("input", () => {
    profile[key] = $(id).value;
    saveProfile(profile);
  });
}

const stamp = () => new Date().toISOString().slice(0, 10);
const fileName = (ext) =>
  `AI-log${profile.name ? "-" + profile.name.trim().replace(/[^\w-]+/g, "-") : ""}-${stamp()}.${ext}`;

$("log-csv").addEventListener("click", () => {
  download(fileName("csv"), toCsv(log), "text/csv;charset=utf-8");
});

// ---------- all my work: one file with every task's code, blocks, plan and AI log ----------
const APP_IDS = ["code-and-make-lab"];
function allWork() {
  return {
    app: "code-and-make-lab", kind: "all-my-work", version: 3, saved: new Date().toISOString(),
    profile, log, projects, checks, guided: guidedStep, plan: projectUI.plan, blocks: blocks?.getProject() ?? null,
    focus: focusForFile(),
  };
}
function allWorkName() {
  return window.site.niceFileName([profile.name, "Code-and-Make-Lab-all-my-work"], "json");
}
function downloadAllWork() {
  const name = allWorkName();
  download(name, JSON.stringify(allWork(), null, 2), "application/json");
  return name;
}
// Adds what's in the file without overwriting work already in this browser.
function restoreAll(data) {
  if (!APP_IDS.includes(data?.app)) throw new Error("not a backup");
  const known = new Set(log.map((e) => e.id));
  const added = (data.log ?? []).filter((e) => e && e.id && !known.has(e.id));
  log.push(...added);
  log.sort((a, b) => a.created.localeCompare(b.created));
  saveLog(log);
  let restoredCode = 0;
  // A task counts as empty here if it only has its starter code (for example on a new laptop).
  const onlyStarter = (taskId) => {
    const here = projects[taskId];
    if (!here) return true;
    const code = projectToFiles(here)[MAIN_FILE] ?? "";
    return code.trim() === String(taskById(taskId)?.starter ?? "").trim();
  };
  let currentReplaced = false;
  for (const [taskId, project] of Object.entries(data.projects ?? {})) {
    if (!TASKS.some((t) => t.id === taskId) || !onlyStarter(taskId)) continue;
    projects[taskId] = project;
    restoredCode++;
    if (taskId === currentTaskId) currentReplaced = true;
  }
  write(KEYS.projects, projects);
  if (currentReplaced) loadIntoEditor(projects[currentTaskId]);
  for (const [taskId, state] of Object.entries(data.checks ?? {})) if (!checks[taskId]) checks[taskId] = state;
  for (const [taskId, n] of Object.entries(data.guided ?? {})) if (guidedStep[taskId] == null && Number.isInteger(n)) guidedStep[taskId] = n;
  write(GUIDED_KEY, guidedStep);
  mergeFocus(data.focus?.days);
  const plan = projectUI.plan;
  const planEmpty = !Object.values(plan.fields).some((v) => String(v).trim());
  if (data.plan && planEmpty) {
    Object.assign(plan, data.plan);
    projectUI.savePlan();
  }
  write(KEYS.checks, checks);
  if (!profile.name && data.profile?.name) {
    Object.assign(profile, data.profile);
    saveProfile(profile);
    $("p-name").value = profile.name;
    $("p-class").value = profile.className;
  }
  renderLog();
  updateBadge();
  renderTask();
  return `Opened your work: ${added.length} AI log entr${added.length === 1 ? "y" : "ies"} and code for ${restoredCode} task${restoredCode === 1 ? "" : "s"} added. Work already in this browser was kept.`;
}

$("log-backup").addEventListener("click", () => {
  const name = downloadAllWork();
  $("log-msg").textContent = `Downloaded ${name}. Move it from Downloads into your school folder.`;
});

$("log-restore").addEventListener("change", async (ev) => {
  const file = ev.target.files?.[0];
  if (!file) return;
  try {
    $("log-msg").textContent = restoreAll(JSON.parse(await file.text()));
  } catch {
    $("log-msg").textContent = "That file isn't a Code and Make Lab backup.";
  } finally {
    ev.target.value = "";
  }
});

$("log-print").addEventListener("click", () => {
  const area = $("print-area");
  area.innerHTML = "";
  const h = document.createElement("h1");
  h.textContent = "AI log";
  const who = document.createElement("p");
  who.textContent = `Name: ${profile.name || "________________"}    Class: ${profile.className || "______"}    Printed: ${new Date().toLocaleDateString("en-AU")}`;
  area.append(h, who);
  const table = document.createElement("table");
  const cols = ["Date and task", "Prompt I gave the AI", "What the AI said", "How I checked it", "Was the AI right? Why?"];
  const thead = document.createElement("tr");
  for (const c of cols) {
    const th = document.createElement("th");
    th.textContent = c;
    thead.appendChild(th);
  }
  table.appendChild(thead);
  for (const e of log) {
    const tr = document.createElement("tr");
    const cells = [
      `${formatDate(e.created)}\n${e.taskTitle}`,
      e.prompt,
      e.aiReply,
      e.checked + (e.changed ? `\nChanged: ${e.changed}` : ""),
      `${VERDICTS[e.verdict] ?? "Not finished"}${e.verdictWhy ? "\n" + e.verdictWhy : ""}`,
    ];
    cells.forEach((text, i) => {
      const td = document.createElement("td");
      if (i === 1) td.className = "mono";
      td.textContent = text;
      tr.appendChild(td);
    });
    table.appendChild(tr);
  }
  area.appendChild(table);
  window.print();
});

// ---------- blocks mode ----------
blocks = createBlocks({
  passcode: schoolCode("blocksPasscode", config.blocksPasscode),
  makecodeUrl: config.makecodeUrl,
  onCode: () => {
    lastRead = new Date();
    showStatus();
  },
  onModeChange: (m) => {
    $("blocks-task-note").hidden = m !== "blocks";
    renderGuided(taskById(currentTaskId));
    showStatus();
  },
});
function activeFiles() {
  return blocks.mode() === "blocks" ? blocks.files() : currentFiles;
}
$("blocks-unlock").addEventListener("click", () => {
  if (blocks.unlock($("blocks-code").value)) {
    $("blocks-msg").textContent = "Blocks unlocked. Use the Python / Blocks switch at the top.";
    $("blocks-code").value = "";
    blocks.setMode("blocks");
  } else {
    $("blocks-msg").textContent = "That code isn't right. Check with your teacher.";
  }
});
$("blocks-code").addEventListener("keydown", (e) => { if (e.key === "Enter") $("blocks-unlock").click(); });

// ---------- school edition note (site/school.js) ----------
if (school?.tutorNote) {
  $("ask-school").textContent = school.tutorNote;
  $("ask-school").hidden = false;
}

// ---------- the class AI assistant ----------
// It stays separate from the code: students paste the prompt they built.
// Shown beside the editor on request, or in its own tab (some browsers block
// the sign-in inside a frame).
const ASSIST_KEY = "code-and-make-lab:assistant-open";
function setAssistantOpen(open) {
  const pane = $("assistant-pane");
  if (open && !$("assistant-frame").src) $("assistant-frame").src = config.assistantUrl;
  pane.hidden = !open;
  document.querySelector(".layout").classList.toggle("with-assistant", open);
  $("toggle-assistant").setAttribute("aria-pressed", String(open));
  $("toggle-assistant").textContent = open ? "Hide AI assistant" : "Show AI assistant here";
  write(ASSIST_KEY, open);
}
if (config.assistantUrl) {
  for (const id of ["open-assistant", "open-assistant-top", "open-assistant-pane"]) {
    $(id).href = config.assistantUrl;
    $(id).hidden = false;
  }
  $("toggle-assistant").hidden = false;
  $("toggle-assistant").addEventListener("click", () => setAssistantOpen($("assistant-pane").hidden));
  if (read(ASSIST_KEY, false)) setAssistantOpen(true);
}

// ---------- File menu (in the menu bar) ----------
const timeNow = (d) => d.toLocaleTimeString("en-AU", { hour: "numeric", minute: "2-digit" });
function fileStatus() {
  if (blocks?.mode() === "blocks") return "✓ Your blocks are saved in this browser automatically.";
  return lastRead
    ? `✓ Saved in this browser automatically (${timeNow(lastRead)}). Download a copy to keep it safe.`
    : "✓ Your work is saved in this browser automatically.";
}
function nameTip() {
  return profile.name ? "" : " Tip: type your name in the AI log, and your files will be named after you.";
}
async function openFile() {
  const file = await window.site.pickFile(".py,.json,text/x-python,application/json");
  if (!file) return;
  const text = await file.text();
  if (/\.py$/i.test(file.name)) {
    const task = taskById(currentTaskId).title;
    const ok = await window.site.confirm(
      `Open ${file.name} in "${task}"? It replaces the code in this task. If you want to keep the code that's there now, choose Cancel and download it first.`,
      "Open it", "Cancel");
    if (!ok) return;
    if (blocks?.mode() === "blocks") blocks.setMode("python");
    loadIntoEditor(projectFromCode(text, task));
    window.site.toast(`Opened ${file.name} in "${task}".`);
    return;
  }
  let data;
  try { data = JSON.parse(text); } catch { data = null; }
  try {
    if (data?.kind === "blocks") {
      if (!blocks?.isUnlocked()) throw new Error("Blocks aren't unlocked in this browser yet. Ask your teacher for the class code (Skills tab).");
      const ok = await window.site.confirm(`Open ${file.name}? It replaces the blocks you have now.`, "Open it", "Cancel");
      if (!ok) return;
      blocks.setProject(data.project);
      window.site.toast(`Opened ${file.name}. Switch to Blocks at the top to see it.`);
      return;
    }
    window.site.toast(restoreAll(data), 9000);
  } catch (err) {
    window.site.toast(err?.message?.startsWith("Blocks") ? err.message
      : `${file.name} isn't a file this page can open. It opens .py files and Code and Make Lab files (.json).`, 9000);
  }
}
window.site.setFileMenu({
  status: fileStatus,
  items: [
    { label: "Download this program", run: () => {
      if (blocks?.mode() === "blocks") {
        const name = window.site.niceFileName([profile.name, "my-blocks"], "json");
        download(name, JSON.stringify({ app: "code-and-make-lab", kind: "blocks", saved: new Date().toISOString(), project: blocks.getProject() }, null, 2), "application/json");
        window.site.toast(`Downloaded ${name} (your blocks). Move it from Downloads into your school folder.${nameTip()}`, 9000);
        return;
      }
      const name = window.site.niceFileName([profile.name, taskById(currentTaskId).title], "py");
      download(name, currentFiles[MAIN_FILE] ?? "", "text/x-python");
      window.site.toast(`Downloaded ${name}. Move it from Downloads into your school folder.${nameTip()}`, 9000);
    } },
    { label: "Download all my work (.json)", run: () => {
      const name = downloadAllWork();
      window.site.toast(`Downloaded ${name}: every task, your project plan, blocks and AI log. Keep it in your school folder.${nameTip()}`, 9000);
    } },
    "-",
    { label: "Open a file…", run: openFile },
    "-",
    { label: "How saving works", run: () => { location.href = "help/#saving"; } },
  ],
});
setInterval(() => window.site.refreshFileStatus(), 15000);

// Expose for testing in the browser console.
window.studio = {
  driver,
  getFiles: () => currentFiles,
  getProject: () => currentProject,
  getLog: () => log,
  getTask: () => currentTaskId,
  getPlan: () => projectUI.plan,
  blocks: () => blocks,
  load: (code) => loadIntoEditor(projectFromCode(code)),
};

renderTask();
updateBadge();
blocks.setMode(blocks.mode());
// Menu bar links: #skills, #pet, #project, #ask, #log (also when the page opens).
function go(hash) {
  const h = String(hash ?? "").replace(/^#/, "");
  if (h === "skills") showTab("task");
  else if (h === "pet") {
    showTab("task");
    switchTask(PIXEL_PET.id);
  } else if (h === "project") {
    showTab("project");
    if (currentTaskId !== PROJECT_TASK) switchTask(PROJECT_TASK);
  } else if (h.startsWith("task-") && TASKS.some((t) => t.id === h.slice(5))) {
    showTab("task");
    switchTask(h.slice(5));
  } else if (h === "ask") showTab("ask");
  else if (h === "log") showTab("log");
  else return false;
  return true;
}
window.addEventListener("site:go", (e) => go(e.detail));
window.addEventListener("hashchange", () => go(location.hash));
// Reopening the page goes back to where the student was: their tutorial,
// their project, or (in free coding) Ask the AI.
if (!go(location.hash)) showTab(currentTaskId === PROJECT_TASK ? "project" : currentTaskId === FREE_TASK ? "ask" : "task");
