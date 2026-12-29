// Two phones play a whole dish through the real server. Usage: node test/play.mjs <out dir> [dish] [cook size] [holder size]
// MEAT=shrimp or MEAT=chinese_sausage,ham goes back to the lobby and starts again until the round asks for one of them.
import { chromium } from 'playwright-core';
import { perfect } from './perfect.mjs';
import { mkdirSync } from 'node:fs';
const [out = 'shots', dish = 'krapao', a = '390x844', b = '1024x768'] = process.argv.slice(2);
const URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/';
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] });
const errors = [];
setTimeout(() => { console.log('took too long', errors.join('\n')); process.exit(1); }, +(process.env.LIMIT ?? 230000));
for (const e of ['unhandledRejection', 'uncaughtException']) process.on(e, (x) => { console.log('FAILED', x.message, errors.join('\n')); process.exit(1); });
const open = async (size, name) => {
  const [width, height] = size.split('x').map(Number);
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const p = await c.newPage(); p.setDefaultTimeout(+(process.env.WAIT ?? 8000)); p.nick = name;
  p.on('pageerror', (e) => errors.push(`${name}: ${e.stack}`)); p.on('console', (m) => m.type() === 'error' && errors.push(`${name}: ${m.text()}`));
  return p;
};
let n = 0; const shot = async (p, t) => { await p.waitForTimeout(700); await p.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${p.nick}-${t}.png` }); };
const waits = (p) => p.waitForFunction(() => document.body.hasAttribute('data-wait'), null, { timeout: 12000 });
const screen = async (p, s) => { const t = Date.now(); await p.waitForFunction((x) => document.body.dataset.screen === x && !document.body.hasAttribute('data-wait'), s, { timeout: Math.max(12000, +(process.env.WAIT ?? 0)) }); const ms = Date.now() - t; if (ms > 3000) console.log('slow screen', s, ms, 'ms'); };
const S = (p, f) => p.evaluate(`(()=>{const S=cook.S;return ${f}})()`);
const H = await open(b, 'hold'), C = await open(a, 'cook');
await H.goto(URL_ + '#debug'); await H.waitForTimeout(2500); await shot(H, 'home');
await H.fill('#name', 'มิ้น'); await H.tap('[data-do=create]'); await screen(H, 'lobby');
const code = await S(H, 'S.v.code');
await C.goto(`${URL_}?r=${code}#debug`); await C.waitForTimeout(1500); await shot(C, 'invited');
await C.fill('#name', 'ต้น'); await C.tap('[data-do=join]'); await screen(C, 'lobby');
if (dish !== 'random') { await H.evaluate(([d, l]) => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: d, level: l }); }, [dish, Number(process.env.LEVEL ?? 1)]); if (process.env.BURN) await H.evaluate(() => cook.net.send({ t: 'set', burn: true })); }
await H.waitForTimeout(3000); await shot(H, 'lobby'); await shot(C, 'lobby');
const want = process.env.MEAT?.split(','), veg = process.env.VEG?.split(','); let rounds = 0;
for (;;) {
  await H.tap('[data-do=start]'); await screen(H, 'card'); await waits(C); if (!rounds++) await shot(C, 'wait');
  const got = (await S(H, 'S.v.recipe')).answer; if ((!want || want.includes(got['slot:meat'] ?? got['slot:sea'])) && (!veg || veg.includes(got['slot:veg'] ?? got['slot:shroom']))) { console.log(`round ${rounds}: ${JSON.stringify(got)}`); break; }
  if (rounds > 60) throw new Error('60 rounds and never ' + [want, veg]);
  await H.evaluate(() => cook.net.send({ t: 'lobby', n: cook.S.v.n })); await screen(H, 'lobby'); await screen(C, 'lobby');
}
await H.waitForTimeout(900); await shot(H, 'card'); await shot(C, 'memo');
const { task, answer } = await S(H, 'S.v.recipe'); const acts = perfect(task, answer);
await H.tap('[data-do=ready]'); await screen(C, 'cook');
let at = -1, spoiled = false;
for (const act of acts) {
  const now = await S(C, 'S.work.at'), kind = await S(C, 'S.task.steps[S.work.at]?.kind');
  if (now !== at) { at = now; await shot(C, `${at}-${kind}`); if (at === 1) { await H.tap('[data-do=peek]'); await screen(H, 'card'); await shot(H, 'peek'); } }
  if (kind === 'plate') await C.waitForFunction(() => !document.body.classList.contains('tipping'), null, { timeout: 8000 }); // the garnish is hidden while the food is poured
  const before = await S(C, 'JSON.stringify(S.work)');
  if (act.k === 'done' && now >= at) { if (kind === 'cook') await C.waitForTimeout(2500); /* the last bottle has poured and mixed in */ await shot(C, `${at}-${kind}-full`); if (at < 4) await shot(H, `${at}-watch`); }
  if (act.k === 'done') { if (await S(C, `S.work.at===${act.at}`)) await C.tap('[data-do=done]'); }
  else if (act.k === 'heat') await C.tap(`[data-do=heat][data-v="${act.v}"]`);
  else if (act.k === 'prep') { await C.tap('[data-do=work]'); await C.waitForTimeout(350); await shot(C, `${at}-${act.step}`); } // a shrimp: head, shell, vein
  else if (act.k === 'dry') { await C.tap('[data-do=work]'); await C.waitForTimeout(500); await shot(C, 'dry'); }
  else if (act.k === 'flip') { await C.waitForFunction((s) => cook.S.side >= s - 0.05, act.s, { polling: 'raf', timeout: 15000 }); await C.tap('[data-do=work]'); await C.waitForTimeout(300); await shot(C, 'flip'); }
  else if (act.k === 'count') await C.tap('[data-do=work]');
  else if (['pick', 'add', 'egg', 'spoon'].includes(act.k)) {
    if (act.k === 'pick' && kind === 'pick') { const s = await S(C, 'S.slot'); if (s !== act.slot) await C.tap(`[data-do=slot][data-v="${act.slot}"]`); await C.waitForTimeout(250); }
    if (act.k === 'add' && await S(C, 'S.task.steps[S.work.at].hot')) { await C.waitForFunction(() => cook.S.warmth > 0.95, null, { timeout: 9000 }); await shot(C, 'hot-pan'); }
    const id = act.k === 'egg' ? 'egg' : act.id ?? act.ref, desc = await C.evaluate((x) => { const i = cook.kitchen.spots.findIndex((s) => s.id === x); return i; }, id);
    if (desc < 0) throw new Error(`no spot for ${id}`);
    const box = await C.evaluate((i) => { const r = cook.kitchen.spots[i].el.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; return { x, y, w: r.width, h: r.height, hit: document.elementFromPoint(x, y)?.closest('.spot') === cook.kitchen.spots[i].el }; }, desc);
    if (!box.hit || box.w < 44 || box.h < 44) errors.push(`spot ${id}: ${JSON.stringify(box)}`);
    await C.touchscreen.tap(box.x, box.y);
  } else if (act.k === 'time') {
    await C.tap('[data-do=work]'); const t0 = Date.now(); if (act.s > 2) await shot(C, 'timing'); await C.waitForTimeout(Math.max(0, act.s * 1000 - 60 - (Date.now() - t0))); await C.tap('[data-do=work]');
  } else if (act.k === 'more') { await C.tap('[data-do=more]'); await C.waitForTimeout(500); await shot(C, `${at}-more${act.n}`);
  } else if (act.k === 'cut') { await C.waitForTimeout(250); if (!(await S(C, 'S.task.steps[S.work.at].cooked'))) /* over a cooked steak the knife waits at the next slice */ await C.waitForFunction((at) => Math.abs(cook.kitchen.knifeAt() - at) < 0.04, act.at, { polling: 'raf', timeout: 13000 }); await C.tap('[data-do=work]'); } // aim like a person
  else await C.evaluate((x) => cook.act(x), act);
  await C.waitForTimeout(120);
  if (act.k !== 'done' && before === await S(C, 'JSON.stringify(S.work)')) errors.push(`nothing happened: ${JSON.stringify(act)}`);
  if (!spoiled && kind === 'cook' && act.k === 'add') { // both reload in the middle of a step
    spoiled = true; await C.reload(); await screen(C, 'cook'); await H.reload(); await screen(H, 'watch'); await C.waitForTimeout(800);
    if (await S(C, 'JSON.stringify(S.work)') !== await S(H, 'JSON.stringify(S.work)')) errors.push('screens differ after reload');
  }
}
await screen(C, 'result'); await C.waitForTimeout(1200); await shot(C, 'result'); await shot(H, 'result');
console.log('score', JSON.stringify(await S(C, '({t:S.v.result.total,p:S.v.result.parts})')));
const turn = await C.evaluate(() => cook.kitchen.plate.rotation.y); await C.waitForTimeout(1000); if (await C.evaluate(() => cook.kitchen.plate.rotation.y) !== turn) errors.push('the finished plate turns by itself');
await C.tap('[data-do=admire]'); await screen(C, 'dish'); await C.waitForTimeout(900);
{ const seen = await C.evaluate(() => [...document.querySelectorAll('button,#where,#clock,.score,.lines')].filter((e) => e.checkVisibility() && e.getClientRects().length && !e.closest('#spots')).map((e) => e.textContent.trim())); if (seen.join() !== 'ไปต่อ') errors.push('the dish page shows ' + seen.join()); }
await shot(C, 'dish'); if (await H.evaluate(() => document.body.dataset.screen) !== 'result') errors.push('the other player was moved on');
await C.tap('[data-do=start]'); await screen(C, 'card'); await waits(H);
console.log('holder after swap is', await S(C, 'S.v.holder===S.v.seat') ? 'the old cook' : 'WRONG');
console.log(errors.length ? errors.join('\n') : 'no errors'); await browser.close(); process.exit(errors.length ? 1 : 0);
