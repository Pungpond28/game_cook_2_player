// Reads what is typed in the command box. Plain rules, no AI and nothing sent anywhere. It only says what to do; helper.js does it.
// read(text, about) -> { acts: [...] } or { error }. about: { names: [{ name, keys, tags }], tagsOf(key), selected, dishes: [[id, ...names]], presets }.
const WRONG = [[/เเ/g, 'แ'], [/ํา/g, 'ำ'], [/บ[รล]็?อ?[กค]โ[กค]โ?[ลร]ี[่้]?/g, 'บรอกโคลี'], [/เห้ด/g, 'เห็ด'], [/แค(ร)?อ[ทดต]/g, 'แครอท'], [/กะเทียม/g, 'กระเทียม'], [/โรสแม(รี่|รี|รรี่)/g, 'โรสแมรี่'], [/ซ่อม|ซ้อม/g, 'ส้อม'], [/สเ?ต[็๊]?ก|เสต็ก|เสต๊ก/g, 'สเต๊ก'], [/มะเขื่อเทศ|มะเขือเทส/g, 'มะเขือเทศ'], [/(อันที่|ลูกที่|ชิ้นที่|ดอกที่|ตัวที่|กลีบที่)\s*(?=\d)/g, ' '], [/เปอร์เซ็?นต์?/g, '%'], [/องศา/g, '°'], [/หมุน\s*จาน|เอียง\s*จาน/g, 'หมุนกล้อง'], [/เลื่อน\s*จาน/g, 'เลื่อนภาพ'], [/ทั้งจาน|ทั้งรูป|ทั้งหมด/g, 'ทั้งภาพ'], [/(กลาง|บน|ใน|ขอบ)จาน/g, '$1']];
export const tidyText = (t) => WRONG.reduce((s, [a, b]) => s.replace(a, b), String(t).toLowerCase().replace(/[๐-๙]/g, (c) => c.charCodeAt(0) - 0xe50).replace(/\s+/g, ' ').trim()).trim();
const COLOURS = { แดง: '#c0281c', เลือดหมู: '#6b1a1a', ส้ม: '#e2701c', เหลือง: '#e8b820', ทอง: '#c99a3a', เขียว: '#3f8a34', ฟ้า: '#5aa9dc', น้ำเงิน: '#22418f', ม่วง: '#6d3f96', ชมพู: '#e2869f', น้ำตาล: '#6e4526', ครีม: '#eeddbb', ขาว: '#f4f1ea', เทา: '#80807e', ดำ: '#1c1a19' };
const shift = (hex, by) => '#' + [1, 3, 5].map((i) => { const v = parseInt(hex.slice(i, i + 2), 16); return Math.round(by < 0 ? v * (1 + by) : v + (255 - v) * by).toString(16).padStart(2, '0'); }).join('');
// word, field, way, and whether "ลง" turns it round (มืดลง is darker, สว่างลง is darker too)
const TONES = [['สว่าง', 'light', 1, true], ['มืด', 'light', -1], ['เข้ม', 'light', -1, true], ['อ่อน', 'light', 1], ['จาง', 'light', 1], ['สด', 'sat', 1, true], ['ซีด', 'sat', -1], ['ตุ่น', 'sat', -1], ['คม', 'contrast', 1, true], ['ชัด', 'contrast', 1, true], ['นุ่ม', 'contrast', -1], ['เงา', 'gloss', 1, true], ['วาว', 'gloss', 1, true], ['ด้าน(?!ซ้าย|ขวา|หลัง|หน้า|บน|ล่าง)', 'gloss', -1]];
const STEP = { light: 0.15, sat: 0.15, contrast: 0.12, gloss: 0.25 };
export const EXAMPLES = ['โต๊ะเข้มขึ้น', 'เลื่อนแครอทไปซ้าย', 'หมุนมีด 20 องศา', 'ฉากหลังมืดลง', 'โทนร้านหรู', 'ตรวจจาน'];
const no = (error) => ({ error }), first = 0xe000;

