// Ground meat. Raw, on the board: one soft, sticky mass of small rounded pieces that the knife spreads out and works finer and finer. Cooked: rough lumps, no two alike.
import * as THREE from 'three';
import { ZONES, FINEST } from './rules.js';

/** Raw colours: [lean, deeper lean, fat, how much of it is fat]. */
export const RAW = { pork_mince: ['#e29a9c', '#c9686f', '#f7e6e2', 0.17], chicken_mince: ['#e8ab98', '#cf8573', '#f7e4d8', 0.14], beef_mince: ['#a93a34', '#7c211f', '#e8c9bf', 0.13] };
const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.min(1, Math.max(0, v)), kept = new Map(), once = (k, f) => { if (!kept.has(k)) kept.set(k, f()); return kept.get(k); };
/** A ball whose faces share their corners, so that it can be pushed out of shape and still be smooth. */
function ball(detail) {
  const s = new THREE.IcosahedronGeometry(1, detail).attributes.position, at = new Map(), P = [], ix = [];
  for (let i = 0; i < s.count; i++) { const v = [s.getX(i), s.getY(i), s.getZ(i)], k = v.map((q) => Math.round(q * 1e4)).join(); if (!at.has(k)) { at.set(k, P.length / 3); P.push(...v); } ix.push(at.get(k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); return g;
}
/** One piece of meat, longest side 1: several blobs grown into each other, dark where they meet. `craggy`: how deep the folds are. */
export const nugget = (kind, detail = 1, craggy = 0.5) => once([kind, detail, craggy].join(), () => {
  const r = seeded(kind * 977 + 31), g = ball(detail), A = g.attributes.position, n = A.count, blobs = [...Array(craggy > 0.6 ? 15 : 4)].map(() => { const a = r() * 6.283, y = r() * 2 - 1, q = Math.sqrt(1 - y * y), far = 0.35 + (craggy > 0.6 ? 0.5 : 0.35) * r(); return [Math.cos(a) * q * far, y * far, Math.sin(a) * q * far, craggy > 0.6 ? 0.2 + 0.26 * r() ** 1.5 : 0.42 + 0.3 * r()]; }), out = new Float32Array(n), C = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { // how far out the outermost blob reaches in this direction
    v.fromBufferAttribute(A, i).normalize(); let far = 0.4, next = 0.4;
    for (const [x, y, z, R] of blobs) { const b = v.x * x + v.y * y + v.z * z, d = b * b - (x * x + y * y + z * z - R * R); if (d <= 0) continue; const t = b + Math.sqrt(d); if (t > far) { next = far; far = t; } else if (t > next) next = t; }
    const fold = clamp((far - next) / 0.22), rough = Math.sin(v.x * 9 + kind) * Math.sin(v.y * 11 + 2 * kind) * Math.sin(v.z * 10 - kind) + 0.5 * Math.sin(v.x * 23 + v.z * 17) * Math.sin(v.y * 21 + kind); // two blobs as far out as each other: a fold runs there
    out[i] = far * (1 - craggy * 0.3 * (1 - fold)) + rough * (craggy > 0.6 ? 0.1 : 0.035) * craggy; const c = 1 - craggy * 0.62 * (1 - fold) + rough * 0.1; C[i * 3] = c; C[i * 3 + 1] = c * (0.94 + 0.06 * fold); C[i * 3 + 2] = c * (0.9 + 0.1 * fold);
  }
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(A, i).normalize().multiplyScalar(out[i]); A.setXYZ(i, v.x, v.y, v.z); }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingBox(); const s = g.boundingBox.getSize(v), k = 1 / Math.max(s.x, s.y, s.z); g.center(); g.scale(k, k, k); g.computeVertexNormals(); return g;
});
/** One torn crumb of mince, longest side 1: no round parts, only ragged lobes and pits out of noise, dark in the pits. */
export const crumb = (kind, detail = 7) => once('crumb' + [kind, detail], () => {
  const r = seeded(kind * 613 + 7), g = ball(detail), A = g.attributes.position, n = A.count, C = new Float32Array(n * 3), v = new THREE.Vector3(), [ox, oy, oz] = [r() * 40, r() * 40, r() * 40];
  const at = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); }, ease = (t) => t * t * (3 - 2 * t);
  const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = ease(x - i), b = ease(y - j), c = ease(z - k), row = (q, w) => mix(at(i, j + q, k + w), at(i + 1, j + q, k + w), a); return mix(mix(row(0, 0), row(1, 0), b), mix(row(0, 1), row(1, 1), b), c); };
  for (let i = 0; i < n; i++) {
    v.fromBufferAttribute(A, i).normalize(); const f = (k) => noise(v.x * k + ox, v.y * k + oy, v.z * k + oz), big = f(1.5), mid = 1 - Math.abs(2 * f(3.1) - 1), fine = f(7.5); // mid: sharp creases, as where the meat tore
    const out = 0.36 + 0.95 * big * big + 0.34 * mid * mid + 0.2 * fine, c = 0.42 + 0.42 * mid + 0.34 * fine;
    A.setXYZ(i, v.x * out, v.y * out * 0.74, v.z * out * 0.84); C[i * 3] = c; C[i * 3 + 1] = c * 0.97; C[i * 3 + 2] = c * 0.95;
  }
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.computeBoundingBox(); const s = g.boundingBox.getSize(v), k = 1 / Math.max(s.x, s.y, s.z); g.center(); g.scale(k, k, k); g.computeVertexNormals(); return g;
});
/** Fried mince close up: a crumbly, browned skin. The roughness is worked out per pixel, so that a small lump is not a smooth bead. */
export const friedMeat = () => once('fried', () => {
  const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.46, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 1.1 });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvBit = position;\n#ifdef USE_INSTANCING\nvBit = position * length(instanceMatrix[0].xyz) * 7.0 + instanceMatrix[3].xyz * 9.0;\n#endif');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vBit;
