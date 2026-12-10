// The menu bar shared by every page of the site (coding page, Robot Ready, Help).
// Each page has <nav id="site-nav" data-root="./" data-page="coding|robot|help">.
// data-root is the relative path back to the site's top folder, so the site
// works at any address (its own domain, or a sub-folder).
import { site, ROBOT_UNLOCK_KEY } from "./settings.js";
import { tutorUrl, justConnected, acceptSchoolTutors, tutorHost } from "./tutors.js";
import { settingsFromLink } from "./class-settings.js";
import { startFocus } from "./focus.js";
import { school, schoolCode } from "./school.js";

const nav = document.getElementById("site-nav");
const root = nav?.dataset.root ?? "./";
const page = nav?.dataset.page ?? "";
let focusPill = null;

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } }

const robotCode = schoolCode("robotReadyCode", site.robotReadyCode);

export function robotUnlocked() {
  return !robotCode || lsGet(ROBOT_UNLOCK_KEY) === "yes";
}
export function tryRobotCode(code) {
  const norm = (s) => String(s).trim().toUpperCase();
  if (robotCode && norm(code) === norm(robotCode)) {
    lsSet(ROBOT_UNLOCK_KEY, "yes");
    return true;
  }
  return false;
}

async function tutorLinks() {
  return { coding: tutorUrl("coding"), robot: tutorUrl("robot") };
}

// ---------- File menu: each page gives its own items with window.site.setFileMenu ----------
let fileMenu = null;
function button(label, run) {
  const b = document.createElement("button");
  b.type = "button";
  b.setAttribute("role", "menuitem");
  b.className = "site-menu-item";
  b.textContent = label;
  b.addEventListener("click", () => { closeAll(); run(); });
  return b;
}
function fileItems() {
  if (!fileMenu) return null;
  const out = [];
  const status = document.createElement("p");
  status.className = "site-menu-note saved";
  status.dataset.fileStatus = "";
  status.textContent = fileMenu.status?.() ?? "";
  out.push(status);
  for (const it of fileMenu.items ?? []) {
    if (it === "-") { const hr = document.createElement("hr"); hr.className = "site-menu-sep"; out.push(hr); continue; }
    out.push(button(it.label, it.run));
  }
  return out;
}

// Small dialogs in the page (never the browser's own alert or confirm).
function askConfirm(text, okLabel = "OK", cancelLabel = "Cancel") {
  return new Promise((resolve) => {
    const dlg = document.createElement("dialog");
    dlg.className = "site-dialog";
    const p = document.createElement("p");
    p.textContent = text;
    const row = document.createElement("div");
    row.className = "site-dialog-row";
    const cancel = document.createElement("button");
    cancel.type = "button"; cancel.className = "site-btn ghost"; cancel.textContent = cancelLabel;
    const ok = document.createElement("button");
    ok.type = "button"; ok.className = "site-btn"; ok.textContent = okLabel;
    row.append(cancel, ok);
    dlg.append(p, row);
    document.body.appendChild(dlg);
    const done = (v) => { dlg.close(); dlg.remove(); resolve(v); };
    ok.addEventListener("click", () => done(true));
    cancel.addEventListener("click", () => done(false));
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); done(false); });
    dlg.showModal();
    ok.focus();
  });
}
let toastTimer = null;
function toast(text, ms = 6000) {
  let t = document.getElementById("site-toast");
  if (!t) {
    t = document.createElement("div");
    t.id = "site-toast";
    t.className = "site-toast";
    t.setAttribute("role", "status");
    document.body.appendChild(t);
  }
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}
// Lets a page pick a file (.py, .json ...) without its own <input>.
function pickFile(accept) {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = accept;
    input.hidden = true;
    input.addEventListener("change", () => { resolve(input.files?.[0] ?? null); input.remove(); });
    document.body.appendChild(input);
    input.click();
  });
}
// File names students will recognise in Downloads: Name-what-2027-02-14.ext
export function niceFileName(parts, ext) {
  const date = new Date();
  const d = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  const bits = [...parts, d].map((x) => String(x ?? "").trim().replace(/[^\w-]+/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "")).filter(Boolean);
  return `${bits.join("-")}.${ext}`;
}

window.site = {
  setFileMenu(m) { fileMenu = m; build(); },
  refreshFileStatus() {
    const el = nav?.querySelector("[data-file-status]");
    if (el && fileMenu) el.textContent = fileMenu.status?.() ?? "";
  },
  confirm: askConfirm,
  toast,
  pickFile,
  niceFileName,
};

