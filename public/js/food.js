// Shapes of food that simple solids cannot give: noodles, leaves, wedges, slices, shreds, cut meat.
// Noodles lie in the xy plane, thin in z. Leaves grow from 0 to 1 along +y. Slices are round about y.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ITEMS } from './dishes.js';
import { mat, rng } from './textures.js';

const TAU = Math.PI * 2, cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const col = (c) => new THREE.Color(c);
const cross = (key, make) => once(key, () => { const g = make(); g.userData.cross = true; return g; }); // gets the drawn inside of its vegetable
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function build(pos, uv, color, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
// A grid of (cols+1) x (rows+1) points; at(u, v) gives { p: [x, y, z], c: Color }.
function sheet(cols, rows, at) {
  const pos = [], uv = [], color = [], index = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols, v = j / rows, { p, c } = at(u, v);
    pos.push(...p); uv.push(u, v); color.push(c.r, c.g, c.b);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, d = a + cols + 1, e = d + 1;
    index.push(a, b, d, b, e, d);
  }
  return build(pos, uv, color, index);
}
// Sweep an oval (w across in the plane, h up in z) along points; `size(v)` tapers it.
function sweep(points, w, h, sides, colour, size = () => 1) {
  const n = points.length - 1;
  return sheet(sides, n, (u, v) => {
    const k = Math.round(v * n), p = points[k], q = points[Math.min(n, k + 1)], o = points[Math.max(0, k - 1)];
    const dx = q.x - o.x, dy = q.y - o.y, l = Math.hypot(dx, dy) || 1, a = -u * TAU, s = size(v), cs = Math.cos(a) * w * s;
    return { p: [p.x - (dy / l) * cs, p.y + (dx / l) * cs, p.z + Math.sin(a) * h * s], c: colour(v, u) };
  });
}
// Give an existing geometry colours from position and normal.
function tint(g, colour) {
  const p = g.attributes.position, n = g.attributes.normal, out = [];
  for (let i = 0; i < p.count; i++) { const c = colour(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)); out.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(out, 3));
  return g;
}
const join = (list) => mergeGeometries(list.map((g) => (g.index ? g : (g.setIndex([...Array(g.attributes.position.count).keys()]), g))));

// ---------- noodles
const NOODLE = {
  thin_noodle: { n: 5, w: 0.021, h: 0.016, len: 2.5, curl: 3.4 }, egg_noodle: { n: 5, w: 0.026, h: 0.026, len: 2.5, curl: 5 },
  spaghetti: { n: 5, w: 0.025, h: 0.025, len: 2.6, curl: 2.8 }, glass_noodle: { n: 7, w: 0.014, h: 0.014, len: 2.6, curl: 4 },
  fettuccine: { n: 3, w: 0.062, h: 0.016, len: 2.4, curl: 3.4, wave: 0.06 }, udon: { n: 3, w: 0.052, h: 0.05, len: 2.2, curl: 3.2 }, wide_noodle: { n: 1, w: 0.17, h: 0.014, len: 1.9, curl: 2.4, wave: 0.07 },
};
function strandPath(r, len, curl, wave, segs) {
  const pts = [], f1 = 1 + r() * 1.4, f2 = r() * TAU, f3 = r() * TAU, side = r() < 0.5 ? -1 : 1;
  let x = 0, y = 0, a = r() * TAU;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    pts.push(new THREE.Vector3(x, y, Math.sin(t * TAU * f1 + f3) * wave + Math.sin(t * TAU * 3.1 + f2) * wave * 0.35));
    a += (side * curl * (0.75 + 0.7 * Math.sin(t * TAU * f1 + f2)) * len) / segs / 1.6;
    x += (Math.cos(a) * len) / segs; y += (Math.sin(a) * len) / segs;
  }
  const c = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(pts.length);
  return pts.map((p) => p.sub(c));
}
function sprout() {
  const r = rng('sprout'), stem = col('#f7f3e4'), root = col('#d9c89c'), bean = col('#d8cf5e');
  return join([0, 1, 2, 3].map((i) => {
    const a = r() * TAU, bend = 0.5 + r() * 0.8, L = 0.75, pts = [];
    for (let k = 0; k <= 12; k++) { const t = k / 12 - 0.5, y = t * L, x = bend * t * t * 0.5; pts.push(new THREE.Vector3(x * Math.cos(a) - y * Math.sin(a) + (r() - 0.5) * 0.02 + (i % 2 - 0.5) * 0.24, x * Math.sin(a) + y * Math.cos(a) + ((i >> 1) - 0.5) * 0.24, Math.sin(k + i) * 0.012)); }
    return sweep(pts, 0.036, 0.036, 6, (v) => (v > 0.86 ? bean : v < 0.16 ? root : stem), (v) => (v > 0.86 ? 1.75 - Math.abs(v - 0.94) * 9 : v < 0.2 ? 0.25 + v * 3.7 : 1));
  }));
}
// Beside photographs: thinner, longer strands that loop back on themselves.
const FINE = { thin_noodle: { n: 10, w: 0.0155, h: 0.0085, len: 2.9, curl: 5.2, segs: 40, wave: 0.045, by: 3 }, egg_noodle: { n: 8, w: 0.016, h: 0.015, len: 2.9, curl: 6.2, segs: 40, wave: 0.05, by: 2 } };
export const hasFine = (id) => id in FINE;
export const noodleGeo = (id, fine = false) => once('n' + id + (fine ? '+' : ''), () => {
  if (id === 'sprout') return sprout();
  const o = (fine && FINE[id]) || (NOODLE[id] ?? NOODLE.thin_noodle), r = rng(id), base = col('#ffffff'), edge = col('#e9dfcf');
  if (o.by) { let path = null, off = null; // in a pan they lie in hanks: two or three side by side, then others across them
    return join(Array.from({ length: o.n }, (_, i) => { if (i % o.by === 0) { path = strandPath(r, o.len * (0.85 + r() * 0.3), o.curl, o.wave, o.segs); off = [(r() - 0.5) * 0.34, (r() - 0.5) * 0.34, (r() - 0.5) * 0.1]; } const side = (i % o.by - (o.by - 1) / 2) * o.w * 3.1 * (0.8 + r() * 0.7), f = r() * TAU, grow = 1 + side * 1.2 + (r() - 0.5) * 0.12, from = Math.floor(r() * 5), to = Math.floor(r() * 5);
      return sweep(path.map((p, k) => { const q = path[Math.min(path.length - 1, k + 1)], e = path[Math.max(0, k - 1)], l = Math.hypot(q.x - e.x, q.y - e.y) || 1, s = side * (0.5 + 1.1 * Math.sin(k * 0.17 + f)); return new THREE.Vector3(p.x * grow - (q.y - e.y) / l * s, p.y * grow + (q.x - e.x) / l * s, p.z + 0.02 * Math.sin(k * 0.3 + f)); }).slice(from, path.length - to), o.w, o.h, 6, () => base).translate(...off); })); }
  return join(Array.from({ length: o.n }, () => sweep(strandPath(r, o.len * (0.85 + r() * 0.3), o.curl, o.wave ?? 0.05, o.segs ?? (id === 'wide_noodle' ? 28 : 22)), o.w, o.h, id === 'wide_noodle' ? 8 : 5, (v, u) => (id === 'wide_noodle' && Math.abs(Math.cos(u * TAU)) > 0.9 ? edge : base))
    .translate((r() - 0.5) * 0.3, (r() - 0.5) * 0.3, (r() - 0.5) * 0.06)));
});
export function noodleMat(id, color = ITEMS[id][2]) {
  if (id === 'sprout') return mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.32 });
  if (id === 'glass_noodle') return mat(color, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.08, transparent: true, opacity: 0.62, depthWrite: false });
  return mat(color, { vertexColors: true, side: THREE.DoubleSide, roughness: 0.28 });
}

