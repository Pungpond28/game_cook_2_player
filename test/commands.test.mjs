import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from '../tools/studio/commands.js';
import { PRESETS } from '../tools/studio/presets.js';
import { TONE, LIGHT, BACK, COLOURS } from '../tools/studio/ranges.js';
const N = (name, keys = [], tags = []) => ({ name, keys, tags }), about = (selected = null) => ({ selected, presets: PRESETS, dishes: [['steak', 'สเต๊ก'], ['khao_pad', 'ข้าวผัดไข่', 'ข้าวผัด']], tagsOf: (k) => (k === 'carrots' ? ['item:carrot'] : []),
  names: [N('แครอท', ['carrots'], ['item:carrot']), N('มีด', ['knife']), N('ส้อม', ['fork']), N('โต๊ะ', [], ['table']), N('มะเขือเทศ', ['cherry1', 'cherry2', 'cherry3']), N('บรอกโคลี', ['broccoli1', 'broccoli2']), N('เห็ด', ['mushroom1', 'mushroom2']), N('เนื้อที่หั่นแล้ว', ['slices']), N('เนื้อ', ['slices', 'meat']), N('โรสแมรี่', ['rosemary']), N('จาน', [], ['tool:slate']), N('กุ้ง'), N('น้ำ'), N('งา'), N('ซอส', ['sauce'])] });
