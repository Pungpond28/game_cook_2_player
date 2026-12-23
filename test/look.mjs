// Shows every step of every dish on one screen size, without a server round trip, and measures what does not fit.
// Usage: node test/look.mjs <WxH> <level 0-2> [out dir for pictures]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { DISHES } from '../public/js/dishes.js';
import { perfect } from './perfect.mjs';
const [size = '360x640', level = '2', out, only] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
if (out) mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: +(process.env.SCALE ?? 1) })).newPage();
const bad = []; p.on('pageerror', (e) => bad.push(e.stack));
setTimeout(() => { console.log("took too long", bad.join("\n")); process.exit(1); }, 400000);
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const put = (v) => p.evaluate(async (x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); }, v);
const over = (name) => p.evaluate((n) => { const e = document.querySelector('#panel'), d = e.scrollHeight - e.clientHeight; return d > 2 ? [`${n}: panel scrolls ${d}px`] : []; }, name);
let steps = 0;
for (const d of DISHES.filter((x) => !only || only.split(',').includes(x.id))) {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'มิ้น' }, 0); join(r, { token: 'bbbbbbbb', name: 'ต้น' }, 0);
  handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: d.id, level: Number(level) }, 0); handle(r, 0, { t: 'start', n: 0 }, 0);
  tick(r, 4000); const holder = view(r, 0, 4000).holder, cook = 1 - holder;
  const v = view(r, holder, 4000); await put(v); bad.push(...await over(`${d.id} card`)); if (out) { await p.waitForTimeout(120); await p.screenshot({ path: `${out}/${d.id}-card.png` }); }
  tick(r, 60000); let last = -1, seq = 0;
  for (const act of perfect(v.recipe.task, v.recipe.answer)) {
    const at = r.round.work.at;
    if (at !== last) {
      await put(view(r, cook, 60000));
      last = at; steps++; bad.push(...await over(`${d.id} step ${at}`));
      bad.push(...await p.evaluate((n) => { const K = cook.kitchen.spots, res = []; for (const s of K) { const q = s.el.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2; if (q.width < 44 || q.height < 44 || document.elementFromPoint(x, y)?.closest('.spot') !== s.el) res.push(`${n} ${s.id}: ${q.width | 0}x${q.height | 0} covered or too small`); } return res; }, `${d.id} step ${at}`));
      if (out) { await p.waitForTimeout(400); await p.screenshot({ path: `${out}/${d.id}-${at}.png` }); }
    }
    handle(r, cook, { t: 'act', n: r.n, seq: ++seq, a: act }, 60000);
  }
  await put(view(r, cook, 60000)); const ph = await p.evaluate(() => document.body.dataset.screen); if (ph !== 'result') bad.push(`${d.id}: ended on ${ph}`);
  if (out) { await p.waitForTimeout(1800); await p.screenshot({ path: `${out}/${d.id}-result.png` }); }
}
console.log(size, 'level', level, steps, 'steps', bad.length ? '\n' + bad.slice(0, 25).join('\n') + `\n(${bad.length})` : 'all fit'); await browser.close(); process.exit(bad.length ? 1 : 0);
