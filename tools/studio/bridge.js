// Runs inside the game's own page, next to window.cook: shows one dish, tells what lies where, and moves it. The studio's page calls window.studio.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LAYOUT, IMPORTED } from '/js/layout.js';
import { LOOKS } from '/js/looks.js';
import { DISHES, ITEMS, READY, VERBS, VESSELS } from '/js/dishes.js';
import { SCANS, loadModels, loadShapes, partsOf, onArrival } from '/js/assets.js';
import { modelOf } from '/js/extras.js';
import { touch, marksOf, withTones } from '/js/tone.js';
import { coverFit } from '/js/backdrop.js';
import { dress, LIGHT, BACK } from '/js/dress.js';
import { newRoom, join, handle, tick, view } from '/js/room.js';
import { setVolume } from '/js/audio.js';
import { photoOf } from '/js/photo.js';
import { inspect, clearings } from '/studio/inspect.js';

while (!window.cook?.kitchen) await new Promise((r) => setTimeout(r, 50));
const k = cook.kitchen, P = Object.getPrototypeOf(k), ray = new THREE.Raycaster(), v = new THREE.Vector3(), PITCH = 0.56, WAYS = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0]].map((d) => new THREE.Vector3(...d).normalize());
k.photos = false; // the pieces are what is arranged here, also for a dish whose finished plate is a photograph
let id = null, choice = {}, told = () => {}, later = 0, drag = null, shot = 0, stops = [], at = null; // at: the cooking station on show, null = the finished plate
const hide = () => { for (const e of document.body.children) if (!e.contains(k.canvas)) e.style.visibility = 'hidden'; };
k.show = () => {}; k.layout = () => {}; hide(); new MutationObserver(hide).observe(document.body, { childList: true });
const mine = () => (LAYOUT[id] ??= {}), dish = () => DISHES.find((d) => d.id === id), draw = () => { k.stale = true; };
const fill = () => { k.stale = true; P.layout.call(k, { x: 0, y: 0, w: k.w, h: at === null ? k.h : k.h * 0.78 }); draw(); }; // at a station the game's own buttons lie below
setVolume(0);
const loose = (key) => /^(prop_|thing\d)/.test(key);
const objects = (key) => { const out = []; (loose(key) ? k.scene : k.plate)?.traverse((o) => { if (o.userData.put === key) out.push(o); }); return out; };
const point = (x, y) => { ray.setFromCamera({ x: x / k.w * 2 - 1, y: 1 - y / k.h * 2 }, k.cam); return ray; };
const extra = (key) => (/^more\d+$/.test(key) ? mine().more?.[Number(key.slice(4))] : null);
// ---- colours, light, background, what stands on the table (looks.js) ----
const look = () => (LOOKS[id] ??= {}), relook = () => { touch(); dress(k); fill(); told(); };
const tidy = (o) => { if (Array.isArray(o)) return o.length ? o.map((x) => ({ ...x })) : undefined; if (!o || typeof o !== 'object') return o; const l = Object.entries(o).map(([n, x]) => [n, tidy(x)]).filter(([, x]) => x !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)); return l.length ? Object.fromEntries(l) : undefined; };
const PLAIN = { light: 1, sat: 1, hue: 0, contrast: 1, gloss: 0, mix: 1 };
const merge = (o, more, plain) => { for (const [n, x] of Object.entries(more)) if (x === undefined || x === null || x === plain[n]) delete o[n]; else o[n] = x; return o; };
/** Where the tone of a name is kept: 'item:beef' and 'tool:knife' for the whole game, 'table' and 'piece:knife' for this dish. */
const home = (n) => { const [, kind, what] = /^(item|tool|piece):(.+)$/.exec(n) ?? []; return !kind ? [look(), 'table'] : kind === 'piece' ? [look().tones ??= {}, what] : [(LOOKS.all ??= {})[kind + 's'] ??= {}, what]; };
const drawn = (f) => k.scene.traverseVisible((o) => { if (!o.isMesh) return; const l = [o.material].flat(), m = marksOf(o); if (!m.tags.length) return; l.filter((x) => !(x.isShaderMaterial || x.isSpriteMaterial || x.isPointsMaterial)).forEach((x, i) => { if (x.visible && x.opacity > 0.02 && x.colorWrite && m.tags[i] && m.tags[i] !== 'none') f(o, x, m.tags[i], m.piece); }); });
const pixels = new WeakMap(), read = (t) => { let p = pixels.get(t); if (!p) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(t.image, 0, 0, 128, 128); pixels.set(t, p = g.getImageData(0, 0, 128, 128).data); } return p; };
/** How bright a thing is by itself (0-1, linear), so that a picked colour comes out as picked and not darker. */
function meanOf(name) {
  let sum = 0, n = 0; const c = new THREE.Color(), own = new THREE.Color(), what = /^piece:(.+)$/.exec(name)?.[1];
  drawn((o, m, tag, piece) => { if (what ? piece !== what : tag !== name) return; const uv = o.geometry.attributes.uv, col = m.vertexColors && o.geometry.attributes.color, count = o.geometry.attributes.position.count, step = Math.max(1, Math.floor(count / 200)); let p = null; try { p = m.map?.image && uv && read(m.map); } catch { /* a picture that cannot be read counts as white */ }
    for (let i = 0; i < count; i += step) { own.copy(m.color ?? c.set(1, 1, 1)); if (col) own.multiply(c.fromBufferAttribute(col, i)); if (p) { const w = (x) => Math.min(127, Math.floor((x - Math.floor(x)) * 128)), a = (w(m.map.flipY ? 1 - uv.getY(i) : uv.getY(i)) * 128 + w(uv.getX(i))) * 4; own.multiply(c.setRGB(p[a] / 255, p[a + 1] / 255, p[a + 2] / 255, THREE.SRGBColorSpace)); } sum += 0.2126 * own.r + 0.7152 * own.g + 0.0722 * own.b; n++; } });
  return n ? Math.min(1, Math.max(0.01, sum / n)) : 0.3;
}
/** After one of a numbered row is gone the colours of the later ones move up with them. */
const closeUp = (row, i) => { const t = look().tones; if (!t) return; const n = {}; for (const [key, x] of Object.entries(t)) { const j = key.startsWith(row) ? Number(key.slice(row.length)) : -1; if (j === i) continue; n[j > i ? row + (j - 1) : key] = x; } look().tones = n; };
const thing = (key) => (/^thing\d+$/.test(key) ? look().things?.[Number(key.slice(5))] : null), here = () => (at === null ? 'plate' : 'cook');
const words = (o) => (typeof o === 'string' ? [o.replace(/^@/, '')] : o && typeof o === 'object' ? Object.values(o).flatMap(words) : []);
const parts = () => [...new Set([...words(dish().slots), ...words(dish().steps), ...(dish().look[2] ?? [])])].filter((x) => ITEMS[x]);
function desc() {
  const garnish = choice.garnish === undefined ? undefined : choice.garnish || undefined, d = { ...cook.dishDesc(id, choice.picks ?? {}, garnish, id === 'steak' ? { sear: 4 } : undefined), still: true };
  if (choice.garnish === '') d.garnish = null; return d;
}
const put = (key, o) => { if (loose(key)) { const t = thing(key); if (t) Object.assign(t, o); else { const p = (look().props ??= {}), n = key.slice(5); p[n] = { ...p[n], ...o }; if (o.off === false) delete p[n].off; } return; } const e = extra(key); if (e) Object.assign(e, o); else { const p = (mine().pieces ??= {}); p[key] = { ...p[key], ...o }; } };
const back = () => { if (at === null) return; at = null; k.show = () => {}; };
const api = window.studio = {
  THREE, ITEMS, DISHES, READY, SCANS, IMPORTED, parts,
  onChange(f) { told = f; },
  open(dishId, c = {}) { if (id !== dishId) stops = []; id = dishId; choice = c; back(); P.show.call(k, desc()); fill(); told(); loadModels(parts()); },
  rebuild() { if (!id || at !== null) return; k.desc = desc(); k.replated(); api.look(); told(); },
  look() { const w = mine().view ?? {}; k.plate.rotation.y = w.turn ?? (id === 'steak' ? 0.15 : 0); k.resetView(true); k.arrange(); draw(); },
  view() { return { turn: id === 'steak' ? 0.15 : 0, pitch: PITCH, zoom: 1, panX: 0, panY: 0, ...mine().view }; },
  setView(o) { mine().view = { ...mine().view, ...o }; api.look(); },
  resize: fill,
  layout: () => structuredClone(mine()), setLayout(l) { LAYOUT[id] = structuredClone(l); api.rebuild(); },
  /** Everything that can be saved: the plate, the look of this dish, the colours of the whole game. */
  state: () => ({ layout: api.layout(), look: tidy(look()) ?? {}, all: tidy(LOOKS.all) ?? {} }),
  setState(s) { const l = JSON.stringify(mine()) !== JSON.stringify(s.layout); LOOKS[id] = structuredClone(s.look); LOOKS.all = structuredClone(s.all); LAYOUT[id] = structuredClone(s.layout); if (l) api.rebuild(); relook(); },
  light: () => ({ ...LIGHT, ...look().light }), setLight(o) { merge(look().light ??= {}, o, LIGHT); relook(); },
  back: () => ({ ...BACK, ...look().back }), setBack(o) { merge(look().back ??= {}, o, BACK); relook(); },
  plain(part) { delete look()[part]; relook(); },
  tone(name) { const [o, key] = home(name); return { ...PLAIN, ...o[key] }; },
  setTone(name, t) { const [o, key] = home(name); if (t.pick && !o[key]?.pick) t = { ...t, mean: Math.round(meanOf(name) * 1000) / 1000 }; if (t.pick === null) t = { ...t, mix: null, mean: null }; merge(o[key] ??= {}, t, PLAIN); if (!Object.keys(o[key]).length) delete o[key]; relook(); },
  resetTone(name) { const [o, key] = home(name); delete o[key]; relook(); },
  /** Light, background and table all at once, in place of what this dish had; pieces and what stands on the table stay. `tones`: colours of single pieces to put on as well. */
  wear({ light, back, table, tones }) {
    const l = look(); delete l.light; delete l.back; delete l.table; if (light) merge(l.light = {}, light, LIGHT); if (back) merge(l.back = {}, back, BACK); if (tones) l.tones = { ...l.tones, ...structuredClone(tones) };
    relook(); if (table) api.setTone('table', table);
  },
  /** What another dish wears, ready for wear(); a piece's own colour only if this dish has a piece of the same name. */
  wornBy(other) { const l = tidy(LOOKS[other]) ?? {}, here = api.places(), tones = Object.fromEntries(Object.entries(l.tones ?? {}).filter(([n]) => here[n] && !/^(more|thing)\d/.test(n))); return { ...(l.light && { light: l.light }), ...(l.back && { back: l.back }), ...(l.table && { table: l.table }), ...(Object.keys(tones).length && { tones }) }; },
  /** Moves pieces as seen on the screen: to the right and towards the viewer. */
  nudge(keys, right, near) {
    const e = k.cam.matrixWorld.elements, n = Math.hypot(e[0], e[2]) || 1, rx = e[0] / n, rz = e[2] / n, wx = rx * right - rz * near, wz = rz * right + rx * near, all = { ...api.places(), ...api.table() }, a = k.plate?.rotation.y ?? 0, to = [];
    for (const key of keys) { const p = all[key]?.at, o = objects(key)[0]; if (p?.x === undefined) continue; let dx = wx * Math.cos(a) - wz * Math.sin(a), dz = wx * Math.sin(a) + wz * Math.cos(a), most = 2.5; if (loose(key)) { most = 6; if (o) { const q = o.parent.worldToLocal(new THREE.Vector3(wx, 0, wz)).sub(o.parent.worldToLocal(new THREE.Vector3())); dx = q.x; dz = q.z; } } const in1 = (x) => Math.round(Math.min(most, Math.max(-most, x)) * 1000) / 1000; to.push([key, { x: in1(p.x + dx), z: in1(p.z + dz) }]); }
    api.setAll(to); return to.map(([key]) => key);
  },
  /** The picture as it is on the screen now. */
  shot(most = 900) {
    coverFit(k.market, k.w / k.h); withTones(k.scene, k.dish, () => k.renderer.render(k.scene, k.cam)); const s = Math.min(1, most / Math.max(k.canvas.width, k.canvas.height)), c = document.createElement('canvas'); c.width = Math.round(k.canvas.width * s); c.height = Math.round(k.canvas.height * s);
    const g = c.getContext('2d'); g.filter = k.canvas.style.filter || 'none'; g.drawImage(k.canvas, 0, 0, c.width, c.height); return c.toDataURL('image/webp', 0.9); // drawn and copied in one go: the canvas is empty again afterwards
  },
  /** The finished plate as state `s` would show it, once its models are here; then everything is as before. */
  async pictureOf(s, most) {
    const was = api.state(), heard = told, fx = k.effects, dishNow = id, nap = (ms) => new Promise((ok) => setTimeout(ok, ms)); told = () => {}; k.effects = false; // no steam: two pictures of the same plate have to be the same
    const need = [...(s.layout.more ?? []), ...(s.look.things ?? [])].map((e) => e.model);
    try { await Promise.all([loadModels(need.filter((m) => !m.includes('/'))), loadShapes([...new Set(need.filter((m) => m.includes('/')).map((m) => m.split('/')[0]))])]).catch(() => {}); if (id === dishNow) api.setState(s); await nap(400); let a = api.shot(most); for (let i = 0; i < 6; i++) { await nap(250); const b = api.shot(most); if (a === b) break; a = b; } return a; } finally { k.effects = fx; if (id === dishNow) api.setState(was); told = heard; told(); }
  },
  /** The ingredients, tools and table top in the picture now: { tag: [pieces it is in] }. */
  tags() { const l = {}; drawn((o, m, tag, piece) => { (l[tag] ??= new Set()).add(piece); }); return Object.fromEntries(Object.entries(l).map(([t, s]) => [t, [...s].filter(Boolean)])); },
  /** What is under the pointer: the piece that can be moved, if any, and what it is made of. */
  hit(x, y) {
    for (const h of point(x, y).intersectObject(k.scene, true)) { let o = h.object; if (!o.isMesh) continue; for (; o && o.visible; o = o.parent); if (o) continue; const l = [h.object.material].flat(), m = l[h.face?.materialIndex ?? 0] ?? l[0]; if (!m.visible || m.opacity < 0.1 || !m.colorWrite || m.isShaderMaterial) continue; const { tags, piece } = marksOf(h.object); if (piece || tags[0]) return { piece, tag: tags[Math.min(tags.length - 1, h.face?.materialIndex ?? 0)] }; }
    return null;
  },
  /** What stands on the table in this scene, like places(). */
  table() {
    const out = {}, see = (o, on) => { if (!o) return; if (o.userData.prop) { if (on) { const [x, z] = o.userData.home, base = { x, z, turn: 0, size: 1 }; out['prop_' + o.userData.prop] = { base, at: { ...base, ...look().props?.[o.userData.prop] } }; } return; } for (const c of o.children) see(c, on && o.visible); };
    see(k.props, true); see(k.hero, true); (look().things ?? []).forEach((e, i) => { if (e.at === here()) out['thing' + i] = { base: { x: 0, z: 0, turn: 0, tip: 0, roll: 0, size: 0.6 }, at: { x: 0, z: 0, turn: 0, tip: 0, roll: 0, size: 1, ...e } }; }); return out;
  },
  addThing(model) { const p = point(k.w * 0.24, k.h * (at === null ? 0.3 : 0.2)).ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()) ?? v.set(-1.8, 0, -1.6), l = (look().things ??= []), r = (n) => Math.round(Math.min(6, Math.max(-6, n)) * 100) / 100; l.push({ model, at: here(), x: r(p.x), z: r(p.z), turn: 0, tip: 0, roll: 0, size: 0.6 }); relook(); return 'thing' + (l.length - 1); },
  /** The cooking stations of this dish, played to by a cook who does everything right. */
  async stations() {
    if (stops.length || !READY.includes(id)) return stops.map((s) => s.name); const { perfect } = await import('/studio/perfect.js'), d = dish(), r = newRoom('1234', 0), l = [], seen = new Set(); join(r, { token: 'aaaaaaaa', name: 'a' }, 0); join(r, { token: 'bbbbbbbb', name: 'b' }, 0);
    handle(r, 0, { t: 'set', mode: 'mix' }, 0); handle(r, 0, { t: 'set', dish: d.id, level: 1 }, 0); r.seed = 5; handle(r, 0, { t: 'start', n: 0 }, 0); tick(r, 4000); const holder = view(r, 0, 4000).holder, x = view(r, holder, 4000), ck = 1 - holder; tick(r, 60000); let seq = 0;
    for (const a of perfect(x.recipe.task, x.recipe.answer)) {
      const w = r.round.work.at, s = x.recipe.task.steps[w];
      if (a.k === 'done' && s && !['pick', 'plate'].includes(s.kind) && !seen.has(w)) { seen.add(w); const n = s.kind === 'chop' ? 'เขียง' : s.kind === 'season' ? 'ปรุงรส' : `${VESSELS[s.vessel] ?? 'ถาด'} ${VERBS[s.verb]?.name ?? VERBS[s.verb]?.do ?? ''}`, no = l.filter((o) => o.kind === n).length + 1; l.push({ kind: n, name: no > 1 ? `${n} ${no}` : n, v: structuredClone(view(r, ck, 60000)) }); }
      handle(r, ck, { t: 'act', n: r.n, seq: ++seq, a }, 60000);
    }
    stops = l; return l.map((s) => s.name);
  },
  /** Shows a cooking station by its number, or the finished plate again (null). */
  station(i) {
    if (i === null) { api.open(id, choice); return; } const s = stops[i]; at = i; let shown = false; k.show = (d) => { shown = true; s.desc = d; P.show.call(k, d); };
    cook.S.status = 'open'; cook.net.on.message({ t: 'view', v: structuredClone(s.v) }); if (!shown && s.desc) P.show.call(k, s.desc); fill(); told();
  },
  get at() { return at; },
  places: () => k.plate?.userData.places ?? {},
  /** One or several pieces, [[key, change], ...]: the plate is laid again only once. */
  setAll(l) { for (const [key, o] of l) put(key, o); if (l.some(([key]) => loose(key))) relook(); if (l.some(([key]) => !loose(key))) api.rebuild(); },
  set: (key, o) => api.setAll([[key, o]]),
  reset(key) { if (loose(key)) { if (look().props) delete look().props[key.slice(5)]; relook(); return; } if (mine().pieces) delete mine().pieces[key]; api.rebuild(); },
  add(model) { const m = (mine().more ??= []); m.push({ model, x: 0, z: 0.2, turn: 0, tip: 0, roll: 0, size: 0.6 }); api.rebuild(); return `more${m.length - 1}`; },
  copy(key) { const t = thing(key); if (t) { look().things.push({ ...t, x: t.x + 0.4, z: t.z + 0.2 }); relook(); return 'thing' + (look().things.length - 1); } const e = extra(key); if (!e) return null; mine().more.push({ ...e, x: e.x + 0.25, z: e.z + 0.15 }); api.rebuild(); return `more${mine().more.length - 1}`; },
  remove(key) { if (thing(key)) { const i = Number(key.slice(5)); look().things.splice(i, 1); closeUp('thing', i); relook(); return; } closeUp('more', Number(key.slice(4))); touch(); mine().more.splice(Number(key.slice(4)), 1); api.rebuild(); },
  box(key) {
    const l = objects(key); if (!l.length) return null; const b = new THREE.Box3(); for (const o of l) b.expandByObject(o); let x0 = 9e9, y0 = 9e9, x1 = -9e9, y1 = -9e9;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).project(k.cam); const x = (v.x + 1) / 2 * k.w, y = (1 - v.y) / 2 * k.h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  },
  /** Which other pieces this one is sunk into. Its low points: below them that piece's underside, above them more of it, and no short way out. */
  sunk(key) {
    const mine = objects(key), far = new THREE.Vector3(), out = new Set(); if (!mine.length) return []; k.plate.updateMatrixWorld(true);
    const meshes = (l) => { const m = []; for (const o of l) o.traverse((x) => { if (x.isMesh && x.visible && x.name !== 'jus' && x.material.depthWrite !== false) m.push(x); }); return m; };
    const low = (l) => meshes(l).flatMap((m) => { const P = m.geometry.attributes.position, s = Math.max(1, Math.floor(P.count / 4000)), b = new THREE.Box3().setFromObject(m), cell = new Map(); for (let i = 0; i < P.count; i += s) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const c = Math.round((v.x - b.min.x) / (b.max.x - b.min.x || 1) * 5) + ',' + Math.round((v.z - b.min.z) / (b.max.z - b.min.z || 1) * 5); if (!cell.has(c) || cell.get(c).y > v.y) cell.set(c, v.clone()); } return [...cell.values()]; });
    const inside = (points, m) => { const sides = [m.material].flat().map((x) => [x, x.side]); for (const [x] of sides) x.side = THREE.DoubleSide; const hit = (p, d) => { ray.set(p, d); return ray.intersectObject(m, false)[0]; }; try { return points.some((p) => { const h = hit(p, WAYS[0]); return h && far.copy(h.face.normal).transformDirection(m.matrixWorld).y < 0 && WAYS.every((d) => (hit(p, d)?.distance ?? 9) > 0.06) && hit(p, WAYS[1]); }); } finally { for (const [x, s] of sides) x.side = s; } };
    const near = (a, b) => new THREE.Box3().setFromObject(a).intersectsBox(new THREE.Box3().setFromObject(b)), own = meshes(mine), points = low(mine);
    for (const other of Object.keys(api.places())) { if (other === key) continue; const l = objects(other), theirs = meshes(l).filter((m) => own.some((o) => near(m, o))); if (theirs.length && (theirs.some((m) => inside(points, m)) || own.some((o) => inside(low(l), o)))) out.add(other); }
    return [...out];
  },
  /** What hangs in the air, is sunk into another piece or sticks out over the edge: see inspect.js. */
  inspect: () => (k.plate && at === null ? inspect(k.plate) : []),
  /**
   * Sets down what inspect() finds, one small move at a time. A move stays only if it leaves fewer problems, no new one and none worse; else everything goes back.
   * `tell(n)` before each try. Returns { moved: [keys], left: [problems] }.
   */
  async settle(tell = () => {}, until = 30000) {
    const heard = told, start = performance.now(), dishNow = id, same = (a, b) => a.key === b.key && a.kind === b.kind && a.into === b.into, moved = new Set(), hopeless = []; let left = api.inspect(), n = 0; told = () => {};
    const local = ([x, z]) => { const a = k.plate.rotation.y, c = Math.cos(a), s = Math.sin(a); return [x * c - z * s, x * s + z * c]; }, push = (key, way, far, air) => { const p = api.places()[key]?.at; if (p?.x === undefined || !way) return null; const [x, z] = local(way), r = Math.hypot(x, z) || 1, m = (r * far + air) / r; return { x: p.x + x * m, z: p.z + z * m }; };
    /** The moves worth trying for one problem, smallest first; the slow ones are worked out only when their turn comes. */
    function* tries(f) {
      const keys = [f.key, ...(f.into && f.into !== f.key ? [f.into] : [])]; for (const far of f.way ? [1, 1.6] : []) for (const key of keys) yield [key, push(key, key === f.key ? f.way : f.way.map((q) => -q), far, 0.03)];
      const p = api.places()[f.key]; if (f.kind === 'air' && p && ['tip', 'roll'].some((q) => p.at[q] !== undefined && Math.abs(p.at[q] - p.base[q]) > 0.01)) yield [f.key, { tip: p.base.tip, roll: p.base.roll }];
      for (const key of keys) for (const way of clearings(k.plate, key)) yield [key, push(key, way, 1, 0)];
    }
    try {
      for (let f; (f = left.find((x) => !hopeless.some((y) => same(x, y)))) && performance.now() - start < until;) {
        let ok = false; for (const [key, to] of tries(f)) { if (!to) continue; if (performance.now() - start > until) break; tell(++n); await new Promise((r) => setTimeout(r, 30)); if (id !== dishNow || at !== null) return { moved: [], left: [] };
          const was = api.layout(); api.set(key, to); const l = api.inspect(); if (l.length < left.length && l.every((x) => left.some((y) => same(x, y) && x.by < y.by + 0.03))) { left = l; moved.add(key); ok = true; break; } api.setLayout(was); }
        if (!ok) hopeless.push(f);
      }
    } finally { told = heard; told(); }
    return { moved: [...moved], left };
  },
  // While it is dragged the piece itself moves; once it is let go the plate is laid again, so it comes to rest on whatever is there.
  grab(key, x, y) { const o = { ...api.places(), ...api.table() }[key]?.at, l = objects(key); if (!o || o.x === undefined || !l.length) return false; const b = new THREE.Box3(); for (const o of l) b.expandByObject(o); const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(b.min.y + b.max.y) / 2), from = point(x, y).ray.intersectPlane(plane, new THREE.Vector3()); if (!from) return false; drag = { key, plane, from, at: { ...o }, l: l.map((o) => [o, o.position.clone()]), dx: 0, dz: 0 }; return true; },
  drag(x, y) {
    if (!drag) return; const p = point(x, y).ray.intersectPlane(drag.plane, v); if (!p) return; const a = k.plate?.rotation.y ?? 0, wx = p.x - drag.from.x, wz = p.z - drag.from.z, far = Math.min(1, (loose(drag.key) ? 8 : 3) / (Math.hypot(wx, wz) || 1));
    if (loose(drag.key)) { const up = drag.l[0][0].parent, a = up.worldToLocal(drag.from.clone()), b = up.worldToLocal(p.clone()); drag.dx = (b.x - a.x) * far; drag.dz = (b.z - a.z) * far; for (const [o, s] of drag.l) o.position.set(s.x + drag.dx, s.y, s.z + drag.dz); draw(); return; }
    drag.dx = (wx * Math.cos(a) - wz * Math.sin(a)) * far; drag.dz = (wx * Math.sin(a) + wz * Math.cos(a)) * far; for (const [o, s] of drag.l) o.position.set(s.x + drag.dx, s.y, s.z + drag.dz); draw();
  },
  drop() { if (!drag) return; const d = drag; drag = null; if (d.dx || d.dz) api.set(d.key, { x: d.at.x + d.dx, z: d.at.z + d.dz }); },
  async picture(model) { if (ITEMS[model] && !model.includes('/')) await loadModels([model]); else if (SCANS[model]) await loadModels([model]); else await loadShapes([model.split('/')[0]]); const key = 'm' + model; return k.thumb(key, () => { const g = new THREE.Group(), p = modelOf(model); if (p) g.add(new THREE.Mesh(...p)); return g; }, 128); },
  async itemPicture(x) { await loadModels([x]); return k.itemPic(x); },
  async shapes(name) { await loadShapes([name]); return Object.entries(partsOf(name) ?? {}).filter(([, g]) => g.userData.mat).map(([n]) => `${name}/${n}`); },
  async convert(buffer, up) { const { convert } = await import('/studio/convert.js'), r = await convert(buffer, up), { scene } = await new GLTFLoader().parseAsync(r.glb.buffer.slice(0), ''); return { ...r, picture: k.thumb('import' + shot++, () => scene, 384) }; },
  /** The picture of another dish, once its models have come and nothing in it changes any more. */
  async otherPicture(which) { const nap = () => new Promise((ok) => setTimeout(ok, 700)); let a = await api.dishPicture(which); for (let i = 0; i < 12; i++) { await nap(); const b = await api.dishPicture(which); if (b === a) break; a = b; } return a; },
  async dishPicture(which = id) { await photoOf(which)?.wait; const d = cook.dishDesc(which); k.thumbs.delete('d' + which); const url = k.dishPic(which, d.look, d.foods, d.garnish); return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); draw(); ok(c.toDataURL('image/webp', 0.88)); }; i.onerror = no; i.src = url; }); },
};
onArrival(() => { clearTimeout(later); later = setTimeout(() => { if (!drag) api.rebuild(); }, 120); });
addEventListener('resize', () => setTimeout(() => id && fill(), 60));
parent.postMessage('studio-ready', location.origin);
