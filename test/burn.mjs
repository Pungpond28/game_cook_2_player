// Left on the fire: the pan and the plate at four stages, then the clock itself. Usage: node test/burn.mjs <out dir> [dish] [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, id = 'khao_pad', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'set', burn: true }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, { task, answer } = view(r, holder, 4000).recipe, ck = 1 - holder; tick(r, 60000);
const at = task.steps.findIndex((s) => s.kind === 'cook'), acts = perfect(task, answer), cut = acts.findIndex((a) => a.k === 'done' && a.at === at); let seq = 0;
const send = (a) => handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000), show = () => p.evaluate((x) => { cook.S.status = 'open'; cook.S.unacked.length = 0; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000));
for (const a of acts.slice(0, cut)) if (r.round.work.at < at || a.k !== 'count') send(a);
await show(); await p.waitForTimeout(4500);
for (const v of [0, 0.4, 0.7, 1]) { if (v) { await p.evaluate((a) => cook.act(a), { k: 'burn', at, v }); await p.waitForTimeout(3600); } await p.screenshot({ path: `${out}/pan-${v}.png` }); }
// nobody touches it: how long until the first brown and until black, by the page's own clock
await show(); await p.evaluate(() => { cook.S.idle = cook.S.glow = 0; }); const t0 = Date.now(), when = {}; while (Date.now() - t0 < 60000) { const b = await p.evaluate((i) => cook.S.work.st[i].burn ?? 0, at); if (b && !when.first) when.first = (Date.now() - t0) / 1000; if (b >= 1) { when.black = (Date.now() - t0) / 1000; break; } await p.waitForTimeout(200); }
console.log('heat', r.round.work.st[at].heat, JSON.stringify(when)); if (!when.black) errs.push('never went black');
const rest = acts.slice(cut); for (const a of acts.slice(0, cut)) if (a.k === 'count') send(a);
for (const v of [0, 0.4, 0.7, 1]) { // the same dish, served
  const save = structuredClone(r); seq = r.round.seq; if (v) send({ k: 'burn', at, v }); for (const a of rest) { if (a.k === 'done' && r.round.work.at === task.steps.length - 1) break; send(a); }
  await show(); await p.waitForTimeout(3800); await p.screenshot({ path: `${out}/plate-${v}.png` }); Object.assign(r, save); await show(); await p.waitForTimeout(500);
}
seq = r.round.seq; send({ k: 'burn', at, v: 1 }); for (const a of rest) send(a); await show(); await p.waitForTimeout(3000); await p.screenshot({ path: `${out}/result.png` }); console.log(JSON.stringify(r.round.result.parts)); if (r.round.result.parts.burn !== -30) errs.push('a black dish did not lose points'); if (/อร่อย|เป๊ะ/.test(await p.locator('.res-head').innerText())) errs.push('a black dish is praised');
console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await browser.close();
