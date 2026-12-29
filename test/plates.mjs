// Measures the finished plate of every dish from its real triangles: does every piece touch what lies under it?
// Usage: node test/plates.mjs [out dir] [dish,dish] [level]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { DISHES } from '../public/js/dishes.js';
import { perfect, force } from './perfect.mjs';
const [out, only, level = '2'] = process.argv.slice(2); if (out) mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await (await browser.newContext({ viewport: { width: 560, height: 760 }, deviceScaleFactor: Number(process.env.ZOOM) || (process.env.FIRST ? 2 : 1) })).newPage(), bad = []; p.on('pageerror', (e) => bad.push(e.stack));
await p.addInitScript(() => { let s = 7; Math.random = () => ((s = (Math.imul(s, 1103515245) + 12345) | 0) >>> 8 & 0xffff) / 65536; });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 90000 }); if (!process.env.FIRST) await p.evaluate(() => { cook.kitchen.photos = false; }); // the pieces are measured, not the photograph over them
const put = (v) => p.evaluate(async (x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); }, v);
let total = 0, hang = 0;
for (const d of DISHES.filter((x) => !only || only.split(',').includes(x.id))) {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
  handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: d.id, level: Number(level) }, 0); const demo = view(r, 0, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, me = 1 - holder, v = view(r, holder, 4000); tick(r, 60000); force(r); let seq = 0; await put(view(r, me, 60000));
  for (const act of perfect(v.recipe.task, v.recipe.answer)) handle(r, me, { t: 'act', n: r.n, seq: ++seq, a: act }, 60000);
  await put(process.env.FIRST ? demo : view(r, me, 60000)); await p.waitForTimeout(500); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(900);
  const res = await p.evaluate(async () => {
    const T = await import('three'), g = cook.kitchen.plate; if (!g) return null; g.updateWorldMatrix(true, true);
    const C = 0.04, inv = g.matrixWorld.clone().invert(), cells = new Map(), own = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), M = new T.Matrix4();
    const raster = (geo, m, id) => { const P = geo.attributes.position, ix = geo.index, n = ix ? ix.count : P.count, low = new Map(); own[id] = low;
      const put = (x, y, z) => { const k = Math.round(x / C) * 4096 + Math.round(z / C); let e = cells.get(k); if (!e) cells.set(k, e = []); e.push(y, id); if (!(low.get(k) <= y)) low.set(k, y); };
      for (let i = 0; i < n; i += 3) { [a, b, c].forEach((v, k) => v.fromBufferAttribute(P, ix ? ix.getX(i + k) : i + k).applyMatrix4(m)); const s = Math.min(40, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)) / C * 1.5) || 1); for (let u = 0; u <= s; u++) for (let w = 0; w <= s - u; w++) { const f = u / s, h = w / s, q = 1 - f - h; put(a.x * q + b.x * f + c.x * h, a.y * q + b.y * f + c.y * h, a.z * q + b.z * f + c.z * h); } } };
    let id = 0; const names = [];
    g.traverse((o) => { if (!o.isMesh || !o.visible) return; const base = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (!o.isInstancedMesh) { let q = o; while (q && !q.userData.put) q = q.parent; if (q && !/^(flakes|seeds|nuts)$/.test(q.userData.put)) names[id] = q.userData.put; raster(o.geometry, base, id++); return; } for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); if (Math.abs(M.determinant()) < 1e-9) continue; names[id] = o.name || 'bits'; raster(o.geometry, M.premultiply(base), id++); } });
    const r = { n: 0, air: 0, max: 0, half: 0 };
    for (let i = 0; i < id; i++) { if (!names[i]) continue; r.n++; const gaps = []; for (const [k, y] of own[i]) { const e = cells.get(k); let top = -9; for (let j = 0; j < e.length; j += 2) if (e[j + 1] !== i && e[j] < y + 0.06 && e[j] > top) top = e[j]; gaps.push(y - top); } gaps.sort((x, y) => x - y); if (gaps[0] > 0.04) { r.air++; (r.who ??= []).push(names[i]); } r.max = Math.max(r.max, gaps[0]); if (gaps[gaps.length >> 2] > 0.12) r.half++; }
    return r;
  });
  if (!res) { bad.push(`${d.id}: no plate`); continue; } total += res.n; hang += res.air;
  console.log(`${d.id.padEnd(13)} ${res.n} pieces, ${res.air} in the air (widest gap ${res.max.toFixed(2)}), ${res.half} barely lying ${res.who ?? ''}`); if (out) await p.screenshot({ path: `${out}/${d.id}.png`, ...(process.env.ZOOM && { clip: { x: 120, y: 90, width: 320, height: 320 } }) });
}
console.log(`${total} pieces, ${hang} in the air`, bad.join('\n')); await browser.close(); process.exit(bad.length || hang ? 1 : 0);