float bitHash(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float bitNoise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(bitHash(i), bitHash(i + vec3(1, 0, 0)), f.x), mix(bitHash(i + vec3(0, 1, 0)), bitHash(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(bitHash(i + vec3(0, 0, 1)), bitHash(i + vec3(1, 0, 1)), f.x), mix(bitHash(i + vec3(0, 1, 1)), bitHash(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float bitSkin(vec3 p) { return bitNoise(p * 5.0) * 0.6 + bitNoise(p * 11.0) * 0.4; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat skin = bitSkin(vBit); diffuseColor.rgb *= 0.5 + 0.95 * skin;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), a = cross(py, normal), b = cross(normal, px); float d = dot(px, a), hx = dFdx(skin), hy = dFdy(skin); normal = normalize(abs(d) * normal - sign(d) * 0.03 * (hx * a + hy * b)); }');
  };
  return m;
});
export const rawMeat = () => once('raw', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.35 }));

/** Loose raw mince of one kind, for the bowl and the pan: its colour in the material, its folds in the corners. */
export const looseMeat = (id) => once('loose' + id, () => new THREE.MeshPhysicalMaterial({ color: new THREE.Color(RAW[id][0]).lerp(new THREE.Color(RAW[id][1]), 0.35), vertexColors: true, roughness: 0.44, clearcoat: 0.35, clearcoatRoughness: 0.35 }));
/** How large one loose piece is beside the next: many crumbs, a few big lumps. */
export const lumpSize = (r) => 0.6 + 1.15 * r ** 2.4;

/** A handful of raw mince on a plate, about 1.5 wide: soft pieces stuck together, flecked with fat. */
export function rawPile(id) {
  const g = new THREE.Group(), r = seeded(id.length * 131), [lean, deep, fat, much] = RAW[id], N = 3, n = 80, o = new THREE.Object3D(), a = new THREE.Color(lean), b = new THREE.Color(deep), w = new THREE.Color(fat), c = new THREE.Color();
  for (let k = 0; k < N; k++) {
    const im = new THREE.InstancedMesh(crumb(k + 1, 3), rawMeat(), n); im.castShadow = !k; im.receiveShadow = true; /* a third of the pieces throws the same shadow */  g.add(im);
    for (let i = 0; i < n; i++) { // laid out as a sunflower's seeds, highest in the middle, the edge ragged
      const j = i * N + k, t = j * 2.4, d = Math.sqrt((j + 0.5) / (n * N)), white = r() < much, s = white ? 0.1 + 0.1 * r() : 0.2 + 0.32 * r() ** 1.6, h = 0.4 * (1 - d * d) ** 0.7 * (0.85 + 0.3 * wave(d * Math.cos(t), d * Math.sin(t)));
      o.position.set(Math.cos(t) * d * 0.66 * (0.94 + 0.12 * r()), Math.max(s * 0.3, h + (white ? 0.07 : 0)), Math.sin(t) * d * 0.62 * (0.94 + 0.12 * r())); o.rotation.set(r() * 6, r() * 6, r() * 6); o.scale.set(s, s * 0.7, s * 0.85); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, white ? w : c.copy(a).lerp(b, r() * 0.8));
    }
  }
  return g;
}

