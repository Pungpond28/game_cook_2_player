// Does small grain (rice) hover while it is stirred and tossed? Pictures, and the gap between the wok and the lowest grain of every small cell.
// Usage: [NTH=0] node test/grains.mjs <out dir> <dish> [WxH]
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
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, nth = +(process.env.NTH ?? 0), on = false, at = -1, tosses = 0;
await p.evaluate(async () => {
  const { heightAt } = await import('/js/settle.js');
  window.gap = () => { const K = cook.kitchen, { G } = K.ground(), cz = K.vessel.z ?? 0; let n = 0, high = 0, sum = 0, far = [], air = 0;
    for (const b of K.bits) { if (b.pool || b.list.length <= 150) continue; const low = new Map(); for (const g of b.list) { if (g.c?.fly > 0 && b.clumps) { air++; continue; } const m = b.clumps || g.blend < 1 ? g : { x: g.tx, y: g.ty, z: g.tz }, k = Math.round(m.x / 0.12) * 1000 + Math.round(m.z / 0.12), y = m.y - heightAt(G, m.x, m.z); low.set(k, Math.min(low.get(k) ?? 9, y)); far.push(Math.hypot(m.x, m.z - cz)); } for (const y of low.values()) { n++; sum += y; if (y > 0.05) high++; } }
    far.sort((a, b) => a - b); return `cells ${n}, hovering ${high}, mean gap ${(sum / (n || 1)).toFixed(3)}, half within ${far[far.length >> 1]?.toFixed(2)}, 95% within ${far[Math.floor(far.length * 0.95)]?.toFixed(2)}, flying ${air}`; };
});
const snap = async (n) => { console.log(n.padEnd(12), await p.evaluate(() => gap())); await p.screenshot({ path: `${out}/${id}-${n}.png`, clip: { x: 0, y: height * 0.2, width, height: height * 0.55 } }); };
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const w = r.round.work.at, step = v.recipe.task.steps[w];
  if (!on && step?.kind === 'cook' && step.vessel === 'wok' && at !== w) { at = w; if (nth-- === 0) { on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1200); } }
  if (on && (w !== at || a.k === 'done')) break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!on) continue;
  await p.evaluate((x) => cook.act(x), a);
  if (a.k === 'count') { await p.waitForTimeout(260); if (++tosses < 3) await snap(`stir${tosses}a`); await p.waitForTimeout(260); if (tosses < 3) await snap(`stir${tosses}b`); await p.waitForTimeout(500); if (tosses < 3) await snap(`stir${tosses}c`); await p.waitForTimeout(500); }
  else { await p.waitForTimeout(1500); if (a.ref === 'rice') await snap('added'); }
}
await p.waitForTimeout(2500); await snap('rest'); console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
