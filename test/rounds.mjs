// The garnish step: one round of choosing for each thing on the plate, no plate in view, nothing chosen when a round opens.
// Usage: node test/rounds.mjs <out dir> [dish] — a picture of each round on a phone, plus the second round on its side and on a tablet, and the recipe card
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, dish = 'khao_pad'] = process.argv.slice(2), bad = [], ok = (c, t) => { console.log(c ? 'ok  ' : 'BAD ', t); if (!c) bad.push(t); }; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.on('pageerror', (e) => bad.push(e.stack));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 90000 });
const put = (v) => p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, v), snap = async (t) => { await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/${dish}-${t}.png` }); };
const state = () => p.evaluate(() => { const k = cook.kitchen, d = k.desc; return { kind: d?.kind, sel: d?.garnish ?? d?.sel ?? null, plate: !!k.hero?.visible, text: document.body.innerText }; });
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish, level: 2 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, me = 1 - holder, { task, answer } = view(r, holder, 4000).recipe, all = task.steps.filter((s) => s.kind === 'plate').length;
await put(view(r, holder, 4000)); await snap('card'); const over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(over <= 0, `card no wider than the phone (${over})`);
tick(r, 60000); force(r); let seq = 0, round = 0, fresh = true;
for (const a of perfect(task, answer)) {
  const s = task.steps[r.round.work.at];
  if (s?.kind === 'plate') {
    if (fresh) { round++; await put(view(r, me, 60000)); await snap(`round${round}`); const v = await state(); ok(v.kind === 'plate' && !v.plate, `round ${round}: no plate`); ok(!v.sel, `round ${round}: nothing chosen yet (${v.sel})`); if (all > 1) ok(v.text.includes(`รอบ ${round}/${all}`), `round ${round}: says ${round}/${all}`);
      if (round === Math.min(2, all)) for (const [t, w, h] of [['wide', 844, 390], ['tablet', 820, 1180]]) { await p.setViewportSize({ width: w, height: h }); await snap(t); } await p.setViewportSize({ width: 390, height: 844 }); }
    fresh = a.k === 'done';
  }
  handle(r, me, { t: 'act', n: r.n, seq: ++seq, a }, 60000); if (s?.kind === 'plate' && a.k === 'pick') { await put(view(r, me, 60000)); if (round === 1) await snap('picked'); const v = await state(); ok(v.sel === a.id, `round ${round}: ${a.id} chosen`); }
}
ok(round === all, `${round} of ${all} rounds`); await put(view(r, me, 60000)); await snap('done'); console.log(bad.length ? 'FAIL ' + [...new Set(bad)].join('\n') : 'PASS'); await browser.close(); process.exit(bad.length ? 1 : 0);
