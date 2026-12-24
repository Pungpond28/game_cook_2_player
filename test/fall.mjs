// Does food hang in the air? Follows the height of every kind of food through one toss and one stir, frame by frame.
// SLOW=6 makes the computer as slow as a phone.
// Usage: [NTH=0] node test/fall.mjs <out dir> [dish] [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, id = 'khao_pad', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
if (process.env.SLOW) await (await p.context().newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: +process.env.SLOW });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, nth = +(process.env.NTH ?? 0), on = false, at = -1;
await p.evaluate(async () => {
  const { heightAt } = await import('/js/settle.js');
  window.follow = (mode, sec) => new Promise((ok) => { const K = cook.kitchen, rows = [], t0 = performance.now(); if (mode) K.move(undefined, mode);
    const f = () => { const { G } = K.ground(), row = { t: (performance.now() - t0) / 1000, on: K.flowing ? 1 : K.queue || K.blending < 1 ? 0.5 : 0 };
      for (const b of K.bits) if (!b.pool && !b.sheet) { let s = 0; for (const g of b.list) { const live = b.clumps || K.flowing || g.blend < 1, x = live ? g.x : g.tx, y = live ? g.y : g.ty, z = live ? g.z : g.tz; s += y - heightAt(G, x, z); } row[b.id] = s / b.list.length; }
      rows.push(row); if (row.t < sec) requestAnimationFrame(f); else ok(rows); }; f(); });
});
const pic = (n) => p.screenshot({ path: `${out}/${id}-${n}.png`, clip: { x: 0, y: height * 0.2, width, height: height * 0.55 } });
const show = (name, rows) => { const ids = Object.keys(rows.at(-1)).filter((k) => k !== 't' && k !== 'on'); console.log(`\n${name}: ${rows.length} frames, ${(rows.length / rows.at(-1).t).toFixed(0)} per second\n time  state ${ids.map((k) => k.slice(0, 8).padStart(9)).join('')}`); let next = 0;
  for (const q of rows) if (q.t >= next) { next += 0.08; console.log(q.t.toFixed(2).padStart(5), String(q.on).padStart(5), ids.map((k) => (q[k] ?? 0).toFixed(3).padStart(9)).join('')); }
  const end = rows.at(-1); for (const k of ids) { const top = Math.max(...rows.map((q) => q[k] ?? 0)), pk = rows.findIndex((q) => q[k] === top), low = rows.findIndex((q, i) => i > pk && q[k] - end[k] < 0.04 && rows.slice(i).every((w) => w[k] - end[k] < 0.04)); console.log(`${k}: peak ${top.toFixed(2)} at ${rows[pk].t.toFixed(2)} s, down for good at ${rows[Math.max(low, 0)].t.toFixed(2)} s, rests at ${end[k].toFixed(3)}`); } };
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const w = r.round.work.at, step = v.recipe.task.steps[w];
  if (!on && step?.kind === 'cook' && step.vessel === 'wok' && at !== w) { at = w; if (nth-- === 0) { on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1200); } }
  if (on && (w !== at || a.k === 'done' || a.k === 'count')) break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!on) continue;
  await p.evaluate((x) => cook.act(x), a); await p.waitForTimeout(1300);
  if (a.ref === 'egg' || a.k === 'egg') { await p.waitForTimeout(1200); await pic('egg0'); for (let i = 1; i < 3; i++) { await p.evaluate(() => cook.kitchen.move(undefined, 'stir')); await p.waitForTimeout(700); await pic(`egg${i}`); await p.waitForTimeout(1500); } }
}
await p.waitForTimeout(800); show('stir', await p.evaluate(() => follow('stir', 2.6))); await pic('stirred'); show('toss', await p.evaluate(() => follow('toss', 2.6))); await pic('tossed');
await p.evaluate(() => { cook.kitchen.move(undefined, 'toss'); }); for (let i = 0; i < 5; i++) await pic(`air${i}`);
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
