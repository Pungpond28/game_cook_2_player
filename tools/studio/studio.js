// The studio's page. The picture is the real game in a frame; bridge.js inside it does the 3D work.
const $ = (id) => document.getElementById(id), el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
import { TONE, PICK, LIGHT, BACK, COLOURS } from './ranges.js';
import { helper } from './helper.js';
const DEG = Math.PI / 180, SIZES = [['มือถือตั้ง', 390, 844], ['มือถือนอน', 844, 390], ['ไอแพด', 820, 1180], ['จอกว้าง', 1280, 720]];
const NAMES = { rice: 'ข้าว', sauce: 'ถ้วยซอส', garlic1: 'กระเทียม 1', garlic2: 'กระเทียม 2', rosemary: 'โรสแมรี่', slices: 'เนื้อที่หั่นแล้ว', meat: 'เนื้อทั้งชิ้น', broccoli1: 'บรอกโคลี 1', broccoli2: 'บรอกโคลี 2', mushroom1: 'เห็ด 1', mushroom2: 'เห็ด 2', cherry1: 'มะเขือเทศ 1', cherry2: 'มะเขือเทศ 2', cherry3: 'มะเขือเทศ 3', spears1: 'หน่อไม้ฝรั่ง', carrots: 'แครอท', fork: 'ส้อม', knife: 'มีด', prawn1: 'กุ้งแม่น้ำ 1', prawn2: 'กุ้งแม่น้ำ 2', cap1: 'เห็ด 1', cap2: 'เห็ด 2', cap3: 'เห็ด 3', kaffir1: 'ใบมะกรูด 1', kaffir2: 'ใบมะกรูด 2', kaffir3: 'ใบมะกรูด 3', sprig: 'ผักชี', cloth: 'ผ้ารองช้อน', spoon: 'ช้อน', bowl: 'ชาม', under: 'จานรอง' };
const MOVES = { x: ['ซ้าย–ขวา', -2.5, 2.5, 0.01], z: ['ลึก–ใกล้', -2.5, 2.5, 0.01], turn: ['หมุน °', -180, 180, 1], tip: ['ก้ม–เงย °', -180, 180, 1], roll: ['ตะแคง °', -180, 180, 1], size: ['ขนาด', 0.05, 3, 0.01] };
const TOOLS = { slate: 'จานหินดำ', plate: 'จาน', bowl: 'ชาม', ramekin: 'ถ้วยซอส', fork: 'ส้อม', table_knife: 'มีดบนจาน', knife: 'มีดทำครัว', brass: 'ถาดทองเหลือง', wood_bowl: 'ชามไม้', crock: 'โถใส่ทัพพี', spoon: 'ช้อน/ทัพพี', board: 'เขียง', tray: 'ถาด', pan: 'กระทะแบน', wok: 'กระทะ', stove: 'เตา', spatula: 'ตะหลิว', paddle: 'ไม้คนซอส', tongs: 'ที่คีบ', chopsticks: 'ตะเกียบ', pot: 'หม้อ', grill: 'เตาย่าง', mortar: 'ครก' };
const MORE = { broccoli3: 'บรอกโคลี', cherry: 'มะเขือเทศเล็ก', pepper_sauce: 'ซอสพริกไทย', spears: 'หน่อไม้ฝรั่ง', river_prawn: 'กุ้งแม่น้ำ', broth: 'น้ำซุป', cloth: 'ผ้ารองช้อน', under: 'จานรอง', flakes: 'พริกตำ', seeds: 'เมล็ดพริก', nuts: 'ถั่วลิสงและกระเทียม' };
const PROPS = { olive_oil: 'ขวดน้ำมันมะกอก', soy: 'ขวดซีอิ๊ว', pepper: 'พริกไทย', salt: 'เกลือ', bowl: 'ชามไม้', crock: 'โถใส่ทัพพี', chopsticks: 'ตะเกียบ', chili1: 'พริก 1', chili2: 'พริก 2' };
const VIEW = { turn: ['หมุนจาน °', -180, 180, 1], pitch: ['ก้ม–เงย °', 20, 79, 1], zoom: ['ซูม', 0.5, 2.5, 0.01], panX: ['เลื่อนข้าง', -0.5, 0.5, 0.01], panY: ['เลื่อนขึ้นลง', -0.5, 0.5, 0.01] }, ANGLE = new Set(['turn', 'tip', 'roll', 'pitch']);
const OLD = 'โปรแกรมที่เปิดอยู่เป็นรุ่นเก่า ปิดหน้านี้แล้วเปิดใหม่จากไอคอนบนหน้าจอก่อน จึงจะบันทึกได้'; let old = false, version = 0, working = false; // working: a helper is moving things by itself
let S = null, dish = localStorage.studioDish ?? 'steak', key = null, size = SIZES[0], picks = {}, garnish, past = [], next = [], saved = '{}', busy = false, scale = 1, target = null, glb = null;

