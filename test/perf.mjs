// Where the time goes when food lands in the wok and is tossed. Usage: [RULES=<dir of js>] [CPU=6] node test/perf.mjs <dish>
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const dir = process.env.RULES ?? new URL('../public/js', import.meta.url).pathname.slice(1), here = process.env.TESTS ?? new URL('.', import.meta.url).pathname.slice(1);
const { newRoom, join, handle, tick, view } = await import(pathToFileURL(dir + '/room.js')), { perfect } = await import(pathToFileURL(here + '/perfect.mjs'));
const id = process.argv[2] ?? 'khao_pad', cpu = +(process.env.CPU ?? 6);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const p = await (await browser.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
// MEAT=shrimp starts again until the round asks for it
let r; do { r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000); } while (process.env.MEAT && view(r, view(r, 0, 4000).holder, 4000).recipe.answer['slot:meat'] !== process.env.MEAT);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0; const todo = [...perfect(v.recipe.task, v.recipe.answer)], now = () => v.recipe.task.steps[r.round.work.at];
let nth = +(process.env.NTH ?? 0), was = null; while (now().kind !== 'cook' || (now() !== was && nth-- > 0 ? (was = now()) : now() === was)) handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a: todo.shift() }, 60000);
await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(5000);
await p.evaluate(() => { // time spent per frame, by part
  const k = cook.kitchen, R = k.renderer, P = (window.perf = { log: [], on: '' }); let cur = null;
  const wrap = (o, f, name) => { const g = o[f]; o[f] = function (...a) { const t = performance.now(); try { return g.apply(this, a); } finally { if (cur) cur[name] = (cur[name] ?? 0) + performance.now() - t; } }; };
  for (const [f, n] of [['moving', 'move'], ['drawBits', 'draw'], ['shade', 'shade'], ['rest', 'rest'], ['layBit', 'lay'], ['fill', 'fill']]) wrap(k, f, n); wrap(R, 'render', 'render');
  const t0 = k.tick; k.tick = function (dt) { cur = { on: P.on, dt: dt * 1000 }; const t = performance.now(); t0.call(this, dt); cur.all = performance.now() - t; cur.tri = R.info.render.triangles; cur.calls = R.info.render.calls; P.log.push(cur); };
});
const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
const part = async (name, f, ms) => { await p.evaluate((n) => (perf.on = n), name); await f(); await p.waitForTimeout(ms); };
await part('idle', async () => {}, 1200);
while (todo.length && now().kind === 'cook' && !['count', 'time'].includes(todo[0].k)) { const a = todo.shift(); await part(a.k + ' ' + (a.ref ?? a.id ?? ''), () => p.evaluate((a) => cook.act(a), a), 1500); handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); }
await part('toss', async () => { for (let i = 0; i < 6; i++) { await p.tap('[data-do=work]'); await p.waitForTimeout(500); } }, 300); await part('rest', async () => {}, 2000);
const rows = await p.evaluate(() => { const by = {}; for (const c of perf.log) (by[c.on] ??= []).push(c); return Object.entries(by).map(([on, l]) => { const f = (k) => { const s = l.map((c) => c[k] ?? 0).sort((a, b) => a - b); return `${s[s.length >> 1].toFixed(1)}/${s.at(-1).toFixed(0)}`; }; return { on, frames: l.length, dt: f('dt'), all: f('all'), move: f('move'), draw: f('draw'), shade: f('shade'), rest: f('rest'), lay: f('lay'), fill: f('fill'), render: f('render'), tri: l.at(-1).tri, calls: l.at(-1).calls }; }); });
console.log(`${id} at ${cpu}x slower CPU, median/max ms`); console.table(rows);
console.log(JSON.stringify(await p.evaluate(() => cook.kitchen.bits.map((b) => [b.id, b.list.length, Math.round((b.im.geometry.index?.count ?? b.im.geometry.attributes.position.count) / 3)]))), 'quality', await p.evaluate(() => cook.kitchen.quality));
await browser.close();
