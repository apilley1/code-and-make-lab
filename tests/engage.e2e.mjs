// Focus streak, badges, progress bar and teacher pacing, in a real browser.
// Run: node tests/engage.e2e.mjs   (with the site served at http://localhost:8765)
import { chromium } from 'playwright';
import fs from 'fs';
const B = process.argv[2] || 'http://localhost:8765/';
let fails = 0;
const ok = (name, cond, extra = '') => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`); if (!cond) fails++; };
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } });
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1366, height: 768 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.clock.install();
await page.goto(B + 'code.html');
await page.waitForSelector('#focus-pill');
const pill = () => page.textContent('#focus-pill');
ok('focus pill shows', /Focus\s*0\s*min/.test(await pill()), await pill());

// 10 minutes on the page.
await page.clock.runFor(10 * 60 * 1000 + 2500);
ok('10 minute streak', /Focus\s*10\s*min/.test(await pill()), await pill());
ok('milestone toast', (await page.textContent('#site-toast')).includes('10 minutes of focus'));

// Switch to another tab for a minute.
const setVis = (v) => page.evaluate((v) => { Object.defineProperty(document, 'visibilityState', { value: v, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, v);
await setVis('hidden');
await page.clock.runFor(60 * 1000);
await setVis('visible');
await page.clock.runFor(2500);
let f = await page.evaluate(() => JSON.parse(localStorage.getItem('code-and-make-lab:focus')));
let day = Object.values(f.days)[0];
ok('tab switch counted', day.switches === 1, JSON.stringify(day));
ok('new streak after a switch', /Focus\s*0\s*min/.test(await pill()), await pill());
ok('welcome back toast', (await page.textContent('#site-toast')).includes('new focus streak'));
ok('best streak kept', Math.floor(day.bestMs / 60000) === 10);

// The AI tutor link counts as on task.
await page.clock.runFor(3 * 60 * 1000);
await page.evaluate(() => { window.__stop = (e) => { if (e.target.closest('a')) e.preventDefault(); }; document.addEventListener('click', window.__stop); });
await page.click('#open-assistant-top');
await page.evaluate(() => document.removeEventListener('click', window.__stop));
await setVis('hidden');
await page.clock.runFor(4 * 60 * 1000);
await setVis('visible');
await page.clock.runFor(2500);
f = await page.evaluate(() => JSON.parse(localStorage.getItem('code-and-make-lab:focus')));
day = Object.values(f.days)[0];
ok('AI tutor time is on task', day.switches === 1 && /Focus\s*7\s*min/.test(await pill()), `${await pill()} ${JSON.stringify(day)}`);

// Focus dialog.
await page.click('#focus-pill');
ok('focus dialog explains', (await page.textContent('.focus-dialog')).includes('switch to another tab'));
await page.click('.focus-dialog button');

// Saved in "all my work".
await page.click('#menu-file');
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Download all my work')]);
const work = JSON.parse(fs.readFileSync(await dl.path(), 'utf8'));
ok('focus in all my work', Object.values(work.focus?.days ?? {})[0]?.switches === 1);

// Badges: none yet.
await page.goto(B + 'code.html#skills');
await page.waitForSelector('#badge-shelf .mb-badge');
ok('badge shelf', (await page.$$eval('#badge-shelf .mb-badge', (l) => l.length)) === 10);
ok('no badges yet', (await page.$$eval('#badge-shelf .mb-badge.earned', (l) => l.length)) === 0);

// Teacher pacing from a class link.
await page.goto(B + 'code.html?pacing=on#task-selection-mood');
await page.waitForTimeout(500);
ok('class link sets pacing', await page.evaluate(() => JSON.parse(localStorage.getItem('code-and-make-lab:class-settings')).pacing === true));
ok('class link removed from address', !page.url().includes('pacing'));
ok('pacing note shows', await page.isVisible('#pacing-note'));
const optDisabled = (id) => page.$eval(`#task-select option[value="${id}"]`, (o) => o.disabled);
ok('task 2 locked until task 1 is done', await optDisabled('algorithm-animation'));
ok('task 1 open', !(await optDisabled('ipo-name-badge')));
// Deep link to a locked task is refused.
ok('deep link to locked task stays put', await page.evaluate(() => window.studio.getTask()) !== 'selection-mood');