export function read(text, about) {
  const raw = String(text).trim(), t = tidyText(raw); if (!t) return no('พิมพ์สิ่งที่อยากให้ทำ เช่น “' + EXAMPLES[0] + '”');
  const all = (re) => new RegExp(`^(ช่วย)?(${re})(ให้)?(หน่อย|ที|ด้วย|เลย)?(ครับ|ค่ะ|คะ|นะ)*$`).test(t.replace(/ /g, ''));
  if (/อย่า|ห้าม|ไม่ต้อง/.test(t)) return no('บอกเป็นสิ่งที่อยากให้ทำแทน เช่น “' + EXAMPLES[1] + '”');
  for (const [re, act] of [['ย้อน(กลับ)?|undo|เลิกทำ', 'undo'], ['ทำซ้ำ|redo', 'redo'], ['บันทึก(งาน|ลงเกม)?|เซฟ|save', 'save'], ['(ตรวจ|เช็ค|เช็ก)(ดู)?(จาน|ของ)?', 'check'], ['(จัด)?(วาง|ซ่อม|แก้)(ของ)?(ให้|ลง)*(พอดี|ให้เรียบร้อย)(จาน)?|วางลง(ให้)?พอดี', 'settle'], ['เทียบ(ภาพ)?(ก่อน.?หลัง)?|เปรียบเทียบ', 'compare'], ['อีก(ที|ครั้ง|นิด|หน่อย)*|ซ้ำ', 'again']]) if (all(re)) return { acts: [{ do: act }] };
  const kept = /^(?:ช่วย)?เก็บ(?:แบบ)?(?:นี้)?(?:ไว้)?(?:\s*(?:ชื่อ|เป็น|ว่า)\s*)?\s*(.*)$/.exec(raw); if (kept && !/^(แสง|สี)/.test(kept[1])) return { acts: [{ do: 'keep', name: kept[1].slice(0, 60) }] };
  const flat = t.replace(/ /g, ''), dish = about.dishes.flatMap(([id, ...l]) => l.map((n) => [id, tidyText(n).replace(/ /g, '')])).sort((a, b) => b[1].length - a[1].length).find(([, n]) => flat.includes(n));
  if (dish && /แสง|สี|โทน/.test(t) && /จาก|ของ|แบบ|เหมือน|คัดลอก|ก๊อป/.test(t)) return { acts: [{ do: 'copy', dish: dish[0] }] };
  const tone = /^(?:ช่วย|ขอ|เอา|ใช้|เปลี่ยนเป็น|ทำ|ให้|เป็น)*(โทน|ชุดสี|ธีม|สไตล์)(?:สี|แบบ|แนว|เป็น)*(.+?)(?:หน่อย|เลย|ครับ|ค่ะ|นะ)*$/.exec(flat), like = (tone?.[2] ?? flat).replace(/^โทน/, '');
  const look = about.presets.find((p) => [p.name, ...p.words].some((n) => n.replace(/ /g, '').replace(/^โทน/, '') === like) && (tone || p.name === flat)); if (look) return { acts: [{ do: 'preset', id: look.id }] };
  if (tone) return no(`มีโทน: ${about.presets.map((p) => p.name).join(', ')}`);

  // names out first, so that a word inside a name is never read as a command
  let s = t; const got = [], colours = [], mark = (x) => { got.push(x); return String.fromCharCode(first + got.length - 1); };
  s = s.replace(new RegExp(`สี\\s*(${Object.keys(COLOURS).sort((a, b) => b.length - a.length).join('|')})\\s*(เข้ม|อ่อน)?`, 'g'), (m, c, how) => { colours.push([c + (how ?? ''), how ? shift(COLOURS[c], how === 'เข้ม' ? -0.4 : 0.45) : COLOURS[c]]); return ' \uf000 '; });
  const names = about.names.map((n) => ({ ...n, word: tidyText(n.name) })).filter((n) => n.word.length > 1).sort((a, b) => b.word.length - a.word.length || b.keys.length - a.keys.length); let wrong = null;
  for (const n of names) for (let i = 0; (i = s.indexOf(n.word, i)) >= 0;) {
    const after = s.slice(i + n.word.length); if (/[เแโใไ]$/.test(s.slice(0, i)) || /^[ะาำิ-ฺ็-๎]/.test(after)) { i++; continue; } // only part of a longer word
    let { keys } = n, used = 0; const no1 = n.keys.length > 1 && /^\s*(\d{1,2})(?![\d.]|\s*(°|%|ซม|เท่า))/.exec(after); if (no1) { const k = keys[Number(no1[1]) - 1]; if (!k) wrong ??= `${n.name}มีแค่ 1–${keys.length}`; keys = k ? [k] : []; used = no1[0].length; }
    s = s.slice(0, i) + mark({ ...n, keys }) + after.slice(used);
  }
  if (wrong) return no(wrong);
  s = s.replace(/(อัน|ชิ้น|ตัว|ลูก)นี้/g, () => mark({ name: 'ชิ้นที่เลือก', keys: about.selected && !about.selected.includes(':') && about.selected !== 'table' ? [about.selected] : [], tags: about.selected && (about.selected.includes(':') || about.selected === 'table') ? [about.selected] : [], self: true }));
  for (let was; was !== s;) { was = s; s = s.replace(/([\ue000-\uefff])\s*(และ|กับ|,)\s*(?=[\ue000-\uefff])/g, '$1 '); }
  if (/(บน|ใต้|ข้าง|ใกล้|หน้า|หลัง|ถัดจาก|ระหว่าง|แทน|ชิด|ติด)(\s*ๆ)?(กับ)?\s*[\ue000-\uefff]/.test(s)) return no('ยังวางเทียบกับของอีกชิ้นไม่ได้ บอกเป็นทิศแทน เช่น “เลื่อนแครอทไปซ้าย”');

  const acts = []; let carried = null, colour = 0;
  for (const part of s.split(/แล้วก็|แล้ว|และ|,|\n/).map((x) => x.trim()).filter(Boolean)) {
    const found = [...part].filter((c) => c >= '\ue000' && c <= '\uefff').map((c) => got[c.charCodeAt(0) - first]), r = clause(part.replace(/[\ue000-\uefff]/g, ' ').replace(/\s+/g, ' ').trim(), found.length ? found : carried, found.length > 0, about, () => colours[colour++]);
    if (r.error) return r; if (r.acts) acts.push(...r.acts); if (found.length) carried = found;
  }
  return acts.length ? { acts } : no('ยังไม่เข้าใจ ลองแบบนี้: ' + EXAMPLES.map((x) => `“${x}”`).join(' '));
}

