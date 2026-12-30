// The owner's wok picture stands behind every wok step, also half way and with everything in, and goes with it. Usage: [BLOCK=1] [LIVE=1 to stir and toss for real] [URL_=...] node test/wokscene.mjs <out dir> <dish,dish> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, ids, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), block = process.env.BLOCK === '1', bad = []; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage();
p.on('pageerror', (e) => bad.push(e.stack.slice(0, 300))); if (block) await p.route('**/scene/wok*', (r) => r.abort());
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const look = () => p.evaluate(() => { const k = cook.kitchen; return { kind: k.desc?.kind, board: !!k.pictured, vessel: k.desc?.vessel ?? null, photo: !!k.inPot, market: k.scene.background === k.market, bench: k.bench.visible, bits: k.bits.length, heat: k.heat, tex: k.renderer.info.memory.textures }; });
const shot = (n) => p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 72 });
for (const id of ids.split(',')) {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder, steps = v.recipe.task.steps; tick(r, 60000); force(r); let seq = 0, at = -1;
  const send = async (name, x = view(r, ck, 60000), s = steps[r.round.work.at]) => { await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, x); await p.waitForTimeout(1600); const q = await look(), want = s?.kind === 'cook' && q.vessel === 'wok' && !block; if (q.kind === 'chop' ? q.photo !== q.board || q.market === q.photo : q.vessel !== 'pot' && q.photo !== want) bad.push(`${name}: ${JSON.stringify(q)}`); console.log(name, JSON.stringify(q)); if (q.vessel === 'wok') await shot(name); };
  // the last press before the step is over: everything is in
  const end = async (name, x, s) => { await send(`${name}-end`, x, s); if (!process.env.LIVE) return; for (const mode of ['stir', 'toss']) { await p.evaluate((m) => cook.kitchen.stir(m), mode); for (const ms of [250, 300, 2200]) { await p.waitForTimeout(ms); await shot(`${name}-${mode}${ms}`); } } };
  for (const a of [...perfect(v.recipe.task, v.recipe.answer), null]) {
    const w = r.round.work.at, s = steps[w], wok = s?.kind === 'cook' && s.vessel === 'wok';
    if (w !== at) { at = w; if (s) await send(`${id}-${w}-0`); }
    const full = wok ? structuredClone(view(r, ck, 60000)) : null;
    if (a) { handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (wok && r.round.work.at !== w) await end(`${id}-${w}`, full, s); }
  }
}
console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'ok'); await browser.close(); process.exit(bad.length ? 1 : 0);
