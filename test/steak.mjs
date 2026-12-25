// One sheet of steaks as they reach the plate: beef at every doneness, then the other meats. Usage: node test/steak.mjs <out.png> [meat:sec,…] [garnish]
import { chromium } from 'playwright-core';
import sharp from 'sharp';
const [out, list = 'beef:2,beef:4,beef:6,beef:8,beef:10,pork:8,chicken:10,salmon:6,tuna:2', garnish = ''] = process.argv.slice(2), W = Number(process.env.W ?? 520), H = Math.round(W * 560 / 1020);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width: 760, height: 900 }, deviceScaleFactor: 1.5 })).newPage(), bad = [];
p.on('pageerror', (e) => bad.push(e.stack)); p.on('console', (m) => m.type() === 'error' && bad.push(m.text().slice(0, 900)));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook?.kitchen?.plate, null, { timeout: 90000 });
const tiles = [];
for (const one of list.split(',')) {
  const [meat, sec] = one.split(':');
  await p.evaluate(async ([meat, sec, garnish]) => { const { makePlate } = await import('/js/models.js'), { DISHES } = await import('/js/dishes.js'), k = cook.kitchen, d = DISHES.find((x) => x.id === 'steak'); k.desc = { ...k.desc, ...cook.dishDesc('steak', { meat, side: 'asparagus' }, garnish || null, { sear: Number(sec), burn: 0 }) }; k.desc.foods = [meat, 'asparagus', 'garlic', 'butter']; k.desc.extra = { sear: Number(sec) }; k.desc.garnish = garnish || null; k.replated(); k.plate.rotation.y = 0; }, [meat, sec, garnish]);
  await p.waitForTimeout(tiles.length ? 350 : 3000); await p.evaluate(() => { cook.kitchen.plate.rotation.y = 0; }); const c = await p.evaluate(() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  const shot = await p.screenshot(); tiles.push(process.env.FULL ? await sharp(shot).resize(W).toBuffer() : await sharp(shot).extract({ left: 60, top: 160, width: 1020, height: 560 }).resize(W, H).toBuffer());
}
const h = (await sharp(tiles[0]).metadata()).height, per = Math.min(3, tiles.length);
await sharp({ create: { width: per * W, height: Math.ceil(tiles.length / per) * h, channels: 3, background: '#fff' } }).composite(tiles.map((input, i) => ({ input, left: (i % per) * W, top: Math.floor(i / per) * h }))).png().toFile(out);
console.log(`${tiles.length} plates`, bad.slice(0, 3).join('\n')); await browser.close(); process.exit(bad.length ? 1 : 0);