function clause(t, targets, said, about, nextColour) {
  const has = (re) => re.test(t), much = has(/นิด|เล็กน้อย/) ? 0.5 : has(/(มาก|เยอะ)(?!ขึ้น|ลง|ไป|เกิน)|สุด/) ? 2 : 1, n = /(-?\d+(?:\.\d+)?)\s*(°|%|เท่า|ซม)?/.exec(t), num = n && Number(n[1]), unit = n?.[2], exact = n && /(เป็น|เหลือ|ที่)\s*-?\d/.test(t), less = has(/ลด|น้อยลง|น้อยกว่า/), game = has(/ทั้งเกม|ทุกเมนู/);
  const back = has(/ฉาก|พื้นหลัง|ข้างหลังร้าน/), lamp = has(/ดวงไฟ|หลอดไฟ|โคมไฟ/), shadow = has(/เงา\s*(ดำ)?\s*(เข้ม|จาง|อ่อน|มืด|ชัด)|(ลด|เพิ่ม)(ความเข้ม)?(ของ)?เงา(?!วาว)/) && !said, cam = has(/กล้อง|ซูม|มุม(สูง|ต่ำ)|มองจาก/) || (has(/เลื่อน|หมุน/) && has(/ภาพ/)), light = !back && !lamp && !said && has(/แสง|ภาพ/);
  const world = back || lamp || shadow || cam || light, aim = world ? null : targets ?? (about.selected ? [/^(item:|tool:|table$)/.test(about.selected) ? { name: 'ชิ้นที่เลือก', keys: [], tags: [about.selected] } : { name: 'ชิ้นที่เลือก', keys: [about.selected], tags: [] }] : null);
  const keys = [...new Set((aim ?? []).flatMap((x) => x.keys))], names = (aim ?? []).map((x) => x.name).join(', '), missing = (aim ?? []).find((x) => !x.keys.length && !x.tags.length);
  if (missing) return no(missing.self ? 'ยังไม่ได้เลือกชิ้น คลิกของในภาพก่อน' : `ในภาพนี้ไม่มี${missing.name}`);
  const pieces = (act) => (keys.length ? { acts: [{ ...act, keys }] } : no(aim ? `${names}ขยับแยกไม่ได้ ปรับได้แค่สี` : 'บอกชื่อของด้วย เช่น “' + EXAMPLES[1] + '”'));
  const tagged = () => { const own = (aim ?? []).flatMap((x) => (x.keys.length ? x.keys.map((k) => 'piece:' + k) : x.tags.filter((g) => g === 'table'))), wide = (aim ?? []).flatMap((x) => [...x.tags, ...x.keys.flatMap((k) => about.tagsOf(k))]).filter((g) => g !== 'table'); return [...new Set(game ? [...wide, ...own.filter((g) => g === 'table')] : own)]; };
  const paint = (act) => { const tags = tagged(); return tags.length ? { acts: [{ ...act, tags }] } : no(`สีของ${names}ใช้ร่วมกันทุกเมนู ถ้าจะเปลี่ยนให้เติมคำว่า “ทั้งเกม”`); };
  const amount = (step, way) => (n && exact ? { to: unit === '%' ? num / 100 : num } : { by: way * (n ? (unit === '%' ? num / 100 : num) : step * much) });

  if (has(/\uf000/)) { const [label, pick] = nextColour(); if (lamp) return { acts: [{ do: 'back', field: 'lamp', to: pick, label }] }; if (back) return { acts: [{ do: 'back', field: 'sky', to: pick, label }] }; if (light) return { acts: [{ do: 'light', field: 'tint', to: pick, label }] }; return aim ? paint({ do: 'tone', field: 'pick', to: pick, label }) : no('บอกด้วยว่าให้อะไรเป็นสีนี้ เช่น “โต๊ะสีน้ำตาลเข้ม”'); }
  if (has(/คืน|เหมือนเดิม|กลับ(ไป)?(ที่|เป็น)?(แบบ)?เดิม|รีเซ็ต|(ที่|แสง|ฉาก|มุม|สี)เดิม/)) { if (back || lamp) return { acts: [{ do: 'plain', what: 'back' }] }; if (cam) return { acts: [{ do: 'plain', what: 'cam' }] }; if (light || shadow) return { acts: [{ do: 'plain', what: 'light' }] }; if (!aim) return no('บอกด้วยว่าคืนอะไร เช่น “คืนแสงเดิม” หรือ “คืนแครอทที่เดิม”'); return has(/สี/) || !keys.length ? paint({ do: 'tone', field: 'all' }) : pieces({ do: 'reset' }); }
  if (cam) {
    const go = (field, by) => ({ acts: [{ do: 'cam', field, by }] }), turn = (way) => go('turn', way * (n ? num : 15 * much));
    if (has(/ซูม|เข้าใกล้|ถอย/)) return { acts: [{ do: 'cam', field: 'zoom', times: n && unit === 'เท่า' ? num : 1 + (n && unit === '%' ? num / 100 : 0.15 * much) * (has(/ออก|ถอย|ไกล|เล็ก/) ? -1 : 1) }] };
    if (has(/หมุน/)) return turn(has(/ซ้าย|ทวน/) ? 1 : -1);
    if (has(/มุมสูง|จาก(ข้าง|ด้าน)?บน|ก้ม/)) return go('pitch', n ? num : 8 * much); if (has(/มุมต่ำ|เงย|จาก(ข้าง|ด้าน)/)) return go('pitch', -(n ? num : 8 * much));
    const w = has(/กล้อง/) ? -1 : 1, d = 0.05 * much; if (has(/ซ้าย/)) return go('panX', -d * w); if (has(/ขวา/)) return go('panX', d * w); if (has(/ขึ้น|บน/)) return go('panY', -d * w); if (has(/ลง|ล่าง/)) return go('panY', d * w);
    return no('กล้องสั่งได้: ซูมเข้า/ออก หมุนจาน มุมสูง/ต่ำ เลื่อนภาพซ้าย/ขวา/ขึ้น/ลง');
  }
  if (has(/ลบ|ทิ้ง/)) return pieces({ do: 'remove' }); if (has(/ซ่อน|เอา.*ออก/)) return pieces({ do: 'off', off: true }); if (has(/แสดง|โชว์|เอา.*กลับ/)) return pieces({ do: 'off', off: false });
  if (!world || light) {
    if (light && has(/ซ้าย|ขวา/)) return { acts: [{ do: 'light', field: 'side', by: (has(/ซ้าย/) ? -1 : 1) * (n ? num : 30 * much) }] };
    if (light && has(/สูง|ต่ำ/)) return { acts: [{ do: 'light', field: 'high', by: (has(/สูง/) ? 1 : -1) * 0.2 * much }] };
    if (light && has(/อุ่น|เย็น/)) return { acts: [{ do: 'light', field: 'tint', to: has(/อุ่น/) ? '#ffc98a' : '#d2e2ff', label: has(/อุ่น/) ? 'อุ่น' : 'เย็น' }] };
    if (light && has(/แรง|เบา/)) return { acts: [{ do: 'light', field: 'sun', ...amount(0.2, (has(/แรง/) ? 1 : -1) * (less ? -1 : 1)) }] };
  }
  if (!world) {
    if (has(/หมุน/)) return pieces({ do: 'change', field: 'turn', ...(exact ? { to: num } : { by: (has(/ซ้าย|ทวน/) ? 1 : -1) * (n ? num : 15 * much) }) });
    if (has(/ตะแคง|เอียง/)) return pieces({ do: 'change', field: 'roll', ...(exact ? { to: num } : { by: (has(/ซ้าย/) ? 1 : -1) * (n ? num : 15 * much) }) });
    if (has(/ก้ม|เงย/)) return pieces({ do: 'change', field: 'tip', ...(exact ? { to: num } : { by: (has(/เงย/) ? 1 : -1) * (n ? num : 15 * much) }) });
  }
  const size = has(/ใหญ่|ขยาย|โต(?!๊ะ)|(เพิ่ม)ขนาด/) ? 1 : has(/เล็ก(?!น้อย)|ย่อ|ลดขนาด/) ? -1 : 0, over = has(/(เกิน)?ไป(\s*(หน่อย|นิด|แล้ว|มาก))?$/) && !has(/เลื่อน|ขยับ|ย้าย|ดัน/);
  if (size) { const way = size * (over ? -1 : 1) * (less && !has(/ลดขนาด/) ? -1 : 1); if (lamp) return { acts: [{ do: 'back', field: 'big', by: way * 0.25 * much }] }; if (back) return { acts: [{ do: 'back', field: 'zoom', by: way * 0.2 * much }] }; if (!world) return pieces({ do: 'change', field: 'size', ...(unit === 'เท่า' ? { times: way > 0 ? num : num > 1 ? 1 / num : num } : { times: way > 0 ? 1 + (unit === '%' ? num / 100 : 0.15 * much) : Math.max(0.2, unit === '%' ? 1 - num / 100 : 1 / (1 + 0.15 * much)) }) }); }
  if (lamp && has(/เยอะ|เพิ่ม|มากขึ้น|หลาย|น้อย|ลด/) && !has(/สว่าง|มืด|แสง/)) return { acts: [{ do: 'back', field: 'many', by: (has(/น้อย|ลด/) ? -1 : 1) * 0.3 }] };
  for (const [word, field, way, down] of TONES) {
    if (shadow && field === 'gloss') continue; const m = new RegExp(word + '(?![ะาำิ-ฺ็-๎])').exec(t); /* not the สด of สวัสดี */ if (!m) continue; const w = way * (less || (down && /^\s*(มาก)?\s*ลง/.test(t.slice(m.index + m[0].length))) ? -1 : 1) * (over ? -1 : 1);
    if (shadow) return { acts: [{ do: 'light', field: 'shade', by: (word === 'ชัด' ? w : -w) * 0.2 * much }] };
    if (back || lamp) return field === 'light' ? { acts: [{ do: 'back', field: lamp ? 'glow' : 'dark', ...amount(lamp ? 0.25 : 0.3, w) }] } : no('ฉากหลังปรับได้: สว่าง มืด สี ดวงไฟ');
    if (!aim) return field === 'gloss' ? no('บอกด้วยว่าให้อะไรเงาหรือด้าน เช่น “โต๊ะเงาขึ้น”') : { acts: [{ do: 'light', field: field === 'light' ? 'expo' : field, ...amount(STEP[field] * 0.8, w) }] };
    return paint({ do: 'tone', field, ...amount(STEP[field], w) });
  }
  if (shadow) return { acts: [{ do: 'light', field: 'shade', by: (less ? -1 : 1) * 0.2 * much }] };
  if (!world) {
    if (has(/กลาง/)) return pieces({ do: 'centre' });
    const far = n ? (unit === '%' ? num / 100 : unit === 'ซม' ? num * 0.15 : num) : 0.2 * much, right = has(/ซ้าย/) ? -1 : has(/ขวา/) ? 1 : 0, near = has(/ใกล้|หน้า|ล่าง/) ? 1 : has(/ไกล|หลัง|ลึก|บน/) ? -1 : has(/เลื่อน|ขยับ|ย้าย|ดัน|ดึง/) ? (has(/ขึ้น/) ? -1 : has(/ลง/) ? 1 : 0) : 0;
    if (right || near) return pieces({ do: 'nudge', right: right * far, near: near * far });
    if (has(/เลื่อน|ขยับ|ย้าย/)) return no('บอกทิศด้วย: ซ้าย ขวา ใกล้ ไกล หรือ ตรงกลาง');
  }
  return {};
}
