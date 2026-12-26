// One player plays a whole dish with the server out of reach. Usage: node test/solo.mjs <out dir> [dish] [size]
import { chromium } from 'playwright-core';
import { perfect } from './perfect.mjs';
import { mkdirSync } from 'node:fs';
const [out = 'shots', dish = 'krapao', size = '390x844'] = process.argv.slice(2), URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errors = [];
setTimeout(() => { console.log('took too long', errors.join('\n')); process.exit(1); }, +(process.env.LIMIT ?? 115000));
for (const e of ['unhandledRejection', 'uncaughtException']) process.on(e, (x) => { console.log('FAILED', x.message, errors.join('\n')); process.exit(1); });
const [width, height] = size.split('x').map(Number), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.setDefaultTimeout(+(process.env.WAIT ?? 8000));
let calls = 0; await p.route('**/api/**', (r) => { calls++; r.abort(); }); p.on('websocket', () => calls++); p.on('pageerror', (e) => errors.push(e.stack));
const screen = (s) => p.waitForFunction((x) => document.body.dataset.screen === x, s, { timeout: 46000 }), get = (f) => p.evaluate(`(()=>{const S=cook.S;return ${f}})()`);
const check = (ok, t) => { if (!ok) errors.push(t); }, shot = async (t) => { await p.waitForTimeout(600); await p.screenshot({ path: `${out}/solo-${dish}-${t}.png` }); };
const hides = async (t) => check(await get('S.v.recipe===undefined && !JSON.stringify(S.v).includes(\'"answer"\') && !document.querySelector(".card")'), `the recipe is there while cooking: ${t}`);
await p.goto(`${URL_}?r=4321#debug`); await p.waitForTimeout(1500); await shot('home');
await p.tap('[data-do=solo]'); await screen('lobby'); check((await p.url()).includes('r=4321'), 'the invitation was lost');
await p.evaluate((d) => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: d, level: 2 }); }, dish); await p.waitForTimeout(1500); await shot('lobby');
await p.tap('[data-do=start]'); await screen('intro'); await shot('intro'); await screen('card'); await shot('card');
const { task, answer } = await get('S.v.recipe'), acts = perfect(task, answer);
await p.tap('[data-do=ready]'); await screen('cook'); await hides('start'); await shot('cook');
await p.tap('[data-do=peek]'); await screen('card'); check(await get('cook.act({k:"done",at:0})===false'), 'cooking went on during a peek'); await screen('cook'); await hides('after a peek'); check(await get('S.v.peeks===1'), 'the peek was not counted');
const hide = (h) => p.evaluate((h) => { Object.defineProperty(document, 'hidden', { value: h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }, h);
await hide(true); await p.waitForTimeout(200); const a = await get('S.v.left'); check(await get('S.v.paused'), 'the clock ran while hidden'); await p.waitForTimeout(1200); await hide(false); await p.waitForTimeout(200);
check(!(await get('S.v.paused')) && Math.abs(await get('S.v.left') - a) < 300, 'the clock did not carry on from where it was');
for (const x of acts) { const before = await get('JSON.stringify(S.work)'); await p.evaluate((x) => cook.act(x), x); await p.waitForTimeout(60); if (x.k !== 'done' && before === await get('JSON.stringify(S.work)')) errors.push(`nothing happened: ${JSON.stringify(x)}`); if (x.k === 'done' && await get('S.v.phase') === 'cook') await hides(x.at); }
await screen('result'); await shot('result'); console.log(dish, 'score', await get('S.v.result.total')); check(await get('S.v.result.total===94'), 'a perfect dish with one peek should be 94');
const turn = await p.evaluate(() => cook.kitchen.plate.rotation.y); await p.waitForTimeout(1000); if (await p.evaluate(() => cook.kitchen.plate.rotation.y) !== turn) errors.push('the finished plate turns by itself');
await p.tap('[data-do=admire]'); await screen('dish'); await p.waitForTimeout(900);
{ const seen = await p.evaluate(() => [...document.querySelectorAll('button,#where,#clock,.score,.lines')].filter((e) => e.checkVisibility() && e.getClientRects().length && !e.closest('#spots')).map((e) => e.textContent.trim())); if (seen.join() !== 'ไปต่อ') errors.push('the dish page shows ' + seen.join()); }
await shot('dish'); await p.tap('[data-do=start]'); await screen('intro'); await screen('card'); await screen('cook'); await hides('second dish'); // the reading time runs out by itself
await p.tap('#leave'); await p.tap('[data-do=ask-yes]'); await screen('lobby'); await p.tap('#leave'); await screen('home'); check(await p.locator('[data-do=join]').count() === 1, 'the invitation is gone from the home page');
check(!calls, `${calls} calls to the server`); console.log(errors.length ? errors.join('\n') : 'no errors'); await browser.close(); process.exit(errors.length ? 1 : 0);
