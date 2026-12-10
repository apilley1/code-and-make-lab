# Code and Make Lab

Free micro:bit coding and robot-arm simulation for secondary school classrooms. No logins, no student accounts and no server: students' work stays in their own browser until they download it.

Live at [codeandmakelab.com](https://codeandmakelab.com).

## What's in it

- **Coding:** the official micro:bit Python Editor beside step-by-step skills tasks, guided tutorials (Virtual pet, Night light, Reaction game, Radio messages) with "Check my code" and one hint at a time, and MakeCode blocks for students who need them (behind a class code).
- **Project:** a design-process walkthrough (brief and success criteria, plan with IPO and algorithms, build, test, evaluate) that prints as a portfolio.
- **Ask the AI:** students turn a problem into a clear prompt, with their code attached, for the class AI tutor, then record what the AI said and how they checked it in an AI log. The site never sends anything to an AI itself; students paste the prompt in.
- **Code cards:** each idea in MakeCode blocks and micro:bit Python side by side.
- **Robot Ready:** a browser simulator of the open-source SO-101 robot arm, programmed in Python, with three challenges, a mission log that replays a run and explains why it failed, and "Test in 10 worlds", so students see why we test in simulation before running a real robot.
- **For teachers:** class links that set the school's own AI tutor and class settings (focus streak, pacing) with no file changes, and a page that reads students' downloaded work files without uploading anything.

## Run it

It's plain HTML, CSS and JavaScript modules with no build step. Serve the folder with any static web server:

```
python3 -m http.server 8765
```

Then open http://localhost:8765/. The live site is hosted on Cloudflare Pages; any static host works. `_redirects` and `_headers` are Cloudflare Pages files.

Flashing a real micro:bit over USB needs Chrome or Edge.

## Set it up for your school

- **Class codes:** `site/settings.js` (`robotReadyCode`) and `js/config.js` (`blocksPasscode`). Use `""` to open a section for everyone. They're visible in the page source: a classroom nudge, not security.
- **AI tutors:** set default links in `site/settings.js`, or have teachers make a class link on Help > For teachers. Links to well-known education AI tools are accepted straight away.
- **School editions:** a subdomain such as `myschool.example.com` can show a school's own name, booklet page references and home page. See `site/school.js`.

## Tests

`node tests/guided-checks.mjs` and `node tests/tutorial-checks.mjs` check the tutorial "Check my code" rules. The `*.e2e.mjs` files drive the site in a browser and need [Playwright](https://playwright.dev) and a local server on port 8765.

## Privacy

There are no accounts, analytics or server. Code, plans, AI logs and settings are saved in the browser (localStorage) and in files students choose to download. See the site's Privacy page.

## Licence

Code and Make Lab was created by Alastair Pilley. The code written for it is under the Apache License 2.0 (`LICENSE`). If you share it or a changed version of it, keep the `NOTICE` file with it, which credits Alastair Pilley as the original author. The included third-party code, robot model and fonts keep their own licences: see `CREDITS.md`.