// Mark tasks 1 and 2 done, open task 3 (Mood meter): steps open one at a time.
await page.evaluate(() => {
  const c = JSON.parse(localStorage.getItem('code-and-make-lab:checks') || '{}');
  c['ipo-name-badge#steps'] = [true, true, true, true];
  c['algorithm-animation#steps'] = [true, true, true, true];
  localStorage.setItem('code-and-make-lab:checks', JSON.stringify(c));
});
await page.goto(B + 'code.html#task-selection-mood'); await page.reload();
await page.waitForFunction(() => document.querySelector('#code-status').classList.contains('ok'), null, { timeout: 60000 });
await page.waitForTimeout(1500);
ok('task 3 opened', await page.evaluate(() => window.studio.getTask()) === 'selection-mood');
ok('two badges earned', (await page.$$eval('#badge-shelf .mb-badge.earned', (l) => l.length)) === 2);
ok('step 2 locked', await page.$eval('#guided .stage-nav button:nth-child(2)', (b) => b.disabled));
ok('Next waits for Check my code', await page.$eval('#guided button.primary', (b) => b.disabled));
ok('progress bar at 0', (await page.$eval('.step-meter', (m) => m.getAttribute('aria-valuenow'))) === '0');

const answer = `# Task 3: Mood meter
# Prediction: A and B together shows happy
# The both test must be first because Python stops at the first True test
from microbit import *

while True:
    if button_a.is_pressed() and button_b.is_pressed():
        display.show(Image.SURPRISED)
    elif button_a.is_pressed():
        display.show(Image.HAPPY)
    elif button_b.is_pressed():
        display.show(Image.SAD)
    else:
        display.clear()
`;
await page.evaluate((c) => window.studio.load(c), answer);
await page.waitForFunction((c) => (window.studio.getFiles()['main.py'] || '').trim() === c.trim(), answer, { timeout: 15000 });
for (let i = 0; i < 3; i++) {
  await page.click('#guided button.secondary');
  await page.waitForTimeout(1500);
  ok(`step ${i + 1} passes and Next opens`, !(await page.$eval('#guided button.primary', (b) => b.disabled)), (await page.$$eval('#guided .results li', (l) => l.map((x) => x.textContent))).join(' | '));
  await page.click('#guided button.primary');
  await page.waitForTimeout(400);
}
ok('finished box with badge', (await page.textContent('.finish-box')).includes('Decision maker'));
ok('three badges earned', (await page.$$eval('#badge-shelf .mb-badge.earned', (l) => l.length)) === 3);
ok('task 4 now open', !(await optDisabled('iteration-counter')));
ok('task 5 still locked', await optDisabled('review-dice'));
ok('progress bar full', (await page.$eval('.step-meter', (m) => m.getAttribute('aria-valuenow'))) === '3');
await page.screenshot({ path: '/tmp/w/engage-finish.png' });

// My progress shows badges and focus.
await page.goto(B + 'progress/');
await page.waitForTimeout(800);
const prog = await page.textContent('main');
ok('progress page badges', prog.includes('Badges (3 of 10)'));
ok('progress page focus', prog.includes('Tab switches'));
await page.screenshot({ path: '/tmp/w/engage-progress.png', fullPage: true });

// Teacher review shows focus from a file, and has no focus pill.
await page.goto(B + 'teacher/');
await page.setInputFiles('#files', { name: 'a.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(work)) });
await page.waitForTimeout(500);
ok('teacher sees focus', (await page.textContent('#summary')).includes('Best streak'));
ok('no focus pill on teacher page', !(await page.$('#focus-pill')));

ok('no page errors', errors.length === 0, JSON.stringify(errors));
await browser.close();
if (fails) { console.log(`${fails} failed`); process.exit(1); } else console.log('All engagement checks pass');
