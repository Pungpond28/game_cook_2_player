// The less travelled paths, through the real server: mode, random dish, mistakes, a partner dropping out, leaving.
// Usage: node test/paths.mjs <out dir>
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { dishesFor } from '../public/js/dishes.js';
import { perfect } from './perfect.mjs';
const out = process.argv[2] ?? 'shots', URL_ = process.env.URL_ ?? 'http://127.0.0.1:8160/'; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errors = [];
setTimeout(() => { console.log('took too long', errors.join('\n')); process.exit(1); }, 70000);
const ctx = async (width, height) => browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
const page = async (c) => { const p = await c.newPage(); p.setDefaultTimeout(9000); p.on('pageerror', (e) => errors.push(e.stack)); return p; };
const shot = async (p, t) => { await p.waitForTimeout(600); await p.screenshot({ path: `${out}/${t}.png` }); };
const screen = (p, s) => p.waitForFunction((x) => document.body.dataset.screen === x && !document.body.hasAttribute('data-wait'), s, { timeout: 12000 });
const waits = (p) => p.waitForFunction(() => document.body.hasAttribute('data-wait'), null, { timeout: 12000 });
const S = (p, f) => p.evaluate(`(()=>{const S=cook.S;return ${f}})()`), ok = (t) => console.log('ok', t);
const cH = await ctx(844, 390), cC = await ctx(390, 844), H = await page(cH); let C = await page(cC);
await H.goto(URL_ + '#debug'); await H.fill('#name', 'มิ้น'); await H.tap('[data-do=create]'); await screen(H, 'lobby');
const link = `${URL_}?r=${await S(H, 'S.v.code')}#debug`;
await C.goto(link); await C.fill('#name', 'ต้น'); await C.tap('[data-do=join]'); await screen(C, 'lobby');
for (const mode of ['th', 'mix', 'world']) {
  await H.tap(`[data-do=mode][data-v=${mode}]`); await C.waitForFunction((m) => cook.S.v.settings.mode === m, mode); await H.waitForTimeout(150);
  const ids = await C.$$eval('#strip [data-do=dish]', (b) => b.map((x) => x.dataset.v).filter(Boolean));
  assert.deepEqual([...ids].sort(), dishesFor(mode).map((d) => d.id).sort()); // the ones that can be cooked come first
} ok('mode switch changes the menu on both screens');
await H.tap('[data-do=level][data-v="0"]'); await C.waitForFunction(() => cook.S.v.settings.level === 0); await shot(H, 'lobby-land'); await shot(C, 'lobby-port');
await C.tap('[data-do=swap]'); await H.waitForFunction(() => cook.S.v.holder !== cook.S.v.seat); await C.tap('[data-do=swap]'); await H.waitForFunction(() => cook.S.v.holder === cook.S.v.seat); ok('swap roles');
await H.tap('[data-do=start]'); await screen(H, 'card');
const id = await S(H, 'S.v.dish'); assert(dishesFor('world').some((d) => d.id === id)); ok(`random foreign dish: ${id}`);
assert.equal(await S(C, 'S.v.recipe ?? null'), null); ok('the cook is never sent the recipe');
const { task, answer } = await S(H, 'S.v.recipe'); await H.tap('[data-do=ready]'); await screen(C, 'cook');
await C.close(); await H.waitForSelector('#cover:not([hidden])', { timeout: 30000 }); const left = await S(H, 'S.v.left'); await shot(H, 'partner-gone');
await H.waitForTimeout(1500); C = await page(cC); await C.goto(link); await screen(C, 'cook'); await H.waitForSelector('#cover', { state: 'hidden' });
assert(Math.abs(await S(H, 'S.v.left') - left) < 1500); ok('partner drops out, clock waits, partner comes back');
let wrong = 0; const used = new Set();
for (const a of perfect(task, answer)) {
  if (a.k === 'heat') { a.v = (a.v + 1) % 3; wrong++; } if (a.k === 'spoon') { if (used.has(a.id)) { wrong++; continue; } used.add(a.id); } // one spoon of each at least: some steps do not go on without
  await C.evaluate((x) => cook.act(x), a); await C.waitForTimeout(40);
}
await screen(C, 'result'); await screen(H, 'result'); await C.waitForTimeout(1500); await shot(C, 'mistakes-port'); await shot(H, 'mistakes-land');
const r = await S(C, 'S.v.result'); { const bad = r.lines.filter((l) => l.g < 1).length; assert(wrong > 0 && bad > 0 && r.total <= 96 - 3 * bad, `total ${r.total}, ${wrong} mistakes, ${bad} lines marked`); } ok(`mistakes cost points: ${r.total}, ${r.lines.filter((l) => l.g < 1).length} lines marked`);
await C.tap('[data-do=lobby]'); await screen(H, 'lobby'); await H.tap('[data-do=start]'); await Promise.any([waits(C), waits(H)]); // whoever cooks this time
await H.tap('#leave'); await H.waitForSelector('#ask[open]'); await shot(H, 'leave'); await H.tap('[data-do=ask-no]'); await H.tap('#leave'); await H.tap('[data-do=ask-yes]'); await screen(C, 'lobby'); ok('stop a dish midway');
await H.tap('#leave'); await H.tap('[data-do=ask-yes]'); await screen(H, 'home'); await C.waitForFunction(() => cook.S.v.players.some((p) => !p?.online), null, { timeout: 30000 }); ok('leave the room');
console.log(errors.length ? errors.join('\n') : 'no errors'); await browser.close(); process.exit(errors.length ? 1 : 0);
