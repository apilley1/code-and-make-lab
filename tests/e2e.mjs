import { chromium } from 'playwright';
import fs from 'fs';
const URL_ = process.argv[2] || 'http://localhost:8765/code.html';
const ok = (name, cond, extra='') => console.log(`${cond ? 'PASS' : 'FAIL'} ${name} ${extra}`);
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', proxy: { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } });
const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 }, acceptDownloads: true });
await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(URL_).origin });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error' && !m.text().includes('sanity') && !m.text().includes('ERR_TUNNEL') && !m.text().includes('Failed to load resource')) errors.push(m.text()); });
await page.addInitScript(() => { window.print = () => { window.__printed = true; }; });
await page.goto(URL_);
await page.waitForFunction(() => document.querySelector('#code-status').classList.contains('ok'), null, { timeout: 60000 });
const frame = page.frameLocator('#editor');
const cm = frame.locator('.cm-content').first();
await cm.waitFor({ timeout: 60000 });
ok('free task starter in editor', (await cm.innerText()).includes('My micro:bit program'));
// Fonts loaded
ok('brand fonts loaded', await page.evaluate(async () => { await document.fonts.ready; return document.fonts.check('16px "Atkinson Hyperlegible Next"') && document.fonts.check('500 16px Lexend'); }));

// Edit free code
await cm.click(); await page.keyboard.press('Control+End'); await page.keyboard.type('\n# free edit');
await page.waitForFunction(() => (window.studio.getFiles()['main.py']||'').includes('free edit'), null, { timeout: 15000 });
ok('edit read back', true);

// Switch to task 5 immediately (tests the late-save guard isn't needed here since save already came)
await page.click('#tab-task');
await page.selectOption('#task-select', 'review-dice');
await page.waitForTimeout(3000);
ok('task 5 starter in editor', (await cm.innerText()).includes('Review this dice program'));
ok('task checkpoints shown', (await page.$$eval('#task-checks li', l => l.length)) === 5);
await page.check('#chk-review-dice-0');
ok('progress text', (await page.textContent('#task-progress')).includes('1 of 5'));

// Edit task code then switch quickly back to free (late save should go to task 5)
await cm.click(); await page.keyboard.press('Control+End'); await page.keyboard.type('\n# dice edit');
await page.waitForTimeout(300);
await page.selectOption('#task-select', 'free');
await page.waitForTimeout(3000);
ok('free code restored', (await cm.innerText()).includes('free edit'));
await page.selectOption('#task-select', 'review-dice');
await page.waitForTimeout(3000);
ok('dice quick edit kept with task 5', (await cm.innerText()).includes('dice edit'));
ok('checkbox remembered', await page.isChecked('#chk-review-dice-0'));

// Ask
await page.click('#tab-ask');
await page.fill('#explain', 'It should roll a dice and show a number from one to six when I shake it.');
await page.check('#sit-error');
await page.fill('#error', 'Traceback (most recent call last):\n  File "main.py", line 7\nSyntaxError: invalid syntax');
await page.fill('#tried', 'I looked at line 7 and compared it with the buttons task.');
await page.fill('#question', 'What is wrong with line 7 and how do I spot syntax errors?');
await page.click('button[type=submit]');
const prompt = await page.inputValue('#prompt-out');
ok('prompt has task line', prompt.includes("Task I'm working on: 5. Review code you didn't write"));
ok('prompt has code', prompt.includes('if accelerometer.was_gesture("shake")'));
await page.click('#copy-btn');
await page.waitForTimeout(300);
const clip = await page.evaluate(() => navigator.clipboard.readText());
ok('clipboard has prompt', clip === prompt);
ok('log entry created', (await page.evaluate(() => window.studio.getLog().length)) === 1);
ok('reflect form shown', await page.isVisible('#reflect'));
ok('badge shows 1 to finish', (await page.textContent('#log-badge')).includes('1 to finish'));
// copying again should not duplicate
await page.click('#copy-btn');
ok('no duplicate on recopy', (await page.evaluate(() => window.studio.getLog().length)) === 1);
await page.fill('#r-reply', 'It said line 7 is missing a colon at the end of the if.');
await page.fill('#r-checked', 'I added the colon and ran it in the simulator, the error went away.');
await page.check('#v-yes');
await page.fill('#r-why', 'The error stopped and shake now works.');
await page.fill('#r-changed', 'Added a colon on line 7.');
ok('entry complete status', (await page.textContent('#r-status')).includes('complete'));
ok('badge hidden', await page.isHidden('#log-badge'));

