// Cutting from two sides: 4 cuts, the camera goes round, 3 cuts across, and back again. One row of pictures for each food.
// Usage: node test/cross.mjs <out.png> [item,ids] [WxH]
import { chromium } from 'playwright-core';
const [out, list = 'onion,garlic,baby_corn', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), crop = Math.round(height * 0.62);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [], shots = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const look = async (yaw) => { await p.evaluate((y) => (cook.kitchen.targetYaw = y), yaw); await p.waitForTimeout(1100); shots.push(await p.screenshot({ clip: { x: 0, y: 0, width, height: crop } })); };
for (const id of list.split(',')) {
  await p.evaluate((id) => { const K = cook.kitchen; K.live = false; delete K.show; K.show({ kind: 'chop', item: id, cuts: [], prep: [], past: [] }); K.show = () => {}; }, id); await p.waitForTimeout(1500);
  const cut = (x, all) => p.evaluate(async ([id, x, all]) => {
    const K = cook.kitchen, d = K.desc, { PREP } = await import('/js/rules.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms)), ms = [];
    for (const step of PREP[id] ?? []) if (!d.prep.includes(step)) { d.prep = [...d.prep, step]; K.play({ k: 'prep', step }); await wait(1300); }
    const S = K.splitFood; K.splitFood = function () { const on = this.toCut, t = performance.now(); S.call(this); if (on) ms.push(Math.round(performance.now() - t)); };
    for (const at of all) { const key = x ? 'cross' : 'cuts'; d[key] = [...d[key] ?? [], at].sort((a, b) => a - b); K.play({ k: 'cut', at, ...(x && { x: 1 }) }); await wait(350); } delete K.splitFood; await wait(400); return ms;
  }, [id, x, all]);
  const a = await cut(false, [0.3, 0.7, 0.5, 0.15]); await look(0); await look(Math.PI / 2); const b = await cut(true, [0.5, 0.25, 0.75]); await look(Math.PI / 2); await look(0); console.log(id, 'ms per cut', a.join(' '), '| across', b.join(' '));
}
const q = await browser.newPage({ viewport: { width: width * 4, height: crop * shots.length / 4 } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,1fr)">${shots.map((s) => `<img style="width:100%;display:block" src="data:image/png;base64,${s.toString('base64')}">`).join('')}`); await q.waitForTimeout(400); await q.screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
