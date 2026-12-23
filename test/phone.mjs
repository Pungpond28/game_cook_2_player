// What happens on real phones first: the host leaves the page to send the link, and eggs are held with a finger.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { perfect } from './perfect.mjs';
const URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/', out = process.argv[2] ?? 'shots', errors = [];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
setTimeout(() => { console.log('took too long', errors.join('\n')); process.exit(1); }, 80000);
const ctx = () => browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = async (c) => { const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errors.push(e.stack)); return p; };
const screen = (p, s) => p.waitForFunction((x) => document.body.dataset.screen === x, s, { timeout: 12000 });
const S = (p, f) => p.evaluate(`(()=>{const S=cook.S;return ${f}})()`);
const cH = await ctx(), cC = await ctx(); let H = await page(cH); const C = await page(cC);
await H.goto(URL_ + '#debug'); await H.fill('#name', 'มิ้น'); await H.tap('[data-do=create]'); await screen(H, 'lobby');
const link = `${URL_}?r=${await S(H, 'S.v.code')}#debug`, seat = await S(H, 'S.v.seat');
await H.close(); await new Promise((r) => setTimeout(r, 28000)); // longer than the silence limit
await C.goto(link); await C.fill('#name', 'ต้น'); await C.tap('[data-do=join]'); await screen(C, 'lobby'); assert.notEqual(await S(C, 'S.v.seat'), seat); console.log('ok partner joins while the host is away');
H = await page(cH); await H.goto(link); await screen(H, 'lobby'); assert.equal(await S(H, 'S.v.seat'), seat); console.log('ok host comes back to the same seat');
await H.evaluate(() => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: 'kai_jiao', level: 0 }); }); await H.waitForTimeout(500);
await H.tap('[data-do=start]'); await screen(H, 'card'); const { task, answer } = await S(H, 'S.v.recipe'); await H.tap('[data-do=ready]'); await screen(C, 'cook');
for (const a of perfect(task, answer)) { if (a.k === 'egg') break; await C.evaluate((x) => cook.act(x), a); await C.waitForTimeout(60); }
await C.waitForSelector('#hold'); await C.waitForTimeout(600);
const q = await C.locator('#hold').boundingBox(), at = { x: q.x + q.width / 2, y: q.y + q.height / 2 }, cdp = await cC.newCDPSession(C), eggs = () => S(C, 'S.work.st[S.work.at].eggs');
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
await touch('touchStart', [at]); await C.waitForTimeout(650); assert(await S(C, '!!S.holding')); await touch('touchEnd', []); await C.waitForTimeout(500);
assert.equal((await eggs()).length, 1); console.log('ok one finger hold is one egg, quality', (await eggs())[0]);
await touch('touchStart', [at]); await C.waitForTimeout(400); await touch('touchCancel', []); await C.waitForTimeout(400);
assert.equal((await eggs()).length, 1); assert(!(await S(C, '!!S.holding'))); console.log('ok an interrupted hold adds nothing and does not stick');
console.log(errors.length ? errors.join('\n') : 'no errors'); await browser.close(); process.exit(errors.length ? 1 : 0);
