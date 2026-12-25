// Starts a dish again and again: does the graphics memory keep growing? Usage: [ROUNDS=6] [DPR=2] [VEG=onion] node test/leak.mjs [dish]
import { chromium } from 'playwright-core';
import { perfect } from './perfect.mjs';
const MOST = 150; // MB on the card at one time: 2026-12-25 it was 340 and growing, and phones took the 3D away
const [dish = 'khao_pad'] = process.argv.slice(2), rounds = Number(process.env.ROUNDS ?? 6), URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--js-flags=--expose-gc'] }), p = await (await b.newContext({ viewport: { width: 390, height: 800 }, deviceScaleFactor: Number(process.env.DPR ?? 2), hasTouch: true, isMobile: true })).newPage(), bad = [];
p.on('pageerror', (e) => bad.push(e.message)); p.setDefaultTimeout(60000);
await p.addInitScript(() => { // counts the bytes that were handed to the graphics card and not yet given back
  const P = WebGL2RenderingContext.prototype, M = (window.gpu = { buf: 0, tex: 0, rb: 0 }), size = new WeakMap(), bound = {}, reg = new FinalizationRegistry(([k, h]) => { M[k] -= h.n; h.n = 0; });
  const set = (o, k, n) => { if (!o) return; let h = size.get(o); if (!h) { h = { n: 0, k }; size.set(o, h); reg.register(o, [k, h]); } M[k] += n - h.n; h.n = n; M.top = Math.max(M.top ?? 0, M.buf + M.tex + M.rb); }, drop = (o) => { const h = o && size.get(o); if (h) { M[h.k] -= h.n; h.n = 0; } };
  const wrap = (name, f) => { const old = P[name]; P[name] = function (...a) { f.call(this, a); return old.apply(this, a); }; };
  wrap('bindBuffer', ([t, o]) => { bound[t] = o; }); wrap('bufferData', ([t, d]) => set(bound[t], 'buf', typeof d === 'number' ? d : d?.byteLength ?? 0)); wrap('deleteBuffer', ([o]) => drop(o));
  let unit = 0; const tex = {}; wrap('activeTexture', ([u]) => { unit = u; }); wrap('bindTexture', ([t, o]) => { tex[unit + ':' + t] = o; }); wrap('texStorage2D', ([t, l, f, w, h]) => set(tex[unit + ':' + t], 'tex', w * h * 4 * (l > 1 ? 1.33 : 1) * (t === 34067 ? 6 : 1))); wrap('deleteTexture', ([o]) => drop(o));
  let rb; wrap('bindRenderbuffer', ([, o]) => { rb = o; }); wrap('renderbufferStorageMultisample', ([, s, , w, h]) => set(rb, 'rb', w * h * 4 * s)); wrap('renderbufferStorage', ([, , w, h]) => set(rb, 'rb', w * h * 4)); wrap('deleteRenderbuffer', ([o]) => drop(o));
});
await p.route('**/api/**', (r) => r.abort());
await p.goto(`${URL_}#debug`); await p.waitForFunction(() => window.cook); await p.waitForTimeout(2500);
const get = (f) => p.evaluate(`(()=>{const S=cook.S;return ${f}})()`), rows = [];
const look = async (t) => { await p.evaluate(async () => { for (let i = 0; i < 3; i++) { gc(); await new Promise((r) => setTimeout(r, 120)); } }); const r = await p.evaluate(() => { const i = cook.kitchen.renderer.info, m = (n) => Math.round(n / 1e5) / 10; return { bufMB: m(gpu.buf), texMB: m(gpu.tex), rbMB: m(gpu.rb), geo: i.memory.geometries, tex: i.memory.textures, prog: i.programs.length, topMB: m(gpu.top), heapMB: m(performance.memory.usedJSHeapSize) }; }); await p.evaluate(() => { gpu.top = 0; }); rows.push({ at: t, ...r }); };
await look('home'); await p.tap('[data-do=solo]'); await p.waitForTimeout(500);
await p.evaluate((d) => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: d, level: 1 }); }, dish); await p.waitForTimeout(700); await p.tap('[data-do=start]');
for (let i = 1; i <= rounds; i++) {
  await p.waitForFunction(() => document.body.dataset.screen === 'card'); const { task, answer } = await get('S.v.recipe'); if (process.env.VEG && answer['slot:veg'] !== process.env.VEG) { i--; await p.evaluate(() => { document.body.dataset.screen = ''; cook.net.send({ t: 'restart', n: cook.S.v.n }); }); await p.waitForTimeout(500); continue; } await p.tap('[data-do=ready]'); await p.waitForFunction(() => document.body.dataset.screen === 'cook'); await p.waitForTimeout(1200);
  for (const x of perfect(task, answer)) { if (await get('S.work.at') >= task.steps.length - 1) break; await p.evaluate((x) => cook.act(x), x); await p.waitForTimeout(x.k === 'done' ? 900 : 90); }
  for (let k = 0; k < 4; k++) { await p.evaluate(() => cook.act({ k: 'reset', at: cook.S.work.at })); await p.waitForTimeout(150); } // the cook's own button "start again"
  await p.waitForTimeout(1500); await look('round ' + i); await p.evaluate(() => cook.net.send({ t: 'restart', n: cook.S.v.n }));
}
console.table(rows); if (bad.length) console.log(bad.slice(0, 4)); const a = rows[2], z = rows.at(-1), up = z.bufMB + z.texMB + z.rbMB - a.bufMB - a.texMB - a.rbMB; console.log(`grew ${up.toFixed(1)} MB from round 2 to round ${rounds}`); await b.close(); const most = Math.max(...rows.map((r) => r.topMB)); console.log(`most at one time: ${most} MB`); process.exit(up > 12 || most > MOST || bad.length ? 1 : 0);
