// Close look at cut lime, cucumber and tomato in the real game: finished plates and the somtam mortar.
// Usage: [DPR=3] node test/garnish.mjs <out.png> [WxH]   — khao_pad with lime and cucumber, somtam mortar, somtam plate
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), errs = [], shots = [];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +(process.env.DPR ?? 3), hasTouch: true, isMobile: true })).newPage();
p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'warning' && /model|sheet|tile/.test(m.text()) && errs.push(m.text()));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 90000 });
const put = (v) => p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, v), shot = async (t) => shots.push([t, (await p.screenshot({ type: 'jpeg', quality: 90, clip: { x: 0, y: height * 0.22, width, height: height * 0.36 } })).toString('base64')]);
for (const [dish, garnish] of [['khao_pad', 'coriander'], ['somtam']]) {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish, level: 2 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, me = 1 - holder, { task, answer: want } = view(r, holder, 4000).recipe, answer = { ...want }; if (garnish) answer.garnish = garnish;
  tick(r, 60000); let seq = 0, last = 0;
  for (const a of perfect(task, answer)) { const s = task.steps[r.round.work.at]; if (dish === 'somtam' && s?.kind === 'cook' && a.k === 'done') { if (++last === 3) { await put(view(r, me, 60000)); await p.waitForTimeout(3500); await shot('somtam mortar'); } } handle(r, me, { t: 'act', n: r.n, seq: ++seq, a }, 60000); }
  await put(view(r, me, 60000)); await p.waitForTimeout(3500); await shot(dish + ' ' + (garnish ?? ''));
}
const s = await (await browser.newContext({ viewport: { width: 1600, height: 400 } })).newPage(); await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${shots.map(([, b]) => `<img style="width:800px" src="data:image/jpeg;base64,${b}">`).join('')}`); await s.waitForTimeout(300); await s.screenshot({ path: out, fullPage: true });
console.log(shots.map((x) => x[0]).join(' | '), [...new Set(errs)].join('\n') || 'no errors'); await browser.close();
