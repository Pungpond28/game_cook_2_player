// Som tam with fresh prawns, as the owner's picture shows it: a clay plate, a square of banana leaf turned on its corner,
// dark dressing pooled on the leaf and a soft tangle of papaya in it, with raw prawns curled on top.
import * as THREE from 'three';
import { chinaPlate, plateAt } from './china.js';
import { place } from './plating.js';
import { shrimpFlesh, JOINTS, X0, X1 } from './prawn.js';
import { groundOf, topAt } from './settle.js';
import { rng } from './textures.js';
import { tagged } from './tone.js';

const TAU = Math.PI * 2, store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, UP = new THREE.Vector3(0, 1, 0);
const LEAF = 1.86, GAP = 0.014, HEAP = 0.86, HIGH = 0.46, BED = 0.125; // the leaf's half diagonal and its height over the plate; the heap's radius, height and foot

// Where things lie: [piece, x, z, turn, size]. -z is away from the eye.
const PRAWNS = [['prawn1', 0.02, 0.02, 0.5, 1.04], ['prawn2', -0.4, -0.5, 2.5, 1], ['prawn3', 0.4, -0.52, 0.9, 1], ['prawn4', -0.67, 0.12, 3.6, 0.98], ['prawn5', -0.2, 0.63, 4.9, 1], ['prawn6', 0.58, 0.32, 5.9, 1.02]];
const WEDGES = [['tomato1', 0.74, -0.2, 0.5, 1], ['tomato2', -0.62, 0.62, 2.4, 1], ['tomato3', 0.3, 0.84, 4.2, 1.02]];
const BEANS = [['bean1', 0.02, -0.68, 1.2, 1], ['bean2', -0.82, -0.2, 0.5, 1], ['bean3', -0.3, -0.12, 2.3, 0.9], ['bean4', 0.78, 0.02, 1.9, 1], ['bean5', -0.55, 0.42, 0.2, 0.95], ['bean6', 0.22, 0.42, 2.7, 0.95], ['bean7', 0.36, -0.12, 0.4, 0.9]];
const CHILLIES = [['chilli1', -0.02, -0.4, 0.4, 1], ['chilli2', -0.36, 0.3, 2.2, 1], ['chilli3', 0.3, 0.16, 1.1, 0.95], ['chilli4', 0.12, 0.74, 5, 1], ['chilli5', 0.68, -0.48, 3.4, 0.95]];
const HERBS = [[-0.2, -0.3, 0.6], [0.26, -0.28, 2.1], [-0.48, 0.02, 3.3], [0.02, 0.36, 5.4], [0.5, -0.05, 4.2], [-0.12, -0.8, 1.4], [-0.75, 0.38, 2.8], [0.5, 0.66, 0.9], [0.82, 0.2, 5], [-0.6, -0.62, 0.2]];

/** Many small pieces as one mesh: each is [geometry, matrix, colour]. */
function merged(list) {
  let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint32Array(ni), v = new THREE.Vector3(), M = new THREE.Matrix3(); let o = 0, q = 0;
  for (const [g, m, c] of list) {
    const p = g.attributes.position, n = g.attributes.normal, own = g.attributes.color; M.getNormalMatrix(m);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(P, (o + i) * 3); v.fromBufferAttribute(n, i).applyMatrix3(M).normalize().toArray(N, (o + i) * 3); C[(o + i) * 3] = c.r * (own?.getX(i) ?? 1); C[(o + i) * 3 + 1] = c.g * (own?.getY(i) ?? 1); C[(o + i) * 3 + 2] = c.b * (own?.getZ(i) ?? 1); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I[q++] = o + g.index.getX(i); else for (let i = 0; i < p.count; i++) I[q++] = o + i;
    o += p.count;
  }
  const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.BufferAttribute(P, 3)); e.setAttribute('normal', new THREE.BufferAttribute(N, 3)); e.setAttribute('color', new THREE.BufferAttribute(C, 3)); e.setIndex(new THREE.BufferAttribute(I, 1)); return e;
}
const built = (P, I, C, U) => { const e = new THREE.BufferGeometry(); e.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (C) e.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (U) e.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); e.setIndex(I); e.computeVertexNormals(); return e; };
const juicy = (o) => new THREE.MeshPhysicalMaterial({ roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.12, side: THREE.DoubleSide, ...o });