const EACH = 190, STEP = 0.05, M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), box = new THREE.Box3();
const wave = (x, z) => 0.5 * Math.sin(x * 5.1 + 1.3 * Math.sin(z * 3.7)) * Math.sin(z * 4.6 + 1.1 * Math.sin(x * 2.9 + 1)) + 0.5 * Math.sin(x * 11.3 + 2 + Math.sin(z * 9.1)) * Math.sin(z * 12.7 + Math.sin(x * 8.3));
/** Is a slice this thin part of the mass by now? Once the knife went across as well, thicker ones are too. */
export const worked = (u, fine, ways) => { const w = u.e1 - u.e0; return ways ? w < 0.13 + 0.05 * ways : fine && w < 0.12; };
/** Turns the slices that were chopped again into the mass. `g`, `fine`, `old`: as in mince.js; `ways`: how many cuts go across. */
export function groundUp(g, fine, id, ways, old) {
  const D = g.userData, was = old?.userData.minced ?? [], [lean, deep, fat, fatty] = RAW[id], K = [lean, deep, fat].map((c) => new THREE.Color(c)), zones = [];
  for (const p of g.children) p.visible = true;
  const how = Array.from({ length: ZONES }, (_, z) => Math.min(FINEST, (fine?.[z] ?? 0) + Math.ceil(ways / 2))); D.minced = how; g.updateMatrixWorld(true);
  for (const p of g.children) {
    const u = p.userData, a = Math.min(ZONES - 1, Math.floor(u.e0 * ZONES + 1e-6)), b = Math.min(ZONES - 1, Math.max(a, Math.ceil(u.e1 * ZONES - 1e-6) - 1)), mid = Math.min(ZONES - 1, Math.floor(((u.e0 + u.e1) / 2) * ZONES));
    if (!worked(u, fine?.[mid], ways)) continue; p.visible = false; box.setFromObject(p);
    for (let z = a; z <= b; z++) { if (z !== mid && !(ways && b > a)) continue; const f0 = (Math.max(u.e0, z / ZONES) - u.e0) / (u.e1 - u.e0), f1 = (Math.min(u.e1, (z + 1) / ZONES) - u.e0) / (u.e1 - u.e0), whole = z === mid && b === a, L = box.max.x - box.min.x, x0 = whole ? box.min.x : box.min.x + f0 * L, x1 = whole ? box.max.x : box.min.x + f1 * L, o = (zones[z] ??= { z, n: Math.max(1, how[z]), x0: 9, x1: -9, z0: 9, z1: -9, slide: 0, c: 0 }); o.x0 = Math.min(o.x0, x0); o.x1 = Math.max(o.x1, x1); o.z0 = Math.min(o.z0, box.min.z); o.z1 = Math.max(o.z1, box.max.z); o.slide += u.from.x - u.x; o.c++; }
  }
  const all = zones.filter(Boolean); if (!all.length) return g;
  for (const o of all) { const t = (o.n - 1) / (FINEST - 1); o.t = t; o.slide /= o.c; o.x = (o.x0 + o.x1) / 2; o.z = (o.z0 + o.z1) / 2; o.hx = Math.max(0.1, (o.x1 - o.x0) / 2) + 0.05 + 0.06 * t; o.hz = (o.z1 - o.z0) / 2 * mix(0.96, 1.08, t) + (zones.findIndex(Boolean) === zones.indexOf(o) || zones.length - 1 === zones.indexOf(o) ? -0.16 : 0) + 0.07 * Math.sin(o.z * 9 + 2.4 * ((o.x0 + 9) % 1) * 6); o.cap = mix(0.5, 0.33, t); o.fresh = how[o.z8 = zones.indexOf(o)] !== (was[o.z8] ?? 0); o.was = was[o.z8] ?? 0; }
  /** The mass at one spot: [height, which part of it, how fine]. */
  const at = (x, z) => {
    let d = 9, near = all[0], w = 0, cap = 0, fineness = 0; // the parts run into each other
    for (const o of all) { const a = Math.abs(x - o.x) - o.hx + 0.42, b = Math.abs(z - o.z) - o.hz + 0.42, e = Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)) - 0.42; if (e < d) near = o; const k = Math.exp(-6 * Math.max(-0.5, e)); w += k; cap += k * o.cap; fineness += k * o.t; if (d > 8) d = e; else { const h = Math.max(0, 0.16 - Math.abs(d - e)) / 0.16; d = Math.min(d, e) - h * h * 0.04; } }
    cap /= w; fineness /= w; const lump = wave(x, z), t = clamp((-d + 0.13 * lump) / 0.34), dome = Math.sqrt(1 - (1 - t) ** 2), ridge = 0.5 + 0.5 * Math.sin((x * 0.82 + z * 0.57) * 15 + 1.8 * Math.sin(z * 2.3 - x)); // what the blade leaves: slanting ridges
    return [dome * cap * (1 + 0.16 * lump - 0.52 * fineness * (1 - ridge) ** 1.4), near, fineness, ridge];
  };
  const X0 = Math.min(...all.map((o) => o.x - o.hx)) - 0.15, X1 = Math.max(...all.map((o) => o.x + o.hx)) + 0.15, Z0 = Math.min(...all.map((o) => o.z - o.hz)) - 0.15, Z1 = Math.max(...all.map((o) => o.z + o.hz)) + 0.15, nx = Math.ceil((X1 - X0) / STEP), nz = Math.ceil((Z1 - Z0) / STEP);
  const V = [], cols = [], owner = [], ix = [], tall = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * STEP, z = Z0 + j * STEP, [h, o, , ridge] = at(x, z), y = h > 0.01 ? h * 0.93 : -0.01; V.push(x, y, z); tall.push(y); owner.push(o); C.copy(K[0]).lerp(K[1], clamp(0.6 - 0.5 * ridge * o.t - 0.3 * wave(x * 1.7, z * 1.7))).multiplyScalar(0.86); cols.push(C.r, C.g, C.b); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; if (Math.max(tall[a], tall[b], tall[c], tall[d]) > 0) ix.push(a, c, b, b, c, d); }
  const bedGeo = new THREE.BufferGeometry(); bedGeo.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); bedGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); bedGeo.setIndex(ix); bedGeo.computeVertexNormals();
  const bed = new THREE.Mesh(bedGeo, rawMeat()); bed.castShadow = bed.receiveShadow = true; bed.frustumCulled = false;
  const bits = [[], [], []]; let top = 0.3;
  for (const o of all) {
    const r = seeded(o.z8 * 131 + 17), size = mix(0.25, 0.15, o.t ** 0.7);
    for (let i = 0; i < EACH; i++) { // the same pieces from chop to chop, only finer and further apart
      const a = r() * 2 - 1, b = r() * 2 - 1, big = r(), stray = r() < 0.05, x = o.x + a * (o.hx + 0.04) * (stray ? 1.15 : 1), z = o.z + b * o.hz * (stray ? 1.2 : 1.0), [h, , , ridge] = at(x, z), s = size * (0.55 + 0.9 * big * big) * (1 - 0.4 * o.t * (1 - ridge)) * (h > 0.04 ? 1 : 0.6), long = 1 + 0.7 * r(), flat = 0.66 + 0.24 * r(), y = h > 0.04 ? h * mix(0.78, 0.98, r()) : s * flat * 0.42, isFat = r() < fatty;
      Q.setFromEuler(E.set((r() - 0.5) * 0.9, r() * 6.283, (r() - 0.5) * 0.7)); C.copy(isFat ? K[2] : K[0]).lerp(isFat ? K[0] : K[1], (isFat ? 0.35 : 0.75) * r() * (isFat ? 1 : 1.25 - 0.5 * ridge)).multiplyScalar((0.92 + 0.2 * r()) * mix(1, 0.82 + 0.22 * ridge, o.t));
      bits[i % 3].push({ x, y, z, s: [s * long, s * flat, s * 0.92], q: Q.clone(), c: C.clone(), o, hop: 0.1 * r() }); top = Math.max(top, y + s * 0.3);
    }
  }
  const sets = bits.map((l, k) => { const m = new THREE.InstancedMesh(nugget(k + 1, 1, 0.45).clone(), rawMeat(), l.length); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.geometry.addEventListener('dispose', () => m.dispose()); l.forEach((b, i) => m.setColorAt(i, b.c)); g.add(m); return m; }); g.add(bed);
  const settle = D.settle, A = bedGeo.attributes.position, lay = (t) => {
    const e = 1 - (1 - t) ** 3, low = (o) => (o.fresh ? mix(o.was ? 0.72 : 0.35, 1, e) : 1);
    bits.forEach((l, k) => { l.forEach((b, i) => { P.set(b.x + (b.o.was ? 0 : b.o.slide * (1 - e)), b.y * low(b.o) + (b.o.fresh ? b.hop * 4 * e * (1 - e) : 0), b.z); sets[k].setMatrixAt(i, M.compose(P, b.q, S.set(...b.s))); }); sets[k].instanceMatrix.needsUpdate = true; });
    for (let i = 0; i < tall.length; i++) if (tall[i] > 0) A.setY(i, tall[i] * low(owner[i])); A.needsUpdate = true;
  };
  D.settle = (t) => { settle(t); lay(t); }; lay(1);
  D.top = Math.max(top, ...g.children.filter((p) => p.userData.w && p.visible).map((p) => (p.userData.side ? p.userData.w + p.userData.H * Math.abs(Math.cos(p.userData.a)) : p.userData.H)));
  return g;
}
