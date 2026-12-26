// Every station of the finished dishes, once each, with the clock held so that two runs give the same picture; lists meshes that no colour setting reaches.
// Usage: [URL_=http://127.0.0.1:8171/] node test/looks.mjs <out dir> [dish,dish] [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, ids = 'khao_pad,steak', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [], bare = new Map();
for (const id of ids.split(',')) {
  const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 300)));
  await p.addInitScript(() => { let s = 7; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; window.seed = () => { s = 7; }; });
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8171/') + '#debug'); await p.waitForFunction(() => window.cook?.kitchen);
  await p.evaluate(() => { const k = cook.kitchen, tick = Object.getPrototypeOf(k).tick; k.tick = (dt) => { if (!k.held) tick.call(k, dt); }; k.step = (n) => { for (let i = 0; i < n; i++) tick.call(k, 1 / 30); }; });
  let sd = 11; Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
  handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); r.seed = 5; handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
  const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0; const seen = new Set();
  const shot = async (name) => {
    if (seen.has(name)) return; seen.add(name); await p.evaluate((x) => { x = JSON.parse(x); cook.kitchen.held = false; cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, JSON.stringify(view(r, ck, 60000))); await p.waitForTimeout(seen.size === 1 ? 9000 : 2600);
    await p.evaluate(() => { const k = cook.kitchen, P = Object.getPrototypeOf(k); k.held = true; k.effects = false; seed(); const d = k.desc; k.time = 0; k.steamT = 0; k.stale = true; Object.defineProperty(k, "quality", { get: () => 1, set() {}, configurable: true }); k.layout({ x: 0, y: 0, w: innerWidth, h: innerHeight * 0.72 }); k.layout = () => {}; P.show.call(k, d); k.step(90); for (const e of document.body.children) if (!e.contains(k.canvas)) e.style.visibility = 'hidden'; });
    await p.waitForTimeout(150); await p.evaluate(() => cook.kitchen.step(1)); await p.screenshot({ path: `${out}/${id}-${name}.png` });
    for (const m of await p.evaluate(() => { const l = []; cook.kitchen.scene.traverseVisible((o) => { if (!o.isMesh) return; const t = [o.material].flat().filter((m) => !m.isShaderMaterial && m.visible && m.opacity > 0.02 && m.colorWrite); if (!t.length) return; const w = []; let tag = null, put = null; for (let q = o; q; q = q.parent) { tag ??= q.userData.tone; put ??= q.userData.put; if (q.name) w.push(q.name); } for (const m of t) if (!(tag ?? m.userData.tone)) l.push([put ?? '', w.join('<'), m.name, m.type.replace('Material', ''), '#' + (m.color?.getHexString() ?? ''), o.geometry.type, o.isInstancedMesh ? 'x' + o.count : ''].join(' ')); }); return l; })) bare.set(m, [...new Set([...(bare.get(m) ?? []), `${id}-${name}`])]);
  };
  const name = (s, i) => `${String(i).padStart(2, '0')}${s.kind}${s.vessel ?? ''}${s.verb ?? ''}`; let last = -1;
  for (const a of perfect(v.recipe.task, v.recipe.answer)) {
    const w = r.round.work.at, s = v.recipe.task.steps[w]; if (a.k === 'done' && s?.kind !== 'pick') await shot(name(s, w)); else if (w !== last) last = w;
    handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
  }
  await shot('99end'); console.log(id, [...seen].join(' ')); await p.close();
}
await browser.close(); console.log(errs.length ? [...new Set(errs)].join('\n') : 'no errors'); console.log('untagged', bare.size); if (process.env.BARE) for (const [m, w] of bare) console.log(' ', m, '|', w.slice(0, 3).join(' '));
