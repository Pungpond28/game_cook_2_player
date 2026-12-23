// Shows the finished plate of every dish with every choice of ingredient. Usage: node test/variants.mjs <out dir> <part> <parts>
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { DISHES } from '../public/js/dishes.js';
const [out, part = '0', parts = '1', only] = process.argv.slice(2); mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await b.newPage({ viewport: { width: 420, height: 570 } }), bad = []; p.on('pageerror', (e) => bad.push(e.message));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 60000 });
const jobs = []; for (const d of DISHES) { const s = Object.entries(d.slots), g = d.steps.at(-1).slice(1), n = Math.max(g.length, ...s.map(([, v]) => v.length - 1)); for (let i = 0; i < n; i++) jobs.push([d.id, i, Object.fromEntries(s.map(([k, v]) => [`slot:${k}`, v[1 + (i % (v.length - 1))]])), g[i % g.length]]); }
const mine = jobs.filter((j, i) => i % parts == part && (!only || only.split(',').includes(j[0])));
for (const [id, i, picks, garnish] of mine) {
  await p.evaluate(async ([d, x, g]) => { if (!cook.shown) { cook.shown = cook.kitchen.show.bind(cook.kitchen); cook.kitchen.show = () => {}; } cook.shown(cook.dishDesc(d, x, g)); }, [id, picks, garnish]);
  await p.waitForTimeout(250); await p.waitForLoadState('networkidle').catch(() => {}); await p.waitForTimeout(350);
  await p.screenshot({ path: `${out}/${id}-${i}-${Object.values(picks).join('_')}-${garnish}.jpg`, type: 'jpeg', quality: 85, clip: { x: 0, y: 40, width: 420, height: 210 } });
}
console.log(mine.length, 'plates', bad.join('\n') || 'no errors'); await b.close();
