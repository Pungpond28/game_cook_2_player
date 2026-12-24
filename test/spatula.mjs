// How the spatula is held: the blade at the back, right, front, left, and at rest.
// Usage: node test/spatula.mjs <out dir> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: 'khao_pad', level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, on = false;
const snap = (n) => p.screenshot({ path: `${out}/${n}.png`, clip: { x: 0, y: 0, width, height: height * 0.62 } });
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const step = v.recipe.task.steps[r.round.work.at];
  if (!on && step?.kind === 'cook' && step.vessel === 'wok') { on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1500); await snap('0empty'); }
  handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!on) continue;
  await p.evaluate((x) => cook.act(x), a); await p.waitForTimeout(a.ref === 'rice' ? 2500 : 600); if (a.ref === 'rice') break;
}
const go = (x, z, ms) => p.evaluate(([x, z, ms]) => new Promise((done) => { const K = cook.kitchen, f = K.blade ?? { x: 0.9, z: -0.4 }, t0 = performance.now(), sx = f.x, sz = f.z - (K.vessel.z ?? 0); const s = (t) => { const u = Math.min(1, (t - t0) / ms); K.lead({ x: sx + (x - sx) * u, z: sz + (z - sz) * u }); if (u < 1) requestAnimationFrame(s); else setTimeout(done, 90); }; requestAnimationFrame(s); }), [x, z, ms]);
await snap('1rest');
for (const [n, x, z] of [['2right', 0.7, 0.35], ['3front', 0.05, 0.75], ['4left', -0.75, 0.2], ['5back', -0.4, -0.6]]) { await go(x, z, 700); await snap(n); }
await p.waitForTimeout(1800); await snap('6rest'); const q = await p.evaluate(() => [cook.kitchen.toolAt.x, cook.kitchen.toolAt.z]); console.log('comes to rest at', q.map((n) => n.toFixed(2)).join(' '));
await p.evaluate(() => cook.kitchen.move(undefined, 'toss')); await p.waitForTimeout(420); await snap('7toss');
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
