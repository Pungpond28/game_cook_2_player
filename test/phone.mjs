// What happens on real phones first: the host leaves the page to send the link, and eggs are tapped in the tray.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { perfect } from './perfect.mjs';
const URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/', out = process.argv[2] ?? 'shots', errors = [];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
setTimeout(() => { console.log('took too long', errors.join('\n')); process.exit(1); }, 80000);
const ctx = () => browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = async (c) => { const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errors.push(e.stack)); return p; };
const screen = (p, s) => p.waitForFunction((x) => document.body.dataset.screen === x && !document.body.hasAttribute('data-wait'), s, { timeout: 12000 });
const S = (p, f) => p.evaluate(`(()=>{const S=cook.S;return ${f}})()`);
const cH = await ctx(), cC = await ctx(); let H = await page(cH); const C = await page(cC);
await H.goto(URL_ + '#debug'); await H.fill('#name', 'มิ้น'); await H.tap('[data-do=create]'); await screen(H, 'lobby');
const link = `${URL_}?r=${await S(H, 'S.v.code')}#debug`, seat = await S(H, 'S.v.seat');
await H.close(); await new Promise((r) => setTimeout(r, 28000)); // longer than the silence limit
await C.goto(link); await C.fill('#name', 'ต้น'); await C.tap('[data-do=join]'); await screen(C, 'lobby'); assert.notEqual(await S(C, 'S.v.seat'), seat); console.log('ok partner joins while the host is away');
H = await page(cH); await H.goto(link); await screen(H, 'lobby'); assert.equal(await S(H, 'S.v.seat'), seat); console.log('ok host comes back to the same seat');
await H.evaluate(() => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: 'khao_pad', level: 0 }); }); await H.waitForTimeout(500);
await H.tap('[data-do=start]'); await screen(H, 'card'); const { task, answer } = await S(H, 'S.v.recipe'); await H.tap('[data-do=ready]'); await screen(C, 'cook');
for (const a of perfect(task, answer)) { if (a.k === 'egg') break; await C.evaluate((x) => cook.act(x), a); await C.waitForTimeout(60); }
await C.waitForTimeout(900); assert.equal(await C.locator('#hold').count(), 0);
const mid = (id) => C.evaluate((x) => { const r = cook.kitchen.spots.find((s) => s.id === x).el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }, id), egg = await mid('egg'), cdp = await cC.newCDPSession(C), eggs = () => S(C, 'S.work.st[S.work.at].eggs');
const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const tap = async (p) => { await touch('touchStart', [p]); await C.waitForTimeout(40); await touch('touchEnd', []); await C.waitForTimeout(60); };
const k = (f) => C.evaluate(`(()=>{const k=cook.kitchen;return ${f}})()`), badge = () => k("k.spots.find((s)=>s.id==='egg').el.querySelector('i').textContent");
await tap(egg); await tap(egg); assert.deepEqual(await eggs(), [1, 1]); assert.equal(await badge(), '2 ฟอง'); await C.screenshot({ path: `${out}/egg-tray.png` }); console.log('ok two quick taps are two eggs');
const bottle = await k("k.spots.find((s)=>s.sauce)?.id"); if (bottle) await tap(await mid(bottle)); await C.waitForTimeout(3200);
assert.equal(await k("k.bits.filter((b)=>b.ref==='egg').length"), 1); assert.equal(await k("k.spots.find((s)=>s.id==='egg').used"), false);
assert.deepEqual(await k("k.desc.added.filter((r)=>!k.bits.some((b)=>b.ref===r))"), []); await C.screenshot({ path: `${out}/egg-in.png` }); console.log('ok a bottle right after an egg: one egg heap, nothing lost, bottle', bottle);
await C.evaluate(() => { for (const r of cook.S.task.steps[cook.S.work.at].items) cook.act({ k: 'add', ref: r }); for (const b of document.querySelectorAll('.spot.shelf')) b.click(); cook.act({ k: 'count' }); }); await C.waitForTimeout(400);
if (await S(C, 'S.work.st[S.work.at].count')) { await C.evaluate(() => document.querySelector('.spot[data-id=egg]').click()); assert.equal((await eggs()).length, 2); console.log('ok no more eggs once it is being tossed'); } else errors.push('never got to toss');
console.log(errors.length ? errors.join('\n') : 'no errors'); await browser.close(); process.exit(errors.length ? 1 : 0);
