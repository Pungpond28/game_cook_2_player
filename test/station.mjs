// BIG=1 also writes the last shot in full size, EVAL='...' runs that in the page at the end and prints it.
// ANY=1 counts every kind of step in NTH, not only the cooking ones.
// The one-screen pan, action by action. Usage: [NTH=0] [LEVEL=1] node test/station.mjs <out dir> <dish,ids> [WxH] — one contact sheet per dish
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, ids, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }); const errs = [], level = +(process.env.LEVEL ?? 1);
for (const id of ids.split(',')) {
  const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
  handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); force(r); let seq = 0, nth = +(process.env.NTH ?? 0), on = false, at = -1; const shots = [], snap = async (t) => shots.push([t, (await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')]);
  for (const a of perfect(v.recipe.task, v.recipe.answer)) {
    const w = r.round.work.at, step = v.recipe.task.steps[w];
    if (!on && (process.env.ANY || step?.kind === 'cook') && at !== w) { at = w; if (nth-- === 0) { on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1200); await snap('start'); } }
    if (on && w !== at) break;
    handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
    if (on) { if (a.k === 'done') break; await p.evaluate((x) => cook.act(x), a); const n = JSON.stringify(a).slice(5, 40); if (['egg', 'spoon', 'oil'].includes(a.k)) { await p.waitForTimeout(a.k === 'egg' ? 380 : 600); await snap(n + ' a'); await p.waitForTimeout(500); await snap(n + ' b'); await p.waitForTimeout(700); } else if (a.k === 'count') { await p.waitForTimeout(150); await snap(n + ' a'); await p.waitForTimeout(700); } else { await p.waitForTimeout(700); } if (a.k !== 'egg') await snap(n); }
  }
  await p.waitForTimeout(2200); await snap('rest'); if (process.env.BIG) writeFileSync(`${out}/${id}.jpg`, Buffer.from(shots.at(-1)[1], 'base64')); if (process.env.EVAL) console.log(JSON.stringify(await p.evaluate(process.env.EVAL)));
  const s = await (await browser.newContext({ viewport: { width: Math.min(8, shots.length) * (width > height ? 420 : 250), height: 500 } })).newPage();
  await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;font:12px sans-serif">${shots.map(([t, b]) => `<div style="width:${width > height ? 420 : 250}px"><img style="width:100%" src="data:image/jpeg;base64,${b}"><br>${t}</div>`).join('')}`); await s.waitForTimeout(300);
  await s.screenshot({ path: `${out}/${id}.png`, fullPage: true }); console.log(id, shots.length); await p.close();
}
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await browser.close();