// ---------- leaves
// base: where the blade starts (stem below). w: half width. pow: where it is widest. ruff: edge ruffle. rib: midrib colour.
const LEAF = {
  basil: { base: 0.16, w: 0.24, pow: 0.75, ruff: 0.035, saw: 0.05, stem: 0.012, rib: '#8fbf6a' },
  sweet_basil: { base: 0.14, w: 0.2, pow: 0.8, ruff: 0.02, saw: 0.02, stem: 0.014, rib: '#8a5a86' },
  mint: { base: 0.1, w: 0.27, pow: 0.8, ruff: 0.03, saw: 0.07, stem: 0.013, rib: '#a7dba8', crinkle: 0.03 },
  spinach: { base: 0.34, w: 0.22, pow: 0.55, ruff: 0.05, stem: 0.024, rib: '#a8cf8c' },
  kale: { base: 0.42, w: 0.3, pow: 0.62, ruff: 0.06, stem: 0.05, rib: '#b9d99a' },
  lettuce: { base: 0.02, w: 0.42, pow: 0.42, ruff: 0.12, stem: 0.03, rib: '#eef6cf', pale: 0.6 },
  kimchi: { base: 0.02, w: 0.32, pow: 0.45, ruff: 0.11, stem: 0.04, rib: '#fbe3c4', pale: 0.75 },
  cabbage: { base: 0.0, w: 0.42, pow: 0.4, ruff: 0.09, stem: 0.02, rib: '#fbfde8', pale: 0.8 },
};
function blade(o, main, dark, shift = 0, seed = 1) {
  const rib = col(o.rib), cols = 10, rows = 14;
  return sheet(cols, rows, (u, v) => {
    const s = u * 2 - 1, a = Math.abs(s), y = o.base + v * (1 - o.base);
    const w = o.w * Math.pow(Math.sin(Math.PI * Math.pow(v, o.pow)), 0.8) * (1 + (o.saw ?? 0) * (v * rows % 2 < 1 ? 1 : -1) * a) + 0.004;
    const z = a * a * 0.05 + Math.sin(v * 17 + seed + (s > 0 ? 1.4 : 0)) * o.ruff * a * a + Math.sin(v * 2.6) * 0.09 + (o.crinkle ?? 0) * Math.sin(v * 38) * Math.sin(a * 9);
    const c = main.clone().lerp(dark, 0.45 * Math.abs(Math.sin(v * 22 + a * 7)) * smooth(0.1, 0.5, a)), pale = o.pale ? o.pale * (1 - smooth(0.05, 0.75, v)) : 0;
    return { p: [s * w + shift, y, z], c: c.lerp(rib, Math.max(pale, 0.75 * (1 - smooth(0.02, 0.16, a)) * (1 - v * 0.6))) };
  });
}
const stalk = (from, to, w, c, bend = 0, z0 = 0) => { const pts = []; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(new THREE.Vector3(Math.sin(t * Math.PI) * bend, from + (to - from) * t, z0 + Math.sin(t * 2.6) * 0.03)); } return sweep(pts, w, w, 7, () => c); };
export const leafGeo = (id) => once('l' + id, () => {
  const main = col(ITEMS[id][2]), dark = main.clone().multiplyScalar(0.55), light = main.clone().lerp(col('#dff0b0'), 0.5);
  if (id === 'seaweed') return sheet(10, 10, (u, v) => ({ p: [(u - 0.5) * 0.72, v * 0.9, Math.sin(u * 9 + v * 4) * 0.02 + Math.sin(v * 11) * 0.018], c: main.clone().lerp(dark, 0.5 + 0.5 * Math.sin(u * 40) * Math.sin(v * 37)) }));
  if (id === 'morning_glory') {
    const o = { base: 0, w: 0.085, pow: 0.55, ruff: 0.03, rib: '#9fd07a' }, stemC = col('#a9d36f'), parts = [stalk(0, 1.0, 0.03, stemC, 0.06), stalk(0.06, 0.92, 0.026, stemC, -0.09, 0.04)];
    for (const [x, y, a, s] of [[0.03, 0.62, -0.7, 0.62], [0.02, 0.86, 0.35, 0.58], [-0.05, 0.72, 0.95, 0.5]]) parts.push(blade(o, main, dark, 0, y * 9).scale(s * 1.5, s, s).rotateZ(a).translate(x, y - 0.1, 0.03));
    return join(parts);
  }
  if (id === 'coriander') {
    const o = { base: 0, w: 0.4, pow: 0.45, ruff: 0.12, saw: 0.35, rib: '#a7d67c' }, parts = [stalk(0, 0.68, 0.014, light, 0.04)];
    for (const [x, y, a, s] of [[0, 0.64, 0, 0.36], [0.02, 0.6, -1.05, 0.33], [0.02, 0.6, 1.05, 0.33], [0.03, 0.36, -0.8, 0.27], [0.03, 0.36, 0.85, 0.25]]) for (const k of [-0.5, 0, 0.5]) parts.push(blade(o, main, dark, 0, y * 7 + k).scale(s * 0.55, s, s).rotateZ(a + k).translate(x, y, 0.02));
    return join(parts);
  }
  if (id === 'kaffir') {
    const o = { base: 0, w: 0.24, pow: 0.8, ruff: 0.012, rib: '#7fae5a' };
    return join([blade(o, main, dark).scale(0.8, 0.45, 0.6), blade(o, main, dark, 0, 3).scale(1, 0.56, 0.6).translate(0, 0.44, 0)]);
  }
  const o = LEAF[id] ?? LEAF.basil;
  return join([blade(o, main, dark, 0, id.length), stalk(0, o.base + 0.25, o.stem, id === 'sweet_basil' ? col('#7a4a78') : id === 'spinach' ? col('#9cc97e') : light.clone().lerp(col('#e6f2c4'), 0.4), 0)]);
});
export const leafMat = (id) => mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: { kaffir: 0.25, seaweed: 0.4, kimchi: 0.3 }[id] ?? 0.48 });

