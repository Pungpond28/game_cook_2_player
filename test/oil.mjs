// The wok with a real finger: the spatula follows it anywhere, oil can be stirred and soaks into the rice, and only a quick flick up counts as a toss.
// Usage: node test/oil.mjs <out dir> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage();
const cdp = await p.context().newCDPSession(p), touch = (type, ...at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.length ? [{ x: at[0], y: at[1] }] : [] }); let fx = 0, fy = 0, on = false;
const finger = { move: (x, y) => { fx = x; fy = y; return on && touch('touchMove', x, y); }, down: () => { on = true; return touch('touchStart', fx, fy); }, up: () => { on = false; return touch('touchEnd'); } }; // touches, not a mouse
const errs = []; p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: 'khao_pad', level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, shown = false, fail = 0, n = 0;
const snap = (t) => p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${t}.png` }), count = () => p.evaluate(() => cook.S.work.st[cook.S.work.at].count);
const is = (what, ok, got) => { console.log(ok ? 'ok  ' : 'FAIL', what, got); fail += !ok; };
const drag = async (pts, ms = 25, mid) => { await finger.move(...pts[0]); await finger.down(); for (let i = 1; i < pts.length; i++) { await finger.move(...pts[i]); await p.waitForTimeout(ms); if (mid === i) await snap('mid'); } await finger.up(); };
const still = async () => { await p.waitForFunction(() => { const y = cook.kitchen.middle().y, same = Math.abs(y - window.lastY) < 0.5; window.lastY = y; return same; }, null, { polling: 400 }); return p.evaluate(() => cook.kitchen.middle()); };
const pool = () => p.evaluate(() => { const o = cook.kitchen.pool; return { now: +o.now.toFixed(2), x: +o.x.toFixed(2), z: +o.z.toFixed(2), bend: +Math.max(...o.pool.e.map(Math.abs)).toFixed(2), soaked: +o.soaked.toFixed(2) }; });
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const w = r.round.work.at, step = v.recipe.task.steps[w]; if (step.kind === 'cook' && !shown) { shown = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1200); }
  if (a.k === 'count' || a.k === 'done' && shown) break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!shown) continue;
  await p.evaluate((x) => cook.act(x), a); await p.waitForTimeout(500);
  if (a.k === 'oil') {
    await p.waitForTimeout(2200); await snap('oil'); const c = await still(), wok = await p.evaluate(() => { const k = cook.kitchen, r = k.vessel.rim[0]; return k.screen(r, 1, 0).x - k.screen(-r, 1, 0).x; }), R = wok * 0.18; console.log('wok', Math.round(wok), 'px, pool', await pool()); // everything by the size of the wok on this screen
    let most = 0; const watch = p.evaluate(async () => { let m = 0, b = 0; for (let i = 0; i < 90; i++) { await new Promise(requestAnimationFrame); const o = cook.kitchen.pool; m = Math.max(m, Math.hypot(o.x, o.z)); b = Math.max(b, ...o.pool.e.map(Math.abs)); } return [m, b]; });
    await drag(Array.from({ length: 40 }, (_, i) => [c.x + R * Math.cos(i / 5), c.y + R * 0.7 * Math.sin(i / 5)]), 22, 30); most = await watch; await snap('stirred');
    is('the pool moves and bends', most[0] > 0.05 && most[1] > 0.08, most.map((x) => x.toFixed(2)).join(' ')); await p.waitForTimeout(1500); await snap('calm');
    const bad = []; for (const [dx, dy] of [[-0.28, 0], [0.28, 0], [0, -0.12], [0, 0.2], [0, 0]]) { const X = c.x + dx * wok, Y = c.y + dy * wok; await finger.move(X - 12, Y - 8); await finger.down(); for (let i = 0; i < 16; i++) { await finger.move(X + (i % 2), Y); await p.waitForTimeout(25); } const b = await p.evaluate(() => { const k = cook.kitchen, [x, y, z] = k.vessel.at; return k.screen(x, y + k.vessel.top + 0.1, z); }); if (Math.hypot(b.x - X, b.y - Y) > wok * 0.036) bad.push([dx, dy, Math.round(b.x - X), Math.round(b.y - Y)]); if (dx || dy) await snap('edge'); await finger.up(); }
    is('the blade is under the finger', !bad.length, JSON.stringify(bad));
  }
  if (a.k === 'add' && a.ref === 'rice') { await snap('rice'); await p.waitForTimeout(1300); await snap('soaking'); await p.waitForTimeout(1800); await snap('soaked'); const o = await pool(); is('the rice took the oil', o.now < 0.01 && o.soaked === 1, JSON.stringify(o)); }
}
const c = await still(), R = width * 0.2, start = await count();
await drag(Array.from({ length: 50 }, (_, i) => [c.x + R * Math.cos(i / 4), c.y + R * 0.7 * Math.sin(i / 4)]), 22, 25); is('circles do not count', await count() === start, await count() - start);
await drag(Array.from({ length: 50 }, (_, i) => [c.x + R * Math.sin(i / 2), c.y + R * 0.6 * Math.cos(i / 7)])); is('zigzag does not count', await count() === start, await count() - start); await snap('zigzag');
await drag(Array.from({ length: 25 }, (_, i) => [c.x, c.y + 70 - i * 6])); is('a slow drag up does not count', await count() === start, await count() - start);
const calm = await p.evaluate(async () => { const t = performance.now(); while (cook.kitchen.flowing && performance.now() - t < 5000) await new Promise(requestAnimationFrame); return performance.now() - t; }); await p.waitForTimeout(300); await snap('rest'); { const d = await p.evaluate(() => { const all = cook.kitchen.bits.filter((b) => !b.pool).flatMap((b) => b.list), n = all.length, cx = all.reduce((s, q) => s + q.tx, 0) / n, cz = all.reduce((s, q) => s + q.tz, 0) / n, far = all.map((q) => Math.hypot(q.tx - cx, q.tz - cz)).sort((a, b) => a - b); return [far[Math.floor(n * 0.95)], far[n - 1]]; }); is('no grain is left alone on the wall', d[1] < d[0] * 1.35, d.map((x) => x.toFixed(2)).join(' ')); }
is('food comes to rest within 1.7 s and stays so', calm < 1700 && await p.evaluate(() => !cook.kitchen.flowing), Math.round(calm) + ' ms');
await finger.move(c.x, c.y + 60); await finger.down(); for (let i = 1; i < 6; i++) await finger.move(c.x, c.y + 60 - i * 22); await finger.up(); await p.waitForTimeout(300); is('a flick up counts once', await count() === start + 1, await count() - start); await snap('toss');
await p.waitForTimeout(900); await snap('after'); is('page errors', !errs.length, errs.join('\n')); await browser.close(); process.exit(fail ? 1 : 0);
