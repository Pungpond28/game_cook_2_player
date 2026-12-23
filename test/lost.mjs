// Takes the graphics context away and gives it back, as a phone does in the background: does the kitchen come back?
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await b.newContext({ viewport: { width: 420, height: 800 } })).newPage(), bad = [];
p.on('pageerror', (e) => bad.push(e.message)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook, null, { timeout: 90000 }); await p.waitForTimeout(4000);
const size = async () => (await p.screenshot({ clip: { x: 0, y: 0, width: 420, height: 260 } })).length, before = await size();
const how = await p.evaluate(() => { const c = [...document.querySelectorAll('canvas')].find((x) => x.getContext('webgl2')); window.ext = c?.getContext('webgl2').getExtension('WEBGL_lose_context'); window.ext?.loseContext(); return !!window.ext; });
await p.waitForTimeout(1500); const gone = await size(); await p.evaluate(() => window.ext.restoreContext()); await p.waitForTimeout(3000); const after = await size();
console.log({ how, before, gone, after }, bad.slice(0, 3)); await b.close(); if (!how || after < before * 0.7) process.exit(1); console.log('comes back');
