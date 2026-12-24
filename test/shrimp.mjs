// The shrimp on the board: whole, during and after each step, and as someone sees it who comes in half-way.
// Usage: node test/shrimp.mjs <out.png> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const [out, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const shots = [], shot = async () => shots.push(await p.screenshot({ clip: { x: 0, y: height * 0.08, width, height: height * 0.56 } }));
await p.evaluate(() => { const K = cook.kitchen; K.live = false; K.show({ kind: 'chop', item: 'shrimp', cuts: [], prep: [] }); window.show0 = K.show; K.show = () => {}; }); await p.waitForTimeout(2500); await shot();
/** Every part must lie on the board: nothing over its edge, nothing under it or in the air. */
const lies = () => p.evaluate(() => { const K = cook.kitchen, bad = []; K.food.updateMatrixWorld(true); const v = K.food.position.clone(), low = {}, inv = K.cutting.matrixWorld.clone().invert(); K.food.traverse((o) => { if (!o.isMesh) return; let n = o; while (n && !n.name) n = n.parent; const P = o.geometry.attributes.position, key = n?.name || 'body'; for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); low[key] = Math.min(low[key] ?? 9, v.y); const w = v.clone().applyMatrix4(K.cutting.matrixWorld); if (Math.abs(w.x) > 2.55 || Math.abs(w.z) > 1.95) bad.push(key); } }); const over = [...new Set(bad)]; return { low: Object.fromEntries(Object.entries(low).map(([k, y]) => [k, +y.toFixed(2)])), over }; });
console.log('whole', JSON.stringify(await lies()));
for (const step of ['head', 'peel', 'vein']) {
  await p.evaluate((step) => { const K = cook.kitchen; K.desc.prep.push(step); K.play({ k: 'prep', step }); }, step); await p.waitForTimeout(step === 'head' ? 380 : 300); await shot(); await p.waitForTimeout(1100); await shot(); console.log(step, JSON.stringify(await lies()));
}
await p.evaluate(() => { const K = cook.kitchen; window.show0.call(K, { kind: 'chop', item: 'shrimp', cuts: [], prep: ['head', 'peel'] }); }); await p.waitForTimeout(900); await shot();
const q = await browser.newPage({ viewport: { width: width * 4, height: Math.round(height * 0.56) * 2 } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,1fr)">${shots.map((s) => `<img style="width:100%;display:block" src="data:image/png;base64,${s.toString('base64')}">`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
