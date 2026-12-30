// Every cut and every peeling of a dish, done by a finger: once on the button, once on the board, in turn. Usage: [URL_=] node test/tapchop.mjs <out dir> <dish,ids> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { perfect } from './perfect.mjs';
const [out, dishes, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number); mkdirSync(out, { recursive: true }); let bad = 0;
for (const dish of dishes.split(',')) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), p = await c.newPage(), errs = []; p.setDefaultTimeout(30000); p.on('pageerror', (e) => errs.push(e.message));
  const get = (f) => p.evaluate(`(()=>{const S=cook.S;return ${f}})()`), screen = (s) => p.waitForFunction((x) => document.body.dataset.screen === x, s), t = {}, no = {};
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook); await p.waitForTimeout(800); await p.tap('[data-do=solo]'); await screen('lobby');
  await p.evaluate((d) => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: d, level: 2 }); }, dish); await p.waitForTimeout(500); await p.tap('[data-do=start]'); await screen('card');
  const { task, answer } = await get('S.v.recipe'); await p.tap('[data-do=ready]'); await screen('cook'); await p.waitForTimeout(700); let n = 0;
  for (const x of perfect(task, answer)) {
    const at = await get('S.work?.at'), item = task.steps[at]?.item;
    if (task.steps[at]?.kind !== 'chop' || !['cut', 'prep'].includes(x.k)) { await p.evaluate((x) => cook.act(x), x); if (x.k === 'done') { if (await get('S.v.phase') !== 'cook') break; await p.waitForTimeout(500); } continue; }
    const way = n++ % 2 ? 'board' : 'button', key = `${at}:${item}:${way}`, was = await get('JSON.stringify(S.work)'); let hit = '';
    if (way === 'button') { const b = await p.locator('[data-do=work]').boundingBox(); if (b) { hit = await p.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.closest('button')?.dataset.do ?? e?.id ?? e?.className; }, [b.x + b.width / 2, b.y + b.height / 2]); await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); } else hit = 'no button'; }
    else { const q = await p.evaluate(() => { for (let y = innerHeight * 0.75; y > innerHeight * 0.2; y -= 12) if (cook.kitchen.onBoard(innerWidth / 2, y)) return [innerWidth / 2, y, document.elementFromPoint(innerWidth / 2, y)?.id]; }); if (q) { hit = q[2]; await p.touchscreen.tap(q[0], q[1]); } else hit = 'no board'; }
    await p.waitForTimeout(160); if (was !== await get('JSON.stringify(S.work)')) t[key] = (t[key] ?? 0) + 1;
    else { (no[key] ??= [0, hit, x.k])[0]++; if (no[key][0] === 1) await p.screenshot({ path: `${out}/${dish}-${size}-${at}-${way}.jpg`, type: 'jpeg', quality: 60 }); await p.evaluate((x) => cook.act(x), x); }
  }
  if (Object.keys(no).length || errs.length) bad = 1; console.log(dish, size, 'ok', JSON.stringify(t), 'NOTHING', JSON.stringify(no), errs.slice(0, 2).join('|')); await browser.close();
}
process.exit(bad);
