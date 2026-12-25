// The burner must light the stove, not the inside of the pan: the empty wok at each heat, then with the food in it.
// Usage: [OFF=1] node test/glow.mjs <out.png> [dish] [WxH]   (OFF: with the burner light switched off, to compare)
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, id = 'khao_pad', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(dirname(out), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, { task, answer } = view(r, holder, 4000).recipe, ck = 1 - holder; tick(r, 60000);
const at = task.steps.findIndex((s) => s.kind === 'cook'), acts = perfect(task, answer), cut = acts.findIndex((a) => a.k === 'done' && a.at === at); let seq = 0;
const send = (a) => handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000), show = () => p.evaluate((x) => { cook.S.status = 'open'; cook.S.unacked.length = 0; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000));
const shots = [], shot = async () => { if (process.env.OFF) await p.evaluate(() => { cook.kitchen.fire.visible = false; }); await p.waitForTimeout(300); shots.push(await p.screenshot({ clip: { x: 0, y: height * 0.2, width, height: height * 0.62 } })); };
let i = 0; for (; r.round.work.at < at; i++) send(acts[i]);
const fire = acts.findIndex((a, k) => k >= i && a.k === 'heat'); console.log(JSON.stringify(acts.slice(i, i + 4)));
for (const h of [0, 1, 2]) { send({ ...acts[fire], [('v' in acts[fire]) ? 'v' : 'heat']: h }); await show(); await p.waitForTimeout(h ? 1500 : 4000); await shot(); }
for (const a of acts.slice(i, cut)) if (a.k !== 'count') send(a); await show(); await p.waitForTimeout(5000); await shot();
const q = await browser.newPage({ viewport: { width: width * 4, height: Math.round(height * 0.62) } });
await q.setContent(`<body style="margin:0;display:flex">${shots.map((s) => `<img style="width:25%" src="data:image/png;base64,${s.toString('base64')}">`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out });
console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
