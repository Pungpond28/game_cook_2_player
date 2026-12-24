// The cutting board after 0, 1, 3 and 7 cuts, for several foods on one sheet.
// Usage: node test/chop.mjs <out.png> <item,ids> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const [out, list = 'garlic,spring_onion,onion', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const shots = [];
for (const id of list.split(',')) {
  await p.evaluate((id) => { const K = cook.kitchen; K.live = false; K.show({ kind: 'chop', item: id, cuts: [] }); K.show = () => {}; }, id); await p.waitForTimeout(1200);
  const cuts = [0.62, 0.3, 0.8, 0.48, 0.18, 0.71, 0.39];
  for (let n = 0; n <= cuts.length; n++) {
    if (n) { await p.evaluate((at) => { const K = cook.kitchen, d = K.desc; d.cuts.push(at); d.cuts.sort((a, b) => a - b); K.play({ k: 'cut', at }); }, cuts[n - 1]); if (n === 1) { await p.waitForTimeout(170); shots.push(await p.screenshot({ clip: { x: 0, y: height * 0.08, width, height: height * 0.56 } })); } await p.waitForTimeout(n === 1 || n === 3 || n === 7 ? 900 : 260); }
    if ([0, 3, 7].includes(n)) shots.push(await p.screenshot({ clip: { x: 0, y: height * 0.08, width, height: height * 0.56 } }));
  }
  await p.evaluate(() => { delete cook.kitchen.show; });
}
const q = await browser.newPage({ viewport: { width: width * 4, height: Math.round(height * 0.56) * list.split(',').length } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(4,1fr)">${shots.map((s) => `<img style="width:100%;display:block" src="data:image/png;base64,${s.toString('base64')}">`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