// ---- The leaf and the dressing on it ----
const leafGeo = () => kept('leaf', () => {
  const n = 56, P = [], U = [], I = [];
  for (let i = 0; i <= n; i++) for (let k = 0; k <= n; k++) {
    const u = i / n * 2 - 1, v = k / n * 2 - 1, s = LEAF * Math.SQRT1_2, a = u * s, b = v * s * (1 + 0.03 * u), x = (a + b) * Math.SQRT1_2, z = (b - a) * Math.SQRT1_2, d = Math.hypot(x, z);
    P.push(x, plateAt(d) + GAP + 0.03 * smooth(d, 1.25, 1.8) * (1 + Math.sin(u * 5 + v * 3)), z); U.push(k / n, i / n); if (i && k) { const q = i * (n + 1) + k, w = q - n - 1; I.push(w - 1, w, q - 1, w, q, q - 1); }
  }
  return built(P, I, null, U);
});
const shore = (a) => 1.27 + 0.035 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5 + 2.2) + 0.022 * Math.sin(a * 9) + 0.012 * Math.sin(a * 17 + 1);
const sauceGeo = () => kept('sauce', () => {
  const rings = [0, 0.4, 0.7, 0.86, 0.93, 0.965, 0.985, 0.996, 1], n = 144, P = [], I = [], U = [];
  rings.forEach((r, i) => { for (let k = 0; k <= n; k++) { const a = k / n * TAU, d = shore(a) * r, x = Math.cos(a) * d, z = Math.sin(a) * d; P.push(x, plateAt(d) + GAP + 0.003 + 0.03 * Math.sqrt(Math.max(0, 1 - ((r - 0.86) / 0.14) ** 2 * (r > 0.86 ? 1 : 0))), z); U.push(x / 2.6 + 0.5, z / 2.6 + 0.5); if (i && k) { const q = i * (n + 1) + k, w = q - n - 1; I.push(w - 1, w, q - 1, w, q, q - 1); } } });
  return built(P, I, null, U);
});

