// Som tam with fresh prawns, as the owner's picture shows it: a clay plate, a square of banana leaf turned on its corner,
// dark dressing pooled on the leaf and a soft tangle of papaya in it, with raw prawns curled on top.
import * as THREE from 'three';
import { chinaPlate, plateAt } from './china.js';
import { place } from './plating.js';
import { shrimpFlesh, core as spine, JOINTS, X0, X1 } from './prawn.js';
import { groundOf, topAt } from './settle.js';
import { rng } from './textures.js';
import { tagged } from './tone.js';

const TAU = Math.PI * 2, store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, UP = new THREE.Vector3(0, 1, 0);
const LEAF = 1.86, GAP = 0.014, HEAP = 0.86, HIGH = 0.46, BED = 0.125; // the leaf's half diagonal and its height over the plate; the heap's radius, height and foot

// Where things lie: [piece, x, z, turn, size]. -z is away from the eye.
const PRAWNS = [['prawn1', 0.02, 0.02, 0.5, 1.04], ['prawn2', -0.4, -0.5, 2.5, 1], ['prawn3', 0.4, -0.52, 0.9, 1], ['prawn4', -0.67, 0.12, 3.6, 0.98], ['prawn5', -0.2, 0.63, 4.9, 1], ['prawn6', 0.58, 0.32, 5.9, 1.02]];
const WEDGES = [['tomato1', 0.74, -0.2, 0.5, 1], ['tomato2', -0.62, 0.62, 2.4, 1], ['tomato3', 0.3, 0.84, 4.2, 1.02]];
const CHILLIES = [['chilli1', -0.02, -0.4, 0.4, 1], ['chilli2', -0.36, 0.3, 2.2, 1], ['chilli3', 0.3, 0.16, 1.1, 0.95], ['chilli4', 0.12, 0.74, 5, 1], ['chilli5', 0.68, -0.48, 3.4, 0.95]];
const HERBS = [[-0.08, -0.9, 0.05, 1], [0.06, -0.73, 1.55, 0.8], [-0.07, -0.66, 0.8, 0.7], [-0.39, -0.56, 0.2, 0.6], [-0.93, -0.3, 0.25, 0.9], [-0.52, -0.18, -0.35, 0.8], [-0.36, -0.26, 0.9, 0.75], [-0.07, 0.02, -0.15, 1.15], [0.36, -0.36, -0.85, 1.1], [0.54, 0.02, -0.8, 1], [0.97, -0.13, -1.35, 0.8], [1.04, 0.08, -1.1, 0.9], [-0.57, 0.24, -1, 1.1], [0.11, 0.44, 0.05, 0.95], [-0.21, 0.6, 1.1, 1], [0.62, 0.38, 1, 0.9], [-0.84, 0.72, -1, 1.25], [0.03, 1.02, 0.6, 0.85], [0.52, 0.9, 1, 1], [0.29, 0.6, 0.6, 0.6]];
const SPRIGS = [['sprig1', -1.22, 0.24, 2.03, 1.22], ['sprig2', -1.24, 0.08, 1.76, 1.3], ['sprig3', -1.19, 0.06, 1.68, 1.06]]; // whole leaves of sawtooth coriander: where the stalk ends, the way the leaf points, its length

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

/** What wet food mirrors: a dim warm room with a window and a few small lamps, so that gloss shows as small sharp glints. */
const glints = () => kept('glints', () => {
  const W = 512, H = 256, D = new Float32Array(W * H * 4), v = new THREE.Vector3(), lamps = [[0.35, 1, -0.5, 0.1, 26], [-0.6, 1, -0.25, 0.07, 30], [-0.15, 1, -0.95, 0.09, 24], [0.9, 0.9, 0.3, 0.07, 20], [-0.9, 0.8, 0.6, 0.06, 16], [0.2, 1, 0.75, 0.05, 16]].map(([x, y, z, r, k]) => [new THREE.Vector3(x, y, z).normalize(), Math.cos(r), Math.cos(r * 0.7), k]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { // row 0 is the bottom of the room
    const la = ((j + 0.5) / H - 0.5) * Math.PI, lo = ((i + 0.5) / W - 0.5) * TAU; v.set(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo)); const q = (j * W + i) * 4, up = 0.03 + 0.07 * smooth(v.y, -0.4, 1); let k = 0; for (const [d, a, b, p] of lamps) k += p * smooth(v.dot(d), a, b);
    D[q] = up * 1.05 + k; D[q + 1] = up + k * 0.95; D[q + 2] = up * 0.94 + k * 0.86; D[q + 3] = 1;
  }
  const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
});

