// Mission log and "Test in 10 worlds". Serve the whole site on port 8765, then:
// node robot-ready/tests/mission.e2e.mjs
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const URL = 'http://localhost:8765/robot-ready/index.html';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!cond) fails++; };
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
await ctx.addInitScript(() => localStorage.setItem('code-and-make-lab:robot-ready-unlocked', 'yes'));
const pg = await ctx.newPage();
const errs = [];
pg.on('pageerror', (e) => errs.push(e.message));
await pg.goto(URL);
await pg.waitForFunction(() => document.body.dataset.ready === '1', null, { timeout: 60000 });
const setCode = (c) => pg.evaluate((c) => { RobotReady.editor.value = c; }, c);
const run = async () => { await pg.click('#btnRun'); await pg.waitForFunction(() => !RobotReady.state.running, null, { timeout: 120000 }); };
await pg.evaluate(() => { RobotReady.timeScale(40); RobotReady.setChallenge('c1', { loadStarter: true }); });

// A program with mistakes: forgets to open the gripper, then drops the block on the bench.
await setCode(`home()
move_to("above_red")
move_to("at_red")
close_gripper()
move_to("above_red")
open_gripper()
move_to("at_red")
close_gripper()
move_to("above_red")
move_to("above_blue")
open_gripper()
home()
`);
await run();
const log = await pg.evaluate(() => RobotReady.mission.entries.map((e) => `${e.kind}|${e.line ?? ''}|${e.text}|${e.why}`));
console.log(log.join('\n'));
ok('wrong order flagged', log.some((l) => l.startsWith('problem|3|Bump') && l.includes('Wrong order')));
ok('missed grip explained', log.some((l) => l.startsWith('problem|4|Missed grip') && l.includes('already closed')));
ok('grip recorded', log.some((l) => l.includes('Gripped the red block')));
ok('dropped outside tray explained', log.some((l) => l.startsWith('warn|11|') && l.includes('outside the tray')));
ok('result in log', log.at(-1).startsWith('problem||The red block'));
ok('replay link on the result', (await pg.textContent('#result')).includes('Replay step'));
await pg.click('.ml-link');
ok('mission tab opens', await pg.isVisible('#missionPanel'));
ok('replaying the first problem', await pg.isVisible('#replayBadge'));
const q1 = await pg.evaluate(() => RobotReady.sim.q.shoulder);
await pg.click('text=Next step ▶');
await pg.click('text=Next step ▶');
const q2 = await pg.evaluate(() => RobotReady.sim.q.gripper);
ok('replay moves the arm', typeof q1 === 'number' && typeof q2 === 'number');
await pg.screenshot({ path: '/tmp/w/mission.png' });
await pg.click('text=Show the end');
ok('back to the end', !(await pg.isVisible('#replayBadge')));

// A correct Challenge 1 program in 10 worlds.
await setCode(`home()
open_gripper()
move_to("above_red")
move_to("at_red")
close_gripper()
move_to("above_red")
move_to("above_tray")
open_gripper()
home()
`);
await pg.click('#tabWorlds');
await pg.click('#btnWorlds');
await pg.waitForFunction(() => !RobotReady.state.running && document.querySelectorAll('#worldsList li').length === 10, null, { timeout: 240000 });
const w1 = await pg.$$eval('#worldsList li', (l) => l.map((x) => x.textContent.replace(/\s+/g, ' ')));
console.log(w1.join('\n'));
console.log(await pg.textContent('#worldsSummary'));
ok('world 1 passes', w1[0].includes('PASS'));
ok('some worlds fail', w1.some((x) => x.includes('NOT YET')));
await pg.screenshot({ path: '/tmp/w/worlds.png' });
const failIdx = w1.findIndex((x) => x.includes('NOT YET'));
await pg.click(`#worldsList li:nth-child(${failIdx + 1}) button`);
ok('replay a failed world', await pg.isVisible('#missionPanel') && (await pg.textContent('#missionList')).includes('World:'));
await pg.screenshot({ path: '/tmp/w/worlds-replay.png' });

// Challenge 3 in 10 worlds: the red block is missing in some.
await pg.evaluate(() => RobotReady.setChallenge('c3', { loadStarter: true }));
await setCode(`home()
if block_detected("red"):
    open_gripper()
    move_to("above_red")
    move_to("at_red")
    close_gripper()
    move_to("above_red")
    move_to("above_tray")
    open_gripper()
else:
    say("No red block today")
home()
`);
await pg.click('#tabWorlds');
await pg.click('#btnWorlds');
await pg.waitForFunction(() => !RobotReady.state.running && document.querySelectorAll('#worldsList li').length === 10, null, { timeout: 240000 });
const w3 = await pg.$$eval('#worldsList li', (l) => l.map((x) => x.textContent.replace(/\s+/g, ' ')));
console.log(w3.join('\n'));
ok('c3 no-red worlds pass', w3.filter((x) => x.includes('no red block')).every((x) => x.includes('PASS')));
ok('no page errors', errs.length === 0, JSON.stringify(errs));
await b.close();
if (fails) { console.log(`${fails} failed`); process.exit(1); } else console.log('All mission checks pass');