// ---- The papaya ----
/** The heap under the shreds: how high it is at a distance from its middle. */
const mound = (d) => BED + HIGH * Math.max(0, 1 - (d / HEAP) ** 2) ** 0.8;
const coreGeo = () => kept('core', () => { const n = 72, rings = 18, P = [], I = []; for (let i = 0; i <= rings; i++) for (let k = 0; k <= n; k++) { const a = k / n * TAU, d = i / rings * HEAP * 0.97; P.push(Math.cos(a) * d, mound(d) - 0.03, Math.sin(a) * d); if (i && k) { const q = i * (n + 1) + k, w = q - n - 1; I.push(w - 1, w, q - 1, w, q, q - 1); } } return built(P, I); });
const shredGeo = () => kept('shreds', () => {
  const r = rng('somtam shreds'), P = [], C = [], I = [], S = 18, Q = 6, COUNT = 560, T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), pale = new THREE.Color('#fff0bd'), green = new THREE.Color('#eef3c0'), dressed = new THREE.Color('#c9793a'), c = new THREE.Color();
  for (let s = 0; s < COUNT; s++) {
    const layer = s / COUNT, long = 0.55 + r() * 0.75, w = (0.019 + r() * 0.014), th = w * (0.5 + r() * 0.2), bend = (r() - 0.5) * 4.4, swing = (r() - 0.5) * 5, wave = r() * TAU, lift = layer * 0.085 + r() * 0.02, arch = r() * 0.05, roll = r() * TAU;
    const d0 = Math.sqrt(r()) * HEAP * 0.9, a0 = r() * TAU; let x = Math.cos(a0) * d0, z = Math.sin(a0) * d0, h = r() * TAU; const pts = [], ds = long / S;
    for (let i = 0; i <= S; i++) { // it wanders; near the edge of the heap it turns back along it
      const t = i / S, d = Math.hypot(x, z), end = Math.sin(Math.PI * t) ** 0.5; pts.push(new THREE.Vector3(x, mound(d) + lift * (0.35 + 0.65 * end) + arch * end * smooth(HEAP - d, 0, 0.4) + 0.012 * Math.sin(t * 9 + wave) * end, z));
      h += (bend + swing * (t - 0.5)) * ds; if (d > HEAP) { const out = Math.atan2(z, x), off = Math.atan2(Math.sin(h - out), Math.cos(h - out)); const loose = s % 14 === 0; if (Math.abs(off) < (loose ? 1.5 : 2.1)) h += Math.sign(off || 1) * Math.min(loose ? 0.17 : 0.29, 2.1 - Math.abs(off)) * smooth(d, HEAP, HEAP * 1.16); }
      x += Math.cos(h) * ds; z += Math.sin(h) * ds;
    }
    const at = P.length / 3; c.copy(pale).lerp(green, r()).lerp(dressed, r() * r() * 0.55); const deep = 0.6 + 0.4 * smooth(layer, 0.1, 0.8);
    for (let i = 0; i <= S; i++) {
      const p = pts[i], t = i / S; T.subVectors(pts[Math.min(S, i + 1)], pts[Math.max(0, i - 1)]).normalize(); N.set(p.x * 0.7, 1, p.z * 0.7).addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N).normalize(); N.crossVectors(B, T);
      const k = Math.min(1, Math.sin(Math.PI * Math.min(1, Math.max(0, t))) * 2.6) ** 0.7 * 0.94 + 0.06, tw = roll + t * 1.6, shade = deep * (0.72 + 0.28 * smooth(HEAP - Math.hypot(p.x, p.z), -0.05, 0.3));
      for (let j = 0; j < Q; j++) { const a = j / Q * TAU, u = Math.cos(a) * w * k, v = Math.sin(a) * th * k, cu = u * Math.cos(tw) - v * Math.sin(tw), cv = u * Math.sin(tw) + v * Math.cos(tw); P.push(p.x + B.x * cu + N.x * cv, p.y + B.y * cu + N.y * cv, p.z + B.z * cu + N.z * cv); C.push(c.r * shade, c.g * shade * lerp(0.93, 1, deep), c.b * shade * lerp(0.8, 1, deep)); if (i) { const e = at + i * Q + j, f = at + i * Q + (j + 1) % Q; I.push(e - Q, f - Q, e, f - Q, f, e); } }
    }
  }
  return built(P, I, C);
});

