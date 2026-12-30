// Real fingers in the owner's pot picture: every heat button, every ingredient and bottle, the stirring, and a picture that comes late.
// Usage: [LATE=3000] node test/pottap.mjs <out dir> <tomyum|mango_rice> [WxH]
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { newRoom, join, handle, tick, view } from '../public/js/room.js';
import { perfect, force } from './perfect.mjs';
const [out, id = 'tomyum', size = '390x844'] = process.argv.slice(2), [width, height] = size.split('x').map(Number), late = +(process.env.LATE ?? 0), bad = []; mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', (e) => bad.push(e.stack.slice(0, 300)));
if (late) await p.route('**/scene/pot*', async (r) => { await new Promise((k) => setTimeout(k, late)); await r.continue(); });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const r = newRoom('1234', 0); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0); handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: id, level: 1 }, 0); handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000);
const holder = view(r, 0, 4000).holder, v = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); force(r); let seq = 0; const steps = v.recipe.task.steps, want = id === 'mango_rice' ? 1 : steps.findIndex((s) => s.vessel === 'pot');
for (const a of perfect(v.recipe.task, v.recipe.answer)) { if (r.round.work.at === want) break; handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000); }
await p.evaluate((x) => { cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: x }); }, view(r, ck, 60000)); await p.waitForTimeout(late ? 700 : 1500);
const st = () => p.evaluate(() => JSON.stringify(cook.S.work.st[cook.S.work.at])), photo = () => p.evaluate(() => !!cook.kitchen.inPot);
const buttons = () => p.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.checkVisibility() && !b.disabled && !b.closest('dialog')).map((b) => { const q = b.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2; return { d: { ...b.dataset }, x, y, hit: b.contains(document.elementFromPoint(x, y)) }; }));
const tap = async (b) => { const was = await st(); await p.touchscreen.tap(b.x, b.y); await p.waitForTimeout(b.d.id ? 1300 : 450); const now = await st(); return { was: JSON.parse(was), now: JSON.parse(now), same: was === now }; };
if (late) console.log('picture there at the start:', await photo());
const skip = ['peek', 'menu', 'back', 'leave', 'done', 'finish', 'next', 'reset', 'redo', 'restart', 'work', 'time'];
if (!(await buttons()).some((b) => b.d.id)) bad.push('no ingredients to tap');
const all = (await buttons()).filter((b) => b.d.id || (b.d.do && !skip.includes(b.d.do))); console.log(size, id, all.map((b) => Object.values(b.d).join(':')).join(' '));
for (const b of all) { const t = await tap(b), key = Object.entries(b.d).filter(([k]) => k === 'id' || k === 'v').map(([, x]) => x)[0], text = JSON.stringify(t.now); const diff = Object.keys(t.now).filter((k) => JSON.stringify(t.now[k]) !== JSON.stringify(t.was[k])).map((k) => `${k}=${JSON.stringify(t.now[k])}`).join(' ');
  console.log(b.hit && !t.same ? 'ok  ' : 'look', Object.values(b.d).join(':'), '->', diff.slice(0, 160)); if (!b.hit) bad.push(`covered: ${JSON.stringify(b.d)}`); if (!t.same && key !== undefined && !diff.includes(key)) bad.push(`${JSON.stringify(b.d)} changed ${diff}`); if (t.same) bad.push(`nothing happened: ${JSON.stringify(b.d)}`); }
if (id === 'mango_rice') { const c = await p.evaluate(() => cook.kitchen.middle()), n = async () => (JSON.parse(await st())).count, a0 = await n(), R = 55; await p.mouse.move(c.x + R, c.y); await p.mouse.down(); for (let i = 1; i <= 50; i++) { const a = i * Math.PI / 12; await p.mouse.move(c.x + R * Math.cos(a), c.y + R * Math.sin(a)); await p.waitForTimeout(20); } await p.mouse.up(); await p.waitForTimeout(300); const a1 = await n(); console.log('two turns in the pot', a0, '->', a1, 'middle', Math.round(c.x), Math.round(c.y)); if (a1 - a0 !== 2) bad.push('stirring by finger'); }
if (late) await p.waitForTimeout(late); await p.waitForTimeout(1800); if (!(await photo())) bad.push('no picture at the end');
await p.screenshot({ path: `${out}/${id}-${size}${late ? '-late' : ''}.jpg`, type: 'jpeg', quality: 75 });
console.log(bad.length ? 'FAILED\n' + bad.join('\n') : 'ok'); await browser.close(); process.exit(bad.length ? 1 : 0);
