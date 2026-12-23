// Pictures of food moving in the pan while the cook taps fast. Usage: node test/wok.mjs <out dir> <dish,ids> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, ids, size = '844x390'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }); const errs = [];
for (const id of ids.split(',')) {
  const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
  handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, skip = +(process.env.NTH ?? 0), last = -1;
  for (const a of perfect(v.recipe.task, v.recipe.answer)) { const step = v.recipe.task.steps[r.round.work.at]; if (step?.kind === 'cook' && ['count', 'time'].includes(a.k)) { if (last !== r.round.work.at) { if (skip-- <= 0) break; last = r.round.work.at; } } handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); }
  await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${id}-0.png` });
  const info = await p.evaluate(() => { const k = cook.kitchen, q = k.renderer ?? k.gl ?? k.r; return q?.info ? { ...q.info.render } : null; });
  for (let i = 1; i <= 4; i++) { await p.tap('[data-do=work]'); await p.waitForTimeout(150); await p.screenshot({ path: `${out}/${id}-${i}.png` }); }
  console.log(id, r.round.work.at, JSON.stringify(info)); await p.close();
}
console.log(errs.length ? errs : 'no errors'); await browser.close();
