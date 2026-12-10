// Code and Make Lab logo mark and footer, shared by every page.
// Mark: schoolcad.com's blue rounded square, with code brackets drawn as joined nodes.
export const MARK = `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
  <rect x="2" y="2" width="44" height="44" rx="11" fill="#2a55c9"/>
  <polyline points="18,14 9,24 18,34" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <polyline points="30,14 39,24 30,34" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  <g fill="#2a55c9" stroke="#fff" stroke-width="1.7"><circle cx="9" cy="24" r="2.75"/><circle cx="39" cy="24" r="2.75"/><circle cx="24" cy="24" r="3.2"/></g>
</svg>`;

import { school, siteName } from "./school.js";

// A school edition (site/school.js) shows the school's own name in the tab title.
if (school) document.title = document.title.replace("Code and Make Lab", siteName);

// Fills <a class="cml-brand" data-section="Robot Ready"> with the mark and name.
for (const a of document.querySelectorAll(".cml-brand")) {
  const section = a.dataset.section;
  // The link's name is its visible text plus a hidden "home", so it reads the way it looks.
  a.innerHTML = `${MARK}<span class="cml-name">${siteName}${school ? `<small class="cml-school">${school.tagline}</small>` : ""}</span>${section ? `<span class="cml-section"><span class="cml-hide">: </span>${section}</span>` : ""}<span class="cml-hide">, home</span>`;
  a.removeAttribute("aria-label");
}

// Footer on content pages: <footer class="cml-footer" data-root="../"></footer>
for (const f of document.querySelectorAll("footer.cml-footer")) {
  const r = f.dataset.root ?? "./";
  if (school) { f.innerHTML = schoolFooter(r); continue; }
  f.innerHTML = `
  <style>.cml-footer .cml-wrap { grid-template-columns: 2fr 1fr 1fr 1fr; } @media (max-width: 900px) { .cml-footer .cml-wrap { grid-template-columns: 1fr 1fr; } } @media (max-width: 560px) { .cml-footer .cml-wrap { grid-template-columns: 1fr; } }</style>
  <div class="cml-wrap">
    <div>
      <a class="cml-brand" href="${r}">${MARK}<span class="cml-name">Code and Make Lab</span></a>
      <p>Free micro:bit coding for schools: step-by-step tutorials, a design project, an AI tutor that helps students think, and a robot arm simulator. Works with the BBC micro:bit. Made in Australia.</p>
    </div>
    <div><h2>Learn</h2><ul>
      <li><a href="${r}code.html#skills">Skills tasks</a></li>
      <li><a href="${r}code.html#pet">Guided projects</a></li>
      <li><a href="${r}progress/">My progress</a></li>
      <li><a href="${r}cards/">Code cards</a></li>
      <li><a href="${r}robot-ready/">Robot Ready</a></li>
    </ul></div>
    <div><h2>Help</h2><ul>
      <li><a href="${r}help/#students">Help for students</a></li>
      <li><a href="${r}help/#microbit">Connecting your micro:bit</a></li>
      <li><a href="${r}help/#teachers">For teachers</a></li>
      <li><a href="${r}teachers/ai-tutor/">Set up your AI tutor</a></li>
      <li><a href="${r}help/#connect">Connect your school's AI tutors</a></li>
    </ul></div>
    <div><h2>About</h2><ul>
      <li><a href="${r}">Home</a></li>
      <li><a href="${r}teachers/">For teachers</a></li>
      <li><a href="${r}privacy/">Privacy</a></li>
      <li><a href="${r}about/">About and credits</a></li>
    </ul></div>
  </div>
  <div class="cml-legal">
    <p>We acknowledge the Traditional Custodians of the lands on which we live, learn and work, and pay our respects to Elders past and present.</p>
    <p>micro:bit is a trademark of the Micro:bit Educational Foundation. Code and Make Lab is independent and not endorsed by the Foundation. MakeCode is a Microsoft project. Fonts and open-source parts are used under their licences.</p>
  </div>`;
}

function schoolFooter(r) {
  return `
  <style>.cml-footer .cml-wrap { grid-template-columns: 2fr 1fr 1fr 1fr; } @media (max-width: 900px) { .cml-footer .cml-wrap { grid-template-columns: 1fr 1fr; } } @media (max-width: 560px) { .cml-footer .cml-wrap { grid-template-columns: 1fr; } }</style>
  <div class="cml-wrap">
    <div>
      <a class="cml-brand" href="${r}">${MARK}<span class="cml-name">${siteName}</span></a>
      <p>${school.course} at ${school.schoolName}. Code your micro:bit, plan your project, ask the class AI tutor and keep your AI log. Your work stays in this browser until you download it.</p>
    </div>
    <div><h2>Learn</h2><ul>
      <li><a href="${r}${school.home}#booklet">My booklet, lesson by lesson</a></li>
      <li><a href="${r}code.html#skills">Skills tasks</a></li>
      <li><a href="${r}code.html#pet">The guided tutorial</a></li>
      <li><a href="${r}code.html#project">My project</a></li>
      <li><a href="${r}robot-ready/">Robot Ready</a></li>
    </ul></div>
    <div><h2>Help</h2><ul>
      <li><a href="${r}help/#students">Help for students</a></li>
      <li><a href="${r}help/#saving">Saving my work</a></li>
      <li><a href="${r}help/#microbit">Connecting my micro:bit</a></li>
      <li><a href="${r}cards/">Code cards</a></li>
      <li><a href="${r}progress/">My progress</a></li>
    </ul></div>
    <div><h2>Teachers</h2><ul>
      <li><a href="${r}${school.home}#staff">Notes for ${school.schoolName} staff</a></li>
      <li><a href="${r}teacher/">Review student work</a></li>
      <li><a href="${r}help/#teachers">Class codes and settings</a></li>
      <li><a href="${r}privacy/">Privacy</a></li>
    </ul></div>
  </div>
  <div class="cml-legal">
    <p>We acknowledge the Traditional Custodians of the lands on which we live, learn and work, and pay our respects to Elders past and present.</p>
    <p>${siteName} is the ${school.schoolName} edition of <a href="https://codeandmakelab.com/">Code and Make Lab</a>. micro:bit is a trademark of the Micro:bit Educational Foundation; this site is independent and not endorsed by the Foundation. MakeCode is a Microsoft project.</p>
  </div>`;
}
