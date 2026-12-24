// The graphics process of the browser dies twice, after which Chrome refuses 3D for about two minutes. Does the game wait and open by itself? Takes about 2.5 minutes.
// Usage: node test/crash.mjs <out dir> — two real browser windows, placed off the screen: one loses its picture in the kitchen, one is loaded again while 3D is refused.
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? 'out', url = process.env.URL_ ?? 'http://127.0.0.1:8160/', LIMIT = 170000;
async function run(name, reload) {
  const b = await chromium.launch({ channel: 'chrome', headless: false, args: ['--use-angle=d3d11', '--window-position=-2400,0', '--disable-backgrounding-occluded-windows', '--disable-features=CalculateNativeWinOcclusion'] });
  try {
    const p = await (await b.newContext({ viewport: { width: 412, height: 850 } })).newPage(), B = await b.newBrowserCDPSession(); let loads = 0; p.on('load', () => loads++);
    const state = () => p.evaluate(() => ({ open: !document.getElementById('boot') && !!window.cook && !cook.kitchen.lost && !cook.S.dark, text: (document.querySelector('#boot p') ?? document.querySelector('#cover:not([hidden]) p'))?.textContent ?? '', why: document.querySelector('#boot small')?.textContent ?? '' })).catch(() => ({ open: false, text: '' }));
    await p.goto(url + '#debug'); await p.waitForFunction(() => window.cook && !document.getElementById('boot'), null, { timeout: 30000 }); await p.waitForTimeout(2500);
    const given = () => p.evaluate(() => !!document.createElement('canvas').getContext('webgl2')); let deaths = 0;
    while (await given()) { if (++deaths > 5) throw new Error('3D was never refused: nothing was tested'); await B.send('Browser.crashGpuProcess'); await p.waitForTimeout(2500); }
    const t0 = Date.now(); if (reload) await p.evaluate(() => location.reload()).catch(() => {}); const said = []; let why = '', shot = false, s;
    while (Date.now() - t0 < LIMIT) { await p.waitForTimeout(1500); s = await state(); if (s.text && !s.open) { if (said.at(-1) !== s.text) said.push(s.text); why = s.why || why; if (!shot && Date.now() - t0 > 11000) { shot = true; await p.screenshot({ path: `${out}/crash-${reload ? 'start' : 'play'}.png`, timeout: 5000 }).catch(() => {}); } } if (s.open && said.length) break; }
    const ok = !!s.open && said.some((t) => /2 นาที/.test(t)); console.log(ok ? 'ok  ' : 'FAIL', name, { deaths, seconds: Math.round((Date.now() - t0) / 1000), loads, said, why, open: s.open }); return ok;
  } finally { await b.close(); }
}
const all = await Promise.all([run('picture lost in the kitchen', false), run('loaded again while refused', true)]);
console.log(all.every(Boolean) ? 'all fine' : 'NOT fine'); process.exit(all.every(Boolean) ? 0 : 1);
