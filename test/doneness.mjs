// The steak on the board, sliced and cut across, at every doneness. Usage: node test/doneness.mjs <out.png>
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [], shots = [];
const p = await browser.newPage({ viewport: { width: 700, height: 900 } }); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: 'steak', level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0;
for (const a of perfect(v.recipe.task, v.recipe.answer)) { if (v.recipe.task.steps[r.round.work.at]?.cooked) break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); }
await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(3000);
for (const [sec, cross] of [[4, []], [6, []], [10, []], [4, [0.5]], [6, [0.5]], [10, [0.5]]]) {
  await p.evaluate(([sec, cross]) => { const k = cook.kitchen; Object.assign(k.desc, { sear: sec, cross }); k.setCuts(k.desc.item, [0.14, 0.27, 0.4, 0.54, 0.68, 0.84], null, k.desc.prep); }, [sec, cross]); await p.waitForTimeout(1500);
  shots.push((await p.screenshot({ type: 'jpeg', quality: 90, clip: { x: 0, y: 150, width: 700, height: 420 } })).toString('base64'));
}
const s = await browser.newPage({ viewport: { width: 1400, height: 1260 } }); await s.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap">${shots.map((b) => `<img src="data:image/jpeg;base64,${b}">`).join('')}`); await s.waitForTimeout(300);
await s.screenshot({ path: process.argv[2] }); console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
