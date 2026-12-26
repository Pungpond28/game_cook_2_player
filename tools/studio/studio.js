// The studio's page. The picture is the real game in a frame; bridge.js inside it does the 3D work.
const $ = (id) => document.getElementById(id), el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e; };
const DEG = Math.PI / 180, SIZES = [['มือถือตั้ง', 390, 844], ['มือถือนอน', 844, 390], ['ไอแพด', 820, 1180], ['จอกว้าง', 1280, 720]];
const NAMES = { rice: 'ข้าว', sauce: 'ถ้วยซอส', garlic1: 'กระเทียม 1', garlic2: 'กระเทียม 2', rosemary: 'โรสแมรี่', slices: 'เนื้อที่หั่นแล้ว', meat: 'เนื้อทั้งชิ้น', broccoli1: 'บรอกโคลี 1', broccoli2: 'บรอกโคลี 2', mushroom1: 'เห็ด 1', mushroom2: 'เห็ด 2', cherry1: 'มะเขือเทศ 1', cherry2: 'มะเขือเทศ 2', cherry3: 'มะเขือเทศ 3', spears1: 'หน่อไม้ฝรั่ง', carrots: 'แครอท', fork: 'ส้อม', knife: 'มีด' };
const MOVES = { x: ['ซ้าย–ขวา', -2.5, 2.5, 0.01], z: ['ลึก–ใกล้', -2.5, 2.5, 0.01], turn: ['หมุน °', -180, 180, 1], tip: ['ก้ม–เงย °', -180, 180, 1], roll: ['ตะแคง °', -180, 180, 1], size: ['ขนาด', 0.05, 3, 0.01] };
const VIEW = { turn: ['หมุนจาน °', -180, 180, 1], pitch: ['ก้ม–เงย °', 20, 79, 1], zoom: ['ซูม', 0.5, 2.5, 0.01], panX: ['เลื่อนข้าง', -0.5, 0.5, 0.01], panY: ['เลื่อนขึ้นลง', -0.5, 0.5, 0.01] }, ANGLE = new Set(['turn', 'tip', 'roll', 'pitch']);
let S = null, dish = localStorage.studioDish ?? 'steak', key = null, size = SIZES[0], picks = {}, garnish, past = [], next = [], saved = '{}', busy = false, scale = 1, target = null, glb = null;