// ---------- cut vegetables
export const vegMat = (rough = 0.36, name = 'skin') => mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: rough, tex: name });
// Pictures laid straight down onto a shape.
export function flat(g, k = 0.5) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * k + 0.5, p.getZ(i) * k + 0.5); return g; }
// What the knife shows: the inside of each vegetable, drawn. The rind fills the corners, so the rim of a slice gets it too.
const PHOTO = new Set(['tomato', 'cucumber', 'lime']); // these start drawn and turn into a full sheet (colour, relief, gloss: x_<id>.webp, _n, _r) when it is here
/** A canvas that is flat colour now and becomes a picture later; its size never changes, so nothing has to be built again. */
const later = (S, fill, file) => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = S; x.fillStyle = fill; x.fillRect(0, 0, S, S); const t = new THREE.CanvasTexture(c); t.anisotropy = 4; const p = new Image(); p.onload = () => { x.drawImage(p, 0, 0, S, S); t.needsUpdate = true; }; p.src = `./models/${file}.webp`; return t; };
export const crossMap = (id, rind, flesh, core) => once('x' + id + rind, () => {
  const S = PHOTO.has(id) ? 768 : 256, c = document.createElement('canvas'), r = rng('x' + id), x = c.getContext('2d'); c.width = c.height = S; x.translate(S / 2, S / 2); x.scale(S / 2, S / 2);
  const disc = (d, f, X = 0, Y = 0, e = d, a = 0) => { x.beginPath(); x.ellipse(X, Y, d, e, a, 0, TAU); x.fillStyle = f; x.fill(); }, fade = (a, b, d = 1) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, d); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
  const mix = (a, b, t) => col(a).lerp(col(b), t).getStyle(), at = (a, d) => [Math.cos(a) * d, Math.sin(a) * d];
  const seeds = (n, d, w, l, f, spread = 0.04) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + r() * 0.2, [X, Y] = at(a, d + (r() - 0.5) * spread); disc(l, f, X, Y, w, a); disc(l * 0.55, 'rgba(255,255,255,.35)', X, Y, w * 0.4, a); } };
  const ring = (d, f, w) => { x.beginPath(); for (let k = 0; k <= 80; k++) { const a = (k / 80) * TAU, q = d * (1 + 0.025 * Math.sin(a * 3 + d * 9) + 0.015 * Math.sin(a * 5 - d * 14)); x.lineTo(...at(a, q)); } x.strokeStyle = f; x.lineWidth = w; x.stroke(); };
  const lobes = (n, a0, a1, w, f) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU, m = (a0 + a1) / 2, [X, Y] = at(a, m); x.save(); x.translate(X, Y); x.rotate(a); x.beginPath(); x.moveTo(-(a1 - a0) / 2, 0); x.quadraticCurveTo(0, -w * 0.7, (a1 - a0) * 0.36, -w); x.quadraticCurveTo((a1 - a0) * 0.62, 0, (a1 - a0) * 0.36, w); x.quadraticCurveTo(0, w * 0.7, -(a1 - a0) / 2, 0); x.fillStyle = f; x.fill(); x.restore(); } };
  x.fillStyle = rind; x.fillRect(-1, -1, 2, 2);
  const shape = ITEMS[id][1];
  if (id === 'cucumber') { disc(0.93, fade('#e9f3c8', '#b5d583')); disc(0.6, fade('#dcebb0', '#eaf4cf')); lobes(3, 0.04, 0.6, 0.27, 'rgba(196,220,140,.75)'); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const a = (i / 3) * TAU + s * (0.16 + k * 0.1), [X, Y] = at(a, 0.3 + k * 0.07); disc(0.075, '#f6f8df', X, Y, 0.03, a); } }
  else if (id === 'carrot') { disc(0.97, fade('#f08a24', '#ee7312')); disc(0.5, fade('#f9b04a', '#f39a30')); ring(0.5, 'rgba(255,214,130,.8)', 0.03); for (let i = 0; i < 46; i++) { const a = (i / 46) * TAU; x.beginPath(); x.moveTo(...at(a, 0.2 + r() * 0.2)); x.lineTo(...at(a + 0.03, 0.75 + r() * 0.2)); x.strokeStyle = 'rgba(255,190,100,.28)'; x.lineWidth = 0.015; x.stroke(); } }
  else if (id === 'tomato') { disc(0.96, fade('#f2684c', '#de3a24')); lobes(5, 0.22, 0.84, 0.25, '#c9301a'); lobes(5, 0.27, 0.8, 0.2, '#e2603a'); for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) { const a = (i / 5) * TAU + (r() - 0.5) * 0.55, [X, Y] = at(a, 0.45 + r() * 0.27); disc(0.05, '#f6d58c', X, Y, 0.03, a); } disc(0.2, fade('#f9b7a0', '#ee7a60', 0.2)); }
  else if (id === 'lime') { disc(0.95, '#f1f5d6'); lobes(10, 0.06, 0.88, 0.25, '#c2dc76'); lobes(10, 0.12, 0.84, 0.19, '#d5e99a'); disc(0.07, '#f4f7e0'); }
  else if (id === 'onion' || id === 'shallot') { // thick juicy layers with a thin skin between them, greener towards the heart
    const red = id === 'shallot'; disc(0.95, flesh); for (let d = 0.93, k = 0; d > 0.1; d -= red ? 0.125 : 0.125 + 0.07 * r(), k++) { ring(d - 0.012, red ? 'rgba(186,92,136,.4)' : 'rgba(196,204,130,.4)', 0.06); ring(d, red ? 'rgba(146,42,92,.9)' : 'rgba(172,178,104,.8)', 0.016); ring(d - 0.065, 'rgba(255,255,255,.6)', 0.045); } disc(0.13, red ? '#d69ab6' : '#dfe3a4', 0, 0, 0.09);
  }
  else if (id === 'garlic') { // one peeled clove: firm, cream, a little darker at the rim, the green germ in its heart
    disc(0.98, fade('#fffaea', '#f6ebc6')); ring(0.86, 'rgba(226,206,150,.5)', 0.05); for (let i = 0; i < 26; i++) { const [X, Y] = at(r() * TAU, 0.3 + r() * 0.5); disc(0.05 + r() * 0.06, r() > 0.5 ? 'rgba(255,255,248,.4)' : 'rgba(232,214,160,.25)', X, Y); } disc(0.2, 'rgba(236,226,176,.8)', 0.05, 0, 0.13); disc(0.1, 'rgba(196,204,120,.75)', 0.05, 0, 0.05);
  }
  else if (id === 'lemongrass' || id === 'cabbage') { disc(0.97, flesh); for (let d = 0.95; d > 0.08; d -= id === 'cabbage' ? 0.075 : 0.16) { ring(d, id === 'cabbage' ? 'rgba(150,186,92,.7)' : 'rgba(178,120,150,.55)', 0.03); ring(d - 0.03, 'rgba(255,255,244,.8)', 0.03); } }
  else if (id === 'spring_onion' || id === 'chive') { disc(0.93, '#eef5d2'); for (let d = 0.86; d > 0.3; d -= 0.17) { ring(d, 'rgba(128,172,70,.75)', 0.05); ring(d - 0.075, 'rgba(255,255,246,.7)', 0.05); } disc(0.2, '#7fa348'); disc(0.11, '#4e7428'); }
  else if (id === 'morning_glory') { disc(0.86, flesh); disc(0.5, mix(rind, '#1f3a10', 0.45)); }
  else if (shape === 'chili' || id === 'bell') { disc(0.84, fade(flesh, mix(rind, flesh, 0.4))); disc(0.62, mix(rind, '#5a1208', 0.35)); disc(0.24, '#fbe6c0'); lobes(3, 0.1, 0.66, 0.06, '#fbe6c0'); seeds(9, 0.4, 0.075, 0.09, '#f8dfa0', 0.1); }
  else if (id === 'eggplant' || id === 'purple_eggplant') { disc(0.93, fade('#f6f3da', '#eef0cf')); seeds(26, 0.62, 0.03, 0.05, '#c9b478', 0.18); seeds(14, 0.36, 0.03, 0.045, '#cbb67c', 0.14); }
  else if (id === 'papaya' || id === 'pumpkin') { disc(0.95, fade(mix(flesh, '#ffffff', 0.35), flesh)); disc(0.46, mix(flesh, '#8a6a2a', 0.35)); seeds(16, 0.34, 0.06, 0.08, '#fbf7e8', 0.12); }
  else if (id === 'avocado') { disc(0.95, fade('#f3ec9a', '#a9c95a')); disc(0.42, fade('#a5672f', '#6e3d18', 0.42)); }
  else if (id === 'chinese_sausage' || id === 'sausage' || id === 'crab') { disc(0.95, id === 'crab' ? '#fdf5ee' : fade(flesh, mix(flesh, rind, 0.35))); if (id === 'crab') for (let d = 0.9; d > 0; d -= 0.11) ring(d, 'rgba(224,190,176,.6)', 0.018); else for (let i = 0; i < (id === 'sausage' ? 70 : 34); i++) { const [X, Y] = at(r() * TAU, Math.sqrt(r()) * 0.86), q = id === 'sausage' ? 0.012 + r() * 0.018 : 0.03 + r() * 0.07; disc(q, id === 'sausage' ? 'rgba(255,236,214,.6)' : 'rgba(255,226,206,.9)', X, Y, q * (0.6 + r() * 0.5), r() * 3); } }
  else if (id === 'chashu') { disc(0.97, '#7a4322'); disc(0.92, fade('#d9a07c', '#c4825c')); for (let k = 0; k < 2; k++) { x.beginPath(); for (let i = 0; i <= 150; i++) { const t = i / 150, a = t * 9.4 + k * 2.6; x.lineTo(...at(a, 0.1 + t * (0.8 - k * 0.12) + 0.03 * Math.sin(a * 4))); } x.strokeStyle = k ? 'rgba(168,98,66,.75)' : '#f7e4d0'; x.lineWidth = k ? 0.035 : 0.085; x.stroke(); } for (let i = 0; i < 90; i++) { const [X, Y] = at(r() * TAU, Math.sqrt(r()) * 0.88); disc(0.05 + r() * 0.05, 'rgba(120,60,36,.16)', X, Y, 0.01, r() * 3); } }
  else if (id === 'galangal' || id === 'sweet_potato' || id === 'potato') { disc(0.95, fade(mix(flesh, '#ffffff', 0.18), flesh)); ring(0.8, 'rgba(150,100,40,.28)', 0.02); for (let i = 0; i < 60; i++) { const [X, Y] = at(r() * TAU, Math.sqrt(r()) * 0.88); disc(0.012 + r() * 0.012, id === 'potato' ? 'rgba(255,255,255,.35)' : 'rgba(150,90,40,.3)', X, Y); } }
  else { disc(0.94, fade(core, flesh)); for (let i = 0; i < 40; i++) { const a = r() * TAU; x.beginPath(); x.moveTo(...at(a, 0.15 + r() * 0.3)); x.lineTo(...at(a, 0.6 + r() * 0.3)); x.strokeStyle = 'rgba(255,255,255,.16)'; x.lineWidth = 0.02; x.stroke(); } }
  for (let i = 0; i < 500; i++) { const [X, Y] = at(r() * TAU, Math.sqrt(r())); disc(0.006 + r() * 0.012, r() > 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(70,40,10,.08)', X, Y); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = PHOTO.has(id) ? 8 : 4; if (PHOTO.has(id)) { const p = new Image(); p.onload = () => { x.drawImage(p, -1, -1, 2, 2); t.needsUpdate = true; }; p.src = `./models/x_${id}.webp`; } return t;
});
export const crossMat = (id, rind, flesh, core, rough = 0.32) => once('m' + id + rind, () => { const map = crossMap(id, rind, flesh, core); if (PHOTO.has(id)) return new THREE.MeshStandardMaterial({ map, normalMap: later(768, '#8080ff', `x_${id}_n`), roughnessMap: later(384, '#606060', `x_${id}_r`), roughness: 1, side: THREE.DoubleSide }); return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 0.6, roughness: rough, side: THREE.DoubleSide }); });
/** Raw meat, drawn by us: 'face' is what a cut shows (fat rim and marbling), 'skin' goes once round the outside. Nothing for other foods. */
const RAWMEAT = { pork: '#e08d88', beef: '#a4312f', chicken: '#f0c9b6', ham: '#eea6a7' };
export const meatMat = (id, part) => (!RAWMEAT[id] || (part === 'skin' && id === 'ham') ? null : once('meat' + id + part, () => { const map = later(512, RAWMEAT[id], `m_${id}_${part}`); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 8; return new THREE.MeshStandardMaterial({ map, color: '#e4dcda', bumpMap: map, bumpScale: 0.9, roughness: id === 'ham' ? 0.42 : 0.36, side: THREE.DoubleSide }); }));
/** A bar or cube of meat, 2 long each way, soft at the edges. Its sides show the middle of the picture. */
export const barGeo = () => once('meatbar', () => { const g = new RoundedBoxGeometry(2, 2, 2, 3, 0.3), U = g.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, 0.24 + U.getX(i) * 0.5, 0.2 + U.getY(i) * 0.5); return g; });
// A quarter of a round fruit: skin outside, two flat cut faces.
export const wedgeGeo = (id, skin, flesh, core, arc = Math.PI / 2) => cross('w' + id, () => {
  const S = col(skin), F = col(flesh), C = col(core), shell = tint(new THREE.SphereGeometry(1, 9, 12, 0, arc), () => S); shell.attributes.uv.array.fill(0.01);
  const face = (a) => tint(new THREE.CircleGeometry(1, 16, -Math.PI / 2, Math.PI), (x, y) => { const d = Math.hypot(x, y); return d > 0.9 ? S.clone().lerp(F, 0.45) : d > 0.1 ? F : C; }).rotateY(a);
  return join([shell.rotateY(0), face(Math.PI), face(Math.PI + arc)]).translate(0.3, 0, -0.3);
});
// Curved petal of onion or strip of pepper.
export const petalGeo = (id, outer, inner, arc = 0.75, long = 1) => once('p' + id, () => sheet(7, 9, (u, v) => {
  const a = (u - 0.5) * arc * Math.sin(Math.PI * (0.12 + v * 0.76)), b = (v - 0.5) * 2.1;
  return { p: [Math.sin(a) * Math.cos(b * 0.8), Math.sin(b * 0.8) * long, Math.cos(a) * Math.cos(b * 0.8) - 0.8], c: col(outer).lerp(col(inner), smooth(0.25, 0.5, Math.abs(u - 0.5)) * 0.7) };
}));
// Round slice: rind on the side, lighter centre.
export const sliceGeo = (id, rind, flesh, core, bevel = 0.12) => cross('s' + id, () => {
  const R = col(rind), F = col(flesh), C = col(core), prof = [[0, 0.5], [0.42, 0.5], [0.62, 0.49], [1 - bevel, 0.47], [1, 0.3], [1, -0.3], [1 - bevel, -0.47], [0.62, -0.49], [0.42, -0.5], [0, -0.5]];
  return tint(flat(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 22), 0.485), (x, y, z) => { const d = Math.hypot(x, z); return d > 1 - bevel * 0.6 ? R : d > 0.5 ? F : C; });
});
// Long thin shreds of green papaya or carrot.
export const shredGeo = (id, a, b) => once('h' + id, () => {
  const r = rng(id), A = col(a), B = col(b);
  return join(Array.from({ length: 7 }, () => {
    const L = 0.75 + r() * 0.5, bend = (r() - 0.5) * 0.7, turn = (r() - 0.5) * 1.5, tone = A.clone().lerp(B, r() * 0.8), pts = [];
    for (let k = 0; k <= 8; k++) { const t = k / 8 - 0.5; pts.push(new THREE.Vector3(bend * t * t, t * L, Math.sin(t * 4 + bend) * 0.05)); }
    return sweep(pts, 0.042, 0.03, 5, () => tone).rotateZ(turn).translate((r() - 0.5) * 0.4, (r() - 0.5) * 0.3, (r() - 0.5) * 0.1);
  }));
});
// Thin cut of meat with an uneven outline and a pale edge of fat. Flat about y.
export const cutGeo = (id, meat, fat) => once('c' + id + meat, () => {
  const r = rng(id), f = [r() * TAU, r() * TAU, r() * TAU], M = col(meat), W = col(fat), g = new THREE.SphereGeometry(1, 22, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + 0.12 * Math.sin(a * 2 + f[0]) + 0.08 * Math.sin(a * 3 + f[1]) + 0.05 * Math.sin(a * 5 + f[2]);
    const d = Math.pow(Math.hypot(x, z), 0.55), X = Math.cos(a) * d * k, Z = Math.sin(a) * d * k * 0.68;
    p.setXYZ(i, X, Math.sign(y) * Math.pow(Math.abs(y), 0.5) * 0.14 + Math.sin(X * 2.4 + f[0]) * 0.1 + Math.sin(Z * 4 + f[1]) * 0.05, Z);
  }
  g.computeVertexNormals(); flat(g, 0.55);
  return tint(g, (x, y, z) => M.clone().lerp(W, smooth(0.32, 0.52, z + Math.sin(x * 5) * 0.06)));
});
// Rough crumb of mince: a lump pushed in and out.
/** Minced meat as it breaks up in the wok: a few torn shreds stuck together, never a pebble. */
export const crumbGeo = () => once('crumb', () => {
  const r = rng('mince'), v = new THREE.Vector3();
  const g = join(Array.from({ length: 6 }, (_, k) => {
    const e = new THREE.IcosahedronGeometry(1, 1), p = e.attributes.position, f = r() * 6, a = k * 1.05 + r() * 0.8, d = k ? 0.42 + r() * 0.34 : 0;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.8 + 0.3 * Math.sin(v.x * 6 + f) * Math.sin(v.y * 5 + f) + 0.16 * Math.sin(v.z * 8 + f)); p.setXYZ(i, v.x, v.y, v.z); }
    e.computeVertexNormals();
    return e.scale(0.66 + r() * 0.26, 0.26 + r() * 0.16, 0.3 + r() * 0.16).rotateZ((r() - 0.5) * 1.3).rotateY(r() * 6).translate(Math.cos(a) * d, (r() - 0.5) * 0.4, Math.sin(a) * d);
  }));
  return g;
});
const gritGeo = () => once('grit', () => {
  const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); v.multiplyScalar(0.82 + 0.2 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) + 0.16 * Math.sin(v.z * 7 + v.x * 3)); p.setXYZ(i, v.x * 1.15, v.y * 0.85, v.z); }
  g.computeVertexNormals();
  return g;
});