// ---- A raw prawn lying on its side, curled ----
const RC = 0.43, MID = 0.42, SCALE = 0.53;
const curl = (x, y, z) => { const a = (x - MID) / (RC * lerp(1.12, 0.86, (x - X0) / (X1 - X0))), q = RC + y; return [q * Math.cos(a), z + 0.5, q * Math.sin(a)]; };
const prawnGeo = () => kept('prawn', () => {
  const f = shrimpFlesh({ nu: 150, na: 56, plump: 1.12, bend: curl }), flat = shrimpFlesh({ nu: 150, na: 56, plump: 1.12 }).pose(0).P, { P } = f.pose(0), n = P.length / 3, C = [], c = new THREE.Color(), body = new THREE.Color('#84a6b8'), back = new THREE.Color('#4a6472'), belly = new THREE.Color('#e6e6da'), line = new THREE.Color('#25353f'), head = new THREE.Color('#efe9da'), r = rng('prawn skin'), Q = Array.from(P);
  for (let i = 0; i < n; i++) {
    const u = (flat[i * 3] - X0) / (X1 - X0), y = flat[i * 3 + 1] - lerp(0.05, -0.012, u), hi = y / lerp(0.27, 0.11, u); let near = 9, side = 0; for (const j of JOINTS) { const e = u - j - 0.02 * hi; if (Math.abs(e) < near) { near = Math.abs(e); side = e; } }
    const rim = Math.exp(-((near / 0.011) ** 2)), after = side > 0 ? Math.exp(-side / 0.03) : 0;
    c.copy(body).lerp(belly, smooth(-hi, -0.2, 0.8) * 0.8).lerp(back, smooth(hi, 0.1, 0.95) * 0.75).lerp(head, 1 - smooth(u, 0.02, 0.2)).lerp(line, rim * 0.7 + after * 0.32).lerp(line, r() ** 5 * 0.4).lerp(line, smooth(u, 0.9, 1) * 0.75); C.push(c.r, c.g, c.b);
    const k = 1 - 0.05 * rim + 0.035 * Math.exp(-(((side + 0.03) / 0.02) ** 2)); Q[i * 3 + 1] = (P[i * 3 + 1]) * k; // each ring of shell stands a little over the next
  }
  const at = n, I = Array.from(f.idx); let o = n; const dark = new THREE.Color('#1d3140'), edge = new THREE.Color('#5f7f92');
  for (let b = 0; b < 5; b++) { // the tail: five thin blades, spread
    const ang = (b - 2) * 0.33, L = b === 2 ? 0.34 : 0.44, W = b === 2 ? 0.06 : 0.125, S = 10;
    for (let i = 0; i <= S; i++) for (let j = -2; j <= 2; j++) { const t = i / S, wide = W * (0.25 + 0.75 * t ** 0.7) * Math.sqrt(1.0001 - t ** 5), s = j / 2, lx = t * L, ly = s * wide, x = X1 - 0.04 + lx * Math.cos(ang) - ly * Math.sin(ang), y = -0.01 + lx * Math.sin(ang) + ly * Math.cos(ang); Q.push(...curl(x, y, -0.45 + (b % 2 ? 0.02 : -0.015) + 0.03 * t - 0.02 * s * s)); c.copy(dark).lerp(edge, Math.abs(s) * 0.35 + t * 0.3 + (j ? 0 : 0.25)); C.push(c.r, c.g, c.b); if (i && j > -2) { const q = o + i * 5 + j + 2; I.push(q - 6, q - 5, q - 1, q - 5, q, q - 1); } }
    o += (S + 1) * 5;
  }
  const e = built(Q, I, C); e.setAttribute('uv', new THREE.Float32BufferAttribute([...f.uv, ...Array((o - at) * 2).fill(0)], 2));
  // the grid closes on itself: the same point on both sides of the seam gets one normal
  const N = e.attributes.normal, same = new Map(); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((d) => Math.round(Q[i * 3 + d] * 2e4)).join(); (same.get(k) ?? same.set(k, []).get(k)).push(i); }
  const v = new THREE.Vector3(), s = new THREE.Vector3(); for (const g of same.values()) if (g.length > 1) { s.set(0, 0, 0); for (const i of g) s.add(v.fromBufferAttribute(N, i)); s.normalize(); for (const i of g) N.setXYZ(i, s.x, s.y, s.z); }
  e.computeBoundingBox(); const b = e.boundingBox, m = b.getCenter(new THREE.Vector3()); return e.translate(-m.x, -b.min.y, -m.z).scale(SCALE, SCALE, SCALE);
});
const prawnMat = () => kept('prawnM', () => { const m = juicy({ color: new THREE.Color(1.95, 1.98, 2.02), vertexColors: true, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.5, sheenColor: new THREE.Color('#9fc0d0'), sheenRoughness: 0.4, normalScale: new THREE.Vector2(0.35, 0.35) }); new THREE.TextureLoader().load('./models/shrimp_n.webp', (t) => { t.flipY = false; t.anisotropy = 8; m.normalMap = t; m.needsUpdate = true; }); return m; });