const post = async (what, body) => { const r = await fetch('api/' + what, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json().catch(() => ({})); if (!r.ok) throw Error(j.error ?? 'โปรแกรมไม่ตอบ ลองเปิดใหม่'); return j; };
const say = (t) => { $('state').textContent = t; }, now = () => JSON.stringify(S.layout()), dirty = () => S && now() !== saved;
const name = (k) => { if (/^more\d+$/.test(k)) { const m = S.layout().more?.[Number(k.slice(4))]?.model ?? ''; return `+ ${S.ITEMS[m]?.[0] ?? m.replace(/_/g, ' ')}`; } const x = k.replace(/^(side|garnish)_/, ''); return NAMES[k] ?? S.ITEMS[x]?.[0] ?? x; };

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
$('dish').onchange = () => { if (dirty() && !confirm('ยังไม่ได้บันทึกเมนูนี้ ทิ้งที่แก้ไว้แล้วเปลี่ยนเมนู?')) { $('dish').value = dish; return; } if (dirty()) S.setLayout(JSON.parse(saved)); open($('dish').value); };
function open(id) {
  dish = S.DISHES.some((d) => d.id === id) ? id : 'steak'; localStorage.studioDish = dish; $('dish').value = dish; const d = S.DISHES.find((x) => x.id === dish), tops = d.steps.at(-1).slice(1).flat().filter((x) => S.ITEMS[x]); key = null; past = []; next = []; picks = {}; garnish = undefined;
  const pick = (label, ids, set, none) => { const s = el('select', { onchange() { set(s.value); S.open(dish, { picks, garnish }); } }, ...ids.map((x) => el('option', { value: x, textContent: S.ITEMS[x]?.[0] ?? x }))); if (none) s.append(el('option', { value: '', textContent: none })); return el('label', {}, label, s); };
  for (const [k, [, ...ids]] of Object.entries(d.slots ?? {})) picks[k] = ids[0]; if (tops.length) garnish = tops[0];
  $('slots').replaceChildren(...Object.entries(d.slots ?? {}).map(([k, [label, ...ids]]) => pick(label, ids, (v) => { picks[k] = v; })), ...(tops.length ? [pick('โรยหน้า', tops, (v) => { garnish = v; }, 'ยังไม่โรย (ก่อนจัดเสร็จ)')] : []));
  S.open(dish, { picks, garnish }); saved = now(); if (!$('models').hidden) cards(); mark(); say('');
}

// ---- pieces ----
function sliders(into, defs, read, write) { // one row each; the picture follows while it moves, history on release
  into.replaceChildren(...Object.entries(defs).map(([k, [label, lo, hi, step]]) => {
    const a = ANGLE.has(k), show = () => { const v = read()?.[k] ?? 0; return +(a ? v / DEG : v).toFixed(a ? 0 : 2); }, r = el('input', { type: 'range', min: lo, max: hi, step }), n = el('input', { type: 'number', step }); r.value = n.value = show(); r.ariaLabel = n.ariaLabel = label;
    let wait = 0, v = 0; const go = (x) => { v = Number(x); if (!Number.isFinite(v)) return; r.value = n.value = v; if (!wait) wait = requestAnimationFrame(() => { wait = 0; write({ [k]: a ? v * DEG : v }); }); };
    r.oninput = () => go(r.value); n.onchange = () => { go(n.value); setTimeout(keep, 50); }; r.onchange = () => setTimeout(keep, 50); const row = el('div', { className: 'row' }, label, r, n); row.update = () => { if (document.activeElement !== n) n.value = show(); if (!r.matches(':active')) r.value = show(); }; return row;
  }));
}
function select(k) {
  key = k; const p = k && S.places()[k]; $('who').textContent = p ? name(k) : 'ยังไม่ได้เลือกชิ้น'; if (!p) { $('piece').replaceChildren(p === undefined && k ? '' : 'คลิกของบนจาน หรือเลือกจากรายการซ้ายมือ'); outline(); return; }
  const more = /^more/.test(k), defs = Object.fromEntries(Object.entries(MOVES).filter(([n]) => p.base[n] !== undefined)); if (defs.size) { const b = p.base.size || 1; defs.size = [MOVES.size[0], +(b * 0.2).toFixed(2), +(b * 3).toFixed(2), 0.01]; }
  const rows = el('div'); sliders(rows, defs, () => S.places()[k]?.at, (o) => S.set(k, o));
  const act = (t, f) => el('button', { textContent: t, onclick() { f(); keep(); } }), acts = el('div', { className: 'acts' }, ...(more ? [act('ทำสำเนา', () => select(S.copy(k))), act('ลบชิ้นนี้', () => { S.remove(k); select(null); })] : [act(p.at.off ? 'แสดงชิ้นนี้' : 'ซ่อนชิ้นนี้', () => { S.set(k, { off: !S.places()[k].at.off }); select(k); }), act('คืนที่เดิม', () => { S.reset(k); select(k); })]));
  $('piece').replaceChildren(rows, acts, el('p', { id: 'sunk', className: 'note', role: 'status' })); refresh(); check();
}
let asked = 0; function check() { clearTimeout(asked); asked = setTimeout(() => { if (!S || !key || held || !$('sunk')) return; const l = S.sunk(key); $('sunk').textContent = l.length ? `⚠ ชิ้นนี้จมเข้าไปใน ${l.map(name).join(', ')} ลองขยับออก` : ''; }, 350); }
function outline() { const b = S && key && S.box(key); $('box').hidden = !b; if (b) Object.assign($('box').style, { left: b.x - 4 + 'px', top: b.y - 4 + 'px', width: b.w + 8 + 'px', height: b.h + 8 + 'px' }); }
function refresh() {
  if (!S) return; const at = S.places(); $('list').replaceChildren(...Object.keys(at).map((k) => el('button', { textContent: name(k), className: (k === key ? 'on ' : '') + (at[k].at.off ? 'off' : ''), onclick: () => select(k) })));
  for (const r of document.querySelectorAll('.row')) r.update?.(); $('bare').checked = !!S.layout().bare; outline(); mark();
}
sliders($('camera'), VIEW, () => S?.view(), (o) => { S.setView(o); refresh(); });
$('camreset').onclick = () => { const l = S.layout(); delete l.view; S.setLayout(l); keep(); };
$('bare').onchange = () => { const l = S.layout(); if ($('bare').checked) l.bare = true; else delete l.bare; S.setLayout(l); select(null); keep(); };

// ---- on the picture ----
let held = null; const spot = (e) => { const r = $('glass').getBoundingClientRect(); return [(e.clientX - r.left) / scale, (e.clientY - r.top) / scale]; };
$('glass').oncontextmenu = (e) => e.preventDefault();
$('glass').onpointerdown = (e) => { if (!S) return; const [x, y] = spot(e), k = e.button === 0 ? S.pick(x, y) : null; $('glass').setPointerCapture(e.pointerId); if (k) { select(k); held = S.grab(k, x, y) ? { piece: true } : null; } else held = { x, y, v: S.view(), pan: e.button === 2 }; };
$('glass').onpointermove = (e) => { if (!held) return; const [x, y] = spot(e); if (held.piece) { S.drag(x, y); outline(); } else { const dx = x - held.x, dy = y - held.y, v = held.v; if (Math.hypot(dx, dy) > 3) held.moved = true; if (!held.moved) return; S.setView(held.pan ? { panX: v.panX + dx / size[1], panY: v.panY + dy / size[2] } : { turn: v.turn + dx * 0.008, pitch: Math.min(1.38, Math.max(0.34, v.pitch + dy * 0.005)) }); refresh(); } };
$('glass').onpointerup = $('glass').onpointercancel = () => { if (!held) return; const h = held; held = null; if (h.piece) S.drop(); else if (!h.moved) select(null); keep(); };
let rolled = 0; $('glass').addEventListener('wheel', (e) => { e.preventDefault(); if (!S) return; S.setView({ zoom: Math.min(2.5, Math.max(0.5, S.view().zoom * Math.exp(-e.deltaY * 0.0008))) }); refresh(); clearTimeout(rolled); rolled = setTimeout(keep, 300); }, { passive: false });

// ---- history, save ----
let last = null; function keep() { check(); const t = now(); if (last === null || last.dish !== dish) last = { dish, t: saved }; if (t === last.t) return; past.push(last.t); next = []; last = { dish, t }; mark(); }
function step(from, to) { if (!from.length) return; to.push(now()); const t = from.pop(); last = { dish, t }; S.setLayout(JSON.parse(t)); select(key && S.places()[key] ? key : null); }
$('undo').onclick = () => step(past, next); $('redo').onclick = () => step(next, past);
function mark() { $('undo').disabled = !past.length; $('redo').disabled = !next.length; $('save').disabled = busy || !dirty(); if (dirty()) say('ยังไม่ได้บันทึก'); else if ($('state').textContent === 'ยังไม่ได้บันทึก') say(''); }
async function save() {
  if (busy || !dirty()) return; busy = true; mark(); say('กำลังบันทึก…'); const sent = now(), id = dish;
  try { const picture = S.READY.includes(id) ? await S.dishPicture() : undefined; await post('save', { dish: id, layout: JSON.parse(sent), picture }); if (dish === id) saved = sent; say('บันทึกลงเกมแล้ว'); } catch (e) { say('บันทึกไม่ได้: ' + e.message); } busy = false; $('save').disabled = !dirty();
}
$('save').onclick = save;
$('copy').onclick = async () => { const d = S.DISHES.find((x) => x.id === dish), t = `จัดจานเมนู "${d.name}" (${dish}) ตามนี้ทีเดียว: ใน public/js/layout.js ให้ LAYOUT.${dish} เป็นค่านี้ทั้งก้อน (มุมเป็นเรเดียน) แล้วรัน node --test test/rules.test.mjs และ node test/bake.mjs ${dish}\n\n${JSON.stringify(S.layout(), (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v), 1)}`; try { await navigator.clipboard.writeText(t); say('คัดลอกแล้ว วางส่งให้ Claude หรือ Antigravity ได้เลย'); } catch { prompt('คัดลอกข้อความนี้', t); } };
addEventListener('keydown', (e) => { if (!S || document.querySelector('dialog[open]')) return; const c = e.ctrlKey || e.metaKey, k = e.key.toLowerCase(); if (c && k === 's') { e.preventDefault(); save(); } else if (e.target.matches('input[type=number]')) return; else if (c && k === 'z' && !e.shiftKey) { e.preventDefault(); step(past, next); } else if (c && (k === 'y' || k === 'z')) { e.preventDefault(); step(next, past); } });
addEventListener('beforeunload', (e) => { if (dirty()) e.preventDefault(); });

// ---- the library ----
const files = () => fetch('api/files').then((r) => r.json()); let choose = null;
const seen = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) { seen.unobserve(e.target); S.picture(e.target.dataset.m).then((u) => { e.target.src = u; }).catch(() => {}); } }, { root: $('library') });
async function library(title, list, done) { choose = done; $('library').querySelector('h2').textContent = title; $('find').value = ''; $('shelf').replaceChildren(...list.map(([m, label, words]) => { const i = el('img', { alt: '' }); i.dataset.m = m; seen.observe(i); const b = el('button', { onclick() { $('library').close(); choose(m); } }, i, label); b.dataset.words = `${m} ${label} ${words ?? ''}`.toLowerCase(); return b; })); $('library').showModal(); }
$('find').oninput = () => { const q = $('find').value.trim().toLowerCase(); for (const b of $('shelf').children) b.hidden = !b.dataset.words.includes(q); };
$('find').onkeydown = (e) => { if (e.key === 'Enter') e.preventDefault(); };
const items = () => Object.keys(S.SCANS).map((m) => [m, S.ITEMS[m]?.[0] ?? m.replace(/_/g, ' '), S.SCANS[m].file ?? m]);
$('add').onclick = async () => { const { files: l } = await files(), shapes = (await Promise.all(l.filter((f) => f.startsWith('b_')).map((f) => S.shapes(f.slice(2)).catch(() => [])))).flat(); library('เพิ่มของบนจาน', [...items(), ...shapes.map((m) => [m, m.replace(/[/_]/g, ' ')])], (m) => { select(S.add(m)); keep(); }); };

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
setInterval(() => fetch('ping').catch(() => say('โปรแกรมหลังบ้านปิดไปแล้ว เปิดจากไอคอนอีกครั้ง')), 60000);
boot();
