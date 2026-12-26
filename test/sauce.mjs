// The pan sauce of the steak: poured in rings, ploughed by the wooden spatula, creeping back. Usage: node test/sauce.mjs <out.jpg> [WxH]
// Fails when the sauce does not open behind the spatula, does not move, loses liquid, or does not close again.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), errs = [], bad = [], shots = [];
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1.5 })).newPage();
p.on('pageerror', (e) => errs.push(e.stack.slice(0, 300))); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 300)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: 'steak', level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0, on = false, said = '';
const snap = async (t) => shots.push([t, await p.screenshot({ type: 'jpeg', quality: 88 })]);
const look = () => p.evaluate(() => { const o = cook.kitchen.broth, h = [...o.h].filter((_, k) => o.in[k] && o.rim[k] > 0.9); return { shown: o.group.visible, min: Math.min(...h), max: Math.max(...h), all: h.reduce((a, b) => a + b, 0) / h.length, level: o.level, cost: o.cost }; });
const drag = async (n, r0 = 0.45) => { const at = await p.evaluate(() => { const c = cook.kitchen, g = c.vessel.group, q = g.position.clone(); g.getWorldPosition(q); q.y += 0.16; const a = q.clone().project(c.cam), b = q.clone().setX(q.x + 1).project(c.cam), e = c.renderer.domElement.getBoundingClientRect(); return { x: e.left + (a.x + 1) / 2 * e.width, y: e.top + (1 - a.y) / 2 * e.height, u: (b.x - a.x) / 2 * e.width }; }); const put = (i) => [at.x + Math.cos(i / 9) * at.u * r0, at.y + Math.sin(i / 9) * at.u * r0 * 0.75]; await p.mouse.move(...put(0)); await p.mouse.down(); for (let i = 1; i <= n; i++) { await p.mouse.move(...put(i)); await p.waitForTimeout(16); } };
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  const w = r.round.work.at, last = w === v.recipe.task.steps.length - 1 || v.recipe.task.steps[w]?.items && Object.values(v.recipe.task.steps[w].items).includes('sauce_mix');
  if (last && !on) { on = true; await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(6000); await snap('start'); }
  if (on && !last) break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (!on) continue; if (a.k === 'done') break; if (process.env.SAY) console.log(JSON.stringify(a));
  if (["stir", "toss", "count"].includes(a.k)) continue;
  await p.evaluate((x) => cook.act(x), a); if (a.k === 'spoon') { await p.waitForTimeout(1150); await snap(a.id + ' pouring'); await p.waitForTimeout(900); if (said !== a.id) await snap(a.id + ' poured'); said = a.id; } else { await p.waitForTimeout(900); await snap((a.ref ?? a.k) + ' in'); await p.waitForTimeout(900); }
}
const rest = await look(); await drag(20); const mid = await look(); await snap('stirring'); for (let i = 0; i < 2; i++) { await drag(45, i ? 0.25 : 0.6); await snap('stirring ' + (i + 2)); } await p.mouse.up(); await p.waitForTimeout(400); await snap('left'); await p.waitForTimeout(5000); const end = await look(); await snap('rest');
const say = (o) => JSON.stringify(o, (k, x) => typeof x === 'number' ? +x.toFixed(4) : x); console.log('before', say(rest)); console.log('stirred', say(mid)); console.log('after', say(end));
if (!mid.shown) bad.push('no sauce is shown'); if (mid.min > mid.level * 0.4) bad.push('no trail behind the spatula'); if (mid.max < mid.level * 1.25) bad.push('no ridge'); if (Math.abs(end.all / end.level - 1) > 0.12) bad.push('the sauce shrank or grew'); if (end.max - end.min > end.level * 0.5) bad.push('it does not creep back');
const W = 300, H = Math.round(W * height / width), cols = 6, tiles = await Promise.all(shots.map(([, b]) => sharp(b).resize(W, H).toBuffer())); await sharp({ create: { width: W * cols, height: H * Math.ceil(tiles.length / cols), channels: 3, background: '#222' } }).composite(tiles.map((input, i) => ({ input, left: i % cols * W, top: Math.floor(i / cols) * H }))).jpeg({ quality: 82 }).toFile(out); if (process.env.EACH) for (const [i, [t, b]] of shots.entries()) await sharp(b).toFile(out.replace(/\.jpg$/, `_${i}.jpg`));
console.log(shots.map(([t], i) => i + ' ' + t).join(' · ')); for (const e of new Set(errs)) console.log('error', e); console.log(bad.length || errs.length ? 'FAIL ' + bad.join(', ') : 'ok'); await browser.close(); process.exit(bad.length || errs.length ? 1 : 0);
