// Teacher tool on the Help page: make a class link that connects a school's own AI tutors (any AI tool the school uses).
import { isAllowedTutorUrl, tutorUrlKind, tutorHost, classLink, schoolTutors, forgetSchoolTutors, tutorUrl } from "../site/tutors.js";

const $ = (id) => document.getElementById(id);
// Class links open the coding page.
const siteHome = new URL("../code.html", location.href).href;

function showCurrent() {
  const s = schoolTutors();
  const mine = s.coding || s.robot;
  $("t-current").textContent = mine
    ? `In this browser, the AI tutor buttons open your school's tutors (coding: ${tutorUrl("coding") || "none"}; Robot Ready: ${tutorUrl("robot") || "none"}).`
    : "In this browser, the AI tutor buttons open the site's default tutors.";
  $("t-forget").hidden = !mine;
}

$("connect-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const coding = $("t-coding").value.trim();
  const robot = $("t-robot").value.trim();
  const bad = [];
  const focus = $("t-focus").value;
  const pacing = $("t-pacing").value;
  if (!coding && !robot && !focus && !pacing) bad.push("Paste a tutor link or choose a class setting.");
  if (coding && !isAllowedTutorUrl(coding)) bad.push("The coding tutor link must be a full web address starting with https://.");
  if (robot && !isAllowedTutorUrl(robot)) bad.push("The Robot Ready tutor link must be a full web address starting with https://.");
  $("t-msg").textContent = bad.join(" ");
  if (bad.length) { $("t-out").hidden = true; return; }
  const u = new URL(classLink(siteHome, coding, robot));
  if (focus) u.searchParams.set("focus", focus);
  if (pacing) u.searchParams.set("pacing", pacing);
  const link = u.href;
  const other = [coding, robot].filter((x) => x && tutorUrlKind(x) === "other").map(tutorHost);
  $("t-msg").textContent = other.length
    ? `${[...new Set(other)].join(" and ")} isn't on the site's list of education AI tools, so students will be asked to confirm it the first time they open the link. Check the link works for students before you share it.`
    : "";
  $("t-link").value = link;
  $("t-try").href = link;
  $("t-out").hidden = false;
});

$("t-copy").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("t-link").value);
    $("t-msg").textContent = "Copied. Paste it on your LMS page for your class.";
  } catch {
    $("t-link").select();
    $("t-msg").textContent = "Press Ctrl+C to copy the selected link.";
  }
});

$("t-forget").addEventListener("click", () => {
  forgetSchoolTutors();
  showCurrent();
  window.site?.toast("This browser now uses the site's default AI tutors.");
});

showCurrent();

// Menu links to this page (Help menu) scroll to their section.
window.addEventListener("site:go", (e) => document.getElementById(e.detail)?.scrollIntoView({ behavior: "smooth", block: "start" }));
