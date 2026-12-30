// The owner's pot picture comes and goes with the pot step, and the old kitchen stands in when it cannot be fetched. Usage: [BLOCK=1, or broth for the soup pictures only] node test/potscene.mjs <out dir> <dish,dish> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, ids, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), block = process.env.BLOCK === '1', block2 = process.env.BLOCK === 'broth' ? /scene\/(broth|prawn|herbs)/ : '**/scene/pot*', bad = []; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage();
p.on('pageerror', (e) => bad.push(e.stack.slice(0, 300))); if (process.env.BLOCK) await p.route(block2, (r) => r.abort());
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const look = () => p.evaluate(() => { const k = cook.kitchen; return { kind: k.desc?.kind, board: !!k.pictured, vessel: k.desc?.vessel ?? null, photo: !!k.inPot, market: k.scene.background === k.market, bench: k.bench.visible, decor: k.decor?.visible ?? true, glow: +(k.inPot?.glow ?? 0).toFixed(2), heat: k.heat }; });
for (const id of ids.split(',')) {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); force(r); let seq = 0, at = -1;
  for (const a of [...perfect(v.recipe.task, v.recipe.answer), null]) {
    const w = r.round.work.at, s = v.recipe.task.steps[w];
    if (w !== at && s) { at = w; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1500); const q = await look(), pot = q.vessel === 'pot' && !block; console.log(id, w, s.kind, JSON.stringify(q)); await p.screenshot({ path: `${out}/${id}-${w}.jpg`, type: 'jpeg', quality: 70 });
      const pic = pot || (q.kind === 'chop' && q.board); if (q.photo !== pic || (pic ? q.market : !q.market || !q.bench) || (q.heat === null && q.glow > 0.01)) bad.push(`${id} step ${w}: ${JSON.stringify(q)}`); }
    if (a) handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
  }
}
console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'ok'); await browser.close(); process.exit(bad.length ? 1 : 0);
