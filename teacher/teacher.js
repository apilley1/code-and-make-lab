// Review student work: read "all my work" files in this browser (nothing is uploaded or kept).
import { renderSummary } from "../js/summary.js";

const APP_IDS = ["code-and-make-lab"];
const $ = (id) => document.getElementById(id);
let students = [];

function show(i) {
  renderSummary($("summary"), students[i].data);
  for (const [j, b] of [...$("students").children].entries()) b.setAttribute("aria-pressed", String(j === i));
  $("print").hidden = false;
}

$("files").addEventListener("change", async (e) => {
  const files = [...(e.target.files ?? [])];
  const bad = [];
  for (const f of files) {
    try {
      const data = JSON.parse(await f.text());
      if (!APP_IDS.includes(data?.app)) throw new Error();
      students.push({ name: data.profile?.name || f.name, data });
    } catch { bad.push(f.name); }
  }
  e.target.value = "";
  students.sort((a, b) => a.name.localeCompare(b.name));
  $("students").replaceChildren(...students.map((s, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = s.name + (s.data.profile?.className ? ` (${s.data.profile.className})` : "");
    b.addEventListener("click", () => show(i));
    return b;
  }));
  $("msg").textContent = `${students.length} student file${students.length === 1 ? "" : "s"} open.` + (bad.length ? ` Couldn't read: ${bad.join(", ")} (not "all my work" files).` : "");
  if (students.length) show(0);
});
$("print").addEventListener("click", () => window.print());
