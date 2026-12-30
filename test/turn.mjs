// A real finger in a real round: cut, swipe beside the board to go round, cut across, tap beside the board, swipe back.
// Usage: node test/turn.mjs <out.png>
import { chromium } from 'playwright-core';
import { perfect } from './perfect.mjs';
const [out] = process.argv.slice(2), browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
setTimeout(() => { console.log('took too long', errs.join('\n')); process.exit(1); }, 90000);
const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
const screen = (s) => p.waitForFunction((x) => document.body.dataset.screen === x, s, { timeout: 20000 });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook); await p.tap('[data-do=solo]'); await screen('lobby');
await p.evaluate(() => cook.net.send({ t: 'set', dish: 'khao_pad', level: 0 })); await p.waitForTimeout(600); await p.tap('[data-do=start]'); await screen('card');
const { task, answer } = await p.evaluate(() => cook.S.v.recipe), acts = perfect(task, answer), at = task.steps.findIndex((s) => s.kind === 'chop' && s.item === 'garlic'); await p.tap('[data-do=ready]'); await screen('cook');
for (const x of acts) { if (x.k === 'cut' && x.at !== undefined && await p.evaluate((i) => cook.S.work.at === i, at)) break; await p.evaluate((x) => cook.act(x), x); await p.waitForTimeout(60); }
await p.waitForTimeout(1800); const cdp = await p.context().newCDPSession(p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
const tap = async (x, y) => { await touch('touchStart', x, y); await p.waitForTimeout(70); await touch('touchEnd'); await p.waitForTimeout(600); };
const swipe = async (x0, x1, y) => { await touch('touchStart', x0, y); for (let i = 1; i <= 12; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 12, y); await p.waitForTimeout(16); } await touch('touchEnd'); await p.waitForTimeout(1300); };
const now = () => p.evaluate((i) => { const w = cook.S.work.st[i], v = cook.S.v?.work?.st?.[i]; return { cuts: w.cuts.length, cross: w.cross?.length ?? 0, n: w.n ?? 0, server: v ? [v.cuts?.length, v.cross?.length ?? 0] : undefined, q: cook.kitchen.quarter(), side: cook.kitchen.knifeQ ?? 0, views: !document.getElementById('views').hidden }; }, at);
const side = await p.evaluate(() => { for (let y = 200; y < 700; y += 5) if (cook.kitchen.onBoard(195, y)) return y - 60; return 200; }); // behind the board: before it there is hardly room
const mid = await p.evaluate(() => { const on = []; for (let y = 200; y < 700; y += 5) if (cook.kitchen.onBoard(180, y)) on.push(y); return on[on.length >> 1]; }), said = [], see = async (what, want) => { const s = await now(), bad = Object.entries(want).filter(([k, v]) => s[k] !== v); said.push(bad.length); console.log(bad.length ? 'WRONG' : 'ok   ', what, JSON.stringify(s)); };
console.log('beside the board at y', side); await see('start', { cuts: 0, cross: 0, q: 0, views: true });
await tap(180, mid); await tap(180, mid); await tap(180, mid); await see('3 taps on the board', { n: 3, cross: 0, q: 0 });
await swipe(300, 120, side); await see('swipe beside the board', { n: 3, cross: 0, q: 1, side: 1 });
await tap(180, mid); await tap(180, mid); await see('2 taps on the board', { cross: 2, q: 1 });
const across = await p.screenshot(); await tap(195, side); await see('1 tap beside it', { cross: 3, q: 1 });
await tap(...await p.locator('[data-do=work]').first().boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2])); await see('1 tap on the button', { cross: 4, q: 1 });
await p.tap('[data-do=cam-next]'); await p.waitForTimeout(1200); await see('the camera button', { cross: 4, q: 0, side: 0 });
await tap(180, mid); await see('1 more tap', { cuts: 4, cross: 4, q: 0 }); const back = await p.screenshot();
const q = await browser.newPage({ viewport: { width: 780, height: 844 } }); await q.setContent(`<body style="margin:0;display:flex">${[across, back].map((s) => `<img style="width:50%" src="data:image/png;base64,${s.toString('base64')}">`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out });
const bad = said.reduce((a, b) => a + b, 0); console.log(bad ? 'FAIL' : 'PASS', errs.length ? errs.join('\n') : 'no errors'); await browser.close(); process.exit(bad || errs.length ? 1 : 0);
