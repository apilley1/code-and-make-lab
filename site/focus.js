// Focus streak: a gentle timer in the menu bar. It counts the minutes a student
// keeps this site open in front of them. Switching to another tab (or app)
// starts a new streak. Links to the AI tutor, MakeCode and micro:bit help count
// as on task.
// It never locks, hides or penalises anything. Everything stays in this
// browser, and goes into the student's "all my work" file.
import { classSetting } from "./class-settings.js";
import { tutorUrl } from "./tutors.js";

export const FOCUS_KEY = "code-and-make-lab:focus";
const BEAT_MS = 2000;            // how often a visible page records itself
const SAME_VISIT_MS = 6000;      // a gap shorter than this is moving between pages of the site
const NEW_SESSION_MS = 30 * 60e3; // away longer than this: a new session, not a tab switch
const ON_TASK_MAX_MS = 30 * 60e3; // on-task time away counts up to this
const MILESTONES = [10, 20, 30, 45, 60];

// Hosts that count as on task when a link to them is opened.
export const ON_TASK_HOSTS = ["cogniti.ai", "microbit.org", "makecode.com", "makecode.microbit.org", "python.microbit.org"];

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } }

export function loadFocus() {
  let s;
  try { s = JSON.parse(lsGet(FOCUS_KEY)); } catch { s = null; }
  return s && typeof s === "object" ? { days: {}, ...s } : { days: {} };
}
const save = (s) => lsSet(FOCUS_KEY, JSON.stringify(s));

export const dayKey = (t = Date.now()) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const today = (s, t) => (s.days[dayKey(t)] ??= { focusMs: 0, switches: 0, bestMs: 0, streaks: 0 });
export const mins = (ms) => Math.floor((ms ?? 0) / 60000);

export function isOnTaskUrl(href) {
  try {
    const u = new URL(href, location.href);
    if (u.origin === location.origin) return true;
    // The class's own AI tutors count too, whatever AI tool the school uses
    // (only those exact tutor links, not the whole AI site).
    for (const which of ["coding", "robot"]) {
      const t = tutorUrl(which);
      if (!t) continue;
      const tu = new URL(t);
      if (u.origin === tu.origin && u.pathname.startsWith(tu.pathname)) return true;
    }
    return ON_TASK_HOSTS.some((h) => u.hostname === h || u.hostname.endsWith("." + h));
  } catch { return false; }
}

// One step of the streak, run while the page is visible. Exported for tests.
// Returns what happened: "start", "continue", "on-task", "switch" or "new-session".
export function step(s, now) {
  const gap = s.lastSeen ? now - s.lastSeen : Infinity;
  let what = "continue";
  if (!s.streakStart || gap === Infinity) {
    what = "start";
  } else if (gap > SAME_VISIT_MS) {
    if (gap > NEW_SESSION_MS) what = "new-session";
    else if ((s.onTaskUntil ?? 0) >= s.lastSeen) what = "on-task";
    else what = "switch";
  }
  const day = today(s, now);
  if (what === "continue") day.focusMs += Math.min(gap, SAME_VISIT_MS);
  if (what === "on-task") day.focusMs += Math.min(gap, ON_TASK_MAX_MS);
  if (what === "switch") day.switches++;
  if (what === "start" || what === "switch" || what === "new-session") {
    s.streakStart = now;
    s.milestone = 0;
    day.streaks++;
  }
  s.onTaskUntil = 0;
  s.lastSeen = now;
  day.bestMs = Math.max(day.bestMs, now - s.streakStart);
  return what;
}

// Adds days from a file without losing what's in this browser.
export function mergeFocus(days) {
  if (!days || typeof days !== "object") return;
  const s = loadFocus();
  for (const [k, v] of Object.entries(days)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v !== "object") continue;
    const here = s.days[k];
    if (!here || (v.focusMs ?? 0) > (here.focusMs ?? 0)) s.days[k] = { focusMs: +v.focusMs || 0, switches: +v.switches || 0, bestMs: +v.bestMs || 0, streaks: +v.streaks || 0 };
  }
  save(s);
}
// What goes into the "all my work" file.
export const focusForFile = () => ({ days: loadFocus().days });

