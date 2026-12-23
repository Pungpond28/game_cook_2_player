// One sheet with the picture of every ingredient. Usage: node test/items.mjs <out.png>
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await b.newPage({ viewport: { width: 1400, height: 900 } }), errs = [];
p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && errs.push(m.text()));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook); await p.evaluate(async () => { const { SCANS, loadModels } = await import("./js/assets.js"); await loadModels(Object.keys(SCANS)); });
await p.evaluate(async () => { const { ITEMS } = await import('./js/dishes.js'), d = document.createElement('div'); d.style.cssText = 'position:fixed;inset:0;z-index:99;background:#2a1a14;display:grid;grid-template-columns:repeat(14,1fr);gap:2px;color:#fff;font-size:11px;text-align:center;overflow:hidden';
  for (const id of Object.keys(ITEMS)) { const e = document.createElement('div'); e.innerHTML = `<img src="${cook.kitchen.itemPic(id)}" style="width:86px;display:block;margin:auto">${id}`; d.append(e); } document.body.append(d); });
await p.waitForTimeout(300); await p.screenshot({ path: process.argv[2] }); console.log(errs.length ? errs : 'no errors'); await b.close();