// ---- The leaf and the dressing on it ----
/** The banana leaf's own picture with fine veins drawn across it. */
const veined = (t) => { const c = document.createElement('canvas'), x = c.getContext('2d'), r = rng('leaf veins'), s = t.image; c.width = 2048; c.height = 768; x.drawImage(s, 0, 0, 2048, 768); x.fillStyle = 'rgba(58,112,30,.42)'; x.fillRect(0, 0, 2048, 768); for (let i = 0; i < 2048; i += 5 + r() * 6) { x.fillStyle = r() < 0.55 ? `rgba(20,52,8,${0.1 + r() * 0.2})` : `rgba(170,205,96,${0.06 + r() * 0.14})`; x.fillRect(i, 0, 1 + r() * 2, 768); } for (let i = 20; i < 2048; i += 70 + r() * 40) { x.fillStyle = 'rgba(176,206,110,.42)'; x.fillRect(i, 0, 3, 768); x.fillStyle = 'rgba(16,44,8,.4)'; x.fillRect(i + 3, 0, 4, 768); } const o = t.clone(); o.source = new THREE.Source(c); o.anisotropy = 8; o.needsUpdate = true; return o; };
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
  const rings = [0, 0.4, 0.7, 0.84, 0.9, 0.93, 0.95, 0.965, 0.978, 0.988, 0.995, 1], n = 180, P = [], I = [], U = [], C = [];
  rings.forEach((r, i) => { for (let k = 0; k <= n; k++) { const a = k / n * TAU, d = shore(a) * r, x = Math.cos(a) * d, z = Math.sin(a) * d; P.push(x, plateAt(d) + GAP + 0.003 + 0.024 * Math.sqrt(Math.max(0, 1 - ((r - 0.93) / 0.07) ** 2 * (r > 0.93 ? 1 : 0))) + 0.008 * Math.exp(-(((r - 0.955) / 0.02) ** 2)), z); C.push(1, 1, 1, lerp(1, 0.6, smooth(r, 0.86, 1))); U.push(x / 2.6 + 0.5, z / 2.6 + 0.5); if (i && k) { const q = i * (n + 1) + k, w = q - n - 1; I.push(w - 1, w, q - 1, w, q, q - 1); } } });
  const e = built(P, I, null, U); e.setAttribute('color', new THREE.Float32BufferAttribute(C, 4)); return e;
});

