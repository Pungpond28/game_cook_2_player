// A dish whose finished plate is a photograph: colours as in the file, the change from the heap to the picture, turning, both ways up, and the modelled plate when the file cannot be fetched.
// Usage: node test/photo.mjs <out dir> [dish]
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, dish = 'somtam'] = process.argv.slice(2), bad = [], ok = (c, t) => { console.log(c ? 'ok  ' : 'BAD ', t); if (!c) bad.push(t); }; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
async function open(size, blocked) {
  const p = await (await browser.newContext({ viewport: size })).newPage(); p.on('pageerror', (e) => bad.push(e.stack)); if (blocked) await p.route('**/plate/*.webp', (r) => r.abort());
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 90000 });
  p.put = (v) => p.evaluate(async (x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame); }, v);
  p.state = () => p.evaluate(() => { const k = cook.kitchen, f = k.photo; return { kind: k.desc?.kind, photo: !!f, done: !!f?.done, opacity: f?.plane.material.opacity, pitch: k.pitch, food: f?.food.length, seen: f?.food.filter((o) => o.parent && o.visible).length }; }); return p;
}
function round() {
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish, level: 2 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, me = 1 - holder, v = view(r, holder, 4000); tick(r, 60000); force(r); return { r, me, acts: perfect(v.recipe.task, v.recipe.answer), seq: 0 };
}
const p = await open({ width: 390, height: 780 }), g = round(); await p.put(view(g.r, g.me, 60000));
let plate = 0; for (const a of g.acts) { handle(g.r, g.me, { t: 'act', n: g.r.n, seq: ++g.seq, a }, 60000); const v = view(g.r, g.me, 60000); await p.put(v); const s = await p.state(); if (s.kind === 'plate') { plate++; if (s.photo) bad.push('the photograph shows while garnishing'); if (plate === 1) { await p.waitForTimeout(1500); await p.screenshot({ path: `${out}/garnish.png` }); } } }
ok(plate > 0, `${plate} views of the garnish step, only things to choose from`);
let s = await p.state(); ok(s.photo && s.opacity === 1 && s.seen === 0, 'the photograph is there at once, no modelled food first'); await p.screenshot({ path: `${out}/first.png` });
ok(s.done && s.seen === 0 && s.pitch === 1.38, `covers ${s.food} modelled parts, camera ${s.pitch}`); await p.waitForTimeout(800); await p.screenshot({ path: `${out}/end.png` });
// colours: points on the picture, projected to the screen
const src = sharp(`public/plate/${dish}.webp`).removeAlpha().raw(), { data, info } = await src.toBuffer({ resolveWithObject: true });
const at = (d, w, x, y, n) => { const t = [0, 0, 0]; let c = 0; for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const k = ((y + j) * w + x + i) * 3; t[0] += d[k]; t[1] += d[k + 1]; t[2] += d[k + 2]; c++; } return t.map((v) => v / c); };
async function colours(turn) {
  const pts = [[.35, .4], [.65, .4], [.5, .55], [.35, .7], [.65, .7], [.5, .25], [.06, .5]];
  const xy = await p.evaluate(async ([t, L]) => { const T = await import('three'), k = cook.kitchen; k.plate.rotation.y = t; k.stale = true; for (let i = 0; i < 6; i++) await new Promise(requestAnimationFrame); k.plate.updateWorldMatrix(true, true); const b = k.canvas.getBoundingClientRect(); return L.map(([u, v]) => { const q = new T.Vector3(u - .5, .5 - v, 0).applyMatrix4(k.photo.plane.matrixWorld), a = q.clone().project(k.cam); return [b.x + (a.x + 1) / 2 * b.width, b.y + (1 - a.y) / 2 * b.height]; }); }, [turn, pts]);
  const buf = await p.screenshot({ path: `${out}/turn${Math.round(turn * 57.3)}.png` }), shot = await sharp(buf).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return pts.map(([u, v], i) => { const a = at(data, info.width, Math.round(u * info.width), Math.round(v * info.height), 12), b = at(shot.data, shot.info.width, Math.round(xy[i][0]), Math.round(xy[i][1]), 2); return Math.round(Math.max(...a.map((c, j) => Math.abs(c - b[j])))); });
}
for (const t of [0, Math.PI / 2, Math.PI]) console.log(`     colour differences at ${Math.round(t * 57.3)} degrees: ${await colours(t)}`);
await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/wide.png` });
const live = view(g.r, g.me, 60000), q = await open({ width: 390, height: 780 }, true); await q.put(live); await q.waitForTimeout(2500); s = await q.state(); ok(!s.photo && s.kind === 'dish', 'without the file the modelled plate stays'); await q.screenshot({ path: `${out}/blocked.png` });
{ // a slow line: a bare plate until the picture is here
  const c = await open({ width: 390, height: 780 }); let go; const gate = new Promise((r) => { go = r; }); await c.route('**/plate/*.webp', async (r) => { await gate; r.continue(); }); await c.reload({ waitUntil: 'commit' }); await c.waitForFunction(() => window.cook, null, { timeout: 90000 }); await c.put(live); await c.waitForTimeout(700);
  const bare = await c.evaluate(() => cook.kitchen.plate.children.slice(1).filter((o) => o.visible && o !== cook.kitchen.plateShadow).length); s = await c.state(); ok(!s.photo && s.kind === 'dish' && bare === 0, `a slow picture: bare plate meanwhile (${bare} modelled parts seen)`); await c.screenshot({ path: `${out}/slow.png` });
  go(); await c.waitForFunction(() => cook.kitchen.photo?.done, null, { timeout: 15000 }); s = await c.state(); ok(s.seen === 0 && s.opacity === 1, 'then the photograph');
  await c.evaluate(() => { const o = cook.kitchen.plate.children[0].clone(); o.name = 'late'; cook.kitchen.plate.add(o); }); await c.waitForTimeout(300); ok(await c.evaluate(() => !cook.kitchen.plate.children.find((o) => o.name === 'late').visible), 'a model that comes in late stays off the picture'); await c.close();
}
const o = round(), z = await open({ width: 390, height: 780 }); tick(o.r, 9e6); const lost = view(o.r, o.me, 9e6); await z.put(lost); await z.waitForTimeout(2000); s = await z.state(); ok(!s.photo, `a round that ran out of time (${s.kind}) keeps the modelled plate`);
await browser.close(); console.log(bad.length ? bad.join('\n').slice(0, 900) : 'all good'); process.exit(bad.length ? 1 : 0);
