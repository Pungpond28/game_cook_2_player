// The cutting board step by step, for several foods on one sheet, a row each: whole, in the middle of and after every step that takes
// the skin or shell off, then the knife half way through the first cut, and after 3, 7, 20 and 40 cuts.
// Usage: [PREP=0] node test/chop.mjs <out.png> <item,ids> [WxH]      PREP=0: straight to the knife, as in a round from before the peeling
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
const [out, list = 'garlic,spring_onion,onion', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const rows = [], shot = (row) => p.screenshot({ clip: { x: 0, y: height * 0.08, width, height: height * 0.56 } }).then((s) => row.push(s));
for (const id of list.split(',')) {
  const row = []; rows.push(row);
  const steps = await p.evaluate(async ([id, skip]) => { const K = cook.kitchen, { PREP } = await import('/js/rules.js'); K.live = false; delete K.show; K.show({ kind: 'chop', item: id, cuts: [], prep: [] }); K.show = () => {}; return skip ? [] : PREP[id] ?? []; }, [id, process.env.PREP === '0']);
  await p.waitForTimeout(1500); await shot(row);
  for (const step of steps) { await p.evaluate((step) => { const K = cook.kitchen; K.desc.prep = [...K.desc.prep, step]; K.play({ k: 'prep', step }); }, step); await p.waitForTimeout(200); await shot(row); await p.waitForTimeout(1900); await shot(row); }
  if (id === 'shrimp') continue;
  if (process.env.CROSS) await p.evaluate(() => { cook.kitchen.desc.cross = [0.25, 0.5, 0.75]; });
  for (let n = 1; n <= 90; n++) {
    await p.evaluate(async (n) => { const K = cook.kitchen, d = K.desc, { cutSpot, SAWN } = await import('/js/rules.js'), want = (n * 0.381966 + 0.24) % 1, at = cutSpot(d.item, d, want); if (at !== null) d.cuts = [...d.cuts, at].sort((a, b) => a - b); else if (!SAWN.has(d.item)) { d.fine = [...(d.fine ?? Array(8).fill(0))]; d.fine[Math.floor(want * 8)]++; } K.play({ k: 'cut', at: at ?? want }); }, n);
    if (n === 1) { await p.waitForTimeout(170); await shot(row); } await p.waitForTimeout([1, 3, 7, 20, 40, 90].includes(n) ? 900 : 80); if ([3, 7, 20, 40, 90].includes(n)) await shot(row);
  }
}
const most = Math.max(...rows.map((r) => r.length)), q = await browser.newPage({ viewport: { width: Math.round(width * 0.8) * most, height: Math.round(height * 0.56 * 0.8) * rows.length } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${most},1fr)">${rows.map((r) => Array.from({ length: most }, (_, i) => (r[i] ? `<img style="width:100%;display:block" src="data:image/png;base64,${r[i].toString('base64')}">` : '<i></i>')).join('')).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
