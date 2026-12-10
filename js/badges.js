// Badges: one for each finished tutorial, guided project and the design project.
// A badge is earned, never taken away, and is worked out from the student's
// own progress (so it travels in the "all my work" file with no extra data).
// Each badge is a micro:bit LED picture (5 rows of 0-9 brightness).
import { TASKS, stepsKey } from "./tasks.js";
import { STAGES } from "./project-steps.js";
import { stageDone } from "./project-ui.js";

// The order tasks are meant to be done in (also used by teacher pacing).
export const TASK_ORDER = [
  "ipo-name-badge", "algorithm-animation", "selection-mood", "iteration-counter", "review-dice",
  "pixel-pet", "guided-night-light", "guided-reaction-game", "guided-radio",
];

export const BADGES = {
  "ipo-name-badge": { name: "Name badge", colour: "#2a55c9", leds: "99999:90009:90909:90009:99999" },
  "algorithm-animation": { name: "Animator", colour: "#2a55c9", leds: "00900:09990:99999:09990:00900" },
  "selection-mood": { name: "Decision maker", colour: "#2a55c9", leds: "00000:09090:00000:90009:09990" },
  "iteration-counter": { name: "Loop counter", colour: "#2a55c9", leds: "09990:90009:90009:90009:09990" },
  "review-dice": { name: "Code reviewer", colour: "#2a55c9", leds: "99999:90909:99999:90909:99999" },
  "pixel-pet": { name: "Pet keeper", colour: "#8f5600", leds: "09090:99999:99999:09990:00900" },
  "guided-night-light": { name: "Light sensor", colour: "#8f5600", leds: "00900:09990:99999:09990:00900" },
  "guided-reaction-game": { name: "Quick reflexes", colour: "#8f5600", leds: "00990:09900:99999:00990:09900" },
  "guided-radio": { name: "Radio operator", colour: "#8f5600", leds: "90009:09090:00900:00900:00900" },
  project: { name: "Designer", colour: "#23703f", leds: "00009:00090:90900:09000:00000" },
};

export function taskFinished(task, checks) {
  if (!task?.steps) return false;
  const done = checks?.[stepsKey(task)] ?? [];
  return task.steps.every((_, i) => done[i]);
}
export function projectFinished(plan) {
  return !!plan && STAGES.every((s) => stageDone({ fields: {}, checks: {}, built: {}, tests: [], review: {}, ...plan }, s));
}

// [{ id, name, colour, leds, earned, title }]
export function badgeList(checks, plan) {
  const out = TASK_ORDER.map((id) => {
    const task = TASKS.find((t) => t.id === id);
    return { id, ...BADGES[id], earned: taskFinished(task, checks), title: task?.title ?? id };
  });
  out.push({ id: "project", ...BADGES.project, earned: projectFinished(plan), title: "Your design project" });
  return out;
}

// A small badge picture: a rounded shield with the LED picture inside.
export function badgeSvg(b, size = 56) {
  const rows = b.leds.split(":");
  let dots = "";
  rows.forEach((row, y) => [...row].forEach((v, x) => {
    const on = +v > 0;
    dots += `<circle cx="${16 + x * 8}" cy="${16 + y * 8}" r="2.6" fill="${on ? "#ffd54a" : "rgba(255,255,255,0.18)"}"/>`;
  }));
  const fill = b.earned ? b.colour : "#c5cbd6";
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true" focusable="false">
    <path d="M32 3 L57 13 V33 C57 47 46 56 32 61 C18 56 7 47 7 33 V13 Z" fill="${fill}"/>
    <path d="M32 3 L57 13 V33 C57 47 46 56 32 61 C18 56 7 47 7 33 V13 Z" fill="none" stroke="rgba(0,0,0,0.12)" stroke-width="2"/>
    ${b.earned ? dots : dots.replaceAll("#ffd54a", "rgba(255,255,255,0.75)")}
  </svg>`;
}

// A row of badges for a page. Earned ones in colour, the rest grey.
export function renderBadges(root, list) {
  root.innerHTML = "";
  root.classList.add("mb-badge-shelf");
  for (const b of list) {
    const fig = document.createElement("div");
    fig.className = `mb-badge${b.earned ? " earned" : ""}`;
    fig.innerHTML = badgeSvg(b);
    const cap = document.createElement("span");
    cap.className = "mb-badge-name";
    cap.textContent = b.name;
    fig.appendChild(cap);
    fig.title = b.earned ? `${b.name}: you finished ${b.title}` : `${b.name}: finish ${b.title} to earn this badge`;
    fig.setAttribute("role", "img");
    fig.setAttribute("aria-label", fig.title);
    root.appendChild(fig);
  }
}
