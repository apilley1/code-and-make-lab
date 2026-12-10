// One-page summary of a student's work: tutorials, skills tasks, the project and
// the AI log. Used by "My progress" (from this browser) and "Review student work"
// (from a student's "all my work" file). Read-only: it never changes the work.
import { TASKS, stepsKey, GROUP_LABELS } from "./tasks.js";
import { STAGES, lines, PROJECT_TASK } from "./project-steps.js";
import { stageDone, loadPlan, REVIEW } from "./project-ui.js";
import { VERDICTS, loadLog, loadProfile, isComplete, formatDate } from "./log.js";
import { projectToFiles, MAIN_FILE } from "./project.js";
import { badgeList, renderBadges } from "./badges.js";
import { loadFocus, mins } from "../site/focus.js";

const read = (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } };

// The same shape as an "all my work" file, read from this browser.
export function workFromBrowser() {
  return {
    profile: loadProfile(),
    log: loadLog(),
    projects: read("code-and-make-lab:projects", {}),
    checks: read("code-and-make-lab:checks", {}),
    guided: read("code-and-make-lab:guided-step", {}),
    plan: loadPlan(),
    focus: { days: loadFocus().days },
    saved: new Date().toISOString(),
  };
}

const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else n.setAttribute(k, v);
  }
  for (const c of kids) if (c != null) n.append(c);
  return n;
};
const bar = (done, total) => {
  const pct = total ? Math.round((100 * done) / total) : 0;
  const b = el("span", { class: "sum-bar", role: "img", "aria-label": `${done} of ${total}` });
  b.append(el("span", { class: "sum-bar-fill", style: `width:${pct}%` }));
  return b;
};
const codeOf = (project) => {
  if (!project) return "";
  try { return projectToFiles(project)[MAIN_FILE] ?? ""; } catch { return ""; }
};