const post = async (what, body) => { const r = await fetch('api/' + what, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.error ?? 'โปรแกรมไม่ตอบ ลองเปิดใหม่'); return j; };
const say = (t) => { $('state').textContent = t; }, now = () => JSON.stringify(S.state()), dirty = () => S && now() !== saved;
const every = () => ({ ...(S.at === null ? S.places() : {}), ...S.table() }), colourOnly = (k) => /^(item:|tool:|table$)/.test(k ?? ''), loose = (k) => /^(prop_|thing\d)/.test(k);
const tagName = (t) => { const [kind, x] = t.split(':'); return kind === 'table' ? 'โต๊ะ' : kind === 'item' ? S.ITEMS[x]?.[0] ?? MORE[x] ?? x.replace(/[/_]/g, ' ') : x.startsWith('bottle_') ? PROPS[x.slice(7)] ?? 'ขวด' + (S.ITEMS[x.slice(7)]?.[0] ?? x.slice(7)) : TOOLS[x] ?? x.replace(/_/g, ' '); };
const name = (k) => { if (colourOnly(k)) return tagName(k); if (k.startsWith('prop_')) return PROPS[k.slice(5)] ?? k.slice(5); if (k.startsWith('thing')) return '+ ' + tagName('item:' + (S.state().look.things?.[Number(k.slice(5))]?.model ?? '')); if (/^more\d+$/.test(k)) { const m = S.layout().more?.[Number(k.slice(4))]?.model ?? ''; return `+ ${S.ITEMS[m]?.[0] ?? m.replace(/_/g, ' ')}`; } const x = k.replace(/^(side|garnish)_/, ''); const n = /^([a-z_]+?)(\d+)$/.exec(x); return NAMES[k] ?? S.ITEMS[x]?.[0] ?? (n && S.ITEMS[n[1]] ? `${S.ITEMS[n[1]][0]} ${n[2]}` : x); };

// ---- the game's frame ----
function boot() {
  S = null; say('กำลังเปิดเกม…'); $('game').src = '/?studio=' + Date.now() + '#debug';
  $('game').onload = () => { const d = $('game').contentDocument, s = d.createElement('script'); s.type = 'module'; s.src = '/studio/bridge.js'; s.onerror = () => say('เปิดเกมไม่ได้ ลองรีเฟรช'); d.head.append(s); };
}
addEventListener('message', (e) => { if (e.origin !== location.origin || e.data !== 'studio-ready') return; S = $('game').contentWindow.studio; S.onChange(refresh); menus(); open(dish); });
function fit() { const r = $('room').getBoundingClientRect(), [, w, h] = size; if (!r.width) return; scale = Math.min(r.width / w, r.height / h, 1); Object.assign($('screen').style, { width: w + 'px', height: h + 'px', transform: `scale(${scale}) translate(-50%,-50%)` }); }
new ResizeObserver(fit).observe($('room'));
$('sizes').append(...SIZES.map((s) => el('button', { textContent: s[0], className: s === size ? 'on' : '', onclick(e) { size = s; for (const b of $('sizes').children) b.classList.toggle('on', b === e.target); fit(); } })));

