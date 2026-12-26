// Runs inside the game's own page, next to window.cook: shows one dish, tells what lies where, and moves it. The studio's page calls window.studio.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { LAYOUT, IMPORTED } from '/js/layout.js';
import { DISHES, ITEMS, READY } from '/js/dishes.js';
import { SCANS, loadModels, loadShapes, partsOf, onArrival } from '/js/assets.js';
import { modelOf } from '/js/extras.js';

while (!window.cook?.kitchen) await new Promise((r) => setTimeout(r, 50));
const k = cook.kitchen, P = Object.getPrototypeOf(k), ray = new THREE.Raycaster(), v = new THREE.Vector3(), PITCH = 0.56, WAYS = [[0, -1, 0], [0, 1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0.7, 0.7, 0], [-0.7, 0.7, 0]].map((d) => new THREE.Vector3(...d).normalize());
let id = null, choice = {}, told = () => {}, later = 0, drag = null, shot = 0;
const hide = () => { for (const e of document.body.children) if (!e.contains(k.canvas)) e.style.visibility = 'hidden'; };
k.show = () => {}; k.layout = () => {}; hide(); new MutationObserver(hide).observe(document.body, { childList: true });
const mine = () => (LAYOUT[id] ??= {}), dish = () => DISHES.find((d) => d.id === id), draw = () => { k.stale = true; };
const fill = () => { k.stale = true; P.layout.call(k, { x: 0, y: 0, w: k.w, h: k.h }); draw(); };
const objects = (key) => { const out = []; k.plate?.traverse((o) => { if (o.userData.put === key) out.push(o); }); return out; };
const point = (x, y) => { ray.setFromCamera({ x: x / k.w * 2 - 1, y: 1 - y / k.h * 2 }, k.cam); return ray; };
const extra = (key) => (/^more\d+$/.test(key) ? mine().more?.[Number(key.slice(4))] : null);
const words = (o) => (typeof o === 'string' ? [o.replace(/^@/, '')] : o && typeof o === 'object' ? Object.values(o).flatMap(words) : []);
const parts = () => [...new Set([...words(dish().slots), ...words(dish().steps), ...(dish().look[2] ?? [])])].filter((x) => ITEMS[x]);
function desc() {
  const garnish = choice.garnish === undefined ? undefined : choice.garnish || undefined, d = { ...cook.dishDesc(id, choice.picks ?? {}, garnish, id === 'steak' ? { sear: 4 } : undefined), still: true };
  if (choice.garnish === '') d.garnish = null; return d;
}
const api = window.studio = {
  THREE, ITEMS, DISHES, READY, SCANS, IMPORTED, parts,
  onChange(f) { told = f; },
  open(dishId, c = {}) { id = dishId; choice = c; P.show.call(k, desc()); fill(); told(); loadModels(parts()); },
  rebuild() { if (!id) return; k.desc = desc(); k.replated(); api.look(); told(); },
  look() { const w = mine().view ?? {}; k.plate.rotation.y = w.turn ?? (id === 'steak' ? 0.15 : 0); k.resetView(true); k.arrange(); draw(); },
  view() { return { turn: id === 'steak' ? 0.15 : 0, pitch: PITCH, zoom: 1, panX: 0, panY: 0, ...mine().view }; },
  setView(o) { mine().view = { ...mine().view, ...o }; api.look(); },
  resize: fill,
  layout: () => structuredClone(mine()), setLayout(l) { LAYOUT[id] = structuredClone(l); api.rebuild(); },
  places: () => k.plate?.userData.places ?? {},
  set(key, o) { const e = extra(key); if (e) Object.assign(e, o); else { const p = (mine().pieces ??= {}); p[key] = { ...p[key], ...o }; } api.rebuild(); },
  reset(key) { if (mine().pieces) delete mine().pieces[key]; api.rebuild(); },
  add(model) { const m = (mine().more ??= []); m.push({ model, x: 0, z: 0.2, turn: 0, tip: 0, roll: 0, size: 0.6 }); api.rebuild(); return `more${m.length - 1}`; },
  copy(key) { const e = extra(key); if (!e) return null; mine().more.push({ ...e, x: e.x + 0.25, z: e.z + 0.15 }); api.rebuild(); return `more${mine().more.length - 1}`; },
  remove(key) { mine().more.splice(Number(key.slice(4)), 1); api.rebuild(); },
  pick(x, y) { for (const h of point(x, y).intersectObject(k.plate, true)) { let o = h.object; while (o && o !== k.plate) { if (o.userData.put) return o.userData.put; o = o.parent; } return null; } return null; },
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
  // While it is dragged the piece itself moves; once it is let go the plate is laid again, so it comes to rest on whatever is there.
  grab(key, x, y) { const at = api.places()[key]?.at, l = objects(key); if (!at || at.x === undefined || !l.length) return false; const b = new THREE.Box3(); for (const o of l) b.expandByObject(o); const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(b.min.y + b.max.y) / 2), from = point(x, y).ray.intersectPlane(plane, new THREE.Vector3()); if (!from) return false; drag = { key, plane, from, at: { ...at }, l: l.map((o) => [o, o.position.clone()]), dx: 0, dz: 0 }; return true; },
  drag(x, y) {
    if (!drag) return; const p = point(x, y).ray.intersectPlane(drag.plane, v); if (!p) return; const a = k.plate.rotation.y, wx = p.x - drag.from.x, wz = p.z - drag.from.z, far = Math.min(1, 3 / (Math.hypot(wx, wz) || 1));
    drag.dx = (wx * Math.cos(a) - wz * Math.sin(a)) * far; drag.dz = (wx * Math.sin(a) + wz * Math.cos(a)) * far; for (const [o, s] of drag.l) o.position.set(s.x + drag.dx, s.y, s.z + drag.dz); draw();
  },
  drop() { if (!drag) return; const d = drag; drag = null; if (d.dx || d.dz) api.set(d.key, { x: d.at.x + d.dx, z: d.at.z + d.dz }); },
  async picture(model) { if (ITEMS[model] && !model.includes('/')) await loadModels([model]); else if (SCANS[model]) await loadModels([model]); else await loadShapes([model.split('/')[0]]); const key = 'm' + model; return k.thumb(key, () => { const g = new THREE.Group(), p = modelOf(model); if (p) g.add(new THREE.Mesh(...p)); return g; }, 128); },
  async itemPicture(x) { await loadModels([x]); return k.itemPic(x); },
  async shapes(name) { await loadShapes([name]); return Object.entries(partsOf(name) ?? {}).filter(([, g]) => g.userData.mat).map(([n]) => `${name}/${n}`); },
  async convert(buffer, up) { const { convert } = await import('/studio/convert.js'), r = await convert(buffer, up), { scene } = await new GLTFLoader().parseAsync(r.glb.buffer.slice(0), ''); return { ...r, picture: k.thumb('import' + shot++, () => scene, 384) }; },
  dishPicture() { const d = cook.dishDesc(id); k.thumbs.delete('d' + id); const url = k.dishPic(id, d.look, d.foods, d.garnish); return new Promise((ok, no) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d').drawImage(i, 0, 0); draw(); ok(c.toDataURL('image/webp', 0.88)); }; i.onerror = no; i.src = url; }); },
};
onArrival(() => { clearTimeout(later); later = setTimeout(() => { if (!drag) api.rebuild(); }, 120); });
addEventListener('resize', () => setTimeout(() => id && fill(), 60));
parent.postMessage('studio-ready', location.origin);
