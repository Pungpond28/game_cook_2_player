// How far does food go when it is stirred? A finger goes round in the rice at the pace of a hand (1.6 s a round), fast (0.8 s) and slowly (3.2 s).
// First how much of the food is moving, and its mean speed beside the speed of the hand: a faster hand must move it faster.
// Prints, for grains and for chunks the blade came near: how far they went in one pass, and in all; and how high anything rose.
// Usage: [PACE=1.6] node test/strokes.mjs <out dir> [dish]     (to compare settings: let bed.js export them as TRY, and VARY='[{},{"FAST":3}]')
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, id = 'khao_pad'] = process.argv.slice(2), width = 390, height = 844, vary = JSON.parse(process.env.VARY ?? '[{}]'); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto('http://127.0.0.1:8160/#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, on = false;
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const step = v.recipe.task.steps[r.round.work.at];
  if (!on && step?.kind === 'cook' && step.vessel === 'wok') { on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(900); }
  handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!on) continue;
  await p.evaluate((x) => cook.act(x), a); await p.waitForTimeout(a.ref === 'rice' ? 2200 : 700); if (a.ref === 'rice') break;
}
await p.evaluate(async () => {
  const bed = await import('/js/bed.js'), { cleared } = await import('/js/settle.js'), K = cook.kitchen, bits = K.bits.filter((b) => !b.pool), cz = K.vessel.z ?? 0;
  const list = bits.flatMap((b) => b.list.map((g) => ({ g, small: b.list.length > 150 }))), first = bed.TRY && { ...bed.TRY }; let home = null;
  const pos = ({ g }) => { const m = g.b?.going && g.b.going === K.flowing; return m ? [g.x, g.y, g.z] : [g.tx, g.ty, g.tz]; }, mid = (l, q) => l.length ? l.sort((a, b) => a - b)[Math.floor((l.length - 1) * q)] : 0;
  window.quiet = () => new Promise((ok) => { const w = () => K.flowing || K.queue ? requestAnimationFrame(w) : ok(); w(); });
  window.reset = (x) => { if (first) Object.assign(bed.TRY, first, x); if (!home) { home = list.map((o) => [...pos(o), o.g.q.clone(), o.g.size]); return; } K.flowing = null; K.queue = null; for (const b of bits) { b.going = null; b.dirty = true; } list.forEach(({ g }, i) => { const h = home[i]; g.x = g.tx = h[0]; g.y = g.ty = h[1]; g.z = g.tz = h[2]; g.q = h[3].clone(); g.sq = g.q; g.blend = 1; g.size = g.big = h[4]; }); cleared(K.ground().G); };
  window.go = (round, rounds) => new Promise((done) => {
    const from = list.map(pos), t0 = performance.now(), R = K.vessel.rim[0] * 0.4; let last = from, t1 = t0, near = new Set(), mark = from, up = [0, 0], fast = 0, n = 0, goes = 0, moves = 0, m = 0; const legs = [[], []];
    const step = (t) => { const s = (t - t0) / 1000, dt = Math.max(0.004, (t - t1) / 1000), a = s / round * Math.PI * 2, now = list.map(pos); t1 = t;
      if (n++ > 3) now.forEach((q, i) => { const k = list[i].small ? 0 : 1; up[k] = Math.max(up[k], q[1] - from[i][1]); fast = Math.max(fast, Math.hypot(q[0] - last[i][0], q[2] - last[i][2]) / dt); if (Math.hypot(q[0] - K.blade.x, q[2] - K.blade.z) < 0.25) near.add(i); });
      if (s > round / 2 && s < rounds * round) { const v = now.map((q, i) => Math.hypot(q[0] - last[i][0], q[2] - last[i][2]) / dt); m++; goes += v.reduce((a, b) => a + b, 0) / v.length; moves += v.filter((x) => x > 0.25).length / v.length; }
      last = now; if (s < rounds * round) { K.lead({ x: Math.cos(a) * R, z: Math.sin(a) * R }); } 
      const leg = Math.floor(s / (round / 2)); if (leg !== go.leg) { go.leg = leg; for (const i of near) legs[list[i].small ? 0 : 1].push(Math.hypot(now[i][0] - mark[i][0], now[i][2] - mark[i][2])); near = new Set(); mark = now; }
      if (s < rounds * round) return requestAnimationFrame(step);
      quiet().then(() => { const end = list.map(pos), f = (k) => end.map((q, i) => list[i].small === !k ? Math.hypot(q[0] - from[i][0], q[2] - from[i][2]) : -1).filter((x) => x >= 0), far = end.map((q) => Math.hypot(q[0], q[2] - cz)), z = (x) => x.toFixed(2);
        done(`moving ${Math.round(moves / m * 100)}% mean ${z(goes / m)} of hand ${z(2 * Math.PI * R / round)} | one pass: grain ${z(mid(legs[0], 0.5))} chunk ${z(mid(legs[1], 0.5))} | in all: grain ${z(mid(f(0), 0.5))} chunk ${z(mid(f(1), 0.5))} | rise ${z(up[0])} ${z(up[1])} | fastest ${z(fast)} | bed: 95% ${z(mid(far, 0.95))} farthest ${z(mid(far, 1))} | still after ${z((performance.now() - t0) / 1000 - rounds * round)} s, ${n} frames`); }); };
    go.leg = 0; requestAnimationFrame(step); });
});
const only = process.env.PACE ? [+process.env.PACE] : [0.8, 1.6, 3.2];
for (let i = 0; i < vary.length; i++) for (const pace of only) {
  await p.evaluate((x) => reset(x), vary[i]); await p.waitForTimeout(250); const run = p.evaluate((x) => go(x, 2.5), pace);
  if (pace === 1.6) for (let k = 0; k < 8; k++) { await p.screenshot({ path: `${out}/v${i}-${k}.jpg`, quality: 80, type: 'jpeg', clip: { x: 0, y: height * 0.17, width, height: height * 0.33 } }); await p.waitForTimeout(pace * 2500 / 8 - 90); }
  console.log(JSON.stringify(vary[i]), pace, await run);
}
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
