// How quickly the knife answers a finger. Usage: [CPU=4] [GAP=420] [ON=board] node test/chopfeel.mjs [dish]
// In ms from the finger touching the glass: blade through the food, slices parting, slices at rest; and the main-thread work of a cut.
import { chromium } from 'playwright-core';
import { perfect } from './perfect.mjs';
const [dish = 'khao_pad'] = process.argv.slice(2), GAP = Number(process.env.GAP ?? 420), URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
setTimeout(() => { console.log('took too long', errs.join('\n')); process.exit(1); }, 100000);
const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
const screen = (s) => p.waitForFunction((x) => document.body.dataset.screen === x, s, { timeout: 20000 });
await p.goto(URL_ + '#debug'); await p.waitForFunction(() => window.cook); await p.tap('[data-do=solo]'); await screen('lobby');
await p.evaluate((d) => { cook.net.send({ t: 'set', dish: d, level: 0 }); }, dish); await p.waitForTimeout(600); await p.tap('[data-do=start]'); await screen('card');
const { task, answer } = await p.evaluate(() => cook.S.v.recipe), acts = perfect(task, answer); await p.tap('[data-do=ready]'); await screen('cook');
for (const x of acts) { if (x.k === 'cut') break; await p.evaluate((x) => cook.act(x), x); await p.waitForTimeout(80); }
await p.waitForTimeout(1500); const cdp = await p.context().newCDPSession(p); if (process.env.CPU) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) });
await p.evaluate(() => {
  const K = cook.kitchen, L = window.log = []; let c = null, last = 0;
  document.addEventListener('pointerdown', () => { c = { t: performance.now(), gap: 0, busy: 0 }; L.push(c); }, true);
  for (const n of ['splitFood', 'play']) { const f = K[n]; let deep = 0; K[n] = function (...a) { const t = performance.now(); const r = f.apply(this, a); if (c && n === 'splitFood') c.busy = Math.max(c.busy, performance.now() - t); return r; }; }
  let food = K.food, y = 9; const tick = (t) => { const n = performance.now(); if (c) { c.gap = Math.max(c.gap, last ? t - last : 0); const k = K.knife; if (k) { if (c.move === undefined && k.position.y < y - 0.02) c.move = n - c.t; if (c.through === undefined && k.position.y < 0.12) c.through = n - c.t; } if (K.food !== food) { food = K.food; c.part = n - c.t; const s = food.userData.settle; food.userData.settle = (u) => { s(u); const now = performance.now(); if (u > 0.3 && !c0.third) c0.third = now - c0.t; if (u >= 1) c0.rest = now - c0.t; }; const c0 = c; } } y = K.knife?.position.y ?? 9; last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
});
const box = process.env.ON === 'board' ? { x: 120, y: 300, width: 40, height: 40 } : await p.locator('[data-do=work]').first().boundingBox(), at = [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }];
const need = acts.filter((x) => x.k === 'cut').length; console.log('step', await p.evaluate(() => `${cook.kitchen.desc.kind} ${cook.kitchen.desc.item}`), 'cuts in the dish', need);
for (let i = 0; i < 9; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at }); await p.waitForTimeout(80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(GAP); }
await p.waitForTimeout(500); const { log, cuts } = await p.evaluate(() => ({ log: window.log, cuts: cook.kitchen.desc.cuts?.length })), r = (v) => (v === undefined ? '-' : Math.round(v));
for (const k of ['move', 'through', 'part', 'third', 'rest', 'busy', 'gap']) { const v = log.map((c) => c[k]), s = v.filter((x) => x !== undefined).sort((a, b) => a - b); console.log(k.padEnd(8), 'median', String(r(s[s.length >> 1])).padStart(4), ' each', v.map(r).join(' ')); }
console.log('taps', log.length, 'cuts made', cuts); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close(); process.exit(0);