// ---------- small dry things, pasta, chilies: each with its own shape and colouring
const arc = (n, a0, a1, d) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return new THREE.Vector3(Math.cos(a) * d, Math.sin(a) * d, 0); });
const line = (n, L, bend = 0, lift = 0) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n - 0.5; return new THREE.Vector3(t * L, Math.sin(t * 3 + 0.4) * bend, Math.sin(t * 5) * lift); });
const mixed = (a, b, t) => col(a).lerp(col(b), Math.min(1, Math.max(0, t)));
const centred = (g) => { g.center(); g.computeVertexNormals(); return g; };
function tube(pts, r, wall, out, inn, ridges = 0, slant = 0) {
  const skin = (rad, c, flip) => { const g = sweep(pts, rad, rad, 20, c); if (ridges || slant) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, y), k = ridges ? 1 + 0.05 * Math.cos(a * ridges) : 1; p.setXYZ(i, p.getX(i) + y * slant, y * k, z * k); } } if (flip) { const x = g.index.array; for (let i = 0; i < x.length; i += 3) [x[i], x[i + 1]] = [x[i + 1], x[i]]; } g.computeVertexNormals(); return g; };
  return join([skin(r, () => col(out)), skin(r - wall, () => col(inn), true)]);
}
const MADE = {
  mince: (id) => { const r = rng('mn' + id), a = ITEMS[id][2]; return join(Array.from({ length: 6 }, (_, k) => { const fat = k === 5, L = 0.55 + r() * 0.5, p = r() * 9, tone = r() * 0.4; return sweep(Array.from({ length: 11 }, (_, i) => { const t = i / 10 - 0.5; return new THREE.Vector3(t * L, Math.sin(t * 5 + p) * 0.13, Math.cos(t * 4 + p) * 0.08); }), 0.13, 0.12, 7, (v) => (fat ? mixed(a, '#fff1e6', 0.75) : mixed(a, '#fff1e6', tone * (0.5 + 0.5 * Math.sin(v * 21 + p)))), (v) => (0.35 + 0.65 * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 6))) * (1 + 0.16 * Math.sin(v * 26 + p))).rotateZ(r() * 6).rotateX((r() - 0.5) * 1.4).translate((r() - 0.5) * 0.4, (r() - 0.5) * 0.4, (r() - 0.5) * 0.24); })); },
  paste: (id) => {
    const r = rng('ps' + id);
    if (id === 'pounded') {
      const parts = [];
      for (let k = 0; k < 10; k++) {
        const seed = k >= 8, garlic = !seed && k % 3 === 1, chili = !seed && !garlic;
        const g = gritGeo().clone(); g.deleteAttribute('color'); g.computeVertexNormals();
        const c = col(seed ? '#f6e2a2' : garlic ? (k % 2 ? '#f5e6c2' : '#e8cf96') : (k % 2 ? '#d42116' : '#b21710'));
        tint(g, () => c);
        if (seed) g.scale(0.085, 0.032, 0.065);
        else if (chili) g.scale(0.24 + r() * 0.14, 0.075 + r() * 0.04, 0.16 + r() * 0.1);
        else g.scale(0.18 + r() * 0.1, 0.09 + r() * 0.05, 0.16 + r() * 0.09);
        parts.push(g.rotateX(r() * 6).rotateY(r() * 6).translate((r() - 0.5) * 0.66, (r() - 0.5) * 0.2, (r() - 0.5) * 0.66));
      }
      return join(parts);
    }
    const C = { satay_paste: ['#d8a63a', '#efd489', '#b98426'], sour_paste: ['#c93f1c', '#e2703a', '#a52c14'] }[id] ?? ['#cf2f1c', '#f3e2bd', '#b3261a'];
    return join(Array.from({ length: 9 }, (_, k) => { const g = gritGeo().clone(), c = col(C[k % C.length]); g.deleteAttribute('color'); g.computeVertexNormals(); tint(g, () => c); return g.scale(0.2 + r() * 0.12, 0.16, 0.2).rotateX(r() * 6).rotateY(r() * 6).translate((r() - 0.5) * 0.7, (r() - 0.5) * 0.35, (r() - 0.5) * 0.7); }));
  },
  cashew: () => sweep(arc(14, -0.4, 2.9, 0.33), 0.17, 0.15, 10, (v, u) => mixed('#e8cf9f', '#f6e8c8', 0.5 + 0.5 * Math.sin(u * TAU + v * 3)), (v) => Math.sqrt(Math.max(0.0004, 1 - (2 * v - 1) ** 4)) * (0.78 + 0.35 * v)),
  mung: () => sweep(line(8, 1), 0.36, 0.26, 8, (v) => mixed('#eebf45', '#c98a24', v > 0.8 ? 0.75 : 0.2), (v) => Math.sqrt(Math.max(0.0004, 1 - (2 * v - 1) ** 2))),
  sesame: () => sweep(line(8, 1), 0.3, 0.17, 8, (v) => mixed('#f7ecd0', '#dcc08a', v > 0.85 ? 0.8 : 0.15), (v) => Math.sqrt(Math.max(0.0004, 1 - (2 * v - 1) ** 2)) * (1.15 - 0.6 * v)),
  grain: () => sweep(line(8, 1, 0.05), 0.16, 0.13, 8, (v) => mixed('#d9a45a', '#a86c2c', Math.abs(v - 0.5) * 1.4), (v) => Math.max(0.02, 1 - (2 * v - 1) ** 4) ** 0.5),
  macaroni: () => tube(arc(14, 0.2, 2.6, 0.36), 0.17, 0.05, '#f3cf73', '#c9973a'),
  penne: () => tube(line(6, 0.8), 0.17, 0.04, '#f2d07c', '#c4933a', 14, 0.9),
  rind: (id) => { const r = rng('pr'), q = r() * 9; return sheet(18, 12, (u, v) => { const a = u * 4.4 - 2.2, n = Math.sin(u * 21 + q) * Math.sin(v * 15) * 0.05 + Math.sin(u * 9 + v * 12) * 0.05, d = 0.3 + n + 0.07 * Math.sin(v * 5); return { p: [(v - 0.5) * 0.95 + n, Math.sin(a) * d, Math.cos(a) * d], c: mixed('#f6d79c', '#c98236', 0.35 + n * 8) }; }); },
  shallot: () => { const r = rng('fs'); return join([0, 1, 2].map((k) => sheet(3, 14, (u, v) => { const a = v * (3.2 + k) + k * 2, d = 0.3 + 0.06 * Math.sin(v * 13 + k); return { p: [Math.cos(a) * d + (k - 1) * 0.2, Math.sin(a) * d * 0.7, (u - 0.5) * 0.13 + Math.sin(v * 9 + k) * 0.06], c: mixed('#c9782c', '#6e3210', Math.abs(u - 0.5) * 1.5 + 0.2 * Math.sin(v * 17 + k)) }; }))); },
  garlic: () => sheet(8, 8, (u, v) => { const x = u - 0.5, y = v - 0.5, k = 1 - 0.35 * (x * x + y * y) * 2, e = Math.max(Math.abs(x), Math.abs(y)) * 2; return { p: [x * k * 0.9, y * k * 0.6 + x * x * 0.2, Math.sin(u * 6) * 0.07 + Math.cos(v * 7 + u * 3) * 0.06], c: mixed('#f0cd78', '#b8731f', e * e * 0.9) }; }),
  kernel: () => { const g = new THREE.SphereGeometry(0.5, 12, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 0.5, k = 0.45 + 0.65 * smooth(0, 0.7, y); p.setX(i, p.getX(i) * k * 0.95); p.setZ(i, p.getZ(i) * k * 0.68); } g.computeVertexNormals(); return tint(g, (x, y) => mixed('#f8efc4', '#f6bf1c', (y + 0.45) * 2.2)); },
  olive: () => tint(new THREE.LatheGeometry([[0.13, 0.4], [0.17, 0.47], [0.27, 0.4], [0.36, 0.2], [0.38, 0], [0.36, -0.2], [0.27, -0.4], [0.17, -0.47], [0.13, -0.4], [0.12, 0], [0.13, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 18), (x, y, z) => mixed('#1d1a20', '#4a3a44', Math.hypot(x, z) < 0.2 ? 1 : 0.2)),
  squid: () => { const g = new THREE.LatheGeometry([[0.36, -0.13], [0.42, -0.17], [0.49, -0.12], [0.5, 0], [0.49, 0.12], [0.42, 0.17], [0.36, 0.13], [0.345, 0], [0.36, -0.13]].map(([x, y]) => new THREE.Vector2(x, y)), 34), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)); p.setX(i, p.getX(i) * (1 + 0.05 * Math.sin(a * 3))); p.setZ(i, p.getZ(i) * (0.88 + 0.04 * Math.cos(a * 5))); p.setY(i, p.getY(i) + 0.03 * Math.sin(a * 2)); } g.computeVertexNormals(); return tint(g, (x, y, z) => (Math.hypot(x, z / 0.88) > 0.475 ? mixed('#e9c7c4', '#b98a94', 0.5 + 0.5 * Math.sin(x * 40) * Math.sin(z * 37 + y * 30)) : mixed('#fdf8f2', '#efe2dc', Math.abs(y) * 3))); },
  chili: (id) => {
    const r = rng('ch' + id), dry = id === 'fried_chili', L = [id === 'green_chili' ? '#2f8a2a' : dry ? '#5a130c' : '#c8160f', id === 'green_chili' ? '#6db43c' : dry ? '#8d2414' : '#e63a1c'], q = r() * 9;
    const pts = Array.from({ length: 23 }, (_, i) => { const t = i / 22; return new THREE.Vector3(t - 0.42, 0.09 * Math.sin(t * 3.1), 0.03 * Math.sin(t * 6)); });
    const body = sweep(pts, 0.078, 0.074, 14, (v, u) => mixed(L[0], L[1], 0.35 + 0.35 * Math.sin(u * TAU * 2 + q) * Math.sin(v * 5)), (v) => Math.max(0.03, Math.min(1, Math.sqrt(v * 16 + 0.1)) * (1 - v ** 2.6) ** 0.75) * (1 + (dry ? 0.14 : 0.035) * Math.sin(v * 23 + q)));
    const stem = sweep(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return new THREE.Vector3(-0.39 - t * 0.25, -t * t * 0.1, t * 0.03); }), 0.03, 0.03, 8, (v) => (dry ? col('#4a3a1c') : mixed('#4f8f2f', '#8aa84a', v)), (v) => (v < 0.22 ? 2.1 - v * 5 : 0.7 + v * 0.35));
    return join([body, stem]);
  },
  bean: (id) => { const r = rng('bn'), q = r() * 9; return sweep(Array.from({ length: 41 }, (_, i) => { const t = i / 40 - 0.5; return new THREE.Vector3(t, 0.05 * Math.sin(t * 5 + q), 0.012 * Math.sin(t * 11)); }), 0.027, 0.025, 8, (v, u) => mixed('#3f8a2c', '#86b94c', 0.35 + 0.3 * Math.sin(v * 60) + 0.25 * Math.sin(u * TAU)), (v) => Math.min(1, 0.3 + v * 14, 0.2 + (1 - v) * 12) * (1 + 0.1 * Math.sin(v * 95))); },
  asparagus: () => { const parts = [sweep(line(24, 1, 0.012), 0.052, 0.052, 10, (v) => mixed(v < 0.22 ? '#d9dfae' : '#6f9e3f', '#3f7a38', (v - 0.15) * 0.9), (v) => (v > 0.8 ? 1.12 - (v - 0.8) ** 2 * 19 : 0.92 + 0.1 * (1 - v)))]; for (let i = 0; i < 26; i++) { const tip = i > 7, t = tip ? 0.74 + ((i - 8) / 18) * 0.25 : 0.12 + i * 0.075, a = i * 2.4, s = tip ? 1 - (t - 0.74) * 2 : 0.8; parts.push(sheet(4, 4, (u, v) => { const w = (u - 0.5) * 0.9 * (1 - v ** 2), d = 0.053 * s + 0.004 + 0.012 * Math.sin(v * 3); return { p: [t - 0.5 + v * 0.07, Math.cos(a + w) * d, Math.sin(a + w) * d], c: mixed('#6d8f45', tip ? '#5c4f6a' : '#8f8a62', v * 0.8) }; })); } return join(parts); },
  corn: () => { const parts = [], K = made('corn_kernel'), rows = 16; for (let j = 0; j < 27; j++) { const t = j / 26, d = 0.165 * Math.min(1, 0.72 + t * 2, 0.35 + (1 - t) * 3.2); for (let i = 0; i < rows; i++) { const a = ((i + (j % 2) * 0.12) / rows) * TAU; parts.push(K.clone().scale(0.066 * (d / 0.165) + 0.004, 0.062, 0.062).rotateZ(-Math.PI / 2).rotateX(0).applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2)).translate(0, d, 0).applyMatrix4(new THREE.Matrix4().makeRotationX(a)).translate((t - 0.5) * 1.02, 0, 0)); } } parts.push(sweep(line(6, 1.03), 0.16, 0.16, 12, () => col('#f3dc8c'), (v) => Math.min(1, 0.4 + (1 - v) * 3.2))); return join(parts); },
  baby: () => { const g = sheet(20, 56, (u, v) => { const a = u * TAU, d = 0.09 * Math.sqrt(Math.max(0.0005, Math.min(1, (1 - v) * 3.4))) * (0.86 + 0.14 * Math.min(1, v * 8)), k = v > 0.05 ? 1 + 0.09 * Math.abs(Math.sin(v * 82)) * Math.abs(Math.sin(a * 5)) : 1; return { p: [v - 0.5, Math.cos(a) * d * k, -Math.sin(a) * d * k], c: v < 0.05 ? col('#e9e6b4') : mixed('#f0cf62', '#fbeeb0', (k - 1) * 11) }; }); return g; },
};
const KIND = { pork_mince: 'mince', chicken_mince: 'mince', beef_mince: 'mince', pounded: 'paste', satay_paste: 'paste', sour_paste: 'paste', cashew: 'cashew', sesame: 'sesame', mung: 'mung', toasted_rice: 'grain', macaroni: 'macaroni', penne: 'penne', pork_rind: 'rind', fried_shallot: 'shallot', fried_garlic: 'garlic', olive: 'olive', squid: 'squid', chili: 'chili', green_chili: 'chili', fried_chili: 'chili', long_bean: 'bean', asparagus: 'asparagus', corn: 'corn', baby_corn: 'baby', corn_kernel: 'kernel' };
/** The shape of one piece, about 1 long, coloured by vertex; undefined for everything else. */
export const made = (id) => (KIND[id] ? once('q' + id, () => centred(MADE[KIND[id]](id))) : undefined);