// ---- Small things ----
const ragged = (k, n = 7) => kept('flake' + k, () => { const r = rng('flake' + k), P = [0, 0.16, 0], I = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = 0.55 + r() * 0.6; P.push(Math.cos(a) * d * 1.3, r() * 0.25, Math.sin(a) * d); I.push(0, 1 + (i + 1) % n, 1 + i); } for (let i = 0; i < n; i++) { const a = i / n * TAU; P.push(P[(i + 1) * 3] * 0.9, -0.14, P[(i + 1) * 3 + 2] * 0.9); const j = (i + 1) % n; I.push(1 + i, 1 + j, 1 + n + i, 1 + j, 1 + n + j, 1 + n + i); } return built(P, I); });
const seed = () => kept('seed', () => new THREE.SphereGeometry(1, 10, 7).scale(1, 0.32, 0.78));
const herb = (k) => kept('herb' + k, () => { // a cut length of sawtooth coriander
  const r = rng('herb' + k), n = 18, P = [], C = [], I = [], bow = 0.4 + r() * 0.5, c = new THREE.Color();
  for (let i = 0; i <= n; i++) { const t = i / n, tooth = i % 2 ? 1 : 0.8, w = (0.042 + 0.008 * k) * tooth, x = (t - 0.5) * (0.34 + 0.05 * k), z = bow * (t - 0.5) ** 2 * 0.4; for (let j = -1; j <= 1; j++) { P.push(x + (j ? 0.016 * (i % 2) : 0), 0.012 * Math.sin(t * 4 + k) + 0.006 * j * Math.sin(t * 6), z + j * w); c.set(j ? '#1d5a10' : '#2f7420').multiplyScalar(0.9 + r() * 0.15); C.push(c.r, c.g, c.b); if (i && j > -1) { const q = i * 3 + j + 1; I.push(q - 4, q - 3, q - 1, q - 3, q, q - 1); } } }
  return built(P, I, C);
});

/** Lay one thing on what is below it, leaning with the slope there. */
const slopeAt = (x, z) => { const d = Math.hypot(x, z), e = 0.12, s = (mound(Math.max(0, d - e)) - mound(d + e)) / (2 * e); return d ? new THREE.Vector3(x / d * s, 1, z / d * s).normalize() : UP.clone(); };
function lay(g, G, key, item, geo, m, p, scale, { sink = 0.02, follow = 0.8, roll = 0, name, lean = false } = {}) {
  if (p.off) return null;
  const o = new THREE.Mesh(geo, m), n = slopeAt(p.x, p.z).lerp(UP, 1 - follow).normalize(); o.scale.copy(scale).multiplyScalar(p.size);
  o.quaternion.setFromUnitVectors(UP, n).multiply(new THREE.Quaternion().setFromAxisAngle(UP, p.turn)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), roll)); o.position.set(p.x, 0, p.z); o.updateMatrixWorld(true);
  // down until it touches: its own lowest points against the ground beneath each of them
  const P = geo.attributes.position, v = new THREE.Vector3(), step = Math.max(1, Math.floor(P.count / 2600)), upright = o.quaternion.clone(), side = new THREE.Vector3(p.z, 0, -p.x).normalize(), tip = new THREE.Quaternion();
  let best = null;
  for (const a of lean ? [-0.5, -0.4, -0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3, 0.4, 0.5] : [0]) { // a slice against the heap takes the slope that leaves least air under it
    o.quaternion.copy(tip.setFromAxisAngle(side, a)).multiply(upright); o.updateMatrixWorld(true); const under = new Map();
    for (let i = 0; i < P.count; i += step) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); const k = Math.round(v.x / 0.06) * 999 + Math.round(v.z / 0.06), w = under.get(k); if (!w || v.y < w[1]) under.set(k, [topAt(G, v.x, v.z), v.y]); }
    const need = [...under.values()].map(([t, y]) => t - y).sort((x, y) => x - y), y = need[Math.floor((need.length - 1) * 0.94)], air = need.reduce((q, x) => q + Math.max(0, y - x), 0) / need.length;
    if (!best || air < best.air) best = { air, y, q: o.quaternion.clone() };
  }
  o.quaternion.copy(best.q); o.position.y = p.y ?? best.y - sink;
  o.castShadow = o.receiveShadow = true; o.userData.put = o.userData.piece = key; if (name) o.name = name; g.add(tagged(o, 'item:' + item)); return o;
}
/** A scatter of small pieces lying on whatever is there. */
function strew(g, G, item, name, n, pick, region, mat, sink = 0.004) {
  const r = rng('somtam ' + name), list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), t = new THREE.Quaternion();
  for (let i = 0; i < n; i++) { const [x, z, wet] = region(r), [geo, s, color, th] = pick(r, i), n0 = wet ? UP : slopeAt(x, z); q.setFromUnitVectors(UP, n0).multiply(t.setFromEuler(new THREE.Euler((r() - 0.5) * 0.5, r() * TAU, (r() - 0.5) * 0.5))); list.push([geo, m.compose(new THREE.Vector3(x, (wet ? 0.134 : topAt(G, x, z)) + th - sink, z), q, new THREE.Vector3(s, s, s)).clone(), color]); }
  const o = new THREE.Mesh(merged(list), mat); o.castShadow = o.receiveShadow = true; o.userData.put = o.userData.piece = name; g.add(tagged(o, 'item:' + item)); return o;
}
const onHeap = (R) => (r) => { const a = r() * TAU, d = Math.sqrt(r()) * R; return [Math.cos(a) * d, Math.sin(a) * d]; };
const inSauce = (r) => { const a = r() * TAU, d = lerp(1.08, shore(a) - 0.05, r()); return [Math.cos(a) * d, Math.sin(a) * d, true]; };
const either = (R, k) => (r) => (r() < k ? inSauce(r) : onHeap(R)(r));

