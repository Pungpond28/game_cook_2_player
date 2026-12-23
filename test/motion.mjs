// Film strip of a cooking step played the way a person plays it: things go in one by one, then the finger stirs or the pan is tossed.
// Usage: node test/motion.mjs <out.png> <dish> [nth cook step] [WxH]
import { chromium } from 'playwright-core';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect } from './perfect.mjs';
const [out, id, nth = '0', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [], shots = [];
const p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => errs.push(e.stack)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text().slice(0, 900)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 60000 });
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0;
const kinds = v.recipe.task.steps.map((s) => s.kind), cooks = kinds.map((k, i) => (k === 'cook' ? i : -1)).filter((i) => i >= 0), want = cooks[+nth];
const push = () => p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000));
const snap = async (name) => { shots.push([name, (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')]); };
let shown = false;
for (const a of perfect(v.recipe.task, v.recipe.answer)) {
  if (r.round.work.at > want) break;
  if (r.round.work.at === want) {
    if (!shown) { await push(); await p.waitForTimeout(900); shown = true; }
    if (a.k === 'count' || a.k === 'time') {
      if (!shots.length || shots.at(-1)[0] !== 'mix') {
        await p.waitForTimeout(700); await snap('in');
        const verb = await p.evaluate(() => cook.kitchen.desc.verb), c = await p.evaluate(() => cook.kitchen.middle());
        console.log(id, want, verb, a.k);
        if (verb === 'toss') for (let i = 0; i < 4; i++) { await p.evaluate(() => cook.kitchen.play({ k: 'count' })); await p.waitForTimeout(130); if (i < 2) await snap('toss'); await p.waitForTimeout(170); if (i < 2) await snap('toss'); await p.waitForTimeout(400); }
        await p.evaluate(() => { cook.kitchen.stirring = 1; }); let q = 0;
        for (let i = 0; i < 60; i++) { const g = i * 0.42; await p.evaluate(([d, g]) => cook.kitchen.swirl(d, g), [-0.42, g]); await p.waitForTimeout(16); if (i % 15 === 14) await snap('stir'); }
        await p.waitForTimeout(1200); await snap('mix');
        for (const js of (process.env.TRY ?? '').split(';;').filter(Boolean)) { await p.evaluate((s) => { new Function('k', s)(cook.kitchen); }, js); await p.waitForTimeout(500); await snap('mix ' + js.slice(0, 28)); }
        console.log(JSON.stringify(await p.evaluate(() => ({ heat: cook.kitchen.bits.map((b) => [b.id, b.pool ? 'pool' : '', +(b.heat ?? 0).toFixed(2)].join(' ')), calls: cook.kitchen.renderer?.info.render }))));
      }
      break;
    }
  }
  handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
  if (shown) { await push(); await p.waitForTimeout(750); await snap(a.ref ?? a.k); }
}
const S = await browser.newPage({ viewport: { width: Math.min(shots.length, 5) * 300, height: 300 } });
await S.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;font:14px sans-serif">${shots.map(([n, b]) => `<div style="width:300px;height:${process.env.H ?? 330}px;overflow:hidden;position:relative"><img src="data:image/jpeg;base64,${b}" style="width:300px;margin-top:-${process.env.TOP ?? 120}px"><b style="position:absolute;left:4px;top:2px;background:#fff">${n}</b></div>`).join('')}`);
await S.screenshot({ path: out, fullPage: true }); console.log(errs.length ? [...new Set(errs)].slice(0, 3).join('\n').slice(0, 1800) : 'no errors'); await browser.close();
