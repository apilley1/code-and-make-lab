// Robot Ready: credits and licences (keep in step with CREDITS.md).
export const CREDITS = [
  { what: 'SO-101 robot arm model (URDF and STL meshes, follower arm, "new calibration")', who: 'The Robot Studio and contributors (SO-ARM100 project)', licence: 'Apache License 2.0', link: 'https://github.com/TheRobotStudio/SO-ARM100', file: 'licences/SO-ARM100-LICENSE.txt',
    note: 'Simulation/SO101/so101_new_calib.urdf and its meshes. Changes: meshes simplified to fewer triangles (same shape) and shown in two colours (light grey printed parts, dark servos).' },
  { what: 'three.js (3D graphics), r160, with OrbitControls and STLLoader', who: 'three.js authors (mrdoob and contributors)', licence: 'MIT', link: 'https://github.com/mrdoob/three.js', file: 'licences/three.js-LICENSE.txt' },
  { what: 'urdf-loader 0.13.1 (loads the URDF robot description into three.js)', who: 'Garrett Johnson (gkjohnson) and contributors', licence: 'Apache License 2.0', link: 'https://github.com/gkjohnson/urdf-loaders', file: 'licences/urdf-loader-LICENSE.txt',
    note: 'Change: the COLLADA loader import was removed because only STL meshes are used.' },
  { what: 'Skulpt 1.2.0 (Python interpreter that runs in the browser)', who: 'Scott Graham and the Skulpt contributors', licence: 'MIT', link: 'https://github.com/skulpt/skulpt', file: 'licences/skulpt-LICENSE.txt' },
  { what: 'Nunito font', who: 'The Nunito Project Authors (Vernon Adams, Cyreal, Jacques Le Bailly)', licence: 'SIL Open Font Licence 1.1', link: 'https://github.com/googlefonts/nunito', file: 'licences/font-nunito-OFL.txt' },
  { what: 'Zilla Slab font', who: 'The Mozilla Foundation (designed by Typotheque)', licence: 'SIL Open Font Licence 1.1', link: 'https://github.com/mozilla/zilla-slab', file: 'licences/font-zilla-slab-OFL.txt' },
  { what: 'Caveat font', who: 'The Caveat Project Authors (Impallari Type)', licence: 'SIL Open Font Licence 1.1', link: 'https://github.com/googlefonts/caveat', file: 'licences/font-caveat-OFL.txt' },
  { what: 'JetBrains Mono font', who: 'The JetBrains Mono Project Authors', licence: 'SIL Open Font Licence 1.1', link: 'https://github.com/JetBrains/JetBrainsMono', file: 'licences/font-jetbrains-mono-OFL.txt' },
  { what: 'Fontsource packaging of the fonts above', who: 'Fontsource contributors', licence: 'MIT (packaging); fonts OFL 1.1', link: 'https://github.com/fontsource/fontsource' },
];
export const REFERENCES = [
  { what: 'feetech.js (STS3215 servo SDK for the browser), part of bambot', who: 'Tim Qian (timqian) and contributors', licence: 'Apache License 2.0 (repository); MIT (feetech.js package.json)', link: 'https://github.com/timqian/bambot/tree/main/feetech.js', file: 'licences/bambot-LICENSE.txt',
    note: 'Used as a reference for STS3215 register addresses and packet layout. The real-arm link in Robot Ready was written separately from the public protocol; no code was copied.' },
  { what: 'LeRobot (Feetech motor bus and SO-101 follower definition)', who: 'Hugging Face and contributors', licence: 'Apache License 2.0', link: 'https://github.com/huggingface/lerobot', file: 'licences/lerobot-LICENSE.txt',
    note: 'Reference for motor ids 1 to 6, the 1,000,000 baud default and the calibration convention (middle of range = about 2047 steps). No code copied.' },
  { what: 'LeRobot.js (@lerobot/web)', who: 'Tim Pietrusky and contributors', licence: 'Apache License 2.0', link: 'https://github.com/timpietrusky/lerobot.js', file: 'licences/lerobot.js-LICENSE.txt',
    note: 'Reference for how browser tools calibrate SO-100/SO-101 arms (homing offset to the half-turn position). No code copied.' },
  { what: 'trimesh and fast-simplification (Python)', who: 'Michael Dawson-Haggerty and contributors; PyVista developers', licence: 'MIT', link: 'https://github.com/pyvista/fast-simplification',
    note: 'Used once, offline, to simplify the SO-101 meshes. Not included in the app.' },
];

function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function rows(list) {
  return list.map(c => `<tr><td><strong>${esc(c.what)}</strong>${c.note ? `<br><small>${esc(c.note)}</small>` : ''}</td><td>${esc(c.who)}</td>
    <td>${esc(c.licence)}${c.file ? `<br><a href="${c.file}" target="_blank" rel="noopener">licence text</a>` : ''}</td>
    <td><a href="${c.link}" target="_blank" rel="noopener">${esc(c.link.replace('https://', ''))}</a></td></tr>`).join('');
}
export function renderCredits() {
  return `<p>Robot Ready is built on open-source work. Thank you to everyone below.</p>
  <table><thead><tr><th>Component</th><th>Author</th><th>Licence</th><th>Link</th></tr></thead><tbody>${rows(CREDITS)}</tbody></table>
  <h3 style="margin-top:12px">Used as references (no code copied)</h3>
  <table><thead><tr><th>Project</th><th>Author</th><th>Licence</th><th>Link</th></tr></thead><tbody>${rows(REFERENCES)}</tbody></table>
  <p class="hint">Robot Ready simulator, built for Year 7 Technology (Robot Ready strand). The SO-101 is an open-source robot arm design by The Robot Studio with Hugging Face.</p>`;
}