/** A single plump peeled whole garlic clove for dropping into the mortar before pounding. */
export const cloveGeo = () => once('clove', () => {
  const pts = Array.from({ length: 18 }, (_, i) => { const t = i / 17; return new THREE.Vector3((t - 0.5) * 0.92, 0.14 * Math.sin(t * Math.PI), 0.08 * Math.sin(t * Math.PI)); });
  const g = sweep(pts, 0.24, 0.18, 16, (v, u) => mixed(v < 0.12 ? '#d8c292' : '#f7eed4', '#fbf6e4', 0.4 + 0.35 * Math.sin(u * TAU * 3) + 0.25 * v), (v) => Math.max(0.06, Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.85) ** 0.72 * (1 - 0.28 * v)));
  return centred(g);
});

const CRUSH_TONES = {
  chili: { skin: ['#b8130c', '#cf1e13', '#8c0d08'], inner: '#e04224', seed: '#f6e2a2' },
  green_chili: { skin: ['#2c8a28', '#469e34', '#1f621c'], inner: '#7dc254', seed: '#f5e4a8' },
  garlic: { skin: ['#f5e8c8', '#e8cf94', '#faf2dc'], inner: '#dec07c' },
  shallot: { skin: ['#9c385a', '#c96f8e', '#ecd4df'], inner: '#f3e3ea' },
  lemongrass: { skin: ['#b6c674', '#d8e0a4', '#8ea352'], inner: '#eff2d4' },
  galangal: { skin: ['#d6b482', '#ebd4ae', '#b9925c'], inner: '#f5ead2' }, ginger: { skin: ['#d2b06a', '#e4c98c', '#a98444'], inner: '#f3df9a' },
  peanut: { skin: ['#c98d4b', '#e6c690', '#9f6830'], inner: '#f3dfb8' },
  dried_shrimp: { skin: ['#e47644', '#f2a472', '#c85a2d'], inner: '#f7c29c' },
  long_bean: { skin: ['#448a30', '#69ab4c', '#336c23'], inner: '#b9d88e' },
  tomato: { skin: ['#d92b1a', '#ed553a', '#b61e12'], inner: '#f48664', seed: '#f5d484' },
};
/** Crushed mortar pieces: stage 1 = fleshy bruised chunks & torn curved skins, stage 2 = finely mashed moist paste + scattered round seeds. */
export const crushedGeo = (id, stage = 1) => once(`crush_${id}_${stage}`, () => {
  const pal = CRUSH_TONES[id] ?? { skin: [ITEMS[id]?.[2] ?? '#c97a4a', ITEMS[id]?.[3] ?? '#e6b88a'], inner: ITEMS[id]?.[3] ?? '#e6b88a' };
  const r = rng(`cr2_${id}_${stage}`), fine = stage >= 2, parts = [], count = fine ? 8 : 5;
  const isChili = id === 'chili' || id === 'green_chili';
  for (let k = 0; k < count; k++) {
    const isSeed = !!pal.seed && (fine ? k >= count - 3 : k === count - 1);
    let g;
    if (isSeed) {
      g = new THREE.CylinderGeometry(0.085, 0.085, 0.026, 8);
      tint(g, () => col(pal.seed));
    } else {
      g = new THREE.SphereGeometry(0.5, 8, 6);
      const p = g.attributes.position, ph = r() * TAU;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const w = 1 + 0.18 * Math.sin(x * 7 + ph) * Math.cos(z * 6 - ph);
        const curl = isChili ? 0.14 * (x * x - 0.12) : 0;
        p.setXYZ(i, x * w, y * w + curl, z * w);
      }
      g.computeVertexNormals();
      const baseC = col(k === 0 && !isChili ? pal.inner : pal.skin[k % pal.skin.length]);
      const altC = col(pal.inner);
      tint(g, (x, y) => baseC.clone().lerp(altC, y < 0 ? 0.35 : 0.08));
      if (fine) g.scale(0.24 + r() * 0.14, 0.08 + r() * 0.04, 0.18 + r() * 0.12);
      else if (isChili) g.scale(0.42 + r() * 0.22, 0.09 + r() * 0.04, 0.22 + r() * 0.12);
      else g.scale(0.36 + r() * 0.18, 0.16 + r() * 0.07, 0.26 + r() * 0.14);
    }
    parts.push(g.rotateX((r() - 0.5) * 0.8).rotateY(r() * TAU).rotateZ((r() - 0.5) * 0.6).translate((r() - 0.5) * (fine ? 0.58 : 0.44), (r() - 0.5) * (fine ? 0.1 : 0.14), (r() - 0.5) * (fine ? 0.58 : 0.44)));
  }
  return centred(join(parts));
});

