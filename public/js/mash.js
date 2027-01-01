// What a pestle leaves in the stone mortar: a coarse wet paste with skins, seeds and bits of garlic in it, and the soft
// tangle of papaya that is tossed in it for som tam. Both are built again on every stroke and ease from the old shape to the new one.
import * as THREE from 'three';
import { rng } from './textures.js';

const TAU = Math.PI * 2, smooth = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const STONE = [[0, 0.392], [0.28, 0.412], [0.58, 0.512], [0.86, 0.792], [1.05, 1.252]]; // the inside of the mortar: radius, height
export const stoneAt = (d) => { for (let i = 1; i < STONE.length; i++) if (d <= STONE[i][0]) { const [a, y] = STONE[i - 1], [b, z] = STONE[i]; return y + (z - y) * (d - a) / (b - a); } return 1.252 + (d - 1.05) * 2.4; };
const hash = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), k = Math.floor(y), u = x - i, v = y - k, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(hash(i, k), hash(i + 1, k), a), lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b); };
const rough = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 3) * 0.15;

/** What each thing turns into: its pulp, the bits that stay, and how much of it there is. */
const MAKES = {
  chili: { pulp: ['#560803', '#861804'], skin: ['#8e0b06', '#ad160a', '#6a0805', '#bd2b10'], seed: '#ecca7c', n: 1 }, green_chili: { pulp: ['#4c661a', '#6f8a2c'], skin: ['#3f6d1c', '#5d8a28', '#2f5414'], seed: '#e6dca0', n: 1 },
  garlic: { pulp: ['#c08a4a', '#d8b878'], lump: ['#f1e6c4', '#e9dbb0', '#f6efd8'], n: 0.8 }, shallot: { pulp: ['#b98292', '#c99aa0'], lump: ['#d8a9b6', '#c27f96', '#efd9dc'], n: 0.8 },
  lemongrass: { pulp: ['#b9b576', '#cfca94'], lump: ['#dcd8a8', '#c3c585'], skin: ['#c9cf94', '#aebc72'], n: 0.7 }, galangal: { pulp: ['#cdb27c', '#dcc592'], lump: ['#ecd9ac', '#d8bd84'], n: 0.7 },
};
export const PASTY = (id) => id in MAKES;
const pick = (r, a) => a[Math.floor(r() * a.length)], col = new THREE.Color();
const wet = (o) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.34, clearcoat: 0.75, clearcoatRoughness: 0.16, side: THREE.DoubleSide, envMapIntensity: 0.9, ...o });
const built = (P, C, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };

/** One bit at a place on a surface: `up` is the way the surface faces there. */
function bit(out, kind, r, at, up, size, hex, dim = 1) {
  const { P, C, I } = out, n = P.length / 3, turn = r() * TAU, N = up.clone().add(new THREE.Vector3(r() - 0.5, 0, r() - 0.5).multiplyScalar(kind === 'seed' ? 0.7 : 1.1)).normalize(), T = new THREE.Vector3(Math.cos(turn), 0, Math.sin(turn)).addScaledVector(N, -N.x * Math.cos(turn) - N.z * Math.sin(turn)).normalize(), B = new THREE.Vector3().crossVectors(N, T);
  const put = (x, y, z, k = 1) => { P.push(at.x + T.x * x + N.x * y + B.x * z, at.y + T.y * x + N.y * y + B.y * z, at.z + T.z * x + N.z * y + B.z * z); C.push(col.r * k * dim, col.g * k * dim, col.b * k * dim); }; col.set(hex);
  if (kind === 'skin') { // a torn, curled piece of chilli skin
    const L = size, H = size * (0.34 + r() * 0.3), curl = 1.1 + r() * 1.3, U = 5, V = 4; for (let i = 0; i <= U; i++) for (let k = 0; k <= V; k++) { const u = i / U - 0.5, v = k / V - 0.5, end = (i === 0 || i === U ? 0.5 + r() * 0.5 : 0.85 + r() * 0.15), a = v * curl; put(u * L * (0.9 + r() * 0.14), Math.cos(a) * H / curl - H / curl * 0.72 + 0.1 * L * u * u, Math.sin(a) * H / curl * 2 * end * 0.8, 0.78 + 0.3 * (1 - Math.abs(v) * 2)); if (i && k) { const q = n + i * (V + 1) + k; I.push(q - V - 2, q - 1, q - V - 1, q - V - 1, q - 1, q); } }
  } else { // a seed is a small flat disc, a lump of garlic an uneven chip
    const flat = kind === 'seed' ? 0.34 : 0.5 + r() * 0.3, U = kind === 'seed' ? 7 : 8, V = 5, odd = kind === 'seed' ? 0.05 : 0.34, long = 1 + r() * (kind === 'seed' ? 0.2 : 0.7), w = [...Array(U * 2)].map(() => 1 - r() * odd);
    for (let k = 0; k <= V; k++) for (let i = 0; i <= U; i++) { const a = (i % U) / U * TAU, e = k / V * Math.PI, s = Math.sin(e) * size * 0.5 * w[i % U + (k > 2 ? U : 0)]; put(Math.cos(a) * s * long, Math.cos(e) * size * 0.5 * flat, Math.sin(a) * s, 0.84 + 0.16 * Math.cos(e)); if (i && k) { const q = n + k * (U + 1) + i; I.push(q - U - 2, q - U - 1, q - 1, q - U - 1, q, q - 1); } }
  }
}