// ---- dish ----
function menus() { $('dish').replaceChildren(...[true, false].map((r) => el('optgroup', { label: r ? 'เล่นได้แล้ว' : 'ยังไม่เปิดในเกม (จัดเตรียมไว้ก่อนได้)' }, ...S.DISHES.filter((d) => S.READY.includes(d.id) === r).map((d) => el('option', { value: d.id, textContent: d.name }))))); }
$('dish').onchange = () => { if (dirty() && !confirm('ยังไม่ได้บันทึกเมนูนี้ ทิ้งที่แก้ไว้แล้วเปลี่ยนเมนู?')) { $('dish').value = dish; return; } if (dirty()) S.setState(JSON.parse(saved)); open($('dish').value); };
function open(id) {
  dish = S.DISHES.some((d) => d.id === id) ? id : 'steak'; localStorage.studioDish = dish; $('dish').value = dish; const d = S.DISHES.find((x) => x.id === dish), tops = d.steps.at(-1).slice(1).flat().filter((x) => S.ITEMS[x]); key = null; past = []; next = []; picks = {}; garnish = undefined;
  const pick = (label, ids, set, none) => { const s = el('select', { onchange() { set(s.value); S.open(dish, { picks, garnish }); } }, ...ids.map((x) => el('option', { value: x, textContent: S.ITEMS[x]?.[0] ?? x }))); if (none) s.append(el('option', { value: '', textContent: none })); return el('label', {}, label, s); };
  for (const [k, [, ...ids]] of Object.entries(d.slots ?? {})) picks[k] = ids[0]; if (tops.length) garnish = tops[0];
  $('slots').replaceChildren(...Object.entries(d.slots ?? {}).map(([k, [label, ...ids]]) => pick(label, ids, (v) => { picks[k] = v; })), ...(tops.length ? [pick('โรยหน้า', tops, (v) => { garnish = v; }, 'ยังไม่โรย (ก่อนจัดเสร็จ)')] : []));
  S.open(dish, { picks, garnish }); saved = now(); if (!$('models').hidden) cards(); mark(); say(old ? OLD : ''); stops(); H.opened();
}
// ---- where the picture is taken: the finished plate or a cooking station ----
async function stops() {
  select(null); const id = dish, go = (i, b) => { S.station(i); $('onplate').hidden = i !== null; $('camera').hidden = $('camreset').hidden = i !== null; $('camnote').hidden = i === null; for (const x of $('stops').children) x.classList.toggle('on', x === b); select(null); };
  const one = (t, i) => { const b = el('button', { textContent: t, onclick: () => go(i, b) }); return b; }, plate = one('จานเสร็จ', null); plate.className = 'on'; $('stops').replaceChildren(plate); $('onplate').hidden = $('camera').hidden = $('camreset').hidden = false; $('camnote').hidden = true;
  try { const l = await S.stations(); if (id === dish) $('stops').append(...l.map(one)); } catch (e) { console.error(e); } // the plate can still be arranged
}

