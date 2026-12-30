// The board steps in front of the owner's kitchen: a picture at the start, the middle and the end of each. Usage: [BLOCK=1] [YAW=1] [STEPS=0,2] node test/boardscene.mjs <out dir> <dish,ids> [WxH]
// LATE=ms: the picture comes that much later, after a cut or two on our own board. BLOCK: the picture never comes, so our own board and bowls must stand there. YAW: each start is also seen turned a quarter.
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { perfect } from './perfect.mjs';
const [out, dishes, size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), { BLOCK, YAW, STEPS, LATE } = process.env; mkdirSync(out, { recursive: true }); let bad = 0;
for (const dish of dishes.split(',')) {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(), errs = [], no = []; p.setDefaultTimeout(30000); p.on('pageerror', (e) => errs.push(e.message));
  if (BLOCK) await p.route('**/scene/board.webp*', (r) => r.abort());
  let go; const gate = new Promise((r) => (go = r)); if (LATE) await p.route('**/scene/board.webp*', async (r) => { await gate; await r.continue(); });
  const get = (f) => p.evaluate(`(()=>{const S=cook.S,K=cook.kitchen;return ${f}})()`), screen = (s) => p.waitForFunction((x) => document.body.dataset.screen === x, s), shot = (n) => p.screenshot({ path: `${out}/${dish}-${size}-${n}.jpg`, type: 'jpeg', quality: 80 });
  await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook); await p.waitForTimeout(800); await p.tap('[data-do=solo]'); await screen('lobby');
  await p.evaluate((d) => { cook.net.send({ t: 'set', mode: 'mix' }); cook.net.send({ t: 'set', dish: d, level: 2 }); }, dish); await p.waitForTimeout(500); await p.tap('[data-do=start]'); await screen('card');
  const { task, answer } = await get('S.v.recipe'); await p.waitForTimeout(1500); await p.tap('[data-do=ready]'); await screen('cook'); const acts = [...perfect(task, answer)], count = {}; { let i = 0; for (const x of acts) { if (x.k === 'done') i++; else count[i] = (count[i] ?? 0) + 1; } } let at = -1, n = 0;
  for (const x of acts) {
    if (LATE && go && at >= 0 && n === 2) { if (await get('!!K.pictured')) no.push('early'); await shot('late-before'); const had = await get('JSON.stringify(S.work.st[S.work.at])'); await p.waitForTimeout(+LATE); go(); go = null; await p.waitForTimeout(2500); if (!await get('!!K.pictured')) no.push('late'); if (had !== await get('JSON.stringify(S.work.st[S.work.at])')) no.push('cuts'); await shot('late-after'); }
    const now = await get('S.work?.at'), step = task.steps[now], chop = step?.kind === 'chop' && (!STEPS || STEPS.split(',').includes(String(now)));
    if (now !== at) { at = now; n = 0; if (chop) { await p.waitForTimeout(2500); if (await get('!!K.pictured') === !!(BLOCK || (LATE && go))) no.push(`${at}:picture`); await shot(`${at}${step.item}-0`); if (YAW) { await p.evaluate(() => cook.kitchen.nudgeYaw(Math.PI / 2)); await p.waitForTimeout(1200); await shot(`${at}${step.item}-0y`); await p.evaluate(() => cook.kitchen.resetView()); await p.waitForTimeout(700); } } }
    if (chop && x.k === 'done') { await p.waitForTimeout(1300); await shot(`${at}${step.item}-9`); }
    await p.evaluate((x) => cook.act(x), x); n++; if (chop) await p.waitForTimeout(110); if (chop && n === Math.ceil(count[Object.keys(count)[0]] ? (acts.slice(acts.indexOf(x)).findIndex((y) => y.k === 'done') + n) / 2 : 5)) { await p.waitForTimeout(700); await shot(`${at}${step.item}-5`); }
    if (x.k === 'done') { if (await get('S.v.phase') !== 'cook') break; await p.waitForTimeout(400); }
  }
  if (no.length || errs.length) bad = 1; console.log(dish, size, no.length || errs.length ? 'BAD' : 'ok', no.join(' '), [...new Set(errs)].slice(0, 3).join(' | ')); await browser.close();
}
process.exit(bad);
