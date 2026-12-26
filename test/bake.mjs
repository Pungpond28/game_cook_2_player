// Takes the pictures of the finished dishes for the menu, from the game's own 3D plates → public/dish/<id>.webp. Usage: node test/bake.mjs [dish,dish]
// Run it again whenever a plate changes its look. Drawing them while people play stopped the page for many seconds.
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import fs from 'node:fs';
import { DISHES } from '../public/js/dishes.js';
const only = process.argv[2]?.split(','), out = new URL('../public/dish/', import.meta.url), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }); fs.mkdirSync(out, { recursive: true });
const p = await (await b.newContext({ viewport: { width: 900, height: 900 } })).newPage(); p.setDefaultTimeout(60000); let bad = 0; p.on('pageerror', (e) => { bad++; console.log('error', e.message); });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook); let asked = 0; p.on('request', () => { asked = Date.now(); });
const open = new Set(); p.on('request', (r) => open.add(r)); for (const e of ['requestfinished', 'requestfailed']) p.on(e, (r) => open.delete(r));
const take = (id) => p.evaluate((x) => { cook.kitchen.thumbs.delete('d' + x); const d = cook.dishDesc(x); return cook.kitchen.dishPic(x, d.look, d.foods, d.garnish); }, id);
for (const { id } of DISHES) if (!only || only.includes(id)) {
  let url = await take(id); for (;;) { do await p.waitForTimeout(300); while (open.size || Date.now() - asked < 900); const next = await take(id); if (next === url) break; url = next; } // until every model is on the plate and nothing changes any more
  await sharp(Buffer.from(url.split(',')[1], 'base64')).webp({ quality: 88, alphaQuality: 95 }).toFile(new URL(`${id}.webp`, out).pathname.slice(1)); console.log(id, Math.round(fs.statSync(new URL(`${id}.webp`, out)).size / 1024), 'KB');
}
await b.close(); process.exit(bad ? 1 : 0);
