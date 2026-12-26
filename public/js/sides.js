// What lies beside the steak: scanned vegetables cut in two, carrot sticks, and how each comes to rest on the slate.
import * as THREE from 'three';
import { partsOf, pieceOf } from './assets.js';
import { crossMat } from './food.js';
import { between } from './models.js';
import { scan, settle } from './steak.js';
import { place } from './plating.js';
import { tagged } from './tone.js';

const store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), soft = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = soft(0, 1, x - i), v = soft(0, 1, y - j), a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const ROWS = 110;
/** How wide the cut is at each height, from where the blade met the skin: [height, left, right]. */
function outline(cut) {
  let lo = 9, hi = -9; for (const p of cut) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
  const rows = []; let last = null;
  for (let i = 0; i <= ROWS; i++) {
    const y = lo + (hi - lo) * clamp(i / ROWS, 0.003, 0.997); let a = 9, b = -9;
    for (let k = 0; k + 1 < cut.length; k += 2) { const p = cut[k], q = cut[k + 1]; if (p[1] > y === q[1] > y) continue; const z = p[2] + (q[2] - p[2]) * (y - p[1]) / (q[1] - p[1]); a = Math.min(a, z); b = Math.max(b, z); }
    if (a > b) { if (!last) continue; [a, b] = last; } last = [a, b]; rows.push([y, a, b]);
  }
  return rows;
}
/** The inside of a mushroom or a broccoli head, coloured by how far each point lies from its skin. */
function flesh(id, rows) {
  const S = 256, c = document.createElement('canvas'), x = c.getContext('2d'), I = x.createImageData(S, S); c.width = c.height = S;
  const lo = rows[0][0], hi = rows.at(-1)[0], left = Math.min(...rows.map((r) => r[1])), right = Math.max(...rows.map((r) => r[2])), W = right - left, H = hi - lo, wide = Math.max(...rows.map((r) => r[2] - r[1]));
  const edge = rows.filter((_, i) => i % 2 === 0).flatMap((r) => [[r[0], r[1]], [r[0], r[2]]]), under = rows.findIndex((r) => r[2] - r[1] > wide * 0.62), foot = rows.slice(Math.floor(under * 0.2), Math.max(2, Math.floor(under * 0.7))), stem = [foot.reduce((s, r) => s + r[1], 0) / foot.length, foot.reduce((s, r) => s + r[2], 0) / foot.length], base = rows[under][0], mid = (stem[0] + stem[1]) / 2;
  const put = (o, h, t) => { for (let k = 0; k < 3; k++) o[k] += (h[k] - o[k]) * t; };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const z = left + W * i / (S - 1), y = lo + H * j / (S - 1); let d = 9; for (const e of edge) d = Math.min(d, (e[0] - y) ** 2 + (e[1] - z) ** 2); d = Math.sqrt(d);
    const f = noise(z * 26, y * 26), g = noise(z * 90, y * 90), up = y - base, off = Math.abs(z - mid) - (stem[1] - stem[0]) / 2; let o;
    if (id === 'mushroom') {
      o = [238, 224, 200]; put(o, [214, 190, 156], f * 0.35 + g * 0.18);
      const gill = soft(-0.01, 0.03, off) * soft(0.17 - off * 0.1, 0.1 - off * 0.1, up); put(o, [118, 78, 56], gill * (0.72 + 0.28 * Math.sin(z * 210))); // the dark comb each side of the stem
      put(o, [122, 80, 48], soft(0.035, 0.012, d) * (up > -0.02 ? 1 : 0.35));
    } else {
      o = [205, 216, 146]; put(o, [226, 230, 178], soft(0.04, 0.14, d) * 0.7); put(o, [168, 188, 104], f * 0.35 + 0.25 * noise(z * 60, y * 9));
      const head = soft(-0.06, 0.1, up); put(o, [140, 170, 78], head * soft(0.24, 0.1, d + f * 0.08) * 0.8); put(o, [58, 92, 34], head * soft(0.12, 0.07, d + (f - 0.5) * 0.09)); put(o, [36, 62, 22], head * soft(0.06, 0.02, d) * (0.5 + g * 0.5));
      put(o, [150, 178, 88], (1 - head) * soft(0.03, 0.008, d));
    }
    const at = (j * S + i) * 4; for (let k = 0; k < 3; k++) I.data[at + k] = o[k] * (0.95 + g * 0.08); I.data[at + 3] = 255;
  }
  x.putImageData(I, 0, 0); const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshPhysicalMaterial({ map: t, bumpMap: t, bumpScale: 0.7, roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.3, side: THREE.DoubleSide });
}
/** Half of a scanned vegetable, cut face up. `way` 0/1: which half; a tomato is cut across, the others along the stem. */
const halfOf = (id, way) => {
  const p = pieceOf(id, true); if (!p) return null;
  return kept(`${id}${way}`, () => {
    const across = id === 'cherry', g = p[0].index ? p[0].toNonIndexed() : p[0].clone(); for (const n of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(n)) g.deleteAttribute(n);
    if (across) g.rotateZ(way ? Math.PI / 2 : -Math.PI / 2).translate(way ? -0.06 : 0.06, 0, 0); else if (way) g.rotateY(Math.PI);
    const cut = [[], []], body = between([g], -9, 0, false, cut)[0], rows = outline(cut[1]), lo = rows[0][0], hi = rows.at(-1)[0], left = Math.min(...rows.map((r) => r[1])), right = Math.max(...rows.map((r) => r[2])), P = [], N = [], U = [];
    const add = (y, z) => { P.push(0, y, z); N.push(1, 0, 0); const u = (z - left) / (right - left), v = (y - lo) / (hi - lo); U.push(across ? 0.5 + (u - 0.5) * 0.95 : u, across ? 0.5 + (v - 0.5) * 0.95 : v); };
    for (let i = 0; i + 1 < rows.length; i++) { const [y, a, b] = rows[i], [Y, A, B] = rows[i + 1]; add(y, a); add(Y, A); add(y, b); add(y, b); add(Y, A); add(Y, B); }
    const out = new THREE.BufferGeometry(), join = (n, more, size) => { const q = body.attributes[n].array, all = new Float32Array(q.length + more.length); all.set(q); all.set(more, q.length); out.setAttribute(n, new THREE.BufferAttribute(all, size)); };
    join('position', P, 3); join('normal', N, 3); join('uv', U, 2); const n = body.attributes.position.count; out.addGroup(0, n, 0); out.addGroup(n, P.length / 3, 1); out.rotateZ(Math.PI / 2); out.computeBoundingBox();
    return [out, [p[1], across ? crossMat('tomato', '#c81e14', '#e8553a', '#f3a27c') : flesh(id, rows)]];
  });
};
/** One long square carrot stick: photographed flesh, the star of its core on both ends. */
const stick = (i) => kept('stick' + i, () => {
  const g = new THREE.BoxGeometry(1, 0.17, 0.17, 14, 5, 5), U = g.attributes.uv, P = g.attributes.position;
  for (const [s, q] of g.groups.entries()) for (let k = q.start; k < q.start + q.count; k++) {
    const x = P.getX(k), y = P.getY(k) / 0.17 + 0.5, z = P.getZ(k) / 0.17 + 0.5, e = (i + s) % 2;
    if (s < 2) U.setXY(k, e * 0.5 + 0.02 + z * 0.46, 0.02 + y * 0.46); else { const v = s < 4 ? z : y, from = ((i * 2 + s) % 5) * 0.1; U.setXY(k, 0.02 + (x + 0.5) * 0.96, 0.52 + (from + v * 0.55) * 0.48); }
  }
  for (let k = 0; k < P.count; k++) if (Math.abs(P.getY(k)) > 0.084 && Math.abs(P.getZ(k)) > 0.084) P.setXYZ(k, P.getX(k), P.getY(k) * 0.93, P.getZ(k) * 0.93); // the knife's edges are not razor sharp
  for (let k = 0; k < P.count; k++) { const x = P.getX(k), t = 1 + 0.09 * Math.sin(i * 2.1 + 1) * x; P.setXYZ(k, x + P.getZ(k) * 0.12 * Math.sin(i * 3.3), P.getY(k) * t, P.getZ(k) * t + 0.014 * Math.sin(i * 1.9) * (1 - 4 * x * x)); }
  g.clearGroups(); g.computeVertexNormals(); g.computeBoundingBox(); return g;
});
const carrotMat = () => kept('carrot', () => { const m = scan('carrot_cut', true); return new THREE.MeshPhysicalMaterial({ map: m, bumpMap: m, bumpScale: 0.5, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.25 }); });

