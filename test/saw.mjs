// A real finger saws the meat: tap, half a slice and on again, a cancelled touch, slice after slice. Exit 2: the round drew shrimp, run it again.
// The dish is satay, whose meat is on the board first. Usage: node test/saw.mjs <out.png>
import { chromium } from 'playwright-core';
import { perfect } from './perfect.mjs';
const [out] = process.argv.slice(2), browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
setTimeout(() => { console.log('took too long', errs.join('\n')); process.exit(1); }, 110000);
const p = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errs.push(e.stack.slice(0, 400)));
const screen = (s) => p.waitForFunction((x) => document.body.dataset.screen === x, s, { timeout: 20000 });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook); await p.tap('[data-do=solo]'); await screen('lobby');
await p.evaluate(() => cook.net.send({ t: 'set', dish: 'satay', level: 0 })); await p.waitForTimeout(600); await p.tap('[data-do=start]'); await screen('card');
const { task, answer } = await p.evaluate(() => cook.S.v.recipe), acts = perfect(task, answer), at = task.steps.findIndex((s) => s.kind === 'chop' && s.item === '@meat'); await p.tap('[data-do=ready]'); await screen('cook');
for (const x of acts) { if (x.k === 'cut' && x.at !== undefined && await p.evaluate((i) => cook.S.work.at === i, at)) break; await p.evaluate((x) => cook.act(x), x); await p.waitForTimeout(60); }
await p.waitForTimeout(1800); const cdp = await p.context().newCDPSession(p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type !== 'touchStart' && type !== 'touchMove' ? [] : [{ x, y }] });
const tap = async (x, y) => { await touch('touchStart', x, y); await p.waitForTimeout(70); await touch('touchEnd'); await p.waitForTimeout(600); };
const swipe = async (x0, x1, y) => { await touch('touchStart', x0, y); for (let i = 1; i <= 12; i++) { await touch('touchMove', x0 + (x1 - x0) * i / 12, y); await p.waitForTimeout(16); } await touch('touchEnd'); await p.waitForTimeout(1300); };
if (await p.evaluate(() => !cook.kitchen.saws)) { console.log('SKIP: the meat is shrimp, run again'); await browser.close(); process.exit(2); }
const now = () => p.evaluate((i) => { const w = cook.S.work.st[i], k = cook.kitchen; return { n: (w.cuts?.length ?? 0) + (w.cross?.length ?? 0), sawn: k.sawn > 0, yaw: Math.round(k.targetYaw * 10) / 10 }; }, at);
const [X, Y] = await p.evaluate(() => { const k = cook.kitchen, v = k.cutting.getWorldPosition(k.cam.position.clone()).project(k.cam), r = k.renderer.domElement.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height].map(Math.round); }); console.log('food at', X, Y); // where the food lies on the screen
const said = [], see = async (what, want) => { const s = await now(), bad = Object.entries(want).filter(([k, v]) => s[k] !== v); said.push(bad.length); console.log(bad.length ? 'WRONG' : 'ok   ', what, JSON.stringify(s)); };
const saw = async (strokes, end = true, far = 60) => { await touch('touchStart', X, Y); for (let s = 0; s < strokes; s++) for (let i = 1; i <= 6; i++) { const u = (s % 2 ? 1 - i / 6 : i / 6) * far; await touch('touchMove', X + u, Y + u * 0.5); await p.waitForTimeout(16); } if (end) await touch(end === 'cancel' ? 'touchCancel' : 'touchEnd'); };
console.log(await p.evaluate(() => cook.kitchen.desc.item)); await see('start', { n: 0, sawn: false, yaw: 0 });
await tap(X, Y); await see('a tap goes through by itself', { n: 1, sawn: false, yaw: 0 });
await saw(2); await p.waitForTimeout(300); await see('let go halfway', { n: 1, sawn: true, yaw: 0 }); const half = await p.screenshot();
await saw(2, true, 44); await p.waitForTimeout(500); await see('and on again', { n: 2, sawn: false, yaw: 0 });
await saw(1, 'cancel'); await p.waitForTimeout(200); await tap(X, Y); await see('cancelled, then a tap', { n: 3, sawn: false, yaw: 0 });
await saw(16); await p.waitForTimeout(600); const s = await now(); said.push(s.n < 5 || s.n > 9 ? 1 : 0); console.log('16 strokes without letting go', JSON.stringify(s)); if (s.sawn) await tap(X, Y);
for (let i = 0; i < 6; i++) await tap(...await p.locator('[data-do=work]').first().boundingBox().then((b) => [b.x + b.width / 2, b.y + b.height / 2])); await p.waitForTimeout(500); const sliced = await p.screenshot();
const q = await browser.newPage({ viewport: { width: 780, height: 844 } }); await q.setContent(`<body style="margin:0;display:flex">${[half, sliced].map((s) => `<img style="width:50%" src="data:image/png;base64,${s.toString('base64')}">`).join('')}`); await q.waitForTimeout(300); await q.screenshot({ path: out });
const bad = said.reduce((a, b) => a + b, 0); console.log(bad ? 'FAIL' : 'PASS', errs.length ? errs.join('\n') : 'no errors'); await browser.close(); process.exit(bad || errs.length ? 1 : 0);