// ---------- a helping of noodles
// One mesh of long strands wound over a low dome, layer on layer, right down to the plate. w, t: a strand's width and thickness; n: how many; turn: how tightly they curl.
const NEST = { thin_noodle: [0.125, 0.052, 56, 1.5], egg_noodle: [0.1, 0.086, 62, 1.7], spaghetti: [0.092, 0.092, 64, 1.4], fettuccine: [0.18, 0.036, 36, 1.5], wide_noodle: [0.19, 0.042, 28, 1.4] };
export function nestGeo(id, R = 0.98, H = 0.56) {
  const [w, t, n, turn] = NEST[id] ?? NEST.thin_noodle, r = rng('nest' + id), P = [], C = [], X = [], SEG = 34, K = 6;
  const dome = (d, k) => H * k * Math.pow(Math.max(0, 1 - (d / (R * (0.72 + 0.28 * k))) ** 2), 0.62);
  const p = new THREE.Vector3(), q = new THREE.Vector3(), T = new THREE.Vector3(), N = new THREE.Vector3(), S = new THREE.Vector3();
  const strand = (k, s, loop) => { // k: how far out its layer is, 1 = the surface
    let x = 0, z = 0, a = r() * 6.283, d = Math.sqrt(r()) * R * 0.88; const a0 = r() * 6.283; x = Math.cos(a0) * d; z = Math.sin(a0) * d;
    let bend = (r() < 0.5 ? -1 : 1) * (0.6 + r()) * turn; const step = (1.7 + r() * 1.1) / SEG, wob = r() * 9, lift = r() * t * 2.2; let pts = [];
    for (let i = 0; i <= SEG; i++) {
      d = Math.hypot(x, z); const lim = R * (0.9 + 0.1 * k); if (d > lim) { const f = lim / d; x *= f; z *= f; d = lim; const out = Math.atan2(z, x), way = Math.sign(Math.sin(a - out)) || 1; a = out + way * (Math.PI / 2 + 0.25); }
      pts.push(new THREE.Vector3(x, Math.max(t * 0.6, dome(d, k) + lift + Math.sin(i * 0.55 + wob) * t * 0.7), z)); a += bend * step; if (r() < 0.05) bend = -bend * (0.6 + r() * 0.6); x += Math.cos(a) * step; z += Math.sin(a) * step;
    }
    if (loop) { // a stray end that slid off the pile and curls on the plate
      const b = r() * 6.283, c = R * (0.9 + r() * 0.12), q = 0.2 + r() * 0.16, f = r() * 6.283, l = 3.4 + r() * 2.4, way = r() < 0.5 ? -1 : 1; pts = []; for (let i = 0; i <= SEG; i++) { const u = f + (way * l * i) / SEG, v = q * (1 + 0.35 * (i / SEG)), X0 = Math.cos(b) * c + Math.cos(u) * v, Z0 = Math.sin(b) * c + Math.sin(u) * v, h = dome(Math.hypot(X0, Z0), 1); pts.push(new THREE.Vector3(X0, t * 0.55 + h + (i / SEG) * t * 0.9, Z0)); }
    }
    const roll = (r() - 0.5) * (w > 0.1 ? 0.9 : 0.2), tone = (w > 0.1 ? 0.66 + r() * 0.42 : 0.88 + r() * 0.16) * (0.5 + 0.5 * s), at = P.length / 3;
    pts.forEach((o, i) => {
      T.copy(pts[Math.min(SEG, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); const e = 0.03; d = Math.hypot(o.x, o.z) || 1e-4; const g = Math.max(-2.2, (dome(d + e, k) - dome(d - e, k)) / (2 * e));
      N.set((-g * o.x) / d, 1, (-g * o.z) / d).normalize(); S.crossVectors(T, N).normalize(); N.crossVectors(S, T).normalize(); const u = roll * Math.sin(i * 0.3 + wob), cu = Math.cos(u), su = Math.sin(u); p.copy(S).multiplyScalar(cu).addScaledVector(N, su); q.copy(N).multiplyScalar(cu).addScaledVector(S, -su);
      const low = Math.min(1, 0.62 + (o.y / H) * 0.6), thin = i === 0 || i === SEG ? 0.6 : 1;
      for (let j = 0; j < K; j++) { const b = (j / K) * 6.283; P.push(o.x + (p.x * Math.cos(b) * w + q.x * Math.sin(b) * t) * 0.5 * thin, Math.max(0.004, o.y + (p.y * Math.cos(b) * w + q.y * Math.sin(b) * t) * 0.5 * thin), o.z + (p.z * Math.cos(b) * w + q.z * Math.sin(b) * t) * 0.5 * thin); const l = tone * low * (0.94 + 0.06 * Math.sin(b)) * (w > 0.1 ? (j % 3 ? 0.84 : 1.24) : 1); C.push(l, l, l); }
      if (i) for (let j = 0; j < K; j++) { const A = at + (i - 1) * K + j, B = at + (i - 1) * K + ((j + 1) % K); X.push(A, B, A + K, B, B + K, A + K); }
    });
  };
  for (let i = 0; i < n; i++) { const s = i / n; strand(0.78 + 0.22 * Math.min(1, s * 1.25), s); }
  for (let i = 0; i < (w > 0.2 ? 5 : 11); i++) strand(1, 0.9, true);
  { // what shows between them: more noodle, in shadow
    const at = P.length / 3, A = 10, B = 36; for (let i = 0; i <= A; i++) for (let j = 0; j < B; j++) { const d = (i / A) * R * 0.76, b = (j / B) * 6.283; P.push(Math.cos(b) * d, i === A ? 0.004 : dome(d, 0.8) * 0.94, Math.sin(b) * d); C.push(0.42, 0.42, 0.42); if (i) { const o = at + (i - 1) * B, m = (j + 1) % B; X.push(o + j, o + m, o + B + j, o + m, o + B + m, o + B + j); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(X); g.computeVertexNormals(); return g;
}
