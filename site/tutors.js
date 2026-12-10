// Which AI tutor links students see.
// 1. A school's own tutors (any AI tool the school uses), if a teacher's class link set them in this browser
//    (?coding-tutor=...&robot-tutor=... on any page of the site).
// 2. Otherwise the links in site/settings.js.
// The page never sends anything to a tutor: these are only links.
import { site } from "./settings.js";

const KEY = "code-and-make-lab:school-tutors";
export const PARAMS = { coding: "coding-tutor", robot: "robot-tutor" };

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { /* storage blocked */ } }

// "known" for an https link to a listed education AI tool (or a sub-domain of
// one), "other" for any other https link when settings allow it, else false.
export function tutorUrlKind(url) {
  try {
    const u = new URL(String(url).trim());
    if (u.protocol !== "https:" || u.username || u.password) return false;
    if ((site.tutorHosts ?? []).some((h) => u.hostname === h || u.hostname.endsWith("." + h))) return "known";
    return site.otherTutorHosts ? "other" : false;
  } catch {
    return false;
  }
}
export const isAllowedTutorUrl = (url) => !!tutorUrlKind(url);
export const tutorHost = (url) => { try { return new URL(url).hostname; } catch { return ""; } };

function readSchool() {
  try { return JSON.parse(lsGet(KEY)) ?? {}; } catch { return {}; }
}

export function schoolTutors() {
  return site.allowSchoolTutors ? readSchool() : {};
}

export function tutorUrl(which) {
  const school = schoolTutors()[which];
  if (school && isAllowedTutorUrl(school)) return school;
  return String((which === "robot" ? site.robotTutorUrl : site.codingTutorUrl) ?? "").trim();
}

export function forgetSchoolTutors() { lsDel(KEY); }

// Builds a class link for teachers (Help page).
export function classLink(base, coding, robot) {
  const u = new URL(base);
  u.search = "";
  u.hash = "";
  if (coding) u.searchParams.set(PARAMS.coding, coding.trim());
  if (robot) u.searchParams.set(PARAMS.robot, robot.trim());
  return u.href;
}

// Runs once, when the first page module loads: take tutor links from a class link.
export const justConnected = (() => {
  if (!site.allowSchoolTutors) return null;
  let params;
  try { params = new URLSearchParams(location.search); } catch { return null; }
  const found = {};
  const rejected = [];
  const unknown = {};
  for (const [which, name] of Object.entries(PARAMS)) {
    if (!params.has(name)) continue;
    const v = params.get(name);
    const kind = tutorUrlKind(v);
    if (kind === "known") found[which] = v.trim();
    else if (kind === "other") unknown[which] = v.trim();
    else rejected.push(which);
    params.delete(name);
  }
  if (!Object.keys(found).length && !rejected.length && !Object.keys(unknown).length) return null;
  if (Object.keys(found).length) lsSet(KEY, JSON.stringify({ ...readSchool(), ...found }));
  const q = params.toString();
  try { history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash); } catch { /* ignore */ }
  return { found, rejected, unknown };
})();

// Saves tutor links the student has confirmed (addresses not on the known list).
export function acceptSchoolTutors(links) { lsSet(KEY, JSON.stringify({ ...readSchool(), ...links })); }