/** The paste: `ids` what is in it, `k` how far it is pounded (0 first stroke, 1 done), `much` how much of it there is. */
function paste(ids, k, much, stroke) {
  const r = rng('paste' + ids.join()), makes = ids.map((i) => MAKES[i]), reach = (0.5 + 0.16 * smooth(k, 0, 0.7)) * Math.sqrt(much), deep = (0.13 + 0.09 * smooth(k, 0, 0.8)) * much, coarse = 1 - k;
  const edge = (a) => reach * (0.84 + 0.34 * noise(Math.cos(a) * 2.2 + 9, Math.sin(a) * 2.2 + stroke * 0.35) + 0.13 * noise(Math.cos(a) * 7 + 3, Math.sin(a) * 7));
  const high = (x, z) => { const d = Math.hypot(x, z), e = edge(Math.atan2(z, x)), t = clamp(d / e), lump = rough(x * (7 + 5 * k) + stroke * 0.4, z * (7 + 5 * k)); return stoneAt(d) + (t < 1 ? deep * (1 - t ** 3) ** 0.7 * (0.6 + 0.8 * lump) + 0.075 * (1 - t) ** 0.3 * (rough(x * 20, z * 20) - 0.45) * (0.8 + 0.5 * coarse) + 0.03 * (1 - t) ** 0.3 * (noise(x * 62, z * 62) - 0.5) : 0); };
  const P = [], C = [], I = [], A = 150, R = 44, cs = makes.map((m) => m.pulp.map((h) => new THREE.Color(h))), c = new THREE.Color();
  for (let i = 0; i <= R; i++) for (let j = 0; j <= A; j++) {
    const a = (j % A) / A * TAU, e = edge(a) * i / R, x = Math.cos(a) * e, z = Math.sin(a) * e, y = high(x, z); P.push(x, y - (i === R ? 0.006 : 0), z);
    let W = 0; c.setRGB(0, 0, 0); cs.forEach((q, n) => { const w = makes[n].n * (ids[n].endsWith('chili') ? 5 : 1) * lerp(smooth(rough(x * 9 + n * 17, z * 9 - n * 5), 0.42, 0.62) + 0.02, 1, 0.25 + 0.55 * k); W += w; const s = rough(x * 21 + n, z * 21); c.r += lerp(q[0].r, q[1].r, s) * w; c.g += lerp(q[0].g, q[1].g, s) * w; c.b += lerp(q[0].b, q[1].b, s) * w; });
    const shade = 0.34 + 0.8 * smooth(rough(x * (7 + 5 * k) + stroke * 0.4, z * (7 + 5 * k)) * 0.35 + rough(x * 20, z * 20) * 0.65, 0.25, 0.7); C.push(c.r / W * shade, c.g / W * shade, c.b / W * shade); if (i && j) { const q = i * (A + 1) + j; I.push(q - A - 2, q - A - 1, q - 1, q - A - 1, q, q - 1); }
  }
  const body = built(P, C, I), out = { P: [], C: [], I: [] }, at = new THREE.Vector3(), up = new THREE.Vector3(), e = 0.03;
  const spot = (far) => { const a = r() * TAU, d = far ? edge(a) * (1 + r() * 0.5) : Math.sqrt(r()) * edge(a) * 0.98, x = Math.cos(a) * d, z = Math.sin(a) * d; up.set(high(x - e, z) - high(x + e, z), e * 2, high(x, z - e) - high(x, z + e)).normalize(); at.set(x, high(x, z), z); };
  makes.forEach((m) => { const big = lerp(1, 0.62, k), n = Math.round(m.n * much * lerp(150, 260, k));
    if (m.skin) for (let i = 0; i < n; i++) { spot(r() < 0.1); bit(out, 'skin', r, at, up, (0.06 + r() * 0.075) * big, pick(r, m.skin), 0.75 + r() * 0.35); }
    if (m.seed) for (let i = 0; i < n * 0.8; i++) { spot(r() < 0.13); at.y += 0.003; bit(out, 'seed', r, at, up, 0.026 + r() * 0.01, m.seed, 0.72 + r() * 0.3); }
    if (m.lump) for (let i = 0; i < n * 1.1; i++) { spot(r() < 0.07); const s = (0.03 + r() * r() * 0.085) * big; bit(out, 'lump', r, at, up, s, pick(r, m.lump), 0.72 + r() * 0.28); } });
  return { body, bits: built(out.P, out.C, out.I), high };
}