// ---------- the menu bar timer ----------
export function startFocus({ nav, page, toast }) {
  if (!classSetting("focusStreak") || !nav || page === "teacher" || page === "teachers" || page === "aiTutor") return null;

  const pill = document.createElement("button");
  pill.type = "button";
  pill.id = "focus-pill";
  pill.className = "focus-pill";
  pill.setAttribute("aria-haspopup", "dialog");
  pill.title = "Your focus streak: what is this?";
  nav.appendChild(pill);

  let lastWhat = "";
  const render = (s) => {
    const m = mins(Date.now() - s.streakStart);
    pill.innerHTML = `<span class="focus-dot" aria-hidden="true"></span><span>Focus</span> <strong>${m}</strong>&nbsp;min`;
    pill.setAttribute("aria-label", `Focus ${m} min: your focus streak. What is this?`);
  };
  const beat = () => {
    if (document.visibilityState !== "visible") return;
    const s = loadFocus();
    const what = step(s, Date.now());
    const streakMin = mins(Date.now() - s.streakStart);
    const next = MILESTONES.find((x) => x > (s.milestone ?? 0) && streakMin >= x);
    if (next) {
      s.milestone = next;
      toast?.(`${next} minutes of focus. Nice work!`, 5000);
    }
    save(s);
    if (what === "switch" && lastWhat) toast?.("Welcome back. A new focus streak has started.", 5000);
    lastWhat = what;
    render(s);
  };

  // Mark on-task links just before they open, so leaving for them doesn't count as a switch.
  const markOnTask = () => { const s = loadFocus(); s.onTaskUntil = Date.now() + 10000; save(s); };
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (a && isOnTaskUrl(a.href)) markOnTask();
  }, true);
  window.addEventListener("focus-on-task", markOnTask);

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      const s = loadFocus();
      if (s.lastSeen && Date.now() - s.lastSeen <= SAME_VISIT_MS) { s.lastSeen = Date.now(); save(s); }
    } else beat();
  });
  window.addEventListener("pagehide", () => { const s = loadFocus(); if (document.visibilityState === "visible") { s.lastSeen = Date.now(); save(s); } });

  pill.addEventListener("click", () => showFocusDialog());
  beat();
  setInterval(beat, BEAT_MS);
  return pill;
}

function showFocusDialog() {
  const s = loadFocus();
  const day = s.days[dayKey()] ?? { focusMs: 0, switches: 0, bestMs: 0 };
  const dlg = document.createElement("dialog");
  dlg.className = "site-dialog focus-dialog";
  dlg.setAttribute("aria-labelledby", "focus-title");
  dlg.innerHTML = `
    <h2 id="focus-title">Your focus streak</h2>
    <p>This counts the minutes you keep working on this site. If you switch to another tab or app, a new streak starts. Opening the AI tutor, MakeCode or micro:bit help counts as working.</p>
    <dl class="focus-stats">
      <div><dt>This streak</dt><dd>${mins(Date.now() - s.streakStart)} min</dd></div>
      <div><dt>Best streak today</dt><dd>${mins(day.bestMs)} min</dd></div>
      <div><dt>Focused today</dt><dd>${mins(day.focusMs)} min</dd></div>
      <div><dt>Tab switches today</dt><dd>${day.switches}</dd></div>
    </dl>
    <p class="focus-small">It's only a nudge: nothing is locked and nothing is sent anywhere. It's saved in this browser and in your "all my work" file, so your teacher can see it if you hand that in.</p>
    <div class="site-dialog-row"><button type="button" class="site-btn">OK</button></div>`;
  document.body.appendChild(dlg);
  dlg.querySelector("button").addEventListener("click", () => dlg.close());
  dlg.addEventListener("close", () => dlg.remove());
  dlg.showModal();
  dlg.querySelector("button").focus();
}
