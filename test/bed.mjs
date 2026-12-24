// Food stirred in the wok must stay down and move as a heavy bed: circles by finger after the rice, after the sauce, and what a toss leaves behind.
// POUR=1 looks at the sauce instead: does it go round, and does it colour what it lands on?
// Usage: [POUR=1 BOTTLE=soy] node test/bed.mjs <out dir> [dish] [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, id = 'khao_pad', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, poured = 0, on = false, at = -1, tosses = 0;
await p.evaluate(async () => {
  const { heightAt } = await import('/js/settle.js');
  window.gap = () => { const K = cook.kitchen, { G } = K.ground(), cz = K.vessel.z ?? 0; let n = 0, high = 0, sum = 0, far = [], air = 0;
    for (const b of K.bits) { if (b.pool || b.list.length <= 150) continue; const low = new Map(); for (const g of b.list) { if (g.c?.fly > 0 && b.clumps) { air++; continue; } const m = b.going || g.blend < 1 ? g : { x: g.tx, y: g.ty, z: g.tz }, k = Math.round(m.x / 0.12) * 1000 + Math.round(m.z / 0.12), y = m.y - heightAt(G, m.x, m.z); low.set(k, Math.min(low.get(k) ?? 9, y)); far.push(Math.hypot(m.x, m.z - cz)); } for (const y of low.values()) { n++; sum += y; if (y > 0.05) high++; } }
    far.sort((a, b) => a - b); return `cells ${n}, hovering ${high}, mean gap ${(sum / (n || 1)).toFixed(3)}, half within ${far[far.length >> 1]?.toFixed(2)}, 95% within ${far[Math.floor(far.length * 0.95)]?.toFixed(2)}, flying ${air}`; };
});
const snap = async (n) => { console.log(n.padEnd(12), await p.evaluate(() => gap())); await p.screenshot({ path: `${out}/${id}-${n}.png`, clip: { x: 0, y: height * 0.2, width, height: height * 0.55 } }); };
// a finger going round once every `round` seconds; how far any grain rises above where it was, how fast the food goes, and how far it got
const circle = (secs, round = 3.2) => p.evaluate(([secs, round]) => new Promise((done) => {
  const K = cook.kitchen, cz = K.vessel.z ?? 0, list = K.bits.filter((b) => !b.pool).flatMap((b) => b.list), pos = (g) => [g.b?.going === K.flowing && K.flowing ? g.x : g.tx, g.b?.going === K.flowing && K.flowing ? g.y : g.ty, g.b?.going === K.flowing && K.flowing ? g.z : g.tz];
  const from = list.map(pos); let last = from, t0 = performance.now(), t1 = t0, jump = 0, grain = 0, fast = 0, n = 0, slow = 0;
  const small = K.bits.filter((b) => !b.pool).flatMap((b) => b.list.map(() => b.list.length > 150)); const step = (t) => { const s = (t - t0) / 1000, dt = Math.max(0.001, (t - t1) / 1000); t1 = t; if (dt > 0.034) slow++; n++; const a = s / round * Math.PI * 2; K.lead({ x: Math.cos(a) * 0.62, z: Math.sin(a) * 0.62 });
    const now = list.map(pos); if (n > 3) now.forEach((q, i) => { const up = q[1] - from[i][1]; if (small[i]) grain = Math.max(grain, up); else jump = Math.max(jump, up); fast = Math.max(fast, Math.hypot(q[0] - last[i][0], q[2] - last[i][2]) / Math.max(dt, 0.016)); }); last = now;
    if (s < secs) return requestAnimationFrame(step); const far = now.map((q, i) => Math.hypot(q[0] - from[i][0], q[2] - from[i][2])).sort((x, y) => x - y);
    done(`highest rise of a grain ${grain.toFixed(3)}, of a piece ${jump.toFixed(3)}, fastest ${fast.toFixed(2)}, half moved ${far[far.length >> 1].toFixed(2)}, a tenth moved ${far[Math.floor(far.length * 0.9)].toFixed(2)}, frames ${n}, slow ${slow}`); };
  requestAnimationFrame(step);
}), [secs, round]);
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const w = r.round.work.at, step = v.recipe.task.steps[w];
  if (!on && step?.kind === 'cook' && step.vessel === 'wok') { at = w; on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1200); }
  if (on && (w !== at || a.k === 'done')) break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!on) continue;
  await p.evaluate((x) => cook.act(x), a);
  if (a.k === 'count') { await p.waitForTimeout(2600); if (++tosses === 1) await snap('tossed'); continue; }
  if (process.env.POUR) {
    if (a.k !== 'spoon' || a.id !== (process.env.BOTTLE || 'soy')) { await p.waitForTimeout(a.ref === 'rice' ? 2200 : 700); continue; }
    if (poured++) { await p.waitForTimeout(2600); continue; } console.log('pours', JSON.stringify(a)); const way = [];
    for (let i = 0; i < 6; i++) { await p.waitForTimeout(330); way.push(await p.evaluate(() => { const q = cook.kitchen.pourers[0]; return q ? `${(q.ox ?? 0).toFixed(2)},${(q.oz ?? 0).toFixed(2)}` : '-'; })); await snap(`pour${i}`); }
    console.log('bottle', way.join('  ')); await p.waitForTimeout(1500); continue;
  }
  await p.waitForTimeout(a.ref === 'rice' || a.ref === 'sauce_mix' ? 2200 : 900); if (a.ref !== 'rice' && a.ref !== 'sauce_mix') continue;
  await snap(`${a.ref}0`); console.log('half round ', await circle(1.6)); await snap(`${a.ref}1`); console.log('two rounds ', await circle(5)); await snap(`${a.ref}2`); await p.waitForTimeout(2000); await snap(`${a.ref}3`);
}
await p.waitForTimeout(2500); await snap('rest'); console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
