// Lobby and first pan screen of a two-player room at several sizes. Usage: node test/screens.mjs <out.png> <dish> [nth cook step]
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, id, nth = 0] = process.argv.slice(2), sizes = process.env.SIZES?.split(',') ?? ['390x844', '375x667', '360x640', '844x390', '667x375', '820x1180', '1180x820'], errs = [], shots = [];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'มิ้น' }, 0); join(r, { token: 'bbbbbbbb', name: 'ต้น' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 2 }, 0); const lob = view(r, 0, 0);
handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000); const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000);
let seq = 0, left = +nth; const steps = v.recipe.task.steps, goal = steps.findIndex((s) => s.kind === 'cook' && left-- === 0);
for (const a of perfect(v.recipe.task, v.recipe.answer)) { if (r.round.work.at >= goal) break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); }
const pan = view(r, ck, 60000);
for (const size of sizes) {
  const [width, height] = size.split('x').map(Number), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 300)));
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
  for (const [t, x] of [['lobby', lob], ['pan', pan]]) {
    await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, x); await p.waitForTimeout(t === 'lobby' ? 1000 : 3500);
    const bad = await p.evaluate(() => { const seen = (e) => { const b = e.getBoundingClientRect(); return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('button') === e; }; return [...document.querySelectorAll('#panel button:not(.strip button), .spot')].filter((e) => !seen(e) && !e.disabled).map((e) => e.textContent.slice(0, 16)); });
    if (bad.length) console.log(size, t, 'covered:', bad.join(' | ')); shots.push([size + ' ' + t, (await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64')]);
  } await p.close();
}
const s = await (await browser.newContext({ viewport: { width: 1560, height: 400 } })).newPage();
await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;font:12px sans-serif">${shots.map(([t, b]) => `<div><img style="height:420px" src="data:image/jpeg;base64,${b}"><br>${t}</div>`).join('')}`); await s.waitForTimeout(300); await s.screenshot({ path: out, fullPage: true });
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await browser.close();
