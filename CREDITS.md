# Credits and licences

Code and Make Lab is built on other people's open-source work. Thank you to everyone below.
Each item keeps its own licence; the licence texts are in this repository next to the files.
Robot Ready shows the same list on its own Credits page (`robot-ready/js/credits.js`), so keep the two in step.

## Included in this repository

| What | Who | Licence | Where | Licence text |
|---|---|---|---|---|
| `@microbit/python-editor-embed` 0.3.0 (drives the micro:bit Python Editor in a frame) | Micro:bit Educational Foundation and contributors | MIT | [github.com/microbit-foundation/python-editor-embed](https://github.com/microbit-foundation/python-editor-embed) | `js/vendor/LICENSE-python-editor-embed.md` |
| `@microbit/makecode-embed` 0.7.6 (drives MakeCode blocks in a frame) | Micro:bit Educational Foundation and contributors | MIT | [github.com/microbit-foundation/makecode-embed](https://github.com/microbit-foundation/makecode-embed) | `js/vendor/LICENSE-makecode-embed.md` |
| three.js r160, with OrbitControls and STLLoader (3D view of the robot arm) | three.js authors | MIT | [github.com/mrdoob/three.js](https://github.com/mrdoob/three.js) | `robot-ready/licences/three.js-LICENSE.txt` |
| urdf-loader 0.13.1 (loads the robot description). Changed: the COLLADA loader import was removed. | Garrett Johnson and contributors | Apache 2.0 | [github.com/gkjohnson/urdf-loaders](https://github.com/gkjohnson/urdf-loaders) | `robot-ready/licences/urdf-loader-LICENSE.txt` |
| Skulpt 1.2.0 (runs Python in the browser for Robot Ready) | Scott Graham and the Skulpt contributors | MIT | [github.com/skulpt/skulpt](https://github.com/skulpt/skulpt) | `robot-ready/licences/skulpt-LICENSE.txt` |
| SO-101 robot arm model (`so101_new_calib.urdf` and STL meshes). Changed: meshes simplified to fewer triangles and shown in two colours. | The Robot Studio and contributors (SO-ARM100) | Apache 2.0 | [github.com/TheRobotStudio/SO-ARM100](https://github.com/TheRobotStudio/SO-ARM100) | `robot-ready/licences/SO-ARM100-LICENSE.txt` |
| Lexend font | The Lexend Project Authors | SIL Open Font Licence 1.1 | [github.com/googlefonts/lexend](https://github.com/googlefonts/lexend) | `fonts/OFL-lexend.txt` |
| Atkinson Hyperlegible Next font | The Atkinson Hyperlegible Next Project Authors (Braille Institute) | SIL Open Font Licence 1.1 | [github.com/googlefonts/atkinson-hyperlegible-next](https://github.com/googlefonts/atkinson-hyperlegible-next) | `fonts/OFL-atkinson-hyperlegible-next.txt` |
| Nunito font | The Nunito Project Authors | SIL Open Font Licence 1.1 | [github.com/googlefonts/nunito](https://github.com/googlefonts/nunito) | `fonts/OFL-nunito.txt` |
| Zilla Slab font | The Mozilla Foundation | SIL Open Font Licence 1.1 | [github.com/mozilla/zilla-slab](https://github.com/mozilla/zilla-slab) | `fonts/OFL-zilla-slab.txt` |
| JetBrains Mono font | The JetBrains Mono Project Authors | SIL Open Font Licence 1.1 | [github.com/JetBrains/JetBrainsMono](https://github.com/JetBrains/JetBrainsMono) | `fonts/OFL-jetbrains-mono.txt` |
| Caveat font | The Caveat Project Authors | SIL Open Font Licence 1.1 | [github.com/googlefonts/caveat](https://github.com/googlefonts/caveat) | `robot-ready/licences/font-caveat-OFL.txt` |
| Fontsource packaging of the fonts above | Fontsource contributors | MIT (packaging) | [github.com/fontsource/fontsource](https://github.com/fontsource/fontsource) | |

## Used as references (no code copied)

| What | Who | Licence | Where |
|---|---|---|---|
| feetech.js, part of bambot (STS3215 servo protocol) | Tim Qian and contributors | Apache 2.0 | [github.com/timqian/bambot](https://github.com/timqian/bambot) |
| LeRobot (Feetech motor bus, SO-101 follower definition) | Hugging Face and contributors | Apache 2.0 | [github.com/huggingface/lerobot](https://github.com/huggingface/lerobot) |
| LeRobot.js (`@lerobot/web`) | Tim Pietrusky and contributors | Apache 2.0 | [github.com/timpietrusky/lerobot.js](https://github.com/timpietrusky/lerobot.js) |
| trimesh and fast-simplification, used once offline to simplify the meshes | Michael Dawson-Haggerty and contributors; PyVista developers | MIT | [github.com/pyvista/fast-simplification](https://github.com/pyvista/fast-simplification) |

## Services the site links to or loads (not included here)

- **micro:bit Python Editor** (python.microbit.org) and **MakeCode for micro:bit** (makecode.microbit.org) open inside the page from their own sites. micro:bit is a trademark of the Micro:bit Educational Foundation. This project is independent and not endorsed by the Foundation. MakeCode is a Microsoft project.
- **AI tutors** are only linked, in a new tab. Each school chooses its own tool (Cogniti, NSWEduChat, ChatGPT and others).
