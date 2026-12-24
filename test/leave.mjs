// Leaving a pan while its pieces are still being put in place must not break the next step. Usage: node test/leave.mjs [dish]
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const dish = process.argv[2] ?? 'khao_pad', browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await browser.newPage({ viewport: { width: 390, height: 844 } }), errs = [];
p.on('pageerror', (e) => errs.push(e.stack.slice(0, 200)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish, level: 2 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000);
const put = () => p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000));
let seq = 0, left = 0;
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const step = v.recipe.task.steps[r.round.work.at];
  if (step?.kind === 'cook' && a.k === 'done') {
    await put(); await p.waitForTimeout(1500);
    left = await p.evaluate(() => { const K = cook.kitchen; K.flowing = null; K.queue = K.bits.flatMap((b) => b.list.filter((p) => p.q).map((p) => [b, p, 0])); return K.queue.length; });
    handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); await put(); await p.waitForTimeout(1000); break;
  }
  handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
}
await browser.close(); console.log(`${left} pieces waiting, ${errs.length} errors`, errs[0] ?? ''); process.exit(left && !errs.length ? 0 : 1);
