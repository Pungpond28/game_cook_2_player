// Slices beside the rice: how far the lowest point of each is above the real plate (below 0 = sunk into it) and above the slice under it.
// Usage: node test/row.mjs [dish]
import { chromium } from 'playwright-core';
import { DISHES } from '../public/js/dishes.js';
const d = DISHES.find((x) => x.id === (process.argv[2] ?? 'khao_pad')), browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await browser.newPage();
await p.goto('http://127.0.0.1:8160/#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 90000 });
const res = await p.evaluate(async (look) => {
  const T = await import('three'), M = await import('./js/models.js'), A = await import('./js/assets.js'); await A.loadModels(['rice', 'egg', 'lime', ...look[2]]);
  const g = M.makePlate(look, ['rice', 'egg'], 'lime'); g.updateMatrixWorld(true); const plate = g.children[0], row = g.children.filter((o) => o.name === 'side'), lime = g.children.filter((o) => o.name === 'garnish').flatMap((o) => o.children), ray = new T.Raycaster(), v = new T.Vector3(), down = new T.Vector3(0, -1, 0), out = [];
  const gap = (s) => { let n = 9; s.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let k = 0; k < P.count; k += Math.max(1, P.count >> 10)) { v.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld); const y = v.y; ray.set(v.clone().setY(3), down); const h = ray.intersectObject(plate, true)[0]; if (h) n = Math.min(n, y - h.point.y); } }); return +n.toFixed(3); };
  row.forEach((s, i) => { let china = 9, below = 9; s.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let k = 0; k < P.count; k += Math.max(1, P.count >> 9)) { v.fromBufferAttribute(P, k).applyMatrix4(o.matrixWorld); const y = v.y; ray.set(v.clone().setY(3), down); const h = ray.intersectObject(plate, true)[0]; if (h) china = Math.min(china, y - h.point.y); if (i) { const q = ray.intersectObject(row[i - 1], true)[0]; if (q && q.point.y < y + 0.12) below = Math.min(below, y - q.point.y); } } }); out.push([china, below].map((x) => +x.toFixed(3))); });
  const b = new T.Box3().setFromObject(row[0]).getSize(new T.Vector3()); return { out, lime: lime.map(gap), size: [b.x, b.y, b.z].map((x) => +x.toFixed(3)) };
}, d.look);
console.log(JSON.stringify(res)); await browser.close(); process.exit(res.out.length && res.out.every(([c]) => c > -0.012 && c < 0.04) && res.lime.every((c) => c > -0.045 && c < 0.02) ? 0 : 1);