/** The whole plate. The helpers come from models.js, which imports this file. */
export function somtamPlate(g, foods, garnish, { heap, bananaMat, ripple, bitsOf, halves }) {
  g.add(chinaPlate('terra'));
  const has = (id) => foods.includes(id), one = new THREE.Vector3(1, 1, 1), size = (s) => (Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
  const leaf = new THREE.Mesh(leafGeo(), kept('leafM', () => { const m = bananaMat().clone(); m.color.set('#c2c9ae'); m.roughness = 0.55; m.envMapIntensity = 0.6; return m; })); leaf.rotation.y = -0.12; leaf.receiveShadow = leaf.castShadow = true; leaf.name = 'leaf'; g.add(tagged(leaf, 'tool:banana_leaf'));
  if (!foods.length) return;
  const sauce = new THREE.Mesh(sauceGeo(), kept('sauceM', () => new THREE.MeshPhysicalMaterial({ color: '#5c1a06', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.84, depthWrite: false, bumpMap: ripple(), bumpScale: 0.7, envMapIntensity: 1.3, side: THREE.DoubleSide }))); sauce.receiveShadow = true; sauce.renderOrder = 1; g.add(tagged(sauce, 'tool:dressing'));
  if (has('papaya')) {
    const core = new THREE.Mesh(coreGeo(), kept('coreM', () => new THREE.MeshStandardMaterial({ color: '#8a6a34', roughness: 0.6, side: THREE.DoubleSide }))); core.receiveShadow = true; g.add(tagged(core, 'item:papaya'));
    const shreds = new THREE.Mesh(shredGeo(), kept('shredM', () => juicy({ color: new THREE.Color(2.0, 1.86, 1.42), vertexColors: true, roughness: 0.2, emissive: '#7a6420', emissiveIntensity: 0.3 }))); shreds.castShadow = shreds.receiveShadow = true; g.add(tagged(shreds, 'item:papaya'));
  }
  let G = groundOf(g);
  const settle = () => { G = groundOf(g); };
  if (has('tomato')) { const [ge, m, , s] = bitsOf('tomato'), wet = kept('tomatoM', () => { const w = m.clone(); w.roughness = 0.12; return w; }); for (const [key, x, z, turn, k] of WEDGES) lay(g, G, key, 'tomato', ge, wet, place(key, { x, z, turn, size: k }), size(s).multiplyScalar(1.25), { sink: 0.05, roll: 0.5 }); }
  if (has('long_bean')) { const [ge, m, , s] = bitsOf('long_bean'); ge.computeBoundingBox(); const b = ge.boundingBox.getSize(new THREE.Vector3()), tall = b.y * size(s).y > b.x * size(s).x; for (const [key, x, z, turn, k] of BEANS) lay(g, G, key, 'long_bean', ge, m, place(key, { x, z, turn, size: k }), size(s).multiply(new THREE.Vector3(2.5, 2.5, 2.5)), { sink: 0.02, roll: tall ? Math.PI / 2 : 0 }); }
  settle();
  if (has('shrimp')) { for (const [key, x, z, turn, k] of PRAWNS) lay(g, G, key, 'shrimp', prawnGeo(), prawnMat(), place(key, { x, z, turn, size: k }), one, { sink: 0.035 }); settle(); }
  if (has('chili')) {
    const [ge, m, , s] = bitsOf('chili'); for (const [key, x, z, turn, k] of CHILLIES) lay(g, G, key, 'chili', ge, m, place(key, { x, z, turn, size: k }), size(s).multiplyScalar(1.7), { sink: 0.012, roll: 0.9 });
    const red = kept('flakeM', () => juicy({ vertexColors: true, roughness: 0.25 })), c = new THREE.Color();
    strew(g, G, 'chili', 'flakes', 120, (r, i) => [ragged(i % 6), 0.016 + r() * 0.02, c.set('#e0230c').lerp(new THREE.Color('#8e1206'), r()).clone(), 0.004], either(0.95, 0.3), red);
    strew(g, G, 'chili', 'seeds', 70, (r) => [seed(), 0.013 + r() * 0.004, c.set('#f3d98a').lerp(new THREE.Color('#e8c062'), r()).clone(), 0.004], either(0.92, 0.3), red);
  }
  if (has('peanut')) { const c = new THREE.Color(); strew(g, G, 'peanut', 'nuts', 80, (r, i) => [ragged(i % 6, 6), 0.02 + r() * 0.022, c.set('#e2bd7e').lerp(new THREE.Color('#b9813f'), r()).clone(), 0.012], either(0.9, 0.35), kept('nutM', () => juicy({ vertexColors: true, roughness: 0.45, clearcoat: 0.4, flatShading: true }))); }
  if (has('dried_shrimp')) { const [ge, m, , s] = bitsOf('dried_shrimp'), r = rng('somtam dried'); for (let i = 0; i < 5; i++) { const [x, z] = onHeap(0.85)(r); const o = lay(g, G, 'dried' + i, 'dried_shrimp', ge, m, { x, z, turn: r() * TAU, size: 0.8 }, size(s), { sink: 0.012 }); if (o) delete o.userData.put; } }

  if (!garnish) return;
  // only once the garnish is chosen: before that the plate must not tell what goes with it
  for (const [i, [x, z, turn]] of HERBS.entries()) lay(g, G, 'herb' + (i + 1), 'coriander', herb(i % 4), kept('herbM', () => juicy({ vertexColors: true, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.3 })), place('herb' + (i + 1), { x, z, turn, size: 1 }), one, { sink: 0.008, name: 'side' });
  settle();
  if (garnish === 'cucumber') {
    const [ge, m, , s] = bitsOf('cucumber');
    for (let i = 0; i < 4; i++) { const a = -2.02 - i * 0.2, key = 'cucumber' + (i + 1), d = 1.33; const o = lay(g, G, key, 'cucumber', ge, m, place(key, { x: Math.cos(a) * d, z: Math.sin(a) * d, turn: -a, size: 1.32 }), size(s).multiply(new THREE.Vector3(1.45, 1, 1)), { sink: 0.012, name: 'garnish', lean: true }); if (o) settle(); }
  } else heap(g, garnish, 0.45, 0.4, 0.2, 0.3, 'g', 0.95, { at: [-0.85, -0.95], over: true }).name = 'garnish';
  const p = place('lime', { x: 1.2, z: 0.66, turn: 0.4, size: 0.5 });
  if (!p.off) { // one half, its cut face up
    const lime = halves('lime'), half = lime.children[0]; for (const o of [...lime.children]) if (o !== half) lime.remove(o);
    half.position.set(0, 0, 0); lime.position.set(p.x, 0, p.z); lime.rotation.y = p.turn; lime.scale.multiplyScalar(p.size); lime.name = 'side'; lime.userData.put = lime.userData.piece = 'lime'; g.add(lime); lime.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(lime); lime.position.y = topAt(G, p.x, p.z) - b.min.y - 0.02;
  }
}