// [what, which half (2: whole), x, z, longest side, turn, tip, roll]: tip near PI lays the cut face down.
const LAID = [
  ['broccoli3', 0, 1.44, -0.88, 0.55, 1.9, Math.PI - 0.2, -0.2], ['broccoli3', 1, 1.83, -0.67, 0.52, -2.9, Math.PI - 0.3, 0.3], ['mushroom', 0, 1.2, 0.3, 0.39, 0.55, 0.14], ['mushroom', 1, 1.36, 0.66, 0.38, -0.65, 0.24, 0.14],
  ['cherry', 0, 0.62, 1.12, 0.49, 0.4, 0.18, 0.15], ['cherry', 1, 1.04, 1.15, 0.5, 2.1, 0.34, -0.2], ['cherry', 0, 0.88, 0.89, 0.46, -1.2, 0.28, 0.24],
  ['spears', 2, 1.8, 1.0, 0.8, 2.6],
];
// The carrots are one pile, turned as a whole against the asparagus: where it lies and its turn, then each stick in it [along, across, turn, length].
const PILE = [1.76, 0.03, -1.0], STICKS = [[0, -0.14, -0.1, 0.56], [-0.05, 0.02, 0.12, 0.58], [0.02, 0.17, -0.04, 0.55], [0.04, 0.02, 0.72, 0.6]];
/** A fork and a knife side by side along the edge of the slate, handles facing the diner at the served angle. */
function cutlery(g) {
  const p = partsOf('cutlery'); if (!p) return; // it is drawn again when they are here
  const steel = kept('steel', () => new THREE.MeshStandardMaterial({ color: '#d5dadf', metalness: 1, roughness: 0.2, envMapIntensity: 1.25 }));
  for (const [k, x, z, turn] of [['fork', -1.79, -0.36, -0.33], ['knife', -1.5, -0.44, -0.33]]) {
    const geo = kept('c_' + k, () => { const e = p[k].clone(); e.computeBoundingBox(); const c = e.boundingBox.getCenter(new THREE.Vector3()); e.translate(-c.x, -e.boundingBox.min.y, -c.z); e.computeBoundingBox(); return e; });
    const o = new THREE.Mesh(geo, steel); const at = place(k, { x, z, turn, size: 4 }); if (at.off) continue; o.scale.setScalar(at.size); o.rotation.y = at.turn; o.userData.put = k; o.userData.tone = 'tool:' + (k === 'knife' ? 'table_knife' : k); o.castShadow = o.receiveShadow = true; o.name = 'side'; o.userData.piece = k; settle(g, o, at.x, at.z, 0.12);
  }
}
/** The vegetables: always the same ones and always there together, so they never say which garnish is right. */
const FOOD = { cherry: 'tomato', spears: 'asparagus' }; // which ingredient a piece is
export function vegetables(g) {
  const lay = (geo, m, k, turn, tip, roll, x, z, most, name, key) => { const o = new THREE.Mesh(geo, m); o.scale.setScalar(k); o.rotation.set(tip, turn, roll, 'YXZ'); o.castShadow = o.receiveShadow = true; o.name = 'side'; o.userData.piece = name; o.userData.put = key; o.userData.tone = 'item:' + (FOOD[name] ?? name); settle(g, o, x, z, most); };
  const count = {};
  for (const [id, way, x, z, size, turn = 0, tip = 0, roll = 0] of LAID) {
    const key = id.replace(/\d+$/, '') + (count[id] = (count[id] ?? 0) + 1), at = place(key, { x, z, turn, tip, roll, size }), p = at.off ? null : way === 2 ? pieceOf(id, true) : halfOf(id, way);
    if (p) lay(p[0], p[1], at.size, at.turn, at.tip, at.roll, at.x, at.z, id === 'mushroom' ? 0.4 : 0.5, id, key);
  }
  const pile = place('carrots', { x: PILE[0], z: PILE[1], turn: PILE[2], size: 1 }), { x: px, z: pz, turn: a, size: s } = pile, c = Math.cos(a) * s, n = Math.sin(a) * s;
  if (!pile.off) STICKS.forEach(([u, w, turn, k], i) => lay(stick(i), carrotMat(), k * s, a + turn, 0, 0, px + u * c + w * n, pz - u * n + w * c, i === 3 ? 0.4 : 0.28, 'carrot', 'carrots'));
  cutlery(g);
}
