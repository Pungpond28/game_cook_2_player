// Does the holder see the cook stir? Two devices: a finger that circles, the stir button, and a toss before it counts.
// Usage: node test/echo.mjs <out dir> [dish]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { perfect } from './perfect.mjs';
const [out, dish = 'khao_pad'] = process.argv.slice(2), URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const open = async () => { const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 300))); return p; };
const screen = (p, s) => p.waitForFunction((x) => document.body.dataset.screen === x && !document.body.hasAttribute('data-wait'), s);
const H = await open(), C = await open();
await H.goto(URL_ + '#debug'); await H.waitForTimeout(2000); await H.fill('#name', 'a'); await H.tap('[data-do=create]'); await screen(H, 'lobby');
await C.goto(`${URL_}?r=${await H.evaluate(() => cook.S.v.code)}#debug`); await C.waitForTimeout(1500); await C.fill('#name', 'b'); await C.tap('[data-do=join]'); await screen(C, 'lobby');
await H.evaluate((d) => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: d, level: 1 }); }, dish); await H.waitForTimeout(1200);
await H.tap('[data-do=start]'); await screen(H, 'card'); const { task, answer } = await H.evaluate(() => cook.S.v.recipe); await H.tap('[data-do=ready]'); await screen(C, 'cook'); await screen(H, 'watch');
const wok = task.steps.findIndex((s) => s.kind === 'cook' && s.vessel === 'wok'), acts = perfect(task, answer); let last;
for (const a of acts) {
  const at = await C.evaluate(() => cook.S.work.at); if (at === wok && a.k === 'count') { last = a; break; }
  await C.evaluate((x) => cook.act(x), a); await C.waitForTimeout(at === wok ? 900 : 60);
}
await C.waitForTimeout(3500);
const where = () => { const l = cook.kitchen.bits.flatMap((b) => (b.pool ? [] : b.list.map((g) => [b.going ? g.x : g.tx, b.going ? g.z : g.tz]))); return l; };
const moved = (a, b) => a.reduce((s, p, i) => s + (b[i] ? Math.hypot(p[0] - b[i][0], p[1] - b[i][1]) : 0), 0) / a.length;
const both = async (name, f) => {
  const c0 = await C.evaluate(where), h0 = await H.evaluate(where); await f(); const c1 = await C.evaluate(where), h1 = await H.evaluate(where);
  const c = moved(c0, c1), h = moved(h0, h1); console.log(name.padEnd(8), 'food moved on the cook', c.toFixed(3), 'on the holder', h.toFixed(3)); if (!(h > 0.02 && h > c * 0.4)) errs.push(`${name}: the holder does not see it`); await C.waitForTimeout(2500);
};
await H.evaluate(() => { const K = cook.kitchen; window.way = []; const lead = K.lead; K.lead = function (p) { window.way.push([performance.now(), p.x, p.z]); lead.call(this, p); }; });
await both('finger', async () => {
  const m = await C.evaluate(() => cook.kitchen.middle()), r = 85, go = (t) => C.evaluate(([t, x, y]) => { (t === 'pointerdown' ? document.getElementById('stage') : document).dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: x, clientY: y, bubbles: true })); }, t);
  await go(['pointerdown', m.x + r, m.y]); for (let i = 0; i < 150; i++) { const a = i / 150 * Math.PI * 2; await go(['pointermove', m.x + Math.cos(a) * r, m.y + Math.sin(a) * r * 0.6]); await C.waitForTimeout(14); if (i === 80) { await H.screenshot({ path: `${out}/holder.png` }); await C.screenshot({ path: `${out}/cook.png` }); } } await go(['pointerup', m.x + r, m.y]); await H.waitForTimeout(500);
});
console.log(await H.evaluate(() => { const w = window.way; let jump = 0, gap = 0; for (let i = 1; i < w.length; i++) { jump = Math.max(jump, Math.hypot(w[i][1] - w[i - 1][1], w[i][2] - w[i - 1][2])); gap = Math.max(gap, w[i][0] - w[i - 1][0]); } return `holder: ${w.length} frames led, longest gap ${gap.toFixed(0)} ms, longest jump ${jump.toFixed(2)}`; }));
await both('button', async () => { await C.keyboard.press('s'); await C.waitForTimeout(900); });
await both('toss', async () => { await C.keyboard.press('t'); await C.waitForTimeout(700); });
if (await C.evaluate(() => JSON.stringify(cook.S.work)) !== await H.evaluate(() => JSON.stringify(cook.S.work))) errs.push('the work differs');
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close(); process.exit(errs.length ? 1 : 0);