// Log tab
await page.click('#tab-log');
ok('log list has 1', (await page.$$eval('#log-list li', l => l.length)) === 1);
ok('log pill says right', (await page.textContent('#log-list .pill')).includes('Yes'));
await page.fill('#p-name', 'Test Student');
await page.fill('#p-class', '7T1');
const [csvDl] = await Promise.all([page.waitForEvent('download'), page.click('#log-csv')]);
const csv = fs.readFileSync(await csvDl.path(), 'utf8');
ok('csv download', csvDl.suggestedFilename().startsWith('AI-log-Test-Student') && csv.includes('missing a colon') && csv.split('\r\n').length === 2, csvDl.suggestedFilename());
const [bkDl] = await Promise.all([page.waitForEvent('download'), page.click('#log-backup')]);
const bkPath = 'tests/out/backup.json'; await bkDl.saveAs(bkPath);
await page.click('#log-print');
ok('print called', await page.evaluate(() => window.__printed === true));
ok('print table rows', (await page.$$eval('#print-area tr', r => r.length)) === 2);
ok('print has name', (await page.textContent('#print-area')).includes('Test Student'));
await page.screenshot({ path: 'tests/out/shot-log.png' });
await page.click('#tab-task');
await page.screenshot({ path: 'tests/out/shot-task.png' });



// ---------- Guided virtual pet ----------
await page.click('#tab-task');
await page.selectOption('#task-select', 'pixel-pet');
await page.waitForTimeout(3000);
ok('virtual pet starter loaded', (await cm.innerText()).includes('# Virtual pet'));
ok('9 guided steps', (await page.$$eval('#guided nav button', b => b.length)) === 9);
ok('grok warm-up link', (await page.getAttribute('#task-external-link', 'href')).includes('groklearning.com'));
await page.click('#guided button:has-text("Next step")');
ok('step 1 done by reading', (await page.textContent('#task-progress')).startsWith('1 of 9'));
await page.click('#guided button:has-text("Check my code")');
await page.waitForTimeout(1500);
ok('hint shown for empty code', (await page.textContent('#guided .results')).includes('Hint:'));
await page.evaluate(() => window.studio.load('from microbit import *\ndisplay.show(Image.DUCK)\n'));
await page.waitForTimeout(2500);
await page.click('#guided button:has-text("Check my code")');
await page.waitForTimeout(1500);
ok('step 2 passes with model code', (await page.textContent('#guided .results')).includes('Step done'));
ok('progress 2 of 9', (await page.textContent('#task-progress')).startsWith('2 of 9'));
await page.screenshot({ path: 'tests/out/shot-guided.png' });
await page.selectOption('#task-select', 'review-dice');
await page.waitForTimeout(3000);

