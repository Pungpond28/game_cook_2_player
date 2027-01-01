// The end of a menu: the owner's picture of the dish on the marble, straight to the last view. Both ways up, a slow line, and without the picture or the marble.
// Usage: node test/endside.mjs <out dir> <dish,dish> [WxH] — [BLOCK=side|marble] [SLOW=ms] [TURN=1] [BURN=0..1] [URL_=…]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, ids, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), { BLOCK, SLOW, TURN, BURN } = process.env, bad = []; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 })).newPage(); p.on('pageerror', (e) => bad.push(e.stack.slice(0, 300)));
const stop = { side: '**/plate/side/*.webp', marble: '**/garnish/marble*.webp' }[BLOCK]; if (stop) await p.route(stop, (r) => r.abort());
if (SLOW) await p.route('**/plate/side/*.webp', async (r) => { await new Promise((f) => setTimeout(f, +SLOW)); r.continue(); });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 60000 });
const put = (v) => p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, v), shot = (n) => p.screenshot({ path: `${out}/${size}-${n}.jpg`, type: 'jpeg', quality: 85 });
const look = () => p.evaluate(() => { const k = cook.kitchen; return { kind: k.desc?.kind, dish: k.dish, side: !!k.side, above: !!k.photo, bare: k.bare, table: !!k.onTable, bench: k.bench.visible, hero: k.hero.visible, order: k.steam[0].renderOrder }; });
for (const dish of ids.split(',')) {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish, level: 2 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, me = 1 - holder, v = view(r, holder, 4000); tick(r, 60000); force(r); const first = JSON.parse(JSON.stringify(view(r, me, 60000))); let seq = 0; for (const a of perfect(v.recipe.task, v.recipe.answer)) handle(r, me, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
  if (BURN) await p.evaluate((b) => { const k = cook.kitchen, s = k.show; k.show = function (d, ...x) { if (d?.kind === 'dish') d.extra = { ...d.extra, burn: b }; return s.call(this, d, ...x); }; }, +BURN);
  await put(view(r, me, 60000)); if (SLOW) { await p.waitForTimeout(600); await shot(`${dish}-wait`); console.log(dish, 'waiting', JSON.stringify(await look())); await p.waitForTimeout(+SLOW); }
  await p.waitForTimeout(2500); await shot(dish); const s = await look(); console.log(dish, JSON.stringify(s)); if (!stop && !s.side) console.log('     (no picture from the side)');
  if (TURN) { await p.setViewportSize({ width: height, height: width }); await p.waitForTimeout(1500); await shot(`${dish}-turned`); await p.setViewportSize({ width, height }); await p.waitForTimeout(600); }
  await put(first); await p.waitForTimeout(400); const c = await look(); if (c.side || c.table || c.order) bad.push(`${dish}: the end stays after it ${JSON.stringify(c)}`);
}
await browser.close(); console.log(bad.length ? bad.join('\n') : 'no errors'); process.exit(bad.length ? 1 : 0);