/** The papaya: soft strands over and under each other, filling the bottom of the mortar. `soft` 0 fresh and springy, 1 bruised and dressed. */
const COUNT = 480, S = 11, Q = 6, HEAP = 0.8, heapAt = (d, soft) => { const top = lerp(1.0, 0.86, soft); return Math.max(stoneAt(d) + 0.02, top - (top - 0.74) * (d / HEAP) ** 2.2); };
function tangle(soft, ids) {
  const r = rng('papaya in the mortar'), P = [], C = [], I = [], T = new THREE.Vector3(), N = new THREE.Vector3(), B = new THREE.Vector3(), pale = new THREE.Color('#fff8dc'), green = new THREE.Color('#eef0bd'), dressed = new THREE.Color('#dd9a4c'), c = new THREE.Color(), on = [];
  for (let s = 0; s < COUNT; s++) {
    const layer = s / COUNT, long = 0.6 + r() * 0.7, w = 0.015 + r() * 0.016, th = 0.006 + r() * 0.005, bend = (r() - 0.5) * lerp(2.2, 4.6, soft), swing = (r() - 0.5) * lerp(2.4, 5.4, soft), wave = r() * TAU, lift = (layer - 0.82) * 0.2 + r() * 0.02, arch = r() * lerp(0.1, 0.045, soft), roll = r() * TAU, d0 = Math.sqrt(r()) * HEAP * 0.9, a0 = r() * TAU;
    let x = Math.cos(a0) * d0, z = Math.sin(a0) * d0, h = r() * TAU; const pts = [], ds = long / S;
    for (let i = 0; i <= S; i++) {
      const t = i / S, far = Math.hypot(x, z), d = far < 0.6 ? far : 0.6 + 0.2 * Math.tanh((far - 0.6) / 0.2), pull = far ? d / far : 1, end = Math.sin(Math.PI * t) ** 0.5; pts.push(new THREE.Vector3(x * pull, Math.max(stoneAt(d) + 0.02, heapAt(d, soft) + lift * (0.4 + 0.6 * end) + arch * end * smooth(HEAP - d, 0, 0.3) + 0.013 * Math.sin(t * 9 + wave) * end), z * pull));
      h += (bend + swing * (t - 0.5)) * ds; if (far > HEAP * 0.9) { const o = Math.atan2(z, x), off = Math.atan2(Math.sin(h - o), Math.cos(h - o)); if (Math.abs(off) < 2) h += Math.sign(off || 1) * Math.min(0.4, 2.1 - Math.abs(off)) * smooth(far, HEAP * 0.9, HEAP * 1.1); }
      x += Math.cos(h) * ds; z += Math.sin(h) * ds;
    }
    const at = P.length / 3, hue = r(), sauce = r(); c.copy(pale).lerp(green, hue).lerp(dressed, (0.12 + sauce * sauce * 0.6) * soft); const deep = 0.22 + 0.78 * smooth(layer, 0.15, 0.85); if (layer > 0.55) on.push(pts[3 + Math.floor(r() * (S - 6))]);
    for (let i = 0; i <= S; i++) {
      const p = pts[i], t = i / S; T.subVectors(pts[Math.min(S, i + 1)], pts[Math.max(0, i - 1)]).normalize(); N.set(-p.x * 0.3, 1, -p.z * 0.3).addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N).normalize(); N.crossVectors(B, T);
      const k = Math.min(1, Math.sin(Math.PI * t) * 3) ** 0.7 * 0.7 + 0.3, tw = roll + t * 1.6;
      for (let j = 0; j < Q; j++) { const a = j / Q * TAU, u = Math.cos(a) * w * k, v = Math.sin(a) * th * k, cu = u * Math.cos(tw) - v * Math.sin(tw), cv = u * Math.sin(tw) + v * Math.cos(tw); P.push(p.x + B.x * cu + N.x * cv, p.y + B.y * cu + N.y * cv, p.z + B.z * cu + N.z * cv); C.push(c.r * deep, c.g * deep * lerp(0.9, 1, deep), c.b * deep * lerp(0.72, 1, deep)); if (i) { const e = at + i * Q + j, f = at + i * Q + (j + 1) % Q; I.push(e - Q, f - Q, e, f - Q, f, e); } }
    }
  }
  const out = { P: [], C: [], I: [] }, up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), makes = ids.map((i) => MAKES[i]), some = () => { const p = on[Math.floor(r() * on.length)]; at.set(p.x + (r() - 0.5) * 0.03, p.y + 0.014, p.z + (r() - 0.5) * 0.03); };
  for (const m of makes) { const n = Math.round(46 * soft);
    if (m.skin) for (let i = 0; i < n; i++) { some(); bit(out, 'skin', r, at, up, 0.05 + r() * 0.06, pick(r, m.skin), 0.8 + r() * 0.3); }
    if (m.seed) for (let i = 0; i < n * 0.8; i++) { some(); bit(out, 'seed', r, at, up, 0.028, m.seed, 0.8 + r() * 0.2); }
    if (m.lump) for (let i = 0; i < n; i++) { some(); bit(out, 'lump', r, at, up, 0.025 + r() * 0.035, pick(r, m.lump), 0.8 + r() * 0.2); } }
  return { body: built(P, C, I), bits: out.P.length ? built(out.P, out.C, out.I) : null, high: (x, z) => heapAt(Math.hypot(x, z), soft) };
}