// ---- pieces ----
function sliders(into, defs, read, write) { // one row each; the picture follows while it moves, history on release
  into.replaceChildren(...Object.entries(defs).map(([k, [label, lo, hi, step]]) => {
    const a = ANGLE.has(k), show = () => { const v = read()?.[k] ?? 0; return +(a ? v / DEG : v).toFixed(a ? 0 : 2); }, r = el('input', { type: 'range', min: lo, max: hi, step }), n = el('input', { type: 'number', step }); r.value = n.value = show(); r.ariaLabel = n.ariaLabel = label;
    let wait = 0, v = 0; const go = (x) => { v = Number(x); if (!Number.isFinite(v)) return; r.value = n.value = v; if (!wait) wait = requestAnimationFrame(() => { wait = 0; write({ [k]: a ? v * DEG : v }); }); };
    r.oninput = () => go(r.value); n.onchange = () => { go(n.value); setTimeout(keep, 50); }; r.onchange = () => setTimeout(keep, 50); const row = el('div', { className: 'row' }, label, r, n); row.update = () => { if (document.activeElement !== n) n.value = show(); if (!r.matches(':active')) r.value = show(); }; return row;
  }));
}
/** A colour to pick, with a button that takes it off again. */
function colour(label, read, write, off) { const i = el('input', { type: 'color', ariaLabel: label }), x = el('button', { textContent: 'เอาออก', title: 'กลับไปใช้สีเดิม' }), row = el('div', { className: 'row pick' }, label, i, x); let wait = 0; row.update = () => { const v = read(); x.disabled = !v || v === off; if (document.activeElement !== i || x.disabled) i.value = v ?? off ?? '#c08a5a'; }; row.update(); i.oninput = () => { if (!wait) wait = requestAnimationFrame(() => { wait = 0; write(i.value); }); }; i.onchange = () => setTimeout(keep, 50); x.onclick = () => { write(null); keep(); }; return row; }
/** The colour part of the panel: of this one piece, or of the ingredient or tool wherever it is. */
let scope = null;
function paint(k) {
  const own = colourOnly(k) ? [] : ['piece:' + k], tags = colourOnly(k) ? [k] : Object.entries(S.tags()).filter(([, l]) => l.includes(k)).map(([t]) => t), all = [...own, ...tags]; if (!all.includes(scope)) scope = all[0]; const t = scope, box = el('div');
  const label = (x) => (x.startsWith('piece:') ? 'สีเฉพาะชิ้นนี้ (เมนูนี้)' : x === 'table' ? 'สีโต๊ะ (เมนูนี้)' : `สี${tagName(x)} ทุกที่ในเกม`), rows = el('div'), mix = el('div'); sliders(rows, TONE, () => S.tone(t), (o) => S.setTone(t, o)); sliders(mix, PICK, () => S.tone(t), (o) => S.setTone(t, o));
  const pick = colour('เลือกสี', () => S.tone(t).pick, (v) => { S.setTone(t, { pick: v }); mix.hidden = !v; }); mix.hidden = !S.tone(t).pick;
  box.append(el('h2', { textContent: 'สี' }), el('div', { className: 'scope' }, ...all.map((x) => el('button', { textContent: label(x), className: x === t ? 'on' : '', onclick() { scope = x; box.replaceWith(paint(k)); } }))), pick, mix, rows, el('button', { textContent: 'คืนสีเดิม', onclick() { S.resetTone(t); mix.hidden = true; keep(); } })); return box;
}
function select(k) {
  if (k !== key) scope = null; key = k; if (k) panel('p-piece'); if (colourOnly(k)) { $('who').textContent = name(k); $('piece').replaceChildren(paint(k)); refresh(); return; }
  const p = k && every()[k]; $('who').textContent = p ? name(k) : 'ยังไม่ได้เลือกชิ้น'; if (!p) { $('piece').replaceChildren(p === undefined && k ? '' : 'คลิกของบนจาน หรือเลือกจากรายการซ้ายมือ'); refresh(); return; }
  const more = /^(more|thing)/.test(k), defs = Object.fromEntries(Object.entries(MOVES).filter(([n]) => p.base[n] !== undefined)); if (defs.size) { const b = p.base.size || 1; defs.size = [MOVES.size[0], +(b * 0.2).toFixed(2), +(b * 3).toFixed(2), 0.01]; } if (loose(k)) { defs.x = [MOVES.x[0], -6, 6, 0.01]; defs.z = [MOVES.z[0], -6, 6, 0.01]; }
  const rows = el('div'); sliders(rows, defs, () => every()[k]?.at, (o) => S.set(k, o));
  const act = (t, f) => el('button', { textContent: t, onclick() { f(); keep(); } }), acts = el('div', { className: 'acts' }, ...(more ? [act('ทำสำเนา', () => select(S.copy(k))), act('ลบชิ้นนี้', () => { S.remove(k); select(null); })] : [act(p.at.off ? 'แสดงชิ้นนี้' : 'ซ่อนชิ้นนี้', () => { S.set(k, { off: !every()[k].at.off }); select(k); }), act('คืนที่เดิม', () => { S.reset(k); select(k); })]));
  $('piece').replaceChildren(rows, acts, el('p', { id: 'sunk', className: 'note', role: 'status' }), paint(k)); refresh(); check();
}
let asked = 0; function check() { clearTimeout(asked); asked = setTimeout(() => { if (S && key && $('sunk') && loose(key)) { const b = S.box(key); $('sunk').textContent = every()[key]?.at.off || (b && b.x + b.w > 4 && b.x < size[1] - 4 && b.y + b.h > 4 && b.y < size[2] - 4) ? '' : 'ชิ้นนี้อยู่นอกภาพของจอขนาดนี้ ลองดูที่ “จอกว้าง” หรือเลื่อนเข้ามา'; } if (!S || !key || held || !$('sunk') || S.at !== null || loose(key) || colourOnly(key)) return; const l = S.sunk(key); $('sunk').textContent = l.length ? `⚠ ชิ้นนี้จมเข้าไปใน ${l.map(name).join(', ')} ลองขยับออก` : ''; }, 350); }
function outline() { const b = S && key && !colourOnly(key) && S.box(key); $('box').hidden = !b; if (b) Object.assign($('box').style, { left: b.x - 4 + 'px', top: b.y - 4 + 'px', width: b.w + 8 + 'px', height: b.h + 8 + 'px' }); }
function refresh() {
  if (!S) return; const fill = (into, l) => { const sig = JSON.stringify(l); if (into.sig === sig) return; into.sig = sig; into.replaceChildren(...l.map(([k, t, c]) => el('button', { textContent: t, className: c, onclick: () => select(k) }))); }, list = (at) => Object.keys(at).map((k) => [k, name(k), (k === key ? 'on ' : '') + (at[k].at.off ? 'off' : '')]);
  fill($('list'), S.at === null ? list(S.places()) : []); fill($('tabled'), list(S.table())); const kinds = ['table', 'item', 'tool'], plain = JSON.stringify(S.tone('piece:-'));
  if (!held) fill($('tags'), Object.keys(S.tags()).map((t) => [t, tagName(t) + (JSON.stringify(S.tone(t)) === plain ? '' : ' ●'), t === key ? 'on' : '']).sort((a, b) => kinds.indexOf(a[0].split(':')[0]) - kinds.indexOf(b[0].split(':')[0]) || a[1].localeCompare(b[1], 'th')));
  for (const r of document.querySelectorAll('.row')) r.update?.(); $('bare').checked = !!S.layout().bare; outline(); mark(); H.changed();
}
sliders($('camera'), VIEW, () => S?.view(), (o) => { S.setView(o); refresh(); });
const room = (id, defs, colours, read, write) => { const rows = el('div'); sliders(rows, defs, read, write); $(id).replaceChildren(...Object.entries(colours).map(([n, [label, off]]) => colour(label, () => read()?.[n] ?? off, (v) => write({ [n]: v ?? off }), off)), rows); };
room('light', LIGHT, COLOURS.light, () => S?.light(), (o) => S.setLight(o)); room('back', BACK, COLOURS.back, () => S?.back(), (o) => S.setBack(o));
$('lightreset').onclick = () => { S.plain('light'); keep(); }; $('backreset').onclick = () => { S.plain('back'); keep(); };
function panel(id) { for (const b of document.querySelectorAll('[data-panel]')) { b.classList.toggle('on', b.dataset.panel === id); $(b.dataset.panel).hidden = b.dataset.panel !== id; } }
for (const b of document.querySelectorAll('[data-panel]')) b.onclick = () => panel(b.dataset.panel);
$('camreset').onclick = () => { const l = S.layout(); delete l.view; S.setLayout(l); keep(); };
$('bare').onchange = () => { const l = S.layout(); if ($('bare').checked) l.bare = true; else delete l.bare; S.setLayout(l); select(null); keep(); };

