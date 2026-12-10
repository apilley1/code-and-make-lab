// The Project tab: walks the student through the design project in stages.
import { STAGES, stageById, lines, withPlan, PROJECT_TASK } from "./project-steps.js";

const KEY = "code-and-make-lab:project-plan";
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...children) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (k === "text") n.textContent = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const c of children) if (c) n.append(c);
  return n;
};

export function loadPlan() {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    return { stage: "brief", fields: {}, checks: {}, built: {}, tests: [], review: {}, ...p };
  } catch {
    return { stage: "brief", fields: {}, checks: {}, built: {}, tests: [], review: {} };
  }
}

export function savePlan(plan) {
  try {
    localStorage.setItem(KEY, JSON.stringify(plan));
  } catch {
    /* storage blocked */
  }
}

export const REVIEW = { met: "Met", partly: "Partly met", not: "Not met" };

// Is a stage finished? All its checks ticked (and its own rules).
export function stageDone(plan, stage) {
  const checks = plan.checks[stage.id] ?? [];
  if (!stage.checks.every((_, i) => checks[i])) return false;
  const crit = lines(plan.fields.criteria);
  if (stage.criteriaChecklist && !crit.every((c) => plan.built[c])) return false;
  if (stage.criteriaReview && !crit.every((c) => plan.review[c]?.verdict)) return false;
  return true;
}