const one = (t, sel) => { const r = read(t, about(sel)); assert.ok(r.acts, `${t}: ${r.error}`); assert.equal(r.acts.length, 1, t); return r.acts[0]; }, is = (t, want, sel) => { const a = one(t, sel); for (const [k, v] of Object.entries(want)) typeof v === 'number' ? assert.ok(Math.abs(a[k] - v) < 1e-6, `${t}: ${k} ${a[k]}`) : assert.deepEqual(a[k], v, `${t}: ${k}`); };
test('the three promised commands', () => { is('โต๊ะเข้มขึ้น', { do: 'tone', tags: ['table'], field: 'light', by: -0.15 }); is('เลื่อนแครอทไปซ้าย', { do: 'nudge', keys: ['carrots'], right: -0.2 }); is('หมุนมีด 20 องศา', { do: 'change', keys: ['knife'], field: 'turn', by: -20 }); });
test('names, numbers and typing mistakes', () => {
  is('เลื่อนมะเขือเทศ 2 ไปขวา', { keys: ['cherry2'], right: 0.2 }); is('เลื่อนมะเขือเทศลูกที่ ๓ ไปขวา', { keys: ['cherry3'] }); is('ขยับมะเขือเทศไปขวา', { keys: ['cherry1', 'cherry2', 'cherry3'] }); is('หมุนเห็ด 30 องศา', { keys: ['mushroom1', 'mushroom2'], by: -30 }); is('หมุนเห็ด 2 30 องศา', { keys: ['mushroom2'], by: -30 });
  for (const w of ['บล็อคโคลี่', 'บล็อกโครี่', 'บล็อคโครี่', 'บรอคโคลี่', 'บร็อคโคลี่', 'บล็อกโคลี่', 'บรอกโคลี']) is(`${w}สดขึ้น`, { field: 'sat', by: 0.15, tags: ['piece:broccoli1', 'piece:broccoli2'] }); is('ขยายเห้ด', { keys: ['mushroom1', 'mushroom2'], times: 1.15 }); is('เลื่อนแครอตไปซ้าย', { keys: ['carrots'] }); is('ซ่อนซ่อม', { do: 'off', keys: ['fork'], off: true });
  is('เนื้อที่หั่นแล้วใหญ่ขึ้น 10%', { keys: ['slices'], times: 1.1 }); is('เลื่อนมีดกับส้อมไปขวา', { keys: ['knife', 'fork'] }); assert.match(read('หมุนเห็ด 5', about()).error ?? '', /1–2/);
});
test('more and less', () => {
  is('โต๊ะสว่างขึ้น', { by: 0.15 }); is('โต๊ะสว่างลง', { by: -0.15 }); is('โต๊ะมืดลง', { by: -0.15 }); is('ลดความสว่างโต๊ะ', { by: -0.15 }); is('โต๊ะมืดไป', { by: 0.15 }); is('แครอทใหญ่ไปหน่อย', { times: 1 / 1.15 }); is('โต๊ะสว่างขึ้นนิดหน่อย', { by: 0.075 }); is('โต๊ะเงาขึ้น', { field: 'gloss', by: 0.25 }); is('โต๊ะด้านลง', { field: 'gloss', by: -0.25 }); is('แครอทสดน้อยลง', { field: 'sat', by: -0.15 }); is('ลดขนาดแครอท', { times: 1 / 1.15 }); is('โต๊ะสว่างเป็น 120%', { to: 1.2 });
});
test('colours: this dish unless the whole game is asked for', () => {
  is('โต๊ะเป็นสีน้ำตาลเข้ม', { do: 'tone', field: 'pick', tags: ['table'], label: 'น้ำตาลเข้ม' }); is('แครอทสีแดง', { tags: ['piece:carrots'], to: '#c0281c' }); is('แครอทสีแดงทั้งเกม', { tags: ['item:carrot'] }); assert.match(read('จานมืดลง', about()).error, /ทั้งเกม/); is('จานมืดลงทั้งเกม', { tags: ['tool:slate'] }); is('คืนสีแครอท', { do: 'tone', field: 'all', tags: ['piece:carrots'] }); is('คืนแครอทที่เดิม', { do: 'reset', keys: ['carrots'] });
});
test('light, background, camera', () => {
  is('สว่างขึ้น', { do: 'light', field: 'expo', by: 0.12 }); is('ภาพคมขึ้น', { do: 'light', field: 'contrast' }); is('ฉากหลังมืดลง', { do: 'back', field: 'dark', by: -0.3 }); is('ฉากหลังสีน้ำเงิน', { do: 'back', field: 'sky' }); is('ดวงไฟใหญ่ขึ้น', { do: 'back', field: 'big', by: 0.25 }); is('ดวงไฟน้อยลง', { field: 'many', by: -0.3 }); is('เงาเข้มขึ้น', { do: 'light', field: 'shade', by: 0.2 }); is('เงาจางลง', { do: 'light', field: 'shade', by: -0.2 }); is('แสงอุ่นขึ้น', { field: 'tint' }); is('คืนแสงเดิม', { do: 'plain', what: 'light' }); is('คืนฉากเดิม', { what: 'back' });
  is('ซูมเข้า', { do: 'cam', field: 'zoom', times: 1.15 }); is('ซูมออก', { times: 0.85 }); is('หมุนจาน 30 องศา', { do: 'cam', field: 'turn', by: -30 }); is('เลื่อนภาพไปซ้าย', { field: 'panX', by: -0.05 }); is('คืนมุมกล้องเดิม', { what: 'cam' });
});
test('buttons by name', () => {
  for (const [t, d] of [['ย้อน', 'undo'], ['ทำซ้ำ', 'redo'], ['บันทึก', 'save'], ['ตรวจจาน', 'check'], ['ตรวจจานให้หน่อย', 'check'], ['วางลงพอดี', 'settle'], ['เทียบ', 'compare'], ['อีกที', 'again']]) is(t, { do: d }); is('เก็บแบบนี้ ชื่อ แบบที่ 1', { do: 'keep', name: 'แบบที่ 1' }); is('เก็บแบบนี้', { do: 'keep', name: '' }); is('โทนร้านหรู', { do: 'preset', id: 'fine' }); is('โทนอบอุ่น', { id: 'warm' }); is('โทนเดิม', { id: 'plain' }); is('เอาแสงจากข้าวผัด', { do: 'copy', dish: 'khao_pad' }); is('คัดลอกแสงและสีจากสเต็ก', { do: 'copy', dish: 'steak' });
});
test('several in one line, the last name carries on', () => {
  const r = read('เลื่อนแครอทไปซ้ายแล้วหมุน 10 องศา และโต๊ะมืดลง', about()); assert.deepEqual(r.acts.map((a) => [a.do, a.keys ?? a.tags]), [['nudge', ['carrots']], ['change', ['carrots']], ['tone', ['table']]]); is('หมุนอันนี้ไปซ้าย', { keys: ['fork'], by: 15 }, 'fork'); is('ใหญ่ขึ้น', { keys: ['fork'] }, 'fork');
});
test('says so when it cannot', () => { for (const [t, re] of [['เลื่อนกุ้งไปซ้าย', /ไม่มีกุ้ง/], ['สวัสดี', /ยังไม่เข้าใจ/], ['เลื่อนโต๊ะไปซ้าย', /ปรับได้แค่สี/], ['อย่าเลื่อนแครอท', /อยากให้ทำ/], ['เลื่อนไปซ้าย', /บอกชื่อ/], ['หมุนอันนี้', /เลือก/], ['วางโรสแมรี่บนเนื้อ', /บอกเป็นทิศ/], ['เลื่อนแครอท', /ทิศ/], ['โทนอวกาศ', /มีโทน/], ['', /พิมพ์/]]) assert.match(read(t, about()).error ?? 'none', re, t); });
test('every ready-made look stays inside what can be set', () => { for (const p of PRESETS) for (const [part, defs, col] of [['light', LIGHT, COLOURS.light], ['back', BACK, COLOURS.back], ['table', TONE, { pick: 1 }]]) for (const [k, v] of Object.entries(p.wear[part] ?? {})) if (typeof v === 'string') { assert.ok(col[k], p.id + k); assert.match(v, /^#[0-9a-f]{6}$/); } else assert.ok(defs[k] && v >= defs[k][1] && v <= defs[k][2], `${p.id} ${part}.${k}`); });
