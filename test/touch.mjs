// How large every button on the cook's screen is to a finger (44 px or more each way), step by step. Usage: node test/touch.mjs <dish,ids> [WxH …]
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [ids = 'somtam', ...sizes] = process.argv.slice(2), browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = []; let bad = 0;
for (const size of sizes.length ? sizes : ['390x844', '360x640']) for (const id of ids.split(',')) {
  const [width, height] = size.split('x').map(Number), c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 300)));
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
  handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 2 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, at = -1; const small = new Map(); let seen = 0;
  const look = async (w, again = true) => { const found = []; for (const x of await p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.checkVisibility() && !b.disabled).map((b) => {
    const q = b.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2, on = (X, Y) => b.contains(document.elementFromPoint(X, Y)); if (!on(x, y)) return null;
    const far = (dx, dy) => { let n = 0; while (n < 60 && on(x + dx * (n + 1), y + dy * (n + 1))) n++; return n; };
    return { t: (b.dataset.do ?? '') + ' ' + b.textContent.trim().slice(0, 22), w: far(1, 0) + far(-1, 0) + 1, h: far(0, 1) + far(0, -1) + 1 };
  }).filter(Boolean))) { if (!again) { seen--; } seen++; if (x.w < 44 || x.h < 44) found.push(x); }
    if (found.length && again) { await p.waitForTimeout(500); return look(w, false); } // measured while the panel was still settling
    for (const x of found) small.set(x.t, `step ${w}: "${x.t}" ${x.w}x${x.h}`); };
  for (const a of perfect(v.recipe.task, v.recipe.answer)) {
    const w = r.round.work.at; if (at !== w) { at = w; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(900); await look(w); }
    handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
  }
  bad += small.size; console.log(size, id, `${seen} buttons,`, small.size ? `${small.size} small\n  ${[...small.values()].join('\n  ')}` : 'all 44 px or more'); await c.close();
}
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await browser.close(); process.exit(bad || errs.length ? 1 : 0);