// A link to a place in a page: { page, hash }. Links to the page we're on
// send a "site:go" event instead of reloading, so the page can switch view.
function item(label, target, extra = {}) {
  const a = document.createElement("a");
  a.setAttribute("role", "menuitem");
  a.textContent = label;
  if (extra.external) {
    a.href = target;
    a.target = extra.windowName ?? "_blank";
    a.rel = "noopener";
    a.textContent = `${label} ↗`;
    a.title = "Opens in a new tab";
    return a;
  }
  const paths = { home: "", schoolHome: school?.home ?? "", coding: "code.html", robot: "robot-ready/", help: "help/", cards: "cards/", progress: "progress/", teacher: "teacher/", teachers: "teachers/", aiTutor: "teachers/ai-tutor/", privacy: "privacy/", about: "about/" };
  a.href = `${root}${paths[target.page]}${target.hash ? "#" + target.hash : ""}`;
  if (extra.newTab) {
    a.target = "cml-code-cards";
    a.textContent = `${label} ↗`;
    a.title = "Opens in a new tab, so your code stays open";
  }
  if (target.page === page) {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      closeAll();
      history.replaceState(null, "", target.hash ? `#${target.hash}` : location.pathname);
      window.dispatchEvent(new CustomEvent("site:go", { detail: target.hash ?? "" }));
    });
  }
  return a;
}

function menu(id, label, items, { current = false, note = "" } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "site-menu";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = `menu-${id}`;
  btn.className = "site-menu-btn";
  btn.setAttribute("aria-haspopup", "menu");
  btn.setAttribute("aria-expanded", "false");
  if (current) btn.setAttribute("aria-current", "page");
  btn.innerHTML = `<span>${label}</span><span class="caret" aria-hidden="true">▾</span>`;
  const list = document.createElement("div");
  list.className = "site-menu-list";
  list.setAttribute("role", "menu");
  list.setAttribute("aria-labelledby", btn.id);
  list.hidden = true;
  if (note) {
    const p = document.createElement("p");
    p.className = "site-menu-note";
    p.textContent = note;
    list.appendChild(p);
  }
  for (const it of items) list.appendChild(it);
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    const open = list.hidden;
    closeAll();
    list.hidden = !open;
    btn.setAttribute("aria-expanded", String(open));
    if (open) { window.site.refreshFileStatus(); list.querySelector("a, button")?.focus(); }
  });
  wrap.append(btn, list);
  return wrap;
}

function closeAll() {
  nav?.querySelectorAll(".site-menu-list").forEach((l) => (l.hidden = true));
  nav?.querySelectorAll(".site-menu-btn").forEach((b) => b.setAttribute("aria-expanded", "false"));
}

async function build() {
  if (!nav) return;
  const tutors = await tutorLinks();
  const unlocked = robotUnlocked();

  const coding = [
    item("Skills tasks", { page: "coding", hash: "skills" }),
    item("Guided: Virtual pet", { page: "coding", hash: "pet" }),
    item("Guided: Night light", { page: "coding", hash: "task-guided-night-light" }),
    item("Guided: Reaction game", { page: "coding", hash: "task-guided-reaction-game" }),
    item("Guided: Radio messages", { page: "coding", hash: "task-guided-radio" }),
    item("Project", { page: "coding", hash: "project" }),
    item("Ask the AI", { page: "coding", hash: "ask" }),
    item("Code cards: blocks and Python", { page: "cards", hash: "" }, { newTab: page === "coding" }),
  ];
  if (tutors.coding) coding.push(item("Coding AI tutor", tutors.coding, { external: true, windowName: "coding-ai-tutor" }));

  const robot = unlocked
    ? [
        item("Free play", { page: "robot", hash: "free" }),
        item("Challenge 1: Pick and place", { page: "robot", hash: "c1" }),
        item("Challenge 2: Stack three", { page: "robot", hash: "c2" }),
        item("Challenge 3: Only if it is there", { page: "robot", hash: "c3" }),
        ...(tutors.robot ? [item("Robot Ready AI tutor", tutors.robot, { external: true, windowName: "robot-ai-tutor" })] : []),
      ]
    : [item("Enter the class code", { page: "robot", hash: "" })];

  const logs = [
    item("My progress", { page: "progress", hash: "" }),
    item("Coding AI log", { page: "coding", hash: "log" }),
  ];
  if (unlocked) logs.push(item("Robot Ready AI log", { page: "robot", hash: "log" }));

  const help = [
    ...(school ? [item("My booklet, lesson by lesson", { page: "schoolHome", hash: "booklet" })] : []),
    item("Help for students", { page: "help", hash: "students" }),
    item("Saving and managing files", { page: "help", hash: "saving" }),
    item("Connecting your micro:bit", { page: "help", hash: "microbit" }),
    item("Robot Ready: testing in simulation", { page: "help", hash: "simulation" }),
    item("For teachers", { page: "help", hash: "teachers" }),
    item("Set up your AI tutor (teachers)", { page: "aiTutor", hash: "" }),
    item("Connect your school's AI tutors", { page: "help", hash: "connect" }),
    item("Review student work (teachers)", { page: "teacher", hash: "" }),
    item("Getting started for teachers", { page: "teachers", hash: "" }),
    item("About and privacy", { page: "about", hash: "" }),
  ];

  nav.setAttribute("aria-label", "Site menu");
  nav.classList.add("site-nav");
  const file = fileItems();
  nav.replaceChildren(
    ...(file ? [menu("file", "File", file)] : []),
    menu("coding", "Coding", coding, { current: page === "coding" || page === "cards" }),
    menu("robot", unlocked ? "Robot Ready" : "🔒 Robot Ready", robot, {
      current: page === "robot",
      note: unlocked ? "" : (school?.robotLockNote ?? "Robot Ready opens later in the unit. Your teacher will give you the class code."),
    }),
    menu("log", "My work", logs, { current: page === "progress" }),
    menu("help", "Help", help, { current: ["help", "teacher", "teachers", "aiTutor", "about", "privacy"].includes(page) }),
    ...(focusPill ? [focusPill] : []),
  );
}

