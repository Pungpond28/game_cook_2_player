// The two bowls behind the board: one after another is prepared, and the screen is shown at chosen counts.
// Usage: [CROSS=1 cut across too] node test/bowls.mjs <out.png> [item,ids] [WxH] [counts]      counts: how many are done when it is shown (0 = the first one still on the board, peeled)
import { chromium } from 'playwright-core';
const [out, list = 'shrimp,garlic,onion', size = '390x844', at = '0,1,6'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), counts = at.split(',').map(Number);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const shots = [];
for (const id of list.split(',')) {
  await p.evaluate((id) => { const K = cook.kitchen; K.live = false; delete K.show; K.show({ kind: 'chop', item: id, cuts: [], prep: [], past: [] }); K.show = () => {}; }, id); await p.waitForTimeout(1500);
  for (let n = 0; n <= Math.max(...counts); n++) {
    await p.evaluate(async ([id, n, dice]) => {
      const K = cook.kitchen, d = K.desc, { PREP } = await import('/js/rules.js'), wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const step of PREP[id] ?? []) if (!d.prep.includes(step)) { d.prep = [...d.prep, step]; K.play({ k: 'prep', step }); await wait(n ? 700 : 2600); }
      if (id !== 'shrimp') for (const c of [0.2, 0.35, 0.5, 0.65, 0.8]) { d.cuts = [...d.cuts, c]; K.play({ k: 'cut', at: c }); await wait(120); }
      if (dice) for (const c of [0.25, 0.5, 0.75]) { d.cross = [...d.cross ?? [], c]; K.play({ k: 'cut', at: c }); await wait(120); } await wait(400);
    }, [id, n, !!process.env.CROSS]);
    if (counts.includes(n)) shots.push(await p.screenshot());
    if (n === Math.max(...counts)) break;
    await p.evaluate(([id]) => { const K = cook.kitchen, d = K.desc; K.play({ k: 'more', w: { past: [...d.past ?? [], { cuts: d.cuts, cross: d.cross ?? [], prep: d.prep, n: d.cuts.length + (d.cross?.length ?? 0) }], cuts: [], cross: [], prep: id === 'garlic' ? ['break'] : [] } }); }, [id]); await p.waitForTimeout(700);
  }
}
const q = await browser.newPage({ viewport: { width: width * counts.length, height: Math.round(height * 0.62) * (shots.length / counts.length) } });
await q.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${counts.length},1fr)">${shots.map((s) => `<div style="height:${Math.round(height * 0.62)}px;overflow:hidden"><img style="width:100%;display:block" src="data:image/png;base64,${s.toString('base64')}"></div>`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
