// Class settings: the defaults in settings.js, changed for one class by a
// teacher's class link (?focus=on|off&pacing=on|off on any page of the site).
// Stored in this browser only.
import { classDefaults } from "./settings.js";

const KEY = "code-and-make-lab:class-settings";
export const SETTING_PARAMS = { focus: "focusStreak", pacing: "pacing" };

function lsGet(k) { try { return localStorage.getItem(k); } catch { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } }
function lsDel(k) { try { localStorage.removeItem(k); } catch { /* storage blocked */ } }
function readSaved() { try { return JSON.parse(lsGet(KEY)) ?? {}; } catch { return {}; } }

// Runs once when the module loads: take settings from a class link.
export const settingsFromLink = (() => {
  let params;
  try { params = new URLSearchParams(location.search); } catch { return null; }
  const found = {};
  for (const [param, name] of Object.entries(SETTING_PARAMS)) {
    if (!params.has(param)) continue;
    const v = String(params.get(param)).toLowerCase();
    if (v === "on" || v === "off") found[name] = v === "on";
    params.delete(param);
  }
  if (!Object.keys(found).length) return null;
  lsSet(KEY, JSON.stringify({ ...readSaved(), ...found }));
  const q = params.toString();
  try { history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash); } catch { /* ignore */ }
  return found;
})();

export function classSetting(name) {
  const saved = readSaved();
  return name in saved ? !!saved[name] : !!classDefaults[name];
}
export function classSettingsChanged() { return Object.keys(readSaved()).length > 0; }
export function resetClassSettings() { lsDel(KEY); }
