// Frames of one cooking step, by the clock of the game and not of this machine: for what moves. Usage: node test/strip.mjs <out dir> <dish> <step> <0|end|number of presses> <name> "<js with k = the kitchen>" <s,s,s> [WxH]   (the js runs first, then a frame at each time)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, id, step, state, name, js = '', times = '0', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), bad = []; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: +(process.env.DPR ?? 1) })).newPage();
p.on('pageerror', (e) => bad.push(e.stack.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error') bad.push(m.text().slice(0, 1400)); });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder, steps = v.recipe.task.steps; tick(r, 60000); force(r); let seq = 0, n = 0, x = null; const acts = [];
const send = async (x, ms) => { await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, x); await p.waitForTimeout(ms); };
if (step === 'list') { steps.forEach((s, i) => console.log(i, s.kind, s.vessel ?? s.item ?? '', s.verb ?? '', s.as ?? '', (s.items ?? []).map((q) => q.id ?? q).join(','))); process.exit(0); }
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const w = r.round.work.at; if (w === +step) { x = structuredClone(view(r, ck, 60000)); if (n++ === (state === 'end' ? 1e9 : +state)) break; if (n === 1) await send(x, 1800); } else if (w > +step) break;
  if (w === +step) acts.push(a);
  handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
}
if (process.env.ACTS) console.log(JSON.stringify(acts));
await send(x, 2600); await p.evaluate(() => { const k = window.k = cook.kitchen; window.go = k.tick.bind(k); k.tick = () => {}; });
await p.evaluate((js) => { eval(js); }, js); let at = 0;
for (const t of times.split(',').map(Number)) { await p.evaluate((n) => { for (let i = 0; i < n; i++) go(1 / 60); }, Math.max(1, Math.round((t - at) * 60))); at = t; await p.waitForTimeout(60); await p.screenshot({ path: `${out}/${name}_${String(t).replace('.', '_')}.jpg`, type: 'jpeg', quality: 80 }); }
console.log(bad.length ? 'FAILED\n' + [...new Set(bad)].join('\n') : 'ok'); await browser.close(); process.exit(bad.length ? 1 : 0);