// ---- on the picture ----
let held = null; const spot = (e) => { const r = $('glass').getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };
$('glass').oncontextmenu = (e) => e.preventDefault();
$('glass').onpointerdown = (e) => { if (!S) return; const [x, y] = spot(e), hit = e.button === 0 ? S.hit(x, y) : null, k = hit?.piece && every()[hit.piece] ? hit.piece : null; $('glass').setPointerCapture(e.pointerId); if (k) { select(k); held = S.grab(k, x, y) ? { piece: true } : null; } else held = { x, y, v: S.view(), pan: e.button === 2, tag: hit?.tag }; };
$('glass').onpointermove = (e) => { if (!held) return; const [x, y] = spot(e); if (held.piece) { S.drag(x, y); outline(); } else { const dx = x - held.x, dy = y - held.y, v = held.v; if (Math.hypot(dx, dy) > 3) held.moved = true; if (!held.moved || S.at !== null) return; S.setView(held.pan ? { panX: v.panX + dx / size[1], panY: v.panY + dy / size[2] } : { turn: v.turn + dx * 0.008, pitch: Math.min(1.38, Math.max(0.34, v.pitch + dy * 0.005)) }); refresh(); } };
$('glass').onpointerup = $('glass').onpointercancel = () => { if (!held) return; const h = held; held = null; if (h.piece) S.drop(); else if (!h.moved && !h.pan) select(h.tag ?? null); refresh(); keep(); };
let rolled = 0; $('glass').addEventListener('wheel', (e) => { e.preventDefault(); if (!S || S.at !== null) return; S.setView({ zoom: Math.min(2.5, Math.max(0.5, S.view().zoom * Math.exp(-e.deltaY * 0.0008))) }); refresh(); clearTimeout(rolled); rolled = setTimeout(keep, 300); }, { passive: false });

