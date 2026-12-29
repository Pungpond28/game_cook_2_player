// The studio's helpers in a real browser: plate check, ready-made looks, copying, versions, typed commands, saving. node test/studio.mjs <1|2|3>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { open, S, p, errors, end } from './studiopage.mjs';
const part = process.argv[2] ?? '1', SHOTS = process.env.SHOTS;
const text = (id) => p.locator('#' + id).textContent(), idle = () => p.waitForFunction(() => !document.body.classList.contains('wait'), null, { timeout: 60000 });
const state = () => S((S) => JSON.stringify(S.state())), shot = async (n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/${n}.jpg`, type: 'jpeg', quality: 70 }); } };
const say = async (t) => { await p.fill('#order', t); await p.press('#order', 'Enter'); await p.waitForTimeout(250); await idle(); const a = await text('answer'); console.log(`  ${t} → ${a}`); return a; };
let bad = 0; const ok = (what, x) => { console.log((x ? 'ok   ' : 'FAIL ') + what); if (!x) bad++; };
try {
  if (part === '1') for (const [dish, key, change] of [['khao_pad', 'garnish_coriander', { x: 1.8, z: 0.5 }], ['steak', 'cherry2', { x: 2.3, z: 0.6 }]].filter((x) => !process.argv[3] || x[0] === process.argv[3])) {
    await open(dish); await p.click('#inspect'); ok(dish + ' starts clean: ' + await text('answer'), (await p.locator('#faults button').count()) === 0);
    await S((S, [k, o]) => S.set(k, o), [key, change]); await p.click('#inspect'); const n = await p.locator('#faults button').count(); console.log('  ', await text('faults')); ok(dish + ' finds the fault', n > 0); await shot(dish + '-fault');
    await p.click('#settle'); await p.waitForTimeout(200); await idle(); console.log('  ', await text('answer')); ok(dish + ' set down', (await p.locator('#faults button').count()) === 0); await shot(dish + '-set');
    await p.click('#undo'); ok(dish + ' undo clears the old result', (await p.locator('#faults button').count()) === 0);
  }
  if (part === '2') {
    await open('steak'); const first = await state();
    ok('table darker', /→/.test(await say('โต๊ะเข้มขึ้น'))); ok('carrots left', /ซ้าย/.test(await say('เลื่อนแครอทไปซ้าย'))); ok('knife turned', /→/.test(await say('หมุนมีด 20 องศา')));
    for (let i = 0; i < 3; i++) await say('ย้อน'); ok('three commands are three undo steps', (await state()) === first);
    await say('หมุนกล้อง 90 องศา'); const at = () => S((S) => { const { x, z } = S.places().carrots.at; return [x, z]; }); const a = await at(); await say('เลื่อนแครอทไปขวา'); const b = await at(); ok(`right is right with the plate turned (${a} → ${b})`, Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]));
    const mid = await state(); ok('nonsense changes nothing', (await say('สวัสดีจ้า')).length > 0 && (await state()) === mid);
    await p.click('[data-panel=p-set]'); await p.click('#presets button:nth-child(2)'); const fine = await state(); await p.click('#presets button:nth-child(3)'); ok('a second look replaces the first', (await state()) !== fine); await p.click('#undo'); ok('undo returns to the first look', (await state()) === fine);
  }
  if (part === '3') {
    await open('khao_pad'); await p.click('[data-panel=p-set]'); await p.click('#presets button:nth-child(3)'); const warm = await state();
    await p.click('#versions'); await p.fill('#keptname', 'อุ่น'); await p.click('#keepform button'); await p.waitForSelector('.ver', { timeout: 30000 }); await idle(); ok('kept', (await text('keptlist')).includes('อุ่น')); await p.click('#keptclose');
    await p.click('#presets button:nth-child(5)'); await p.click('#versions'); await p.waitForSelector('.ver'); await p.click('.ver button:nth-child(1)'); await p.waitForSelector('#cmp:not([hidden])', { timeout: 30000 }); await idle();
    ok('two different pictures', await p.evaluate(() => { const g = (i) => document.getElementById(i).src; return g('was').length > 5000 && g('is').length > 5000 && g('was') !== g('is'); })); await shot('compare');
    await p.click('.ver button.go'); ok('went back', (await state()) === warm); await p.click('#save'); await p.waitForFunction(() => document.getElementById('save').disabled, null, { timeout: 30000 });
    await open('khao_pad'); ok('saved look survives a reload', (await state()) === warm); await p.click('#versions'); await p.waitForSelector('.ver'); ok('kept version survives a reload', true); await p.click('#keptclose');
    await open('steak'); const plain = await state(); await p.click('[data-panel=p-set]'); await p.click('#copyfrom button:not([disabled])'); ok('copied: ' + await text('answer'), JSON.stringify(JSON.parse(await state()).look?.light) === JSON.stringify(JSON.parse(warm).look?.light)); ok('layout untouched', JSON.stringify(JSON.parse(await state()).layout) === JSON.stringify(JSON.parse(plain).layout)); await shot('copied');
  }
} catch (e) { console.error(e); bad++; await shot('error').catch(() => {}); }
if (errors.length) { console.log('page errors', errors.slice(0, 5)); bad++; }
await end(bad ? [`${bad} failed`] : []);
