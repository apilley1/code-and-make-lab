# Robot Ready: SO-101 arm simulator

Browser simulator of the SO-101 robot arm for school Technology classes. Plain static files, no build step, all libraries vendored. Entry point
`index.html`. Serve with any static web server (for example Cloudflare Pages with no build
command and output directory `/`).

It is part of Code and Make Lab, in the `robot-ready/` folder,
with the site's shared menu bar. So that students aren't distracted by the robot too
early, it stays locked until they enter the class code (`robotReadyCode` in
`../site/settings.js`). The shared menu links here with `#free`, `#c1`, `#c2`, `#c3`
and `#log`.

## Ask the AI and the AI log (added 10 December 2026, version 1.1.0)

Works the same way as the coding page. The page never sends anything to the AI.

- **Ask the AI** (orange button beside Run, Step and Stop) opens a form with four required
  boxes: what my program is meant to do; what is happening instead ("Add the last
  message" pastes the last error, bump note or challenge check); what I have tried; my one
  precise question. "Fix it for me / write the code / give me the answer" questions are
  refused with a friendly message.
- **Build my prompt** adds the simulator description (nine commands, joints, built-in
  poses), the challenge and its task, the four answers, any saved poses, the code with line
  numbers and the last simulator messages, and asks the tutor to explain and ask guiding
  questions without writing the finished program.
- **Copy prompt** copies it and starts an AI log entry. **Open the AI tutor** appears when
  `assistantUrl` in `js/config.js` is set (opens in a new tab, no iframe). While it is
  empty, students see "Your teacher will give you the link to the AI tutor (on Canvas)."
- **AI log** (top bar) lists each entry: what the AI said, how I checked it, was the AI right
  (Yes / Partly / No), why, and what I changed. Print, download as CSV, or copy as text.
  The log is kept in localStorage and inside the `.robot.json` file (`aiLog` array, file
  format 2). Format 1 files still load. Loading a file merges its log without duplicates.

Code: `js/aitutor.js` (form and log UI), `js/prompt.js` (checks and prompt text),
`js/ailog.js` (log storage, CSV and text). Agent instructions for the Cogniti tutor:
`docs/cogniti-agent-instructions.md`.

## Mission log and Test in 10 worlds (added 10 December 2026)

Teaches why engineers test in simulation before a real robot (Help > Robot Ready: testing in simulation, with a sim-to-real checklist).

- **Mission log** (tab under Run): every robot command is recorded with a snapshot of the scene. Students click a step to replay that moment (arm, blocks and the code line), and problems are explained in plain words: bumps, missed grips (gripper already closed, no block between the jaws, block off its spot), blocks dropped outside the tray, at_ poses with a closed gripper. A failed challenge result links to the first problem.
- **Test in 10 worlds** (tab): runs the program quickly in 10 setups with blocks a few millimetres off their spots (in Challenge 3 the red block is missing in five). Lists pass or not yet for each world, with a Replay button. A correct Challenge 1 program passes 8 of 10: worlds 3 and 9 are meant to show that a program can be right and still not robust. Not available while mirroring to the real arm.

Code: `js/mission.js` (log, explanations, worlds), `scene.js` (`saveState`, `loadState`, `nearestToGrip`, block offsets in `resetBlocks`). Test: `tests/mission.e2e.mjs`.

## Other notes

- Model solutions are kept out of this folder (teacher only).
- `tests/ai-tutor.e2e.mjs` is a Playwright check of the Ask the AI flow.
- `_redirects` hides `/docs`, `/tests` and this README from the public site.
- See `CREDITS` in the app (Credits and licences) for the open-source parts.