// ---- history, save ----
let last = null; function keep() { check(); const t = now(); if (last === null || last.dish !== dish) last = { dish, t: saved }; if (t === last.t) return; past.push(last.t); next = []; last = { dish, t }; mark(); }
function step(from, to) { if (!from.length) return false; to.push(now()); const t = from.pop(); last = { dish, t }; S.setState(JSON.parse(t)); select(key && (colourOnly(key) || every()[key]) ? key : null); return true; }
$('undo').onclick = () => step(past, next); $('redo').onclick = () => step(next, past);
function mark() { $('undo').disabled = !past.length; $('redo').disabled = !next.length; $('save').disabled = old || busy || !dirty(); if (dirty()) say(old ? OLD : 'ยังไม่ได้บันทึก'); else if ($('state').textContent === 'ยังไม่ได้บันทึก') say(''); }
async function save() {
  if (old) return OLD; if (busy) return 'กำลังบันทึกอยู่'; if (!dirty()) return 'ไม่มีอะไรเปลี่ยน บันทึกไว้แล้ว'; busy = true; let end = 'บันทึกลงเกมแล้ว'; mark(); say('กำลังบันทึก…'); const sent = now(), id = dish;
  try { const s = JSON.parse(sent), pictures = {}; if (S.READY.includes(id)) pictures[id] = await S.dishPicture(); if (JSON.stringify(s.all) !== JSON.stringify(JSON.parse(saved).all)) for (const o of S.READY) if (o !== id && o !== 'somtam') pictures[o] = await S.otherPicture(o); /* a colour of the whole game shows on the other dishes too; som tam is not being worked on */ await post('save', { dish: id, ...s, pictures }); if (dish === id) saved = sent; say(end); } catch (e) { say(end = 'บันทึกไม่ได้: ' + e.message); } busy = false; $('save').disabled = old || !dirty(); return end;
}
$('save').onclick = save;
$('copy').onclick = async () => { const d = S.DISHES.find((x) => x.id === dish), t = `จัดจานเมนู "${d.name}" (${dish}) ตามนี้ทีเดียว: ใน public/js/layout.js ให้ LAYOUT.${dish} เป็นค่า layout ด้านล่างทั้งก้อน (มุมเป็นเรเดียน) และใน public/js/looks.js ให้ LOOKS.${dish} เป็นค่า look กับ LOOKS.all เป็นค่า all แล้วรัน node --test test/rules.test.mjs และ node test/bake.mjs ${dish}\n\n${JSON.stringify(S.state(), (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v), 1)}`; try { await navigator.clipboard.writeText(t); say('คัดลอกแล้ว วางส่งให้ Claude หรือ Antigravity ได้เลย'); } catch { prompt('คัดลอกข้อความนี้', t); } };
addEventListener('keydown', (e) => { if (!S || document.querySelector('dialog[open]')) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (working) { if (c) e.preventDefault(); return; } if (c && k === 's') { e.preventDefault(); save(); } else if (e.target.matches('input[type=number],#order')) return; else if (c && k === 'z' && !e.shiftKey) { e.preventDefault(); step(past, next); } else if (c && (k === 'y' || k === 'z')) { e.preventDefault(); step(next, past); } });
addEventListener('beforeunload', (e) => { if (dirty()) e.preventDefault(); });