export function createProjectUI(hooks) {
  const plan = loadPlan();
  const save = () => {
    savePlan(plan);
    renderStepper();
  };

  function renderStepper() {
    const nav = $("stage-nav");
    nav.innerHTML = "";
    for (const s of STAGES) {
      const done = stageDone(plan, s);
      nav.append(el("button", {
        type: "button",
        class: `stage-btn${s.id === plan.stage ? " current" : ""}${done ? " done" : ""}`,
        "aria-current": s.id === plan.stage ? "step" : "false",
        text: `${done ? "✓ " : ""}${s.title}`,
        onclick: () => { plan.stage = s.id; save(); render(); },
      }));
    }
    const onProject = hooks.getTaskId() === PROJECT_TASK;
    $("project-code-note").hidden = onProject;
  }

  function fieldBox(f) {
    const id = `pf-${f.id}`;
    const ta = el("textarea", { id, rows: String(f.rows ?? 2), placeholder: f.placeholder ?? "" });
    ta.value = plan.fields[f.id] ?? "";
    ta.addEventListener("input", () => { plan.fields[f.id] = ta.value; save(); });
    return [el("label", { for: id, text: f.label }), ta];
  }

  function checkList(items, isChecked, onChange, prefix) {
    const ul = el("ul", { class: "checks" });
    items.forEach((text, i) => {
      const id = `${prefix}-${i}`;
      const box = el("input", { type: "checkbox", id });
      box.checked = !!isChecked(text, i);
      box.addEventListener("change", () => onChange(text, i, box.checked));
      ul.append(el("li", {}, box, el("label", { for: id, text })));
    });
    return ul;
  }

  function testTable() {
    const wrap = el("div", { class: "tests" });
    const crit = lines(plan.fields.criteria);
    if (!plan.tests.length) {
      // Start with one test per success criterion.
      plan.tests = (crit.length ? crit : [""]).map((c) => ({ criterion: c, test: "", expected: "", actual: "", result: "" }));
      savePlan(plan);
    }
    plan.tests.forEach((t, i) => {
      const card = el("div", { class: `test-row ${t.result || ""}` });
      card.append(el("p", { class: "eyebrow", text: `Test ${i + 1}${t.criterion ? ` · ${t.criterion}` : ""}` }));
      for (const [key, label] of [["test", "What I'll do"], ["expected", "What should happen"], ["actual", "What actually happened"]]) {
        const id = `t-${i}-${key}`;
        const ta = el("textarea", { id, rows: "1" });
        ta.value = t[key];
        ta.addEventListener("input", () => { t[key] = ta.value; save(); });
        card.append(el("label", { for: id, text: label }), ta);
      }
      const sel = el("select", { id: `t-${i}-result`, "aria-label": "Result" });
      for (const [v, l] of [["", "Result…"], ["pass", "Pass"], ["fail", "Fail"]]) {
        const o = el("option", { value: v, text: l });
        if (t.result === v) o.selected = true;
        sel.append(o);
      }
      sel.addEventListener("change", () => { t.result = sel.value; card.className = `test-row ${t.result}`; save(); });
      card.append(sel);
      wrap.append(card);
    });
    wrap.append(el("button", {
      type: "button", class: "ghost-dark small", text: "Add a test",
      onclick: () => { plan.tests.push({ criterion: "", test: "", expected: "", actual: "", result: "" }); save(); render(); },
    }));
    return wrap;
  }

  function criteriaReview() {
    const wrap = el("div", { class: "review" });
    const crit = lines(plan.fields.criteria);
    if (!crit.length) wrap.append(el("p", { class: "hint", text: "Add success criteria in stage 1 (Identifying and defining) first." }));
    crit.forEach((c, i) => {
      const r = plan.review[c] ?? (plan.review[c] = { verdict: "", reason: "" });
      const card = el("div", { class: "test-row" });
      card.append(el("p", { class: "log-q", text: c }));
      const sel = el("select", { id: `rv-${i}`, "aria-label": `Judgement for ${c}` });
      for (const [v, l] of [["", "Judgement…"], ...Object.entries(REVIEW)]) {
        const o = el("option", { value: v, text: l });
        if (r.verdict === v) o.selected = true;
        sel.append(o);
      }
      sel.addEventListener("change", () => { r.verdict = sel.value; save(); });
      const ta = el("textarea", { id: `rv-${i}-why`, rows: "2", placeholder: "Because… (use your test results)" });
      ta.value = r.reason;
      ta.addEventListener("input", () => { r.reason = ta.value; save(); });
      card.append(sel, ta);
      wrap.append(card);
    });
    return wrap;
  }

  function render() {
    renderStepper();
    const s = stageById(plan.stage);
    const body = $("stage-body");
    body.innerHTML = "";
    body.append(el("p", { class: "eyebrow", text: `Stage ${s.title}` }));
    body.append(el("h2", { text: s.heading }));
    body.append(el("p", { text: s.guide }));
    for (const f of s.fields ?? []) body.append(...fieldBox(f));

    if (s.action === "plan-to-code") {
      const msg = el("p", { class: "hint", role: "status" });
      body.append(el("div", { class: "row" }, el("button", {
        type: "button", class: "secondary", text: "Put my plan into my code",
        onclick: () => {
          hooks.ensureProjectCode(() => {
            hooks.loadCode(withPlan(hooks.getCode(), plan));
            msg.textContent = "Your plan is now at the top of your code, as comments.";
          });
        },
      })), msg);
    }

    if (s.criteriaChecklist) {
      const crit = lines(plan.fields.criteria);
      body.append(el("h3", { text: s.criteriaChecklist }));
      if (!crit.length) body.append(el("p", { class: "hint", text: "Add success criteria in stage 1 (Identifying and defining) first." }));
      body.append(checkList(crit, (c) => plan.built[c], (c, _i, v) => { plan.built[c] = v; save(); }, "built"));
    }
    if (s.testTable) body.append(testTable());
    if (s.criteriaReview) body.append(criteriaReview());

    body.append(el("h3", { text: "Before you move on" }));
    body.append(checkList(s.checks, (_t, i) => (plan.checks[s.id] ?? [])[i], (_t, i, v) => {
      const arr = plan.checks[s.id] ?? [];
      arr[i] = v;
      plan.checks[s.id] = arr;
      save();
    }, `chk-${s.id}`));

    const idx = STAGES.indexOf(s);
    body.append(el("div", { class: "row" },
      el("button", {
        type: "button", class: "ghost-dark", text: "Ask the AI about this stage",
        onclick: () => hooks.ensureProjectCode(() => hooks.askAboutStage(s)),
      }),
      idx < STAGES.length - 1 ? el("button", {
        type: "button", class: "primary", text: `Next: ${STAGES[idx + 1].title} →`,
        onclick: () => { plan.stage = STAGES[idx + 1].id; save(); render(); $("panel-project").scrollTop = 0; },
      }) : null,
    ));
  }

  // Printable portfolio: brief, plan, tests, evaluation and the project's AI log.
  function portfolioHtml(area, profile, logEntries, VERDICTS, formatDate) {
    area.innerHTML = "";
    const f = plan.fields;
    area.append(el("h1", { text: "My project portfolio" }));
    area.append(el("p", { text: `Name: ${profile.name || "________________"}    Class: ${profile.className || "______"}    Printed: ${new Date().toLocaleDateString("en-AU")}` }));
    const section = (title, ...nodes) => area.append(el("h2", { text: title }), ...nodes);
    const para = (label, text) => el("p", {}, el("strong", { text: `${label}: ` }), text || "–");
    const list = (items) => { const ul = el("ul"); for (const x of items) ul.append(el("li", { text: x })); return ul; };
    section("1. Design proposal", para("Target user", f.audience), para("Problem solved or purpose", f.need), para("Idea", f.idea), para("Innovation and creativity", f.innovation), el("p", {}, el("strong", { text: "Success criteria:" })), list(lines(f.criteria)));
    section("2. Researching and planning", el("p", {}, el("strong", { text: "Inputs:" })), list(lines(f.inputs)), el("p", {}, el("strong", { text: "Processes:" })), list(lines(f.processes)), el("p", {}, el("strong", { text: "Outputs:" })), list(lines(f.outputs)), el("p", {}, el("strong", { text: "Algorithms (four functions):" })), el("pre", { text: lines(f.algorithm).join("\n") }));
    const tt = el("table");
    tt.append(el("tr", {}, ...["Test", "What I'll do", "What should happen", "What happened", "Result"].map((h) => el("th", { text: h }))));
    plan.tests.forEach((t, i) => tt.append(el("tr", {}, ...[`${i + 1}. ${t.criterion}`, t.test, t.expected, t.actual, t.result === "pass" ? "Pass" : t.result === "fail" ? "Fail" : ""].map((c) => el("td", { text: c })))));
    section("4a. Testing", tt);
    const rt = el("table");
    rt.append(el("tr", {}, ...["Success criterion", "Judgement", "Reason"].map((h) => el("th", { text: h }))));
    for (const c of lines(f.criteria)) rt.append(el("tr", {}, ...[c, REVIEW[plan.review[c]?.verdict] ?? "", plan.review[c]?.reason ?? ""].map((x) => el("td", { text: x }))));
    section("4b. Evaluation", rt, para("Challenges", f.challenges), para("How I overcame them", f.overcome), para("Strengths", f.strengths), para("How well I managed my project", f.managed), ...(f.improve ? [para("Improvements", f.improve)] : []), para("How the AI tutor helped", f.aiUse));
    const lt = el("table");
    lt.append(el("tr", {}, ...["Date and stage", "My question", "What the AI said", "How I checked it", "Was it right?"].map((h) => el("th", { text: h }))));
    for (const e of logEntries) lt.append(el("tr", {}, ...[`${formatDate(e.created)}\n${e.taskTitle}`, e.question, e.aiReply, e.checked, `${VERDICTS[e.verdict] ?? "Not finished"}${e.verdictWhy ? "\n" + e.verdictWhy : ""}`].map((x) => el("td", { text: x }))));
    section("AI log (project)", lt);
  }

  return { plan, render, renderStepper, portfolioHtml, savePlan: () => savePlan(plan) };
}
