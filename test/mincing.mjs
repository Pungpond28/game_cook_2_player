// The board while meat (or a vegetable) is chopped finer and finer. Usage: [PICK=pork_mince] [CROSS=1] node test/mincing.mjs <out.png> [dish] — pictures after 4, 14, 40, 90 and 160 chops
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { force } from './perfect.mjs';
const [out, dish = 'krapao'] = process.argv.slice(2), pick = process.env.PICK ?? 'pork_mince', browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [], shots = [];
const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const ck = 1 - view(r, 0, 4000).holder; tick(r, 60000); force(r); let seq = 0; const act = (a) => handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (r.round.task.steps[0].slots) { const sl = r.round.task.steps[0].slots[0]; if (!sl.opts.includes(pick)) sl.opts[0] = pick; act({ k: 'pick', slot: sl.key, id: pick }); act({ k: 'done', at: 0 }); }
await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1500);
let s = 5, n = 0; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
for (const upto of [4, 14, 40, 90, 160]) {
  await p.evaluate(async ([list, x, id]) => { const { cutSpot } = await import('/js/rules.js'); for (const [i, at] of list.entries()) { const w = cook.S.work.st[cook.S.work.at], c = x && i % 2; cook.act({ k: 'cut', at: cutSpot(id, w, at, c ? 1 : 0) ?? at, ...(c && { x: 1 }) }); await new Promise((r) => setTimeout(r, 30)); } }, [Array.from({ length: upto - n }, rnd), process.env.CROSS ? 1 : 0, pick]); n = upto;
  await p.waitForTimeout(900); shots.push((await p.screenshot({ type: 'jpeg', quality: 85, clip: { x: 0, y: 180, width: 390, height: 300 } })).toString('base64'));
}
const q = await (await browser.newContext({ viewport: { width: 1180, height: 620 } })).newPage(); await q.setContent('<body style="margin:0;display:flex;flex-wrap:wrap">' + shots.map((b) => `<img style="width:390px" src="data:image/jpeg;base64,${b}">`).join('')); await q.waitForTimeout(300); await q.screenshot({ path: out, fullPage: true });
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
