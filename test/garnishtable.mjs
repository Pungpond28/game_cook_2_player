// The screen where the garnish is picked, on the owner's table: before a tap, after it, and what follows.
// Usage: [BLOCK=lime|table|plate] [LEVEL=2] [SLOW=ms] [TURN=1] node test/garnishtable.mjs <outdir> <dish,dish> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, dishes, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), errs = [], { BLOCK, LEVEL = 2, SLOW } = process.env; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +(process.env.DPR ?? 2), hasTouch: true, isMobile: width < 1000 })).newPage();
p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'warning' && errs.push(m.text().slice(0, 200)));
if (BLOCK || SLOW) await p.route('**/scene/garnish/**', async (r) => { if (SLOW) await new Promise((f) => setTimeout(f, +SLOW)); const n = r.request().url().split('/').pop(); return BLOCK === 'all' || (BLOCK && n.startsWith(BLOCK)) ? r.abort() : r.continue(); });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 90000 });
const put = (v) => p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, v), shot = (n) => p.screenshot({ path: `${out}/${size}-${n}.jpg`, type: 'jpeg', quality: 80 });
const look = () => p.evaluate(() => { const k = cook.kitchen; return { photo: !!k.onTable, spots: k.spots.map((s) => [s.item, !!s.paper, ...['left', 'top', 'width', 'height'].map((x) => Math.round(parseFloat(s.el.style[x])))].join(' ')), yaw: +k.camYaw.toFixed(2) }; });
let n = 0;
for (const dish of dishes.split(',')) {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish, level: +LEVEL }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000); r.n += n++ * 10;
  const holder = view(r, 0, 4000).holder, me = 1 - holder, { task, answer } = view(r, holder, 4000).recipe; tick(r, 60000); let seq = 0;
  const send = async () => put(view(r, me, 60000));
  await send(); await p.waitForTimeout(1500); let plates = 0;
  for (const a of perfect(task, answer)) {
    const s = task.steps[r.round.work.at];
    if (s?.kind === 'plate' && a.k === 'pick') {
      plates++; await send(); if (plates > 1 || process.env.TIP) { await p.waitForTimeout(700); await shot(`${dish}${plates}-0tip`); } await p.waitForTimeout(4500); await shot(`${dish}${plates}-1`); console.log(dish, plates, JSON.stringify(await look()));
      handle(r, me, { t: 'act', n: r.n, seq: ++seq, a }, 60000); await send(); await p.waitForTimeout(120); await shot(`${dish}${plates}-2fall`); await p.waitForTimeout(2600); await shot(`${dish}${plates}-3on`); if (process.env.TURN && plates === 1) { await p.setViewportSize({ width: height, height: width }); await p.waitForTimeout(2500); await shot(`${dish}-turned`); await p.setViewportSize({ width, height }); await p.waitForTimeout(1500); await shot(`${dish}-back`); } console.log(' picked', a.id, r.round.work.picks[a.slot], JSON.stringify((await look()).photo)); continue;
    }
    handle(r, me, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
  }
  await send(); await p.waitForTimeout(3500); await shot(`${dish}-9end`); console.log(dish, 'phase', r.phase, JSON.stringify(await p.evaluate(() => ({ desc: cook.kitchen.desc?.kind, photo: !!cook.kitchen.onTable, bench: cook.kitchen.bench.visible }))));
}
console.log([...new Set(errs)].join('\n') || 'no errors'); await browser.close();