document.addEventListener("click", (e) => { if (!nav?.contains(e.target)) closeAll(); });
// Keyboard: arrow keys move through an open menu, and between the menu buttons.
nav?.addEventListener("keydown", (e) => {
  const buttons = [...nav.querySelectorAll(".site-menu-btn")];
  const openList = nav.querySelector(".site-menu-list:not([hidden])");
  const items = openList ? [...openList.querySelectorAll("a, button:not([disabled])")] : [];
  const i = items.indexOf(document.activeElement);
  const b = buttons.indexOf(document.activeElement.closest(".site-menu")?.querySelector(".site-menu-btn"));
  if (openList && ["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
    e.preventDefault();
    const next = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1
      : (i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  } else if (!openList && e.key === "ArrowDown" && document.activeElement.classList.contains("site-menu-btn")) {
    e.preventDefault();
    document.activeElement.click();
  } else if (["ArrowRight", "ArrowLeft"].includes(e.key) && b !== -1) {
    e.preventDefault();
    const wasOpen = !!openList;
    closeAll();
    const target = buttons[(b + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length];
    if (wasOpen) target.click(); else target.focus();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav?.querySelector(".site-menu-list:not([hidden])")) {
    const open = nav.querySelector('.site-menu-btn[aria-expanded="true"]');
    closeAll();
    open?.focus();
  }
});

// Robot Ready lock screen (only on the Robot Ready page).
function robotLock() {
  if (page !== "robot" || robotUnlocked()) return;
  const box = document.createElement("div");
  box.id = "robot-lock";
  box.className = "site-lock";
  box.innerHTML = `
    <form class="site-lock-card" novalidate>
      <h2>Robot Ready is locked</h2>
      <p>${school?.robotLockNote ?? "Robot Ready opens later in the unit. When it's time, your teacher will give you the class code."}</p>
      <label for="robot-code">Class code</label>
      <div class="site-lock-row">
        <input id="robot-code" type="text" autocomplete="off" spellcheck="false">
        <button type="submit">Open Robot Ready</button>
      </div>
      <p class="site-lock-msg" role="status"></p>
      <p><a href="${root}code.html">Back to coding</a></p>
    </form>`;
  document.body.appendChild(box);
  document.body.classList.add("locked");
  // Keep the menu bar usable above the lock screen.
  box.style.top = `${document.querySelector("header")?.offsetHeight ?? 0}px`;
  const form = box.querySelector("form");
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (tryRobotCode(box.querySelector("#robot-code").value)) {
      location.reload();
    } else {
      box.querySelector(".site-lock-msg").textContent = "That code didn't work. Check it with your teacher.";
    }
  });
  box.querySelector("#robot-code").focus();
}

robotLock();
build();
focusPill = startFocus({ nav, page, toast });
if (settingsFromLink) {
  const said = Object.entries(settingsFromLink).map(([k, v]) => `${k === "pacing" ? "Pacing" : "Focus streak"} ${v ? "on" : "off"}`).join(", ");
  toast(`Your teacher's class settings are set in this browser: ${said}.`, 8000);
}
try {
  if (sessionStorage.getItem("code-and-make-lab:tutor-connected")) {
    sessionStorage.removeItem("code-and-make-lab:tutor-connected");
    toast("Your class AI tutor is connected. The \"AI tutor\" links now open your school's tutor.", 9000);
  }
} catch { /* ignore */ }
if (justConnected) {
  const { found, unknown, rejected } = justConnected;
  const connected = () => toast("Your class AI tutor is connected. The \"AI tutor\" links now open your school's tutor.", 9000);
  const refused = () => toast("That class link has an AI tutor address this site doesn't accept. Check the link with your teacher.", 9000);
  const others = Object.values(unknown);
  if (others.length) {
    // Not on the list of known education AI tools: the student confirms first.
    const hosts = [...new Set(others.map(tutorHost))].join(" and ");
    askConfirm(`This class link sets your AI tutor to a website at ${hosts}. Only say yes if your teacher gave you this link.`, "Yes, use it", "No")
      .then((yes) => {
        if (yes) {
          // The page reads its tutor links when it loads, so load it again.
          acceptSchoolTutors(unknown);
          try { sessionStorage.setItem("code-and-make-lab:tutor-connected", "yes"); } catch { /* ignore */ }
          location.reload();
        }
        else if (Object.keys(found).length) connected();
        else toast("OK, your AI tutor wasn't changed.", 6000);
      });
  } else if (Object.keys(found).length) connected();
  else if (rejected.length) refused();
}
