// Code cards page and Coding menu link. Serve the site on port 8765, then: node tests/cards.e2e.mjs (needs Playwright).
import { createRequire } from 'module'; const { chromium } = createRequire(import.meta.url)('playwright');
const b = await chromium.launch(); const p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
const errs = []; p.on('pageerror', e => errs.push(e.message));
await p.goto('http://localhost:8765/cards/'); await p.waitForSelector('.code-card');
const n = await p.$$eval('.code-card', a => a.length); console.log('cards', n); if (n !== 32) { console.log('FAIL expected 32 cards'); process.exitCode = 1; }
await p.screenshot({ path: '/tmp/t/cards.png' });
await p.fill('#cards-search', 'button'); console.log('search button', await p.textContent('#cards-count'));
for (const [id, q] of [['text', 'join'], ['timer', 'running_time'], ['pins', 'pin0'], ['brightness', 'brightness'], ['loud', 'SoundEvent']]) {
  await p.fill('#cards-search', q);
  const visible = await p.isVisible('#' + id); console.log('search', q, visible ? 'ok' : 'FAIL'); if (!visible) process.exitCode = 1;
  await p.screenshot({ path: `/tmp/t/card-${id}.png` });
}
await p.fill('#cards-search', ''); await p.locator('#tilt').scrollIntoViewIfNeeded(); await p.screenshot({ path: '/tmp/t/cards2.png' });
await p.goto('http://localhost:8765/code.html'); await p.waitForSelector('#menu-coding'); await p.click('#menu-coding');
console.log(await p.getAttribute('text=Code cards: blocks and Python ↗', 'target'));
await p.goto('http://localhost:8765/help/#microbit'); await p.waitForTimeout(400); await p.screenshot({ path: '/tmp/t/help-mb.png' });
console.log('errors', errs); await b.close();