/** Everything soft in the mortar. `set({ ids, pounds, papaya })` after each stroke: what was pounded, how often, and how often the papaya was (undefined: none in it). */
export function mortarHeap() {
  const g = new THREE.Group(), mats = [wet({ roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35 }), wet({ roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 }), wet({ roughness: 0.3, clearcoat: 0.5, emissive: '#3a2c10', emissiveIntensity: 0.35 })], parts = {}; let stroke = 0, u = 1, high = null, key = '';
  const show = (name, geo, m, from) => {
    const o = (parts[name] ??= (() => { const x = new THREE.Mesh(new THREE.BufferGeometry(), m); x.castShadow = x.receiveShadow = true; x.frustumCulled = false; g.add(x); return x; })()), old = o.geometry, p = geo.attributes.position, had = old.attributes.position, to = p.array.slice();
    o.userData.to = o.userData.from = null; if (from || (had && had.count === p.count && old.index?.count === geo.index.count)) { o.userData.to = to; o.userData.from = from ? from(to) : had.array.slice(); p.array.set(o.userData.from); } old.dispose(); o.geometry = geo; o.visible = true;
  };
  g.userData = {
    set({ ids, pounds, papaya, fresh }) {
      const k = ids.join() + pounds + '/' + papaya; if (k === key) return; key = k; stroke++; const had = parts.strands?.visible; for (const o of Object.values(parts)) o.visible = false; high = null;
      if (papaya !== undefined) { const t = tangle(clamp(papaya / 5), ids); high = t.high; u = 0; show('strands', t.body, mats[2], !had && fresh ? (to) => { const f = to.slice(); for (let i = 0; i < f.length; i += 3) { const s = Math.floor(i / 3 / (Q * (S + 1))) / COUNT; f[i] *= 0.6; f[i + 2] *= 0.6; f[i + 1] = 1.7 + (to[i + 1] - 0.5) * 1.6 + s * 0.7; } return f; } : null); if (t.bits) show('flecks', t.bits, mats[1]); if (!had && fresh) parts.flecks && (parts.flecks.visible = false); }
      else if (ids.length && pounds > 0) { const t = paste(ids, clamp((pounds - 1) / 6), ids.length > 1 ? 1.12 : 0.85, stroke); high = t.high; u = 0; show('paste', t.body, mats[0]); show('bits', t.bits, mats[1]); }
    },
    /** How high the soft food stands there, or nothing. */
    high: (x, z) => high?.(x, z) ?? 0,
    get there() { return !!high; },
    tick(dt, strike) {
      g.scale.y = 1 - 0.1 * strike; g.position.y = 0.4 * (1 - g.scale.y); if (u >= 1) return; u = Math.min(1, u + dt / 0.42); const e = u * u * (3 - 2 * u);
      for (const o of Object.values(parts)) { const { from, to } = o.userData; if (!to) continue; const p = o.geometry.attributes.position, a = p.array; for (let i = 0; i < a.length; i++) a[i] = from[i] + (to[i] - from[i]) * e; p.needsUpdate = true; if (u === 1) { o.geometry.computeVertexNormals(); o.userData.from = o.userData.to = null; } }
    },
    dispose() { for (const o of Object.values(parts)) o.geometry.dispose(); mats.forEach((m) => m.dispose()); },
  };
  return g;
}
