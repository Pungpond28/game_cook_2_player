// Circling a finger in the bowl counts one stir per full turn, and a short tap still counts once.
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: 'pancake', level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), cook = 1 - holder; tick(r, 60000); let seq = 0;
for (const a of perfect(v.recipe.task, v.recipe.answer)) { if (a.k === 'count') break; handle(r, cook, { t: 'act', n: r.n, seq: ++seq, a }, 60000); }
await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, cook, 60000)); await p.waitForTimeout(500);
// the camera glides in first: wait until the middle of the bowl stands still
await p.waitForFunction(() => { const y = cook.kitchen.middle().y, same = Math.abs(y - window.lastY) < 0.5; window.lastY = y; return same; }, null, { polling: 400 });
const c = await p.evaluate(() => cook.kitchen.middle()), count = () => p.evaluate(() => cook.S.work.st[cook.S.work.at].count), R = 55; let fail = 0;
const is = (what, got, want) => { console.log(got === want ? 'ok  ' : 'FAIL', what, got, want); fail += got !== want; };
const start = await count();
for (const [turns, dir] of [[3, 1], [2, -1]]) {
  const before = await count(); await p.mouse.move(c.x + R, c.y); await p.mouse.down();
  const n = Math.round((turns + 0.1) * 24); for (let i = 1; i <= n; i++) { const a = dir * i * Math.PI / 12; await p.mouse.move(c.x + R * Math.cos(a), c.y + R * Math.sin(a)); await p.waitForTimeout(25); }
  await p.mouse.up(); await p.waitForTimeout(200); is(`${turns} turns, direction ${dir}`, await count() - before, turns);
}
is('started at', start, 0); is('page errors', errs.length, 0); if (errs.length) console.log(errs);
if (process.argv[2]) await p.screenshot({ path: process.argv[2] }); await browser.close(); process.exit(fail ? 1 : 0);
