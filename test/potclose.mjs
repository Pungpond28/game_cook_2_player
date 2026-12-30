// The pot step close up, as sharp as a phone shows it: after the prawns, while it boils, after the paste, after the milk. Usage: [OLD=1, without the soup pictures] node test/potclose.mjs <out dir> <dish> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, id, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), errs = []; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 3, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 600)));
if (process.env.OLD) await p.route(/scene\/(broth|prawn|herbs)/, (r) => r.abort());
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); force(r); let seq = 0, on = false;
const snap = async (n) => { const c = await p.evaluate(() => { const f = cook.kitchen.inPot?.frame; return f && { x: f.x + 500 * f.s, y: f.y + 60 * f.s, width: 1040 * f.s, height: 680 * f.s }; }); if (!c) return; const x = Math.max(0, c.x), y = Math.max(0, c.y); await p.screenshot({ path: `${out}/${n}.jpg`, type: 'jpeg', quality: 88, clip: { x, y, width: Math.min(width, c.x + c.width) - x, height: Math.min(height, c.y + c.height) - y } }); };
let n = 0, last = ''; for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const w = r.round.work.at, s = v.recipe.task.steps[w];
  if (!on && s?.vessel === 'pot') { on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(1500); }
  if (on && s?.vessel !== 'pot') break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!on) continue; if (a.k === 'done') break;
  await p.evaluate((x) => cook.act(x), a); await p.waitForTimeout(a.k === 'spoon' ? 1700 : 1100); const what = a.ref ?? a.id ?? a.k; if (what !== last || a.k !== 'spoon') await snap(`${String(n++).padStart(2, 0)}-${what}`); last = what;
}
await p.evaluate(() => { cook.kitchen.running = true; }); await p.waitForTimeout(1200); await snap('boil1'); await p.waitForTimeout(500); await snap('boil2'); console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); await browser.close();
