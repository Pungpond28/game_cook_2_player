// How big the food is in the wok and on the plate after few and many cuts. Usage: node test/sizes.mjs <out.png> <meat,veg;meat,veg> [1,4,8] [WxH] (DPR=3 WIDE=800: close up; RAW=1: as it goes into the wok) — khao_pad, one row per pair: wok, then plate
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, pairs, cuts = '1,4,8', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), errs = [], rows = [];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: +(process.env.DPR ?? 1), hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const put = (v) => p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, v);
const clip = { x: 0, y: height * 0.2, width, height: height * 0.5 };
for (const pair of pairs.split(';')) for (const n of cuts.split(',').map(Number)) {
  const [meat, veg] = pair.split(','), r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
  handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: process.env.DISH ?? 'padseeew', level: 2 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const me = 1 - view(r, 0, 4000).holder, rec = view(r, 1 - me, 4000).recipe, answer = { ...rec.answer, 'slot:meat': meat, 'slot:veg': veg }; // cooks what the row asks for, whatever the round wanted
  tick(r, 60000); let seq = 0, wok = false; const send = (a) => handle(r, me, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
  for (const a of perfect(rec.task, answer)) {
    const at = r.round.work.at, kind = rec.task.steps[at]?.kind; if (a.k === 'cut') { if (a.at === 0.2) for (let i = 1; i <= n; i++) send({ k: 'cut', at: i / (n + 1) }); continue; }
    if (kind === 'cook' && !wok) { wok = true; await put(view(r, me, 60000)); }
    if (kind === 'cook' && a.k === 'done') { await p.waitForTimeout(300); await put(view(r, me, 60000)); await p.waitForTimeout(3000); if (process.env.RAW) { await p.evaluate(() => { for (const b of cook.kitchen.bits) if (!b.pool) b.heat = 0; cook.kitchen.shade(true); }); await p.waitForTimeout(80); } rows.push([`${pair} · ${n} cuts · wok`, (await p.screenshot({ type: 'jpeg', quality: 85, clip })).toString('base64')]); }
    send(a);
  }
  await put(view(r, me, 60000)); await p.waitForTimeout(2200); rows.push([`${n} cuts · plate`, (await p.screenshot({ type: 'jpeg', quality: 85, clip })).toString('base64')]);
}
const WIDE = +(process.env.WIDE ?? 330), cols = cuts.split(',').length * 2, s = await (await browser.newContext({ viewport: { width: cols * WIDE, height: 400 } })).newPage();
await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;font:13px sans-serif">${rows.map(([t, b]) => `<div style="width:${WIDE}px"><img style="width:100%" src="data:image/jpeg;base64,${b}"><br>${t}</div>`).join('')}`); await s.waitForTimeout(300);
await s.screenshot({ path: out, fullPage: true }); console.log(rows.length, errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await browser.close();
