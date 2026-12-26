// How long does the page stop answering after the start button? Usage: node test/start.mjs [dish] — the longest stops and the code they were in, for both players
import { chromium } from 'playwright-core';
const [dish = 'steak'] = process.argv.slice(2), URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/', b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const mk = async () => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(60000);
  await p.addInitScript(() => { window.stops = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) stops.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ entryTypes: ['longtask'] }); }); return p; };
const at = (p, s) => p.waitForFunction((x) => document.body.dataset.screen === x, s);
const H = await mk(), C = await mk(); await H.goto(URL_ + '#debug'); await H.waitForFunction(() => window.cook); await H.fill('#name', 'a'); await H.tap('[data-do=create]'); await at(H, 'lobby');
const code = await H.evaluate(() => cook.S.code ?? cook.net.code ?? cook.S.v?.code); await C.goto(URL_ + '?r=' + code + '#debug'); await C.waitForFunction(() => window.cook); await C.fill('#name', 'b'); await C.tap('[data-do=join]'); await at(C, 'lobby');
await H.evaluate((d) => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: d, level: 1 }); }, dish); await H.waitForTimeout(4000);
const t0 = await Promise.all([H, C].map((p) => p.evaluate(() => { stops.length = 0; return performance.now(); })));
const cd = await H.context().newCDPSession(H); await cd.send('Profiler.enable'); await cd.send('Profiler.start'); const w = Date.now(); await H.tap('[data-do=start]'); console.log('tap answered after', Date.now() - w, 'ms'); await H.waitForTimeout(15000);
const { profile } = await cd.send('Profiler.stop'), by = {}, N = new Map(profile.nodes.map((n) => [n.id, n])), up = new Map(); for (const n of profile.nodes) for (const c of n.children ?? []) up.set(c, n.id);
profile.samples.forEach((id, i) => { const ms = profile.timeDeltas[i] / 1000, seen = new Set(); for (let k = id; k; k = up.get(k)) { const f = N.get(k).callFrame, s = `${f.functionName || 'anon'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`; if (!seen.has(s)) { seen.add(s); by[s] = (by[s] ?? 0) + ms; } } });
for (const [i, p] of [H, C].entries()) console.log('HC'[i], 'stops over 200 ms (when, how long):', JSON.stringify((await p.evaluate(() => stops)).filter((s) => s[1] > 200).map(([a, d]) => [a - Math.round(t0[i]), d])));
for (const [s, ms] of Object.entries(by).filter(([s]) => !/^\((root|idle|program)/.test(s)).sort((a, c) => c[1] - a[1]).slice(0, 22)) console.log(Math.round(ms), s);
await b.close();