// ---- the command box, the plate check, ready-made looks, versions (helper.js) ----
const H = helper({ $, el, post, name, every, keep, select, VIEW, save, undo: () => step(past, next), redo: () => step(next, past), names: [...Object.values(NAMES), ...Object.values(PROPS)], get S() { return S; }, get dish() { return dish; }, get key() { return key; }, get saved() { return saved; }, get version() { return version; }, get busy() { return busy; }, get working() { return working; }, set working(v) { working = v; } });

// ---- the library ----
const files = () => fetch('api/files').then((r) => r.json()); let choose = null;
const seen = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); S.picture(e.target.dataset.m).then((u) => { e.target.src = u; }).catch(() => {}); } }, { root: $('library') });
async function library(title, list, done) { choose = done; $('library').querySelector('h2').textContent = title; $('find').value = ''; $('shelf').replaceChildren(...list.map(([m, label, words]) => { const i = el('img', { alt: '' }); i.dataset.m = m; seen.observe(i); const b = el('button', { onclick() { $('library').close(); choose(m); } }, i, label); b.dataset.words = `${m} ${label} ${words ?? ''}`.toLowerCase(); return b; })); $('library').showModal(); }
$('find').oninput = () => { const q = $('find').value.trim().toLowerCase(); for (const b of $('shelf').children) b.hidden = !b.dataset.words.includes(q); };
$('find').onkeydown = (e) => { if (e.key === 'Enter') e.preventDefault(); };
const items = () => Object.keys(S.SCANS).map((m) => [m, S.ITEMS[m]?.[0] ?? m.replace(/_/g, ' '), S.SCANS[m].file ?? m]);
const shelf = async (title, done) => { const { files: l } = await files(), shapes = (await Promise.all(l.filter((f) => f.startsWith('b_')).map((f) => S.shapes(f.slice(2)).catch(() => [])))).flat(); library(title, [...items(), ...shapes.map((m) => [m, m.replace(/[/_]/g, ' ')])], (m) => { select(done(m)); keep(); }); };
$('add').onclick = () => shelf('เพิ่มของบนจาน', (m) => S.add(m)); $('addthing').onclick = () => shelf('วางของบนโต๊ะ', (m) => S.addThing(m));

