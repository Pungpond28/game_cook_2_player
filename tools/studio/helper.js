// The studio's helpers: the command box, the plate check, ready-made looks, copying a look, and the versions kept of a dish.
// `c` is what studio.js lends: the getters S, dish, key, saved, version and its own functions. Every action is one undo step.
import { TONE, PICK, LIGHT, BACK, COLOURS } from './ranges.js';
import { PRESETS } from './presets.js';
import { read, tidyText, EXAMPLES } from './commands.js';

const DEG = Math.PI / 180, MOVED = { turn: 'หมุน', roll: 'ตะแคง', tip: 'ก้ม–เงย', size: 'ขนาด' }, TONES = { ...TONE, ...PICK };
const VEGETABLES = /^(broccoli|mushroom|cherry|spears|carrots)/, clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x)), r2 = (x) => Math.round(x * 100) / 100, round = (x) => Math.round(x * 1000) / 1000, wrap = (d) => ((d + 180) % 360 + 360) % 360 - 180;

export function helper(c) {
  const { $, el, name, every, keep, select } = c, answer = (t, bad) => { $('answer').textContent = t; $('answer').classList.toggle('bad', !!bad); };
  let faults = null, checked = '', last = null, shownFor = 0;

  /** Runs one slow job with everything else switched off, so that nothing changes the plate under it. */
  async function alone(text, job) {
    if (c.working || c.busy) return answer('รองานที่กำลังทำอยู่ให้เสร็จก่อน', true); const all = document.querySelectorAll('header,#left,#right,#stage,#kept'), was = document.activeElement; c.working = true; for (const e of all) e.inert = true; document.body.classList.add('wait'); answer(text); $('keptsay').textContent = text;
    try { await new Promise((ok) => setTimeout(ok, 40)); return await job(); } catch (e) { console.error(e); answer('ทำไม่สำเร็จ: ' + e.message, true); $('keptsay').textContent = 'ทำไม่สำเร็จ: ' + e.message; } finally { c.working = false; for (const e of all) e.inert = false; document.body.classList.remove('wait'); was?.focus?.({ preventScroll: true }); }
  }

  // ---- the plate check ----
  const plateNow = () => { const { view, ...l } = c.S.layout(); return JSON.stringify([c.dish, c.S.at, l]); };
  const fault = (f) => (f.kind === 'out' ? `${name(f.key)} ล้นขอบจาน` : f.kind === 'deep' ? `${name(f.key)} จมเข้าไปใน ${name(f.into)}` : `${name(f.key)} ${f.whole ? 'ลอยอยู่' : 'วางไม่เต็มก้น มีข้างหนึ่งลอย'}`);
  function list(l) { faults = l; checked = plateNow(); $('faults').replaceChildren(...l.map((f) => el('button', { textContent: '⚠ ' + fault(f), onclick: () => select(f.key) }))); $('settle').hidden = !l.length; }
  const clear = () => { faults = null; $('faults').replaceChildren(); $('settle').hidden = true; };
  function inspect() { if (c.S.at !== null) return answer('ตรวจได้เฉพาะจานเสร็จ กด “จานเสร็จ” ด้านบนก่อน', true); const l = c.S.inspect(); list(l); answer(l.length ? `เจอ ${l.length} จุด กดที่ชื่อเพื่อดูชิ้นนั้น` : '✓ จานเรียบร้อย ไม่มีของลอย จม หรือล้นจาน'); return l; }
  const settle = () => (c.S.at !== null ? inspect() : alone('กำลังจัดวาง…', async () => {
    if (!c.S.inspect().length) { inspect(); return; } const { moved, left } = await c.S.settle((n) => answer(`กำลังจัดวาง… ลองแล้ว ${n} แบบ`)); keep(); list(left);
    answer((moved.length ? `วางใหม่แล้ว: ${moved.map(name).join(', ')}` : 'ยังหาที่วางให้ไม่ได้') + (left.length ? ` · เหลือ ${left.length} จุดที่แก้เองไม่ได้ ลองย่อชิ้นนั้นหรือย้ายที่เอง` : ' · จานเรียบร้อยแล้ว'), left.length);
  }));
  $('inspect').onclick = () => c.S && inspect(); $('settle').onclick = settle;

  // ---- ready-made looks, copying a look ----
  const wear = (p) => { c.S.wear(p.wear); keep(); answer(`ใช้โทน “${p.name}” แล้ว`); };
  $('presets').append(...PRESETS.map((p) => { const { light = {}, back = {} } = p.wear, b = el('button', { onclick: () => c.S && wear(p) }, el('i'), p.name); b.firstChild.style.background = `linear-gradient(135deg, ${light.tint ?? COLOURS.light.tint[1]} 0 34%, ${back.lamp ?? COLOURS.back.lamp[1]} 34% 62%, ${back.sky ?? COLOURS.back.sky[1]} 62%)`; return b; }));
  function copyFrom(id) { const w = c.S.wornBy(id), from = c.S.DISHES.find((d) => d.id === id).name; if (id === c.dish) return answer('นี่คือเมนูที่เปิดอยู่ เลือกเมนูอื่น', true); if (!Object.keys(w).length) return answer(`${from}ยังไม่ได้ปรับแสงหรือสี จึงไม่มีอะไรให้คัดลอก`, true); c.S.wear(w); keep(); answer(`ใช้แสงและสีจาก${from}แล้ว`); }
  function sources() { const l = c.S.DISHES.filter((d) => d.id !== c.dish).map((d) => [d, Object.keys(c.S.wornBy(d.id)).length > 0]).filter(([d, set]) => set || c.S.READY.includes(d.id)); $('copyfrom').replaceChildren(...l.map(([d, set]) => el('button', { textContent: d.name + (set ? '' : ' (ยังไม่ได้ปรับ)'), disabled: !set, onclick: () => copyFrom(d.id) }))); }

  // ---- versions ----
  const state = () => c.S.state(), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const ready = () => { if (c.S.at !== null) return answer('กด “จานเสร็จ” ด้านบนก่อน แล้วค่อยเก็บหรือเทียบ', true), false; if (c.version && c.version < 3) return answer('โปรแกรมที่เปิดอยู่เป็นรุ่นเก่า ปิดแล้วเปิดใหม่จากไอคอนบนหน้าจอก่อน จึงจะเก็บแบบได้', true), false; return true; };
  async function shelf() {
    const id = c.dish, turn = ++shownFor, r = await fetch('api/versions?dish=' + encodeURIComponent(id)); if (!r.ok) throw Error('เปิดรายการไม่ได้'); const l = await r.json(); if (turn !== shownFor) return;
    $('keptlist').replaceChildren(...l.map((v) => {
      const other = !same(v.all, state().all), box = el('input', { type: 'checkbox' }), as = () => ({ layout: v.layout, look: v.look, all: box.checked ? v.all : state().all });
      return el('div', { className: 'ver' }, el('img', { src: v.picture, alt: '' }), el('b', { textContent: v.name }), el('small', { textContent: new Date(v.when).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }) }), ...(other ? [el('label', { className: 'check' }, box, 'รวมสีที่ใช้ทุกเมนูด้วย')] : []),
        el('div', { className: 'acts' }, el('button', { textContent: 'เทียบกับตอนนี้', onclick: () => compare(as(), v.name) }), el('button', { textContent: 'ย้อนไปแบบนี้', className: 'go', onclick() { c.S.setState(as()); select(null); keep(); $('kept').close(); answer(`ย้อนไปแบบ “${v.name}” แล้ว กด ↶ ย้อน ถ้าเปลี่ยนใจ หรือกดบันทึกเพื่อใช้ในเกม`); } }), el('button', { textContent: 'ลบ', async onclick() { if (!confirm(`ลบแบบ “${v.name}”? ลบแล้วเอากลับไม่ได้`)) return; try { await c.post('forget', { dish: id, id: v.id }); await shelf(); } catch (e) { $('keptsay').textContent = e.message; } } })));
    })); $('none').hidden = l.length > 0;
  }
  const uncompare = () => { $('cmp').hidden = true; for (const i of $('cmp').querySelectorAll('img')) i.removeAttribute('src'); };
  async function versions() { if (!ready()) return; uncompare(); $('keptsay').textContent = ''; $('keptname').value = ''; $('keptlist').replaceChildren(); if (!$('kept').open) $('kept').showModal(); try { await shelf(); } catch (e) { $('keptsay').textContent = e.message; } }
  const store = (label) => ready() && alone('กำลังเก็บแบบนี้…', async () => { const s = state(), picture = await c.S.pictureOf(s, 640), n = label.trim() || 'แบบเมื่อ ' + new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }); await c.post('keep', { dish: c.dish, name: n, ...s, picture }); answer(`เก็บแบบ “${n}” ไว้แล้ว`); $('keptsay').textContent = `เก็บ “${n}” แล้ว`; $('keptname').value = ''; if ($('kept').open) await shelf(); });
  const compare = (before, label) => alone('กำลังถ่ายภาพมาเทียบ…', async () => {
    const s = state(); if (same(before, s)) { answer('เหมือนกันทุกอย่าง ไม่มีอะไรให้เทียบ'); $('keptsay').textContent = 'เหมือนกับตอนนี้ทุกอย่าง'; return; }
    const a = await c.S.pictureOf(before, 1000), b = await c.S.pictureOf(s, 1000); $('was').src = a; $('is').src = b; $('wasname').textContent = `ก่อน: ${label}`; $('slide').value = 50; slide(); $('cmp').hidden = false; if (!$('kept').open) $('kept').showModal(); $('keptsay').textContent = ''; answer(''); $('kept').scrollTop = 0; if (!$('keptlist').children.length) await shelf();
  });
  const slide = () => { $('was').style.clipPath = `inset(0 ${100 - $('slide').value}% 0 0)`; $('cut').style.left = $('slide').value + '%'; }; $('slide').oninput = slide;
  const compareSaved = () => ready() && compare(JSON.parse(c.saved), 'ที่บันทึกในเกม');
  $('versions').onclick = versions; $('compare').onclick = compareSaved; $('keepform').onsubmit = (e) => { e.preventDefault(); store($('keptname').value); }; $('keptclose').onclick = () => $('kept').close(); $('kept').onclose = uncompare;

  // ---- the command box ----
  function about() {
    const S = c.S, at = every(), tags = S.tags(), groups = new Map(), add = (n, keys, t = []) => { const w = n.replace(/^\+ /, '').replace(/\s*\d+$/, '').trim(), g = groups.get(w) ?? { name: w, keys: [], tags: [] }; g.keys.push(...keys.filter((k) => !g.keys.includes(k))); g.tags.push(...t.filter((x) => !g.tags.includes(x))); groups.set(w, g); };
    for (const k of Object.keys(at)) add(name(k), [k]); for (const t of Object.keys(tags)) add(name(t), [], [t]); const alias = (n, keys, t = []) => { if ((keys.length || t.length) && !groups.get(n)?.keys.length) add(n, keys, t); }, only = (re) => Object.keys(at).filter((k) => re.test(k));
    alias('เนื้อ', only(/^(slices|meat)$/)); alias('สเต๊ก', only(/^(slices|meat)$/)); alias('ซอส', only(/^sauce$/)); alias('หน่อไม้', only(/^spears/)); alias('ผัก', only(VEGETABLES)); alias('จาน', [], Object.keys(tags).filter((t) => /^tool:(slate|plate|bowl)$/.test(t))); alias('โต๊ะ', [], ['table']);
    const known = new Set([...groups.keys()].map(tidyText)); for (const n of [...Object.values(S.ITEMS).map((x) => x[0]), ...c.names]) { const w = n.replace(/\s*\d+$/, ''); if (!known.has(tidyText(w))) { known.add(tidyText(w)); groups.set(w, { name: w, keys: [], tags: [] }); } }
    return { names: [...groups.values()], tagsOf: (k) => Object.entries(tags).filter(([, l]) => l.includes(k)).map(([t]) => t), selected: c.key, presets: PRESETS, dishes: S.DISHES.map((d) => [d.id, d.name, ...(d.id === 'khao_pad' ? ['ข้าวผัด'] : [])]) };
  }
  const arrow = (a, b) => (a === b ? `${a} (สุดแล้ว)` : `${a} → ${b}`), value = (a, was, [, lo, hi]) => round(clamp(a.to ?? was + a.by, lo, hi));
  /** Does one act and tells what it changed. */
  function act(a) {
    const S = c.S, at = every(), who = (l) => l.map(name).join(', '), own = (k) => /^(more|thing)\d+$/.test(k);
    switch (a.do) {
      case 'preset': { const p = PRESETS.find((x) => x.id === a.id); S.wear(p.wear); return `ใช้โทน “${p.name}” แล้ว`; }
      case 'plain': if (a.what === 'cam') { const l = S.layout(); delete l.view; S.setLayout(l); return 'คืนมุมกล้องเดิมแล้ว'; } S.plain(a.what); return a.what === 'light' ? 'คืนแสงเดิมแล้ว' : 'คืนฉากหลังเดิมแล้ว';
      case 'reset': { const l = a.keys.filter((k) => !own(k)); if (!l.length) throw Error(`${who(a.keys)} เป็นชิ้นที่เพิ่มเอง จึงไม่มีที่เดิม`); for (const k of l) S.reset(k); return `คืน ${who(l)} ไปที่เดิมแล้ว`; }
      case 'remove': { const t = who(a.keys), rest = a.keys.filter((k) => !own(k)); for (const k of a.keys.filter(own).sort((x, y) => parseInt(y.replace(/\D/g, '')) - parseInt(x.replace(/\D/g, '')))) S.remove(k); if (rest.length) S.setAll(rest.map((k) => [k, { off: true }])); select(null); return `เอา ${t} ออกแล้ว`; }
      case 'off': { const l = a.keys.filter((k) => !own(k)); if (!l.length) throw Error('ชิ้นที่เพิ่มเองซ่อนไม่ได้ ใช้คำว่า “ลบ” แทน'); S.setAll(l.map((k) => [k, { off: a.off }])); return `${a.off ? 'ซ่อน' : 'แสดง'} ${who(l)} แล้ว`; }
      case 'centre': { const l = a.keys.filter((k) => !/^(prop_|thing)/.test(k)); if (!l.length) throw Error('ของบนโต๊ะไว้กลางจานไม่ได้'); S.setAll(l.map((k) => [k, { x: 0, z: 0 }])); return `ย้าย ${who(l)} มากลางจานแล้ว`; }
      case 'nudge': { const l = S.nudge(a.keys, a.right, a.near), to = every(), went = l.filter((k) => Math.hypot(to[k].at.x - at[k].at.x, to[k].at.z - at[k].at.z) > 1e-3); if (!went.length) throw Error(`${who(a.keys)} ไปทางนั้นต่อไม่ได้แล้ว`); return `เลื่อน ${who(went)} ไป${[a.right < 0 ? 'ซ้าย' : a.right > 0 ? 'ขวา' : '', a.near < 0 ? 'ด้านหลัง' : a.near > 0 ? 'ด้านหน้า' : ''].filter(Boolean).join('และ')} ${r2(Math.hypot(a.right, a.near))}`; }
      case 'change': {
        const l = a.keys.filter((k) => at[k]?.base[a.field] !== undefined); if (!l.length) throw Error(`${who(a.keys)} ${MOVED[a.field]}ไม่ได้`); const told = [], angle = a.field !== 'size';
        S.setAll(l.map((k) => { const { base, at: now } = at[k], was = angle ? now[a.field] / DEG : now.size, to = angle ? wrap(a.to ?? was + a.by) : clamp(a.to ?? (a.times ? was * a.times : was + a.by), base.size * 0.2, base.size * 3); told.push(`${name(k)} ${angle ? arrow(Math.round(was) + '°', Math.round(to) + '°') : arrow(r2(was), r2(to))}`); return [k, { [a.field]: angle ? to * DEG : round(to) }]; })); return `${MOVED[a.field]}: ${told.join(' · ')}`;
      }
      case 'tone': {
        const label = (t) => name(t.replace(/^piece:/, '')) + (/^(item|tool):/.test(t) ? ' (ทุกเมนู)' : ''); if (a.field === 'all') { for (const t of a.tags) S.resetTone(t); return `คืนสีเดิมของ ${a.tags.map(label).join(', ')}`; }
        const told = a.tags.map((t) => { if (a.field === 'pick') { S.setTone(t, { pick: a.to }); return `${label(t)} เป็นสี${a.label}`; } const was = S.tone(t)[a.field], to = value(a, was, TONES[a.field]); S.setTone(t, { [a.field]: to }); return `${label(t)} ${arrow(r2(was), r2(to))}`; }); return (a.field === 'pick' ? '' : TONES[a.field][0] + ': ') + told.join(' · ');
      }
      case 'light': case 'back': { const light = a.do === 'light', now = light ? S.light() : S.back(), set = (o) => (light ? S.setLight(o) : S.setBack(o)); if (typeof a.to === 'string') { set({ [a.field]: a.to }); return `${COLOURS[a.do][a.field][0]}: ${a.label}`; } const d = (light ? LIGHT : BACK)[a.field], to = a.field === 'side' ? wrap(a.to ?? now.side + a.by) : value(a, now[a.field], d); set({ [a.field]: to }); return `${light ? '' : 'ฉากหลัง · '}${d[0]}: ${arrow(r2(now[a.field]), r2(to))}`; }
      case 'cam': { if (S.at !== null) throw Error('ตอนทำอาหารเกมจัดมุมให้เอง ปรับได้เฉพาะจานเสร็จ'); const d = c.VIEW[a.field], angle = a.field === 'turn' || a.field === 'pitch', v = S.view()[a.field], was = angle ? v / DEG : v, raw = a.times ? was * a.times : was + a.by, to = a.field === 'turn' ? wrap(raw) : clamp(raw, d[1], d[2]); S.setView({ [a.field]: angle ? to * DEG : round(to) }); return `${d[0]}: ${arrow(angle ? Math.round(was) : r2(was), angle ? Math.round(to) : r2(to))}`; }
    }
    throw Error('ยังทำคำสั่งนี้ไม่ได้');
  }
  const BUTTONS = { undo: () => answer(c.undo() ? 'ย้อนแล้ว' : 'ไม่มีอะไรให้ย้อน'), redo: () => answer(c.redo() ? 'ทำซ้ำแล้ว' : 'ไม่มีอะไรให้ทำซ้ำ'), save: async () => { answer('กำลังบันทึก…'); answer(await c.save()); }, check: inspect, settle, compare: compareSaved, keep: (a) => store(a.name), copy: (a) => copyFrom(a.dish) };
  async function order(text) {
    if (!c.S || c.working) return false; const r = read(text, about()); if (r.error) { answer(r.error, true); return false; } let { acts } = r; if (acts[0].do === 'again') { if (!last) { answer('ยังไม่มีคำสั่งก่อนหน้า', true); return false; } acts = last; } if (BUTTONS[acts[0].do]) { await BUTTONS[acts[0].do](acts[0]); return true; }
    const done = [], bad = []; for (const a of acts) try { done.push(act(a)); } catch (e) { bad.push(e.message); } const keys = [...new Set(acts.flatMap((a) => a.keys ?? []))]; if (done.length) { last = acts; if (keys.length === 1 && every()[keys[0]] && !acts.some((a) => a.do === 'remove')) select(keys[0]); keep(); } answer([...done, ...bad].join(' · '), bad.length); return !bad.length;
  }
  $('order').placeholder = `พิมพ์สั่ง เช่น ${EXAMPLES.slice(0, 3).join(' · ')}`; $('orderform').onsubmit = async (e) => { e.preventDefault(); if (await order($('order').value)) $('order').value = ''; };

  return { order, sources, changed() { if (faults && !c.working && plateNow() !== checked) { clear(); answer(''); } }, opened() { clear(); answer(''); last = null; sources(); } };
}
