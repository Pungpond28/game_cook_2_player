// The recipe card must never scroll: many random recipes per dish at the hardest level. Usage: node test/cards.mjs [draws] [sizes...]
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { DISHES } from '../public/js/dishes.js';
const [draws = '30', ...sizes] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }); let fail = 0;
for (const size of sizes.length ? sizes : ['667x375', '360x640', '844x390', '390x844', '568x320']) {
  const [width, height] = size.split('x').map(Number), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage();
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook); await p.evaluate(() => document.fonts.ready);
  const views = [];
  for (const d of DISHES) for (let i = 0; i < +draws; i++) {
    const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
    handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: d.id, level: 2 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
    views.push([d.id, view(r, view(r, 0, 4000).holder, 4000)]);
  }
  const res = await p.evaluate(async (vs) => { const out = {}; for (const [id, v] of vs) { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v }); if (document.body.dataset.screen !== 'card') { out.notcard = 1; continue; } const e = document.querySelector('#panel'), d = Math.max(e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth); if (d > 2) { const o = (out[id] ??= [0, 0]); o[0]++; o[1] = Math.max(o[1], d); } } return out; }, views);
  const n = Object.keys(res).length; fail += n; console.log(size, views.length, 'cards', n ? JSON.stringify(res) : 'all fit'); await p.close();
}
await browser.close(); process.exit(fail ? 1 : 0);
