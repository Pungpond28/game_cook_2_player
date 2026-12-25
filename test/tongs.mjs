// The tongs at chosen moments of one flip. Usage: node test/tongs.mjs <out.png>
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const out = process.argv[2], errs = [], browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: 'steak', level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, on = false; const shots = [];
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const step = v.recipe.task.steps[r.round.work.at];
  if (!on && step.verb === 'sear') { on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1500); }
  handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!on) continue;
  await p.evaluate((x) => cook.act(x), a); if (a.k === 'add') await p.waitForTimeout(3000);
  if (a.k === 'flip') {
    for (const u of [-0.35, -0.2, 0, 0.2, 0.38, 0.55, 0.75, 1.1]) { await p.evaluate((h) => { const b = cook.kitchen.bits.find((x) => x.whole); delete b.hop; Object.defineProperty(b, 'hop', { get: () => h, set() {}, configurable: true }); }, u); await p.waitForTimeout(350); shots.push([u, (await p.screenshot({ type: 'jpeg', quality: 85 })).toString('base64')]); }
    break;
  }
}
const s = await (await browser.newContext({ viewport: { width: 1560, height: 500 } })).newPage();
await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;font:12px sans-serif">${shots.map(([t, b]) => `<div style="width:390px;height:470px;overflow:hidden;position:relative"><img style="width:100%;margin-top:-90px" src="data:image/jpeg;base64,${b}"><b style="position:absolute;top:0;background:#fff">${t}</b></div>`).join('')}`); await s.waitForTimeout(300);
await s.screenshot({ path: out, fullPage: true }); console.log(shots.length, errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await browser.close();