export function renderSummary(root, work, { showCode = true } = {}) {
  root.innerHTML = "";
  const profile = work.profile ?? {};
  const checks = work.checks ?? {};
  const projects = work.projects ?? {};
  const plan = { stage: "brief", fields: {}, checks: {}, built: {}, tests: [], review: {}, ...(work.plan ?? {}) };
  const log = Array.isArray(work.log) ? work.log : [];

  // Header
  const head = el("div", { class: "sum-head" });
  head.append(el("h2", { text: profile.name ? profile.name : "No name entered" }));
  head.append(el("p", { class: "sum-meta", text: [profile.className && `Class: ${profile.className}`, work.saved && `Saved ${formatDate(work.saved)}`].filter(Boolean).join(" · ") }));
  root.append(head);

  // Totals
  const tutorialTasks = TASKS.filter((t) => t.steps);
  const stepsDone = tutorialTasks.reduce((n, t) => n + (checks[stepsKey(t)] ?? []).filter(Boolean).length, 0);
  const stepsAll = tutorialTasks.reduce((n, t) => n + t.steps.length, 0);
  const stagesDone = STAGES.filter((s) => stageDone(plan, s)).length;
  const logDone = log.filter(isComplete).length;
  const tiles = el("div", { class: "sum-tiles" });
  for (const [label, a, b] of [["Tutorial steps", stepsDone, stepsAll], ["Project stages", stagesDone, STAGES.length], ["AI log entries finished", logDone, log.length]]) {
    const t = el("div", { class: "sum-tile" });
    t.append(el("span", { class: "sum-num", text: `${a}` }), el("span", { class: "sum-of", text: ` of ${b}` }), el("span", { class: "sum-label", text: label }), bar(a, b));
    tiles.append(t);
  }
  root.append(tiles);

  // Badges
  const earned = badgeList(checks, plan);
  root.append(el("h3", { text: `Badges (${earned.filter((b) => b.earned).length} of ${earned.length})` }));
  const shelf = el("div");
  renderBadges(shelf, earned);
  root.append(shelf);

  // Focus streak (only if there is any)
  const days = Object.entries(work.focus?.days ?? {}).sort((a, b) => b[0].localeCompare(a[0]));
  if (days.length) {
    root.append(el("h3", { text: "Focus" }));
    root.append(el("p", { class: "sum-muted", text: "Minutes with this site open and in front of the student. A tab switch starts a new streak; the AI tutor, MakeCode and micro:bit help count as on task. A guide for conversations, not a mark." }));
    const ft = el("table", { class: "sum-table" });
    ft.append(el("thead", {}, el("tr", {}, el("th", { text: "Day" }), el("th", { text: "Minutes focused" }), el("th", { text: "Best streak" }), el("th", { text: "Tab switches" }))));
    const fb = el("tbody");
    for (const [k, d] of days.slice(0, 14)) {
      const when = new Date(`${k}T12:00:00`).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" });
      fb.append(el("tr", {}, el("td", { text: when }), el("td", { text: `${mins(d.focusMs)} min` }), el("td", { text: `${mins(d.bestMs)} min` }), el("td", { text: String(d.switches ?? 0) })));
    }
    ft.append(fb);
    root.append(ft);
  }

  // Tutorials and tasks
  root.append(el("h3", { text: "Tutorials and skills tasks" }));
  const table = el("table", { class: "sum-table" });
  table.append(el("thead", {}, el("tr", {}, el("th", { text: "Task" }), el("th", { text: "Tutorial steps" }), el("th", { text: "Checkpoints" }), el("th", { text: "Code" }))));
  const tb = el("tbody");
  for (const group of ["skills", "guided"]) {
    tb.append(el("tr", { class: "sum-group" }, el("td", { colspan: "4", text: GROUP_LABELS[group] })));
    for (const t of TASKS.filter((x) => x.group === group)) {
      const sd = (checks[stepsKey(t)] ?? []).filter(Boolean).length;
      const cp = t.checkpoints?.length ?? 0;
      const cd = cp ? (checks[t.id] ?? []).filter(Boolean).length : 0;
      const code = codeOf(projects[t.id]);
      const started = code && code.trim() !== String(t.starter ?? "").trim();
      const codeCell = el("td");
      if (!started) codeCell.append(el("span", { class: "sum-muted", text: "Not started" }));
      else if (showCode) {
        const d = el("details");
        d.append(el("summary", { text: `${code.trim().split("\n").length} lines` }), el("pre", { class: "sum-code", text: code }));
        codeCell.append(d);
      } else codeCell.append(`${code.trim().split("\n").length} lines`);
      const stepCell = el("td");
      stepCell.append(`${sd} of ${t.steps?.length ?? 0} `, bar(sd, t.steps?.length ?? 0));
      tb.append(el("tr", {}, el("td", { text: t.title }), stepCell, el("td", { text: cp ? `${cd} of ${cp}` : "–" }), codeCell));
    }
  }
  table.append(tb);
  root.append(table);

  // Project
  root.append(el("h3", { text: "Project" }));
  const stages = el("ol", { class: "sum-stages" });
  for (const s of STAGES) stages.append(el("li", { class: stageDone(plan, s) ? "done" : "", text: `${stageDone(plan, s) ? "✓ " : ""}${s.title}` }));
  root.append(stages);
  const f = plan.fields ?? {};
  const facts = el("dl", { class: "sum-facts" });
  for (const [label, key] of [["Idea", "idea"], ["Target user", "audience"], ["Problem or purpose", "need"]]) {
    if (f[key]?.trim()) facts.append(el("dt", { text: label }), el("dd", { text: f[key] }));
  }
  const crit = lines(f.criteria);
  if (crit.length) {
    const ul = el("ul");
    for (const c of crit) {
      const r = plan.review?.[c];
      ul.append(el("li", { text: `${c}${plan.built?.[c] ? " · built and tested" : ""}${r?.verdict ? ` · ${REVIEW[r.verdict] ?? r.verdict}` : ""}` }));
    }
    facts.append(el("dt", { text: "Success criteria" }), el("dd", {}, ul));
  }
  const tests = (plan.tests ?? []).filter((t) => t.test || t.actual);
  if (tests.length) {
    const passed = tests.filter((t) => /pass/i.test(t.result)).length;
    facts.append(el("dt", { text: "Tests" }), el("dd", { text: `${tests.length} written, ${passed} passed` }));
  }
  if (!facts.children.length) root.append(el("p", { class: "sum-muted", text: "The project hasn't been started yet." }));
  else root.append(facts);
  const projCode = codeOf(projects[PROJECT_TASK]);
  if (showCode && projCode.trim()) {
    const d = el("details");
    d.append(el("summary", { text: `Project code (${projCode.trim().split("\n").length} lines)` }), el("pre", { class: "sum-code", text: projCode }));
    root.append(d);
  }

  // AI log
  root.append(el("h3", { text: "AI log" }));
  if (!log.length) root.append(el("p", { class: "sum-muted", text: "No AI log entries yet." }));
  else {
    const counts = { yes: 0, partly: 0, no: 0 };
    for (const e of log) if (counts[e.verdict] != null) counts[e.verdict]++;
    root.append(el("p", { text: `${log.length} questions asked. The AI was right ${counts.yes}, partly right ${counts.partly} and wrong ${counts.no} times (as judged by the student). ${log.length - logDone} entr${log.length - logDone === 1 ? "y is" : "ies are"} not finished.` }));
    const t = el("table", { class: "sum-table" });
    t.append(el("thead", {}, el("tr", {}, el("th", { text: "Date" }), el("th", { text: "Question" }), el("th", { text: "How it was checked" }), el("th", { text: "Was the AI right?" }))));
    const b = el("tbody");
    for (const e of log) b.append(el("tr", {}, el("td", { text: formatDate(e.created) }), el("td", { text: e.question ?? "" }), el("td", { text: e.checked || "–" }), el("td", { text: VERDICTS[e.verdict] ?? "–" })));
    t.append(b);
    root.append(t);
  }
}