// ---- The papaya ----
/** The heap under the shreds: how high it is at a distance from its middle. */
const mound = (d) => BED + HIGH * Math.max(0, 1 - (d / HEAP) ** 2) ** 0.8;
const coreGeo = () => kept('core', () => { const n = 72, rings = 18, P = [], I = []; for (let i = 0; i <= rings; i++) for (let k = 0; k <= n; k++) { const a = k / n * TAU, d = i / rings * HEAP * 0.97; P.push(Math.cos(a) * d, mound(d) - 0.03, Math.sin(a) * d); if (i && k) { const q = i * (n + 1) + k, w = q - n - 1; I.push(w - 1, w, q - 1, w, q, q - 1); } } return built(P, I); });
const shredGeo = () => kept('shreds', () => {
  const r = rng('somtam shreds'), P = [], C = [], I = [], S = 18, Q = 6, COUNT = 560, T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), pale = new THREE.Color('#f6dda4'), green = new THREE.Color('#ecd9a0'), dressed = new THREE.Color('#b8702c'), c = new THREE.Color();
  for (let s = 0; s < COUNT; s++) {
    const layer = s / COUNT, long = 0.55 + r() * 0.75, w = (0.021 + r() * 0.016), th = w * (0.5 + r() * 0.2), bend = (r() - 0.5) * 4.4, swing = (r() - 0.5) * 5, wave = r() * TAU, lift = layer * 0.085 + r() * 0.02, arch = r() * 0.05, roll = r() * TAU;
    const d0 = Math.sqrt(r()) * HEAP * 0.9, a0 = r() * TAU; let x = Math.cos(a0) * d0, z = Math.sin(a0) * d0, h = r() * TAU; const pts = [], ds = long / S;
    for (let i = 0; i <= S; i++) { // it wanders; near the edge of the heap it turns back along it
      const t = i / S, d = Math.hypot(x, z), end = Math.sin(Math.PI * t) ** 0.5; pts.push(new THREE.Vector3(x, mound(d) + lift * (0.35 + 0.65 * end) + arch * end * smooth(HEAP - d, 0, 0.4) + 0.012 * Math.sin(t * 9 + wave) * end, z));
      h += (bend + swing * (t - 0.5)) * ds; if (d > HEAP) { const out = Math.atan2(z, x), off = Math.atan2(Math.sin(h - out), Math.cos(h - out)); const loose = s % 14 === 0; if (Math.abs(off) < (loose ? 1.5 : 2.1)) h += Math.sign(off || 1) * Math.min(loose ? 0.17 : 0.29, 2.1 - Math.abs(off)) * smooth(d, HEAP, HEAP * 1.16); }
      x += Math.cos(h) * ds; z += Math.sin(h) * ds;
    }
    const at = P.length / 3; c.copy(pale).lerp(green, r()).lerp(dressed, r() * r() * 0.55); const deep = 0.42 + 0.58 * smooth(layer, 0.1, 0.85);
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
/** Past the last ring the body stops curling: the tail runs straight on. */
const fan = (x, y, z) => { const e = X1 - 0.09, a = curl(e, y, z), b = curl(e - 0.01, y, z), k = Math.hypot(a[0] - b[0], a[2] - b[2]) || 1, d = x - e; return d <= 0 ? curl(x, y, z) : [a[0] + (a[0] - b[0]) / k * d, a[1], a[2] + (a[2] - b[2]) / k * d]; };
const prawnGeo = () => kept('prawn', () => {
  const f = shrimpFlesh({ nu: 190, na: 72, plump: 1.12, bend: curl }), flat = shrimpFlesh({ nu: 190, na: 72, plump: 1.12 }).pose(0).P, { P } = f.pose(0), n = P.length / 3, C = [], c = new THREE.Color(), body = new THREE.Color('#97a2a6'), back = new THREE.Color('#6f818b'), belly = new THREE.Color('#e0e0da'), line = new THREE.Color('#46525a'), head = new THREE.Color('#efe3d8'), r = rng('prawn skin'), Q = Array.from(P);
  for (let i = 0; i < n; i++) {
    const u = (flat[i * 3] - X0) / (X1 - X0), y = flat[i * 3 + 1] - lerp(0.05, -0.012, u), zz = flat[i * 3 + 2], hi = y / lerp(0.27, 0.11, u), wob = 0.009 * Math.sin(y * 46 + zz * 31 + u * 9) + 0.006 * Math.sin(y * 97 - zz * 71); let near = 9, side = 0; for (const j of JOINTS) { const e = u - j - 0.03 * hi + wob; if (Math.abs(e) < near) { near = Math.abs(e); side = e; } }
    // the edge of each shell ring: a thin broken line, and grey speckles that thin out behind it
    const patch = 0.5 + 0.5 * Math.sin(u * 23 + y * 17 + zz * 13), rim = Math.exp(-((near / 0.007) ** 2)) * (0.35 + 0.65 * patch), before = side < 0 ? Math.exp(side / 0.045) : 0, dots = r();
    c.copy(body).lerp(back, smooth(hi, 0, 0.95) * 0.7).lerp(belly, smooth(-hi, -0.15, 0.8) * 0.85).lerp(head, 0.42 * smooth(Math.sin(u * 15 + y * 9 - 1) * Math.cos(zz * 11 + u * 6 + y * 5), 0.1, 0.9)).lerp(line, before * (0.26 + 0.5 * dots * dots) * smooth(hi, -0.7, 0.3)).lerp(line, dots ** 7 * 0.35).lerp(head, 0.88 * (1 - smooth(u + wob * 3 + 0.05 * Math.sin(y * 13 + zz * 9), 0.07, 0.33))).lerp(line, rim * 0.5 * smooth(u, 0.08, 0.2)).lerp(line, smooth(u, 0.93, 1) * 0.35); C.push(c.r, c.g, c.b);
    const k = 1 - 0.05 * Math.exp(-((near / 0.011) ** 2)) + 0.035 * Math.exp(-(((side + 0.03) / 0.02) ** 2)); Q[i * 3 + 1] = P[i * 3 + 1] * k;
    if (u < 0.16) { const w = Math.sqrt(Math.max(0.0004, 1 - (1 - Math.max(0, u) / 0.16) ** 2)) * (1 + 0.09 * Math.sin(y * 19 + 1) * Math.cos(zz * 17 + u * 30) + 0.04 * Math.sin(y * 41 + zz * 37)), [my, , mz] = spine(Math.max(0, u)), m = curl(flat[i * 3], my, mz); for (let d = 0; d < 3; d++) Q[i * 3 + d] = lerp(m[d], Q[i * 3 + d], Math.min(1.08, w)); } // the head end is a round soft lump, not a cut face
    // each ring of shell stands a little over the next
  }
  const at = n, I = Array.from(f.idx); let o = n; const root = new THREE.Color('#ccd0ce'), mid = new THREE.Color('#827a77'), tip = new THREE.Color('#6e2417');
  for (const [b, [ang, L, W, up]] of [[-0.2, 0.62, 0.088, -0.02], [0.2, 0.62, 0.088, -0.02], [-0.09, 0.66, 0.08, 0.014], [0.1, 0.65, 0.08, 0.024], [0.01, 0.48, 0.055, 0.052]].entries()) { // the tail: five narrow blades folded over each other
    const S = 16, J = 3, wide = 2 * J + 1;
    for (let i = 0; i <= S; i++) for (let j = -J; j <= J; j++) { const t = i / S, w = W * (0.42 + 0.58 * smooth(t, 0, 0.55)) * Math.sqrt(1.0001 - t ** 7), s = j / J, lx = t * L * (1 - 0.05 * s * s), ly = s * w, x = X1 - 0.05 + lx * Math.cos(ang) - ly * Math.sin(ang), y = -0.01 + lx * Math.sin(ang) + ly * Math.cos(ang); Q.push(...fan(x, y, -0.3 + up + 0.1 * t - 0.028 * s * s + (j ? 0 : 0.008))); c.copy(root).lerp(mid, smooth(t, 0.05, 0.5)).lerp(tip, smooth(t + 0.12 * Math.abs(s), 0.62, 0.98)).lerp(root, (j ? 0 : 0.4) + (Math.abs(j) === J ? 0.22 : 0)).multiplyScalar(j % 2 ? 0.88 : 1.05); C.push(c.r, c.g, c.b); if (i && j > -J) { const q = o + i * wide + j + J; I.push(q - wide - 1, q - wide, q - 1, q - wide, q, q - 1); } }
    o += (S + 1) * wide;
  }
  const e = built(Q, I, C); e.setAttribute('uv', new THREE.Float32BufferAttribute([...f.uv, ...Array((o - at) * 2).fill(0)], 2));
  // the grid closes on itself: the same point on both sides of the seam gets one normal
  const N = e.attributes.normal, same = new Map(); for (let i = 0; i < n; i++) { const k = [0, 1, 2].map((d) => Math.round(Q[i * 3 + d] * 2e4)).join(); (same.get(k) ?? same.set(k, []).get(k)).push(i); }
  const v = new THREE.Vector3(), s = new THREE.Vector3(); for (const g of same.values()) if (g.length > 1) { s.set(0, 0, 0); for (const i of g) s.add(v.fromBufferAttribute(N, i)); s.normalize(); for (const i of g) N.setXYZ(i, s.x, s.y, s.z); }
  e.computeBoundingBox(); const b = e.boundingBox, m = b.getCenter(new THREE.Vector3()); return e.translate(-m.x, -b.min.y, -m.z).scale(SCALE, SCALE, SCALE);
});
/** Fine grey freckles of a raw prawn, on white so that the flesh keeps its own colour. */
const freckles = () => kept('freckles', () => {
  const c = document.createElement('canvas'), x = c.getContext('2d'), r = rng('freckles'); c.width = c.height = 1024; x.fillStyle = '#fff'; x.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 15000; i++) { const a = 8 + r() * 1008, b = 8 + r() * 1008, k = 0.5 + 0.5 * Math.sin(a * 0.013 + 2) * Math.cos(b * 0.017); if (r() > 0.25 + k) continue; x.fillStyle = `rgba(62,72,78,${0.12 + r() * 0.34})`; x.beginPath(); x.arc(a, b, 0.7 + r() * 1.3, 0, TAU); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; return t;
});
const prawnMat = () => kept('prawnM', () => { const m = juicy({ color: new THREE.Color(0.98, 1, 1.03), vertexColors: true, map: freckles(), envMap: glints(), envMapIntensity: 1, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.07, emissive: '#7d8f98', emissiveIntensity: 0.1, sheen: 0.3, sheenColor: new THREE.Color('#dfe8ec'), sheenRoughness: 0.35, normalScale: new THREE.Vector2(0.35, 0.35) }); new THREE.TextureLoader().load('./models/shrimp_n.webp', (t) => { t.flipY = false; t.anisotropy = 8; m.normalMap = t; m.needsUpdate = true; }); return m; });

// ---- Small things ----
const ragged = (k, n = 7) => kept('flake' + k, () => { const r = rng('flake' + k), P = [0, 0.16, 0], I = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, d = 0.55 + r() * 0.6; P.push(Math.cos(a) * d * 1.3, r() * 0.25, Math.sin(a) * d); I.push(0, 1 + (i + 1) % n, 1 + i); } for (let i = 0; i < n; i++) { const a = i / n * TAU; P.push(P[(i + 1) * 3] * 0.9, -0.14, P[(i + 1) * 3 + 2] * 0.9); const j = (i + 1) % n; I.push(1 + i, 1 + j, 1 + n + i, 1 + j, 1 + n + j, 1 + n + i); } return built(P, I); });
const seed = () => kept('seed', () => new THREE.SphereGeometry(1, 10, 7).scale(1, 0.32, 0.78));
/** Sawtooth coriander: paler veins on a white ground, to be coloured by the leaf itself. */
const veins = () => kept('veins', () => {
  const c = document.createElement('canvas'), x = c.getContext('2d'), r = rng('culantro veins'); c.width = 256; c.height = 1024; x.fillStyle = '#c4c4c4'; x.fillRect(0, 0, 256, 1024);
  for (let i = 0; i < 900; i++) { x.fillStyle = r() < 0.5 ? 'rgba(90,90,90,.10)' : 'rgba(255,255,255,.08)'; x.beginPath(); x.ellipse(r() * 256, r() * 1024, 3 + r() * 14, 2 + r() * 7, r() * 3, 0, TAU); x.fill(); }
  for (let i = -2; i < 34; i++) for (const d of [-1, 1]) { const y = 1024 - i * 32 - r() * 12; x.strokeStyle = 'rgba(255,255,255,.34)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(128, y); x.quadraticCurveTo(128 + d * 60, y - 34, 128 + d * 128, y - 92); x.stroke(); x.strokeStyle = 'rgba(70,70,70,.24)'; x.lineWidth = 2; x.beginPath(); x.moveTo(128, y + 3); x.quadraticCurveTo(128 + d * 60, y - 31, 128 + d * 128, y - 89); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.28)'; x.lineWidth = 1; for (let k = 1; k < 5; k++) { const q = k / 5; x.beginPath(); x.moveTo(128 + d * 128 * q, y - 80 * q); x.lineTo(128 + d * (128 * q + 14 - r() * 20), y - 80 * q - 30); x.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});
const herbMat = () => kept('herbM', () => juicy({ color: new THREE.Color(1.5, 1.5, 1.5), vertexColors: true, map: veins(), bumpMap: veins(), bumpScale: 1.2, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.28 }));
/** A thin leaf that hangs over whatever lies under it: `half(t)` is its half width, `tint` its colour and `rise` its own relief. */
function drape(g, G, key, p, { long, start = 0, half, S, J, tint, rise, tex, stiff = 2, lift = 0.012 }) {
  if (p.off) return null;
  const n = 14, m = 2, H = [], cs = Math.cos(p.turn), sn = Math.sin(p.turn), L = long * p.size, under = (lx, lz) => topAt(G, p.x + lx * cs + lz * sn, p.z - lx * sn + lz * cs);
  for (let i = 0; i <= n; i++) { H.push([]); for (let j = -m; j <= m; j++) H[i].push(under((i / n - start) * L, j / m * half(Math.min(0.97, Math.max(0.03, i / n))) * p.size)); }
  const raw = H.map((w) => [...w]), soft = () => { const O = H.map((w) => [...w]); for (let i = 0; i <= n; i++) for (let j = 0; j <= 2 * m; j++) { let q = 0, k = 0; for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) { const v = O[i + a]?.[j + b]; if (v !== undefined) { q += v; k++; } } H[i][j] = q / k; } };
  for (let k = 0; k < stiff; k++) { soft(); for (let i = 0; i <= n; i++) for (let j = 0; j <= 2 * m; j++) H[i][j] = Math.max(H[i][j], raw[i][j] - 0.012); } soft();
  const at = (t, s) => { const a = Math.min(n - 1e-6, t * n), b = Math.min(2 * m - 1e-6, (s + 1) * m), i = a | 0, j = b | 0; return lerp(lerp(H[i][j], H[i][j + 1], b - j), lerp(H[i + 1][j], H[i + 1][j + 1], b - j), a - i); }, y0 = H[n >> 1][m], P = [], C = [], U = [], I = [], c = new THREE.Color(), wide = 2 * J + 1;
  for (let i = 0; i <= S; i++) for (let j = -J; j <= J; j++) { const t = i / S, s = j / J, w = half(t, i, Math.sign(s)); P.push((t - start) * L, at(t, s) - y0 + lift + rise(t, s), s * w * p.size); tint(c, t, s); C.push(c.r, c.g, c.b); U.push(...tex(t, s)); if (i && j > -J) { const q = i * wide + j + J; I.push(q - wide - 1, q - 1, q - wide, q - wide, q - 1, q); } }
  const o = new THREE.Mesh(built(P, I, C, U), herbMat()); o.position.set(p.x, y0, p.z); o.rotation.y = p.turn; o.castShadow = o.receiveShadow = true; o.name = 'side'; o.userData.put = o.userData.piece = key; g.add(tagged(o, 'item:coriander')); return o;
}
const cut = (k) => { // a flat length cut across the leaf: straight ends, toothed sides, small pleats
  const r = rng('herb' + k), green = new THREE.Color('#4fa62c').lerp(new THREE.Color('#338a1e'), r()), pale = new THREE.Color('#a4d670'), ph = r() * 9, w = 0.048 + r() * 0.012, v0 = r() * 0.6, pleats = 34 + r() * 8;
  return { long: 0.34, start: 0.5, S: 40, J: 4, stiff: 2, half: (t, i = 0) => w * (i % 5 === 4 ? 1.13 : 1 - 0.03 * (i % 5)), rise: (t, s) => 0.0055 * Math.sin(t * pleats + ph + s * 0.8) + 0.012 * Math.sin(t * 5 + ph) * s, tint: (c, t, s) => c.copy(green).lerp(pale, 0.12 + 0.2 * (0.5 + 0.5 * Math.sin(t * pleats + ph + s * 0.8)) + (Math.abs(s) < 0.1 ? 0.25 : 0)), tex: (t, s) => [0.5 + s * 0.45, v0 + t * 0.33] };
};
const sprig = (k) => { // a whole leaf: a stalk that widens to a long toothed blade
  const r = rng('sprig' + k), deep = new THREE.Color('#2c7420').lerp(new THREE.Color('#3b8a2a'), r()), rib = new THREE.Color('#8fc25c'), stalk = new THREE.Color('#9ccb66'), ph = r() * 9, TEETH = 34, S = TEETH * 5;
  return { long: 1, S, J: 5, stiff: 5, lift: 0.016, half: (t, i = 0) => { const w = 0.02 + 0.084 * smooth(t, 0.08, 0.62), end = Math.sqrt(Math.max(0.0004, 1 - Math.max(0, (t - 0.66) / 0.34) ** 2.3)); return w * end * (t > 0.2 ? 1.05 - 0.1 * ((i + 4) % 5) / 4 : 1); }, rise: (t, s) => 0.02 * s * s * smooth(t, 0.15, 0.4) + 0.012 * Math.sin(t * 15 + ph + s * 2) * Math.abs(s) * smooth(t, 0.2, 0.5) + (Math.abs(s) < 0.1 ? 0.004 : 0), tint: (c, t, s) => c.copy(deep).lerp(rib, Math.abs(s) < 0.1 ? 0.75 : 0.05).lerp(stalk, 0.85 * (1 - smooth(t, 0.06, 0.34))), tex: (t, s) => [0.5 + s * 0.48, t] };
};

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
  const leaf = new THREE.Mesh(leafGeo(), kept('leafM', () => { const m = bananaMat().clone(); m.map = veined(m.map); m.color.set('#7c8c40'); m.roughness = 0.6; return m; })); leaf.rotation.y = -0.12; leaf.receiveShadow = leaf.castShadow = true; leaf.name = 'leaf'; g.add(tagged(leaf, 'tool:banana_leaf'));
  if (!foods.length) return;
  const sauce = new THREE.Mesh(sauceGeo(), kept('sauceM', () => new THREE.MeshPhysicalMaterial({ color: '#48160a', vertexColors: true, envMap: glints(), envMapIntensity: 0.5, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.96, specularIntensity: 0.4, depthWrite: false, bumpMap: ripple(), bumpScale: 0.7, side: THREE.DoubleSide }))); sauce.receiveShadow = true; sauce.renderOrder = 1; g.add(tagged(sauce, 'tool:dressing'));
  if (has('papaya')) {
    const core = new THREE.Mesh(coreGeo(), kept('coreM', () => new THREE.MeshStandardMaterial({ color: '#6b4318', roughness: 0.6, side: THREE.DoubleSide }))); core.receiveShadow = true; g.add(tagged(core, 'item:papaya'));
    const shreds = new THREE.Mesh(shredGeo(), kept('shredM', () => juicy({ color: new THREE.Color(1.78, 1.4, 0.9), vertexColors: true, envMap: glints(), envMapIntensity: 0.8, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, emissive: '#6a4210', emissiveIntensity: 0.12 }))); shreds.castShadow = shreds.receiveShadow = true; g.add(tagged(shreds, 'item:papaya'));
  }
  let G = groundOf(g);
  const settle = () => { G = groundOf(g); };
  if (has('tomato')) { const [ge, m, , s] = bitsOf('tomato'), wet = kept('tomatoM', () => { const w = m.clone(); w.roughness = 0.12; return w; }); for (const [key, x, z, turn, k] of WEDGES) lay(g, G, key, 'tomato', ge, wet, place(key, { x, z, turn, size: k }), size(s).multiplyScalar(1.25), { sink: 0.05, roll: 0.5 }); }
  // the long beans and the dried shrimps are pounded into the dressing: the owner's picture shows neither
  settle(); const bare = G; // the heap before the prawns: the cut leaves lie on it and are tucked under them
  if (has('shrimp')) { for (const [key, x, z, turn, k] of PRAWNS) lay(g, G, key, 'shrimp', prawnGeo(), prawnMat(), place(key, { x, z, turn, size: k }), one, { sink: 0.035 }); settle(); }
  if (has('chili')) {
    const [ge, m, , s] = bitsOf('chili'); for (const [key, x, z, turn, k] of CHILLIES) lay(g, G, key, 'chili', ge, m, place(key, { x, z, turn, size: k }), size(s).multiplyScalar(1.7), { sink: 0.012, roll: 0.9 });
    const red = kept('flakeM', () => juicy({ vertexColors: true, roughness: 0.25 })), c = new THREE.Color();
    strew(g, G, 'chili', 'flakes', 120, (r, i) => [ragged(i % 6), 0.016 + r() * 0.02, c.set('#e0230c').lerp(new THREE.Color('#8e1206'), r()).clone(), 0.004], either(0.95, 0.3), red);
    strew(g, G, 'chili', 'seeds', 70, (r) => [seed(), 0.013 + r() * 0.004, c.set('#f3d98a').lerp(new THREE.Color('#e8c062'), r()).clone(), 0.004], either(0.92, 0.3), red);
  }
  if (has('peanut')) { const c = new THREE.Color(); strew(g, G, 'peanut', 'nuts', 80, (r, i) => [ragged(i % 6, 6), 0.02 + r() * 0.022, c.set('#e2bd7e').lerp(new THREE.Color('#b9813f'), r()).clone(), 0.012], either(0.9, 0.35), kept('nutM', () => juicy({ vertexColors: true, roughness: 0.45, clearcoat: 0.4, flatShading: true }))); }

  if (!garnish) return;
  // only once the garnish is chosen: before that the plate must not tell what goes with it
  for (const [i, [x, z, turn, k]] of HERBS.entries()) drape(g, bare, 'herb' + (i + 1), place('herb' + (i + 1), { x, z, turn, size: k }), cut(i));
  settle();
  if (garnish === 'cucumber') {
    const [ge, m, , s] = bitsOf('cucumber');
    for (let i = 0; i < 4; i++) { const a = -2.02 - i * 0.2, key = 'cucumber' + (i + 1), d = 1.33; const o = lay(g, G, key, 'cucumber', ge, m, place(key, { x: Math.cos(a) * d, z: Math.sin(a) * d, turn: -a, size: 1.32 }), size(s).multiply(new THREE.Vector3(1.45, 1, 1)), { sink: 0.012, name: 'garnish', lean: true }); if (o) settle(); }
  } else heap(g, garnish, 0.45, 0.4, 0.2, 0.3, 'g', 0.95, { at: [-0.85, -0.95], over: true }).name = 'garnish';
  for (const [i, [key, x, z, turn, k]] of SPRIGS.entries()) { drape(g, G, key, place(key, { x, z, turn, size: k }), sprig(i)); settle(); }
  const p = place('lime', { x: 1.2, z: 0.66, turn: 0.4, size: 0.5 });
  if (!p.off) { // one half, its cut face up
    const lime = halves('lime'), half = lime.children[0]; for (const o of [...lime.children]) if (o !== half) lime.remove(o);
    half.position.set(0, 0, 0); lime.position.set(p.x, 0, p.z); lime.rotation.y = p.turn; lime.scale.multiplyScalar(p.size); lime.name = 'side'; lime.userData.put = lime.userData.piece = 'lime'; g.add(lime); lime.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(lime); lime.position.y = topAt(G, p.x, p.z) - b.min.y - 0.02;
  }
}
