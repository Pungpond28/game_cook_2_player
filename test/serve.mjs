// High heat, the food tipped onto the plate and the garnish sprinkled, frame by frame. Usage: node test/serve.mjs <out dir> <dish,ids> [WxH] — one contact sheet per dish
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, ids, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
for (const id of ids.split(',')) {
  const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
  handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const v = view(r, view(r, 0, 4000).holder, 4000), ck = 1 - v.holder; tick(r, 60000); let seq = 0; const shots = [], steps = v.recipe.task.steps;
  const see = () => p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000));
  const hold = () => p.evaluate(() => { const k = cook.kitchen; if (k.step) return; k.step = k.tick.bind(k); k.tick = () => k.step(0); }), free = () => p.evaluate(() => { delete cook.kitchen.tick; delete cook.kitchen.step; });
  const run = (s) => p.evaluate((n) => { for (let i = 0; i < n; i++) cook.kitchen.step(1 / 60); }, Math.round(s * 60)), snap = async (t) => { await p.waitForTimeout(120); shots.push([t, (await p.screenshot({ type: 'jpeg', quality: 82 })).toString('base64')]); };
  let shown = -1;
  for (const a of perfect(v.recipe.task, v.recipe.answer)) {
    const at = r.round.work.at, s = steps[at], last = s?.kind === 'cook' && !steps.slice(at + 1).some((x) => x.kind === 'cook');
    if (last && a.k === 'done') { await p.waitForTimeout(2500); if ('heat' in s) { await p.evaluate(() => { cook.act({ k: 'heat', v: 2 }); }); await p.waitForTimeout(1800); await snap('high heat'); const n = await p.evaluate(() => { const w = () => cook.S.work.st[cook.S.work.at].count, b = w(); document.querySelector('[data-do=stir]')?.click(); const c = w(); document.querySelector('[data-do=work]').click(); return [c - b, w() - b]; }); console.log(id, 'stir adds', n[0], '· toss adds', n[1]); await p.waitForTimeout(350); await snap('toss'); } }
    if (s?.kind === 'plate' && a.k === 'pick') {
      await see(); await p.waitForTimeout(3000); // the models are here now: once more from the start
      await hold(); await p.evaluate(() => { const k = cook.kitchen; k.show(k.desc); }); for (const [t, d] of [[0.5, 0.5], [1, 0.5], [1.4, 0.4], [1.8, 0.4], [2.2, 0.4], [2.7, 0.5], [3, 0.3], [5, 2]]) { await run(d); await snap('tip ' + t); }
      handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); await p.evaluate((x) => cook.act(x), a); for (const [t, d] of [[0.25, 0.25], [0.5, 0.25], [0.8, 0.3], [3, 2.2]]) { await run(d); await snap('garnish ' + t); } await free(); continue;
    }
    handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
    if (last) { if (shown !== at) { shown = at; await see(); await p.waitForTimeout(1500); } else if (a.k !== 'done') { await p.evaluate((x) => cook.act(x), a); await p.waitForTimeout(250); } }
  }
  shots.forEach(([t, b]) => writeFileSync(`${out}/${id}-${t}.jpg`, Buffer.from(b, 'base64')));
  const s = await (await browser.newContext({ viewport: { width: 6 * 250, height: 500 } })).newPage();
  await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;font:12px sans-serif">${shots.map(([t, b]) => `<div style="width:250px"><img style="width:100%" src="data:image/jpeg;base64,${b}"><br>${t}</div>`).join('')}`); await s.waitForTimeout(300);
  await s.screenshot({ path: `${out}/${id}.png`, fullPage: true }); console.log(id, shots.length); await p.close();
}
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await browser.close();
