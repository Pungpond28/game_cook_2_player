// The shrimp on the board: whole, during and after each step, and as someone sees it who comes in half-way.
// Usage: [NEAR=1] [ITEM=river_prawn] node test/shrimp.mjs <out.png> [WxH]   (NEAR: only the food, three times as large)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const ITEM = process.env.ITEM ?? 'shrimp', STEPS = { shrimp: ['head', 'peel', 'vein'], river_prawn: ['split', 'vein'] }[ITEM];
const [out, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: process.env.NEAR ? 3 : 1.5, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const shots = [], shot = async () => shots.push(await p.screenshot({ clip: process.env.NEAR ? { x: width * 0.22, y: height * 0.18, width: width * 0.6, height: height * 0.25 } : { x: 0, y: height * 0.08, width, height: height * 0.56 } }));
await p.evaluate((item) => { const K = cook.kitchen; K.live = false; K.show({ kind: 'chop', item, cuts: [], prep: [] }); window.show0 = K.show; K.show = () => {}; }, ITEM); await p.waitForTimeout(2500); await shot();
/** Every part must lie on the board: nothing over its edge, nothing under it or in the air. */
const lies = () => p.evaluate(() => { const K = cook.kitchen, bad = []; K.food.updateMatrixWorld(true); const v = K.food.position.clone(), low = {}, inv = K.cutting.matrixWorld.clone().invert(); K.food.traverse((o) => { if (!o.isMesh) return; let n = o; while (n && !n.name) n = n.parent; const P = o.geometry.attributes.position, key = n?.name || 'body'; for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv); low[key] = Math.min(low[key] ?? 9, v.y); const w = v.clone().applyMatrix4(K.cutting.matrixWorld); if (Math.abs(w.x) > 2.55 || Math.abs(w.z) > 1.95) bad.push(key); } }); const over = [...new Set(bad)]; return { low: Object.fromEntries(Object.entries(low).map(([k, y]) => [k, +y.toFixed(2)])), over }; });
console.log('whole', JSON.stringify(await lies()));
for (const step of STEPS) {
  await p.evaluate((step) => { const K = cook.kitchen; K.desc.prep.push(step); K.play({ k: 'prep', step }); }, step); for (const wait of { head: [380, 1100], peel: [330, 1100], vein: [430, 420, 480, 1000], split: [350, 400, 350, 900] }[step]) { await p.waitForTimeout(wait); await shot(); } console.log(step, JSON.stringify(await lies()));
}
await p.evaluate(([item, prep]) => { const K = cook.kitchen; window.show0.call(K, { kind: 'chop', item, cuts: [], prep }); }, [ITEM, STEPS.slice(0, -1)]); await p.waitForTimeout(900); await shot();
const q = await browser.newPage({ viewport: { width: width * 5, height: Math.round(height * (process.env.NEAR ? 0.25 / 0.6 : 0.56)) * 2 } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(5,1fr)">${shots.map((s) => `<img style="width:100%;display:block" src="data:image/png;base64,${s.toString('base64')}">`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