// ---------- Project ----------
await page.click('#tab-project');
ok('project stepper has 5 stages', (await page.$$eval('#stage-nav button', b => b.length)) === 5);
ok('project code note visible (skills task open)', await page.isVisible('#project-code-note'));
await page.fill('#pf-audience', 'My little brother who forgets to drink water');
await page.fill('#pf-need', 'He gets headaches because he does not drink enough water.');
await page.fill('#pf-idea', 'A water reminder that flashes a drop and beeps.');
await page.fill('#pf-criteria', 'My project must show a water drop every 30 minutes\nMy project must stop the reminder when I press A\nMy project must count how many drinks today');
for (const i of [0,1,2]) await page.check(`#chk-brief-${i}`);
ok('brief stage marked done', (await page.textContent('#stage-nav button:nth-child(1)')).includes('✓'));
await page.click('text=Next: 2. Researching and planning →');
await page.fill('#pf-inputs', 'Button A\nTimer');
await page.fill('#pf-processes', 'Count drinks\nWait 30 minutes');
await page.fill('#pf-outputs', 'LED drop image\nBeep');
await page.fill('#pf-algorithm', '1. Set drinks to 0\n2. Repeat forever:\n3.   If 30 minutes passed, show drop and beep');
await page.click('text=Put my plan into my code');
await page.waitForTimeout(4500);
ok('switched to project code', (await page.evaluate(() => window.studio.getTask())) === 'project');
const pcode = await cm.innerText();
ok('plan comments in code', pcode.includes('# ---- My plan ----') && pcode.includes('#   Button A') && pcode.includes('My project must count how many drinks today'));
await page.click('text=Put my plan into my code');
await page.waitForTimeout(2000);
ok('plan block replaced not duplicated', ((await cm.innerText()).match(/My plan ----/g) || []).length === 1);
ok('project code note hidden now', await page.isHidden('#project-code-note'));
await page.click('text=Next: 3. Producing and implementing →');
ok('build checklist from criteria', (await page.$$eval('#stage-body ul.checks', u => u[0].querySelectorAll('li').length)) === 3);
await page.fill('#pf-building', 'The 30 minute reminder');
await page.click('text=Ask the AI about this stage');
await page.waitForTimeout(500);
ok('ask context shows stage', (await page.textContent('#ask-context')).includes('3. Producing and implementing'));
await page.fill('#explain', 'It should show a water drop every thirty minutes and beep to remind my brother.');
await page.check('#sit-stuck');
await page.fill('#tried', 'I looked up sleep in the Reference tab.');
await page.fill('#question', 'How can I wait 30 minutes without stopping the buttons from working?');
await page.click('button[type=submit]');
const pp = await page.inputValue('#prompt-out');
ok('project prompt has stage, idea, criteria, feature', pp.includes('"3. Producing and implementing Build one function at a time"') && pp.includes('A water reminder') && pp.includes('- My project must stop the reminder') && pp.includes('The 30 minute reminder'));
ok('project prompt has plan code', pp.includes('My plan ----'));
await page.click('#copy-btn');
ok('project log entry titled', (await page.evaluate(() => window.studio.getLog().at(-1).taskTitle)).startsWith('Project, stage 3. Producing and implementing'));
await page.click('#tab-project');
await page.click('#stage-nav button:nth-child(4)');
ok('test rows from criteria', (await page.$$eval('#stage-body .test-row', r => r.length)) === 3);
await page.fill('#t-0-test', 'Wait 30 minutes (set to 1 minute for testing)');
await page.selectOption('#t-0-result', 'fail');
await page.click('#stage-nav button:nth-child(5)');
await page.selectOption('#rv-0', 'partly');
await page.fill('#rv-0-why', 'Test 1 failed first time; fixed timing.');
await page.click('#portfolio-print');
const ptext = await page.textContent('#print-area');
ok('portfolio has sections', ['Design proposal','2. Researching and planning','4a. Testing','4b. Evaluation','AI log (project)','Partly met','A water reminder'].every(x => ptext.includes(x)));
await page.screenshot({ path: 'tests/out/shot-project.png' });
await page.click('#tab-log');
const [bk2] = await Promise.all([page.waitForEvent('download'), page.click('#log-backup')]);
await bk2.saveAs(bkPath);

// Reload persistence
await page.reload();
await page.waitForFunction(() => document.querySelector('#code-status').classList.contains('ok'), null, { timeout: 60000 });
await cm.waitFor();
await page.waitForTimeout(1500);
ok('after reload: task kept', (await page.evaluate(() => window.studio.getTask())) === 'project');
ok('after reload: plan kept', (await page.evaluate(() => window.studio.getPlan().fields.idea)).includes('water reminder'));
ok('after reload: code kept', (await cm.innerText()).includes('My plan ----'));
ok('after reload: log kept', (await page.evaluate(() => window.studio.getLog().length)) === 2);
ok('after reload: opens on project tab', await page.isVisible('#panel-project'));

// Restore in a fresh browser profile
const ctx2 = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1440, height: 900 } });
const p2 = await ctx2.newPage();
await p2.goto(URL_);
await p2.waitForFunction(() => document.querySelector('#code-status').classList.contains('ok'), null, { timeout: 60000 });
await p2.click('#tab-log');
await p2.setInputFiles('#log-restore', bkPath);
await p2.waitForTimeout(500);
ok('restore message', (await p2.textContent('#log-msg')).includes('2 AI log entries'), await p2.textContent('#log-msg'));
ok('restored name', (await p2.inputValue('#p-name')) === 'Test Student');
ok('restored plan', (await p2.evaluate(() => window.studio.getPlan().fields.idea || '')).includes('water reminder'));
await p2.click('#tab-task');
await p2.selectOption('#task-select', 'review-dice');
await p2.waitForTimeout(3000);
ok('restored task code', (await p2.frameLocator('#editor').locator('.cm-content').first().innerText()).includes('dice edit'));
await page.click('#tab-ask');
await page.screenshot({ path: 'tests/out/shot-ask.png' });
ok('no page errors', errors.length === 0, errors.slice(0,5).join(' | '));
await browser.close();
