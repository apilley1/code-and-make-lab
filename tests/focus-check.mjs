// Focus streak logic (site/focus.js step()). Run: node tests/focus-check.mjs
import { step, mins, dayKey } from "../site/focus.js";
let fails = 0;
const ok = (name, cond) => { console.log(`${cond ? "PASS" : "FAIL"} ${name}`); if (!cond) fails++; };
const t0 = new Date(2026, 11, 10, 9, 0, 0).getTime();
const s = { days: {} };
ok("first visit starts a streak", step(s, t0) === "start");
let t = t0;
for (let i = 0; i < 300; i++) { t += 2000; step(s, t); } // 10 minutes of heartbeats
const d = () => s.days[dayKey(t0)];
ok("10 minutes counted", mins(d().focusMs) === 10 && mins(t - s.streakStart) === 10);
t += 4000; ok("moving between pages of the site continues", step(s, t) === "continue");
t += 60000; ok("a minute away in another tab is a switch", step(s, t) === "switch");
ok("switch counted", d().switches === 1);
ok("best streak kept", mins(d().bestMs) === 10);
ok("time in the other tab is not counted", mins(d().focusMs) === 10);
s.onTaskUntil = t + 10000; t += 5 * 60000;
ok("away on an on-task link continues the streak", step(s, t) === "on-task");
ok("on-task time counts", mins(d().focusMs) === 15);
ok("streak keeps going after on-task", s.streakStart < t - 60000);
t += 2 * 3600e3; ok("a long break is a new session, not a switch", step(s, t) === "new-session" && d().switches === 1);
if (fails) { console.log(`${fails} failed`); process.exit(1); } else console.log("All focus checks pass");
