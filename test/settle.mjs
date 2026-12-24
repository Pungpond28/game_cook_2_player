// Fills every vessel of every dish, stirs it, and measures from the real geometry whether food goes through the wall, stands over the rim, or hangs in the air.
// Usage: node test/settle.mjs [level] [out dir] [dish,dish]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { DISHES } from '../public/js/dishes.js';
import { perfect } from './perfect.mjs';
const { newRoom, join, handle, tick, view } = await import('../public/js/room.js');
const [level = '2', out, only] = process.argv.slice(2); if (out) mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await (await browser.newContext({ viewport: { width: 460, height: 420 } })).newPage(); const bad = []; p.on('pageerror', (e) => bad.push(e.stack));
await p.addInitScript(() => { let s = 7; Math.random = () => ((s = (Math.imul(s, 1103515245) + 12345) | 0) >>> 8 & 0xffff) / 65536; });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 90000 }).catch((e) => { console.log(bad.join('\n')); throw e; });
await p.addStyleTag({ content: 'body > *:not(canvas){visibility:hidden!important}' });
await p.evaluate(async () => {
  const T = window.THREE_ = await import('three'), K = cook.kitchen;
  window.step = (s) => { const v = K.view; K.view = null; for (let i = 0; i < s * 40; i++) K.tick(0.025); K.view = v; K.tick(0); };
  window.measure = () => {
    const v = K.vessel, G = v.group, inv = new T.Matrix4(), ray = new T.Raycaster(), solid = []; K.stage.scale.setScalar(1); K.stage.updateMatrixWorld(true); inv.copy(G.matrixWorld).invert();
    const skip = new Set([v.liquid, ...K.bits.map((b) => b.im), K.oil]); for (const b of K.bits) b.sheet?.traverse((o) => skip.add(o)); /* a fried egg is food, not floor */ for (const x of [v.tool, v.pestle, v.spoon, K.pool?.group]) x?.traverse((o) => skip.add(o)); G.traverse((o) => { if (o.isMesh && !skip.has(o) && !o.isInstancedMesh) solid.push(o); });
    const flat = ['grill', 'mat'].includes(K.desc.vessel), cz = v.z ?? 0, N = 80, prof = [], dir = new T.Vector3(0, -1, 0), at = (x, z) => { ray.set(new T.Vector3(x, 6, z).applyMatrix4(G.matrixWorld), dir); const h = ray.intersectObjects(solid, false)[0]; return h ? h.point.applyMatrix4(inv).y : -1; };
    if (!flat) for (let i = 0; i < N; i++) { const r = i * 0.026; prof.push(at(r * 0.94, r * 0.342 + cz)); }
    const oven = K.desc.vessel === 'oven', rim = flat || oven ? 9 : Math.max(...prof), rimR = flat ? 9 : oven ? 1.24 : prof.indexOf(rim) * 0.026, W = { grill: [1.6, 1.12, 0.755], mat: [1.5, 1.4, 0.17] }[K.desc.vessel];
    const floor = (x, z) => { if (W) return Math.abs(x) > W[0] || Math.abs(z) > W[1] ? 99 : W[2]; const q = Math.hypot(x, z - cz) / 0.026, i = Math.floor(q); if (q * 0.026 > rimR) return 99; return prof[i] + (prof[Math.min(N - 1, i + 1)] - prof[i]) * (q - i); };
    const pieces = [], cell = new Map(), C = 0.09, key = (x, z) => Math.round(x / C) * 1000 + Math.round(z / C), m = new T.Matrix4(), w = new T.Vector3();
    for (const b of K.bits) { if (b.pool) continue; const P = b.im.geometry.attributes.position, st = Math.max(1, Math.floor(P.count / 260)); for (let i = 0; i < b.im.count; i++) { b.im.getMatrixAt(i, m); m.premultiply(b.im.matrixWorld).premultiply(inv); if (Math.abs(m.elements[0]) + Math.abs(m.elements[1]) + Math.abs(m.elements[2]) < 1e-4) continue; const pts = []; for (let k = 0; k < P.count; k += st) { w.fromBufferAttribute(P, k).applyMatrix4(m); pts.push([w.x, w.y, w.z]); } const id = pieces.push({ pts, who: b.id }) - 1; for (const q of pts) { const c = key(q[0], q[2]); (cell.get(c) ?? cell.set(c, []).get(c)).push(q[1], id, q[0], q[2]); } } }
    const res = { n: pieces.length, out: 0, over: 0, air: 0, maxOut: 0, maxOver: 0, maxAir: 0, lost: 0 }, water = v.liquid ? 0.98 : null;
    pieces.forEach(({ pts, who }, id) => {
      let deep = 0, high = 0, gap = 9; for (const [x, y, z] of pts) { const f = floor(x, z); deep = Math.max(deep, f === 99 ? (y < rim + 0.02 ? 1 : 0.5) : f - y); const e = Math.hypot(x, z - cz); high = Math.max(high, y - rim - Math.max(0, 0.45 * (1 - e / rimR))); gap = Math.min(gap, f === 99 ? 9 : y - f); if (water !== null) gap = Math.min(gap, y - water); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const near = cell.get(key(x, z) + i * 1000 + j) ?? []; for (let n = 0; n < near.length; n += 4) if (near[n + 1] !== id) gap = Math.min(gap, Math.hypot(x - near[n + 2], y - near[n], z - near[n + 3]) - 0.04); } }
      if (pts.some((q) => !q.every(Number.isFinite))) { res.lost++; return; } /* no position at all: the comparisons below would all say fine */
      if (deep > 0.05) res.out++; if (high > 0.03) res.over++; if (gap > 0.05) { res.air++; (res.who ??= []).push(`${who} ${gap.toFixed(2)} @${pts[0].map((x) => x.toFixed(1))}`); } res.maxOut = Math.max(res.maxOut, deep); res.maxOver = Math.max(res.maxOver, high); res.maxAir = Math.max(res.maxAir, gap === 9 ? 0 : gap);
    });
    return res;
  };
});
const sum = {}; let worst = 0;
for (const d of DISHES.filter((x) => !only || only.split(',').includes(x.id))) {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: d.id, level: Number(level) }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, me = 1 - holder, v = view(r, holder, 4000); tick(r, 60000); let last = -1, seq = 0, adds = [];
  const acts = perfect(v.recipe.task, v.recipe.answer), show = async (at, vw, refs) => {
    const res = await p.evaluate(async ([x, refs]) => {
      cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); const K = cook.kitchen; await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame); await cook.ready?.(); if (K.desc?.kind !== 'cook') return null;
      K.show({ ...K.desc, added: refs }); K.spots.forEach((s) => s.el.remove()); K.spots = []; K.stale = true; K.layout({ x: 0, y: 0, w: K.w, h: K.h }); step(1.2); const a = measure(); K.play({ k: 'count' }); step(0.35); const swing = 1; step(1.2); return { vessel: K.desc.vessel, verb: K.desc.verb, a, b: measure() };
    }, [vw, refs]); if (!res) return;
    for (const k of ['a', 'b']) { const q = res[k], s = (sum[res.vessel] ??= { n: 0, out: 0, over: 0, air: 0, maxOut: 0, maxOver: 0, maxAir: 0, lost: 0 }); for (const f in s) s[f] = f.startsWith('max') ? Math.max(s[f], q[f]) : s[f] + q[f]; if (q.out + q.over + q.air + q.lost) { worst++; console.log('  ', d.id, at, k, res.vessel, (q.who ?? []).slice(0, 4).join(' | ')); } }
    if (process.env.V) console.log(d.id, at, res.vessel, res.verb, JSON.stringify(res.b)); if (out) await p.screenshot({ path: `${out}/${d.id}-${at}.png` });
  };
  let vw = null;
  for (const act of acts) { const at = r.round.work.at; if (at !== last) { if (vw) await show(last, vw, adds); vw = structuredClone(view(r, me, 60000)); last = at; adds = []; } if (act.k === 'add') adds.push(act.ref); handle(r, me, { t: 'act', n: r.n, seq: ++seq, a: act }, 60000); }
  await show(last, vw, adds);
}
for (const [k, s] of Object.entries(sum)) console.log(k.padEnd(7), `pieces ${s.n}, through wall ${s.out} (${s.maxOut.toFixed(2)}), over rim ${s.over} (${s.maxOver.toFixed(2)}), in the air ${s.air} (${s.maxAir.toFixed(2)}), without a position ${s.lost}`);
if (bad.length) console.log(bad.slice(0, 5).join('\n')); console.log(worst, 'checks with a problem'); await browser.close(); process.exit(bad.length || worst ? 1 : 0);