// ---- models of a dish ----
async function cards() {
  const { files: l, imported } = await files(); $('parts').replaceChildren(...S.parts().map((id) => {
    const have = S.SCANS[id], en = id.replace(/_/g, ' '), pic = el('img', { alt: '' }); S.itemPicture(id).then((u) => { pic.src = u; }).catch(() => {}); const search = (t, u) => el('a', { textContent: t, href: u + encodeURIComponent(en), target: '_blank', rel: 'noopener noreferrer' });
    const use = async (body) => { if (dirty() && !confirm('ยังไม่ได้บันทึกการจัดจาน ทำต่อแล้วที่แก้ไว้จะหาย?')) return; try { await post('use', { id, ...body }); saved = now(); boot(); } catch (e) { say(e.message); } };
    const acts = el('div', { className: 'acts' }, el('button', { textContent: 'เลือกจากคลัง', onclick: () => library(`โมเดลของ ${S.ITEMS[id][0]}`, items().filter(([m]) => l.includes(S.SCANS[m].file ?? m)), (m) => { if (confirm(`ใช้โมเดลนี้กับ "${S.ITEMS[id][0]}" ในทุกเมนูที่มีวัตถุดิบนี้?`)) use({ file: S.SCANS[m].file ?? m, at: S.SCANS[m].at?.[0] }); }) }), el('button', { textContent: 'นำเข้าไฟล์ .glb', onclick: () => bring(id) }));
    if (imported[id]) acts.append(el('button', { textContent: 'กลับไปใช้ของเดิม', onclick: () => use({}) }));
    return el('div', { className: 'card' }, pic, el('b', { textContent: S.ITEMS[id][0] }), el('small', { className: have ? '' : 'none', textContent: have ? `มีโมเดลแล้ว (${have.file ?? id})` : 'ยังไม่มีโมเดลจริง' }), acts, el('small', { style: 'grid-column:1/-1' }, 'หาโหลด: ', search('Sketchfab', 'https://sketchfab.com/search?type=models&features=downloadable&q='), ' · ', search('Poly Haven', 'https://polyhaven.com/models?s='), ' · ', search('Poly Pizza', 'https://poly.pizza/search/')));
  }));
}
function bring(id) { if (dirty()) { alert('บันทึกการจัดจานก่อน แล้วค่อยนำเข้าโมเดล'); return; } target = id; glb = null; $('bringform').reset(); $('for').textContent = S.ITEMS[id][0]; $('file').value = `${id}_new`; $('look').hidden = true; $('told').textContent = ''; $('dobring').disabled = true; $('bring').showModal(); }
$('nobring').onclick = () => $('bring').close();
$('glb').onchange = $('up').onchange = async () => {
  const f = $('glb').files[0]; glb = null; $('dobring').disabled = true; $('look').hidden = true; if (!f) return; $('told').textContent = 'กำลังแปลง…';
  try { const r = await S.convert(await f.arrayBuffer(), $('up').value), mb = r.glb.length / 1048576; if (f !== $('glb').files[0]) return; $('look').src = r.picture; $('look').hidden = false; if (mb > 24) throw Error(`ไฟล์ใหญ่เกินไป (${mb.toFixed(1)} MB) หาแบบที่เล็กกว่านี้`); glb = r.glb; $('dobring').disabled = false; $('told').textContent = `${mb.toFixed(1)} MB · ${Math.round(r.triangles).toLocaleString()} สามเหลี่ยม${mb > 4 || r.triangles > 150000 ? ' · ค่อนข้างหนัก มือถืออาจโหลดช้า' : ''}`; } catch (e) { $('told').textContent = e.message; }
};
const base64 = (u) => new Promise((ok) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(new Blob([u])); });
$('bringform').onsubmit = async (e) => { e.preventDefault(); if (!glb) return; $('dobring').disabled = true; try { await post('import', { id: target, file: $('file').value, title: $('title').value, author: $('author').value, link: $('link').value, licence: $('licence').value, glb: await base64(glb) }); $('bring').close(); boot(); } catch (x) { $('told').textContent = x.message; $('dobring').disabled = false; } };

for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => { for (const x of document.querySelectorAll('[data-tab]')) { x.classList.toggle('on', x === b); $(x.dataset.tab).hidden = x !== b; } if (b.dataset.tab === 'models' && S) cards(); };
// a program opened before this version was made cannot save colours: look, but do not lose work in it
fetch('ping').then((r) => r.json()).then((j) => { version = j.version ?? 1; old = !(version >= 2); if (old) { say(OLD); if (S) mark(); } }).catch(() => {});
setInterval(() => fetch('ping').catch(() => say('โปรแกรมหลังบ้านปิดไปแล้ว เปิดจากไอคอนอีกครั้ง')), 60000);
boot();
