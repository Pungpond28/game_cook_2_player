// The river prawn for the grill: split down the middle, opened flat, the vein taken out, and then grilled in its shell with its claws on.
import * as THREE from 'three';
import { pieceOf, partsOf, loadShapes, loadModels } from './assets.js';
import { layParts, inBin } from './cutting.js';
import { mat } from './textures.js';
import { mesh } from './models.js';

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), step01 = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
// Measured on the scan, which lies on its side: 40 slices from head (-x) to tail. Height of its middle, its back (+z), and where the flesh ends towards the legs.
const fill = (...runs) => runs.flatMap(([n, a, b = a]) => Array.from({ length: n }, (_, i) => a + (b - a) * (n > 1 ? i / (n - 1) : 0)));
const MID = fill([26, 0.026], [7, 0.024, 0.01], [7, 0.005]), BACK = fill([3, 0.1], [2, 0.13], [3, 0.12], [12, 0.125], [5, 0.13], [6, 0.125, 0.085], [5, 0.077, 0.05], [4, 0.04, 0.025]);
const BELLY = fill([5, 0.055, 0.04], [4, 0.03, -0.02], [11, -0.03], [7, -0.02], [4, -0.013], [9, -0.007]);
const along = (list, x) => { const k = Math.min(39, Math.max(0, (x + 0.5) * 40 - 0.5)), i = Math.min(38, Math.floor(k)); return list[i] + (list[i + 1] - list[i]) * (k - i); };
const END = 35 / 40 - 0.5, SCALE = 3.6;
// The scan's claw from shoulder over the elbow to the tip, seen from above (x, z), and how each of the two lies: [length, shoulder x, z, turn, side].
const ARM = [[0.42, 0.62], [0.15, 0.3], [0, 0], [0.42, -0.1], [0.8, 0.1], [1, 0.22]], POSE = [[0.5, -0.4, -0.07, 0.1, 1], [0.46, -0.38, 0.07, -0.02, -1]];

let made = null, skin = null, flesh = null;
/** The shell with its inside showing, and the flesh: a photograph of a grilled one, greyed while it is raw. */
function skins() {
  const [, m] = pieceOf('river_prawn', true); skin ??= Object.assign(m.clone(), { side: THREE.DoubleSide }); return [skin, fleshMat()];
}
function fleshMat() {
  if (flesh) return flesh;
  flesh = new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.22, side: THREE.DoubleSide }); flesh.userData.flesh = true;
  new THREE.TextureLoader().load('./models/river_cut.webp', (t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; flesh.map = t; flesh.needsUpdate = true; for (const f of waiting) { f.map = t; f.needsUpdate = true; } waiting.clear(); });
  return flesh;
}
const waiting = new Set();
/** Flesh and claws from raw to grilled. In a pan it goes piece by piece, as in live.js: instance colour = (light, cooked 0-1, sauce 0-1). */
export function livingFlesh(m) {
  const c = m.clone(), burn = { value: 0 }; c.userData.burn = burn; c.userData.oil = { value: 0 }; if (!c.map) waiting.add(c);
  c.onBeforeCompile = (s) => {
    s.uniforms.uBurn = burn;
    s.vertexShader = 'varying vec3 vLive, vClaw; varying vec2 vCut;\n' + s.vertexShader.replace('#include <color_vertex>', `vLive = vec3(1.0, 0.0, 0.0); vCut = uv; vClaw = position;
#ifdef USE_INSTANCING_COLOR
vLive = instanceColor; vColor = vec3(1.0);
#endif`);
    s.fragmentShader = 'varying vec3 vLive, vClaw; varying vec2 vCut; uniform float uBurn;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float lum = dot(diffuseColor.rgb, vec3(0.35, 0.45, 0.2)); vec3 rawC = mix(diffuseColor.rgb, vec3(lum), 0.5) * vec3(0.86, 0.84, 0.8), doneC = diffuseColor.rgb;
if (vCut.y > 1.5) { // a claw: u runs from the shoulder to the tip
  float band = 0.72 + 0.28 * fract(sin(dot(floor(vClaw * 900.0), vec3(12.9, 78.2, 37.7))) * 43758.5), tip = smoothstep(0.9, 0.98, vCut.x), joint = exp(-pow((vCut.x - 0.42) * 45.0, 2.0)) + exp(-pow((vCut.x - 0.2) * 60.0, 2.0)) + exp(-pow((vCut.x - 0.68) * 60.0, 2.0));
  rawC = mix(mix(mix(vec3(0.022, 0.04, 0.062), vec3(0.055, 0.055, 0.04), 0.5 + 0.5 * sin(vClaw.x * 47.0 + 3.0 * sin(vClaw.z * 61.0 + vClaw.y * 39.0))) * band, vec3(0.3, 0.19, 0.09), joint * 0.55), vec3(0.012, 0.014, 0.02), tip); doneC = mix(mix(vec3(0.62, 0.1, 0.025), vec3(0.72, 0.2, 0.06), vCut.x) * band + vec3(0.1, 0.12, 0.06) * joint, vec3(0.03, 0.012, 0.008), tip);
}
diffuseColor.rgb = mix(rawC, doneC, vLive.y) * vLive.x;
if (uBurn > 0.0) { diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.34, 0.16), smoothstep(0.0, 0.55, uBurn)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.01, 0.009) + diffuseColor.rgb * 0.06, smoothstep(0.4, 1.0, uBurn)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.85, uBurn * 0.8); if (vCut.y > 1.5) roughnessFactor = max(roughnessFactor, mix(0.62, 0.4, vLive.y));')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nif (vCut.y > 1.5) material.clearcoat *= mix(0.2, 0.7, vLive.y);');
  };
  c.customProgramCacheKey = () => 'livingFlesh'; return c;
}

const geometry = (P, N, U) => { const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); return g; };
/** The scan cut lengthwise into [the half that stays, the half that opens], both about the back edge of the cut (the x axis). */
function halves(src) {
  const g = src.index ? src.toNonIndexed() : src, { position: P, normal: N, uv: U } = g.attributes, out = [[[], [], []], [[], [], []]], p = V3(), n = V3();
  const at = (i) => { p.fromBufferAttribute(P, i); n.fromBufferAttribute(N, i); return [p.x, p.y - along(MID, p.x), p.z - along(BACK, p.x), n.x, n.y, n.z, U.getX(i), U.getY(i)]; };
  const put = ([a, b, c], q) => { for (const v of [a, b, c]) { out[q][0].push(v[0], v[1], v[2]); out[q][1].push(v[3], v[4], v[5]); out[q][2].push(v[6], v[7]); } };
  for (let i = 0; i < P.count; i += 3) {
    const t = [at(i), at(i + 1), at(i + 2)];
    for (const q of [0, 1]) { const s = q ? 1 : -1, poly = []; for (let j = 0; j < 3; j++) { const a = t[j], b = t[(j + 1) % 3], u = a[1] * s, v = b[1] * s; if (u >= 0) poly.push(a); if ((u > 0 && v < 0) || (u < 0 && v > 0)) poly.push(a.map((x, k) => x + (b[k] - x) * (u / (u - v)))); } for (let j = 1; j + 1 < poly.length; j++) put([poly[0], poly[j], poly[j + 1]], q); }
  }
  return out.map((o) => geometry(...o));
}
/** The flesh in one half of the cut: two long lobes with a groove between them. `up`: 1 the half that stays, -1 the one that is turned over. */
function lobe(up, swell = 1) {
  const A = 70, B = 14, P = [], U = [], I = []; for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
    const x = -0.485 + (END + 0.485) * i / A, t = j / B, w = along(BACK, x) - along(BELLY, x), ends = Math.min(1, i / 8, (A - i) / 8), high = 0.022 * Math.min(1, w / 0.12) * Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.015)) ** 0.6 * Math.sqrt(ends) * (0.9 + 0.1 * Math.sin(x * 62));
    P.push(x, up * (0.001 + high * swell), -w * t); U.push(0.02 + 0.95 * i / A, 0.5 - up * 0.44 * t); if (i < A && j < B) { const a = i * (B + 1) + j, b = a + B + 1; I.push(...(up > 0 ? [a, a + 1, b, b, a + 1, b + 1] : [a, b, a + 1, b, b + 1, a + 1])); }
  }
  const g = geometry(P, new Array(P.length).fill(0), U); g.setIndex(I); g.computeVertexNormals(); return g;
}
/** Everything the prawn is made of, or null while its scan or its claws are not here. */
function shape() {
  if (made) return made; const p = pieceOf('river_prawn', true), claws = partsOf('claw'); if (!p || !claws) return null;
  const [low, top] = halves(p[0]), arm = armShape(claws.claw2);
  for (const g of [low, top, arm]) g.computeBoundingBox(); 
  // How far it has to come down to lie on its shell, whole and opened, at each place along it.
  const x0 = Math.min(low.boundingBox.min.x, top.boundingBox.min.x), long = Math.max(low.boundingBox.max.x, top.boundingBox.max.x) - x0, at = (x) => Math.min(1, Math.max(0, (x - x0) / long)), L = low.attributes.position.array, T = top.attributes.position.array.map((v, i) => (i % 3 ? -v : v)), both = new Float32Array(L.length + T.length); both.set(L); both.set(T, L.length);
  const drops = [L, both].map((P) => arch(P, (i) => at(P[3 * i])));
  return (made = { low, top, arm, sag: (x, open) => 0.92 * (drops[0](at(x)) * (1 - open) + drops[1](at(x)) * open) });
}
/** One claw with its spines. uv: (from shoulder to tip, 3), which tells the claws from the flesh. */
function armShape(src) {
  const g = src.index ? src.toNonIndexed() : src, { position: A, normal: M } = g.attributes, P = [...A.array], N = [...M.array], U = [], p = V3(), n = V3(), a = V3(), b = V3(), steps = ARM.slice(1).map(([x, z], i) => Math.hypot(x - ARM[i][0], z - ARM[i][1])), whole = steps.reduce((s, x) => s + x);
  const way = (x, z) => { let best = 9, u = 0, done = 0; steps.forEach((l, i) => { const [x0, z0] = ARM[i], [x1, z1] = ARM[i + 1], t = Math.min(1, Math.max(0, ((x - x0) * (x1 - x0) + (z - z0) * (z1 - z0)) / l / l)), d = Math.hypot(x0 + (x1 - x0) * t - x, z0 + (z1 - z0) * t - z); if (d < best) { best = d; u = (done + l * t) / whole; } done += l; }); return u; };
  for (let i = 0; i < A.count; i++) U.push(way(A.getX(i), A.getZ(i)), 3);
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 230; k++) { // short spines, leaning towards the tip
    const i = 3 * Math.floor(rnd() * A.count / 3), w = rnd(); p.set(0, 0, 0); n.set(0, 0, 0); for (let j = 0; j < 3; j++) { p.addScaledVector(a.fromBufferAttribute(A, i + j), [w, (1 - w) * 0.5, (1 - w) * 0.5][j]); n.add(a.fromBufferAttribute(M, i + j)); } n.normalize(); if (n.y < -0.3) continue; const u = way(p.x, p.z); if (u < 0.12 || u > 0.93) continue;
    const l = 0.018 + 0.016 * rnd(), r = 0.0065; a.set(-n.z, 0, n.x); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize(); b.crossVectors(n, a); const ring = [0, 1, 2].map((q) => V3().copy(p).addScaledVector(n, -0.004).addScaledVector(a, Math.cos(q * 2.094) * r).addScaledVector(b, Math.sin(q * 2.094) * r)), tip = V3().copy(p).addScaledVector(n, l);
    for (let q = 0; q < 3; q++) for (const v of [ring[q], ring[(q + 1) % 3], tip]) { P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); U.push(u, 3); }
  }
  lay(P, (i) => U[2 * i], (i, u) => Math.min(1, Math.max(0, (u - 0.1) / 0.25)));
  return geometry(P, N, U);
}
/** Lets a shape that arches come down on its whole length: `along(i)` 0-1 says where a point is, `part(i, u)` how much of the way it goes. */
function lay(P, along, part) {
  const n = P.length / 3, high = arch(P, along); for (let i = 0; i < n; i++) { const u = along(i); P[3 * i + 1] -= high(u) * part(i, u); }
}
/** How high the underside of a shape is above its lowest point, at 0-1 of its length. */
function arch(P, along) {
  const N = 14, low = Array(N).fill(Infinity), n = P.length / 3; for (let i = 0; i < n; i++) { const k = Math.min(N - 1, Math.floor(along(i) * N)); low[k] = Math.min(low[k], P[3 * i + 1]); }
  const floor = Math.min(...low); for (let k = 0; k < N; k++) if (low[k] === Infinity) low[k] = low[k - 1] ?? low.find((y) => y < Infinity);
  return (u) => { const t = Math.min(N - 1, Math.max(0, u * N - 0.5)), k = Math.min(N - 2, Math.floor(t)); return low[k] + (low[k + 1] - low[k]) * (t - k) - floor; };
}
/** Puts a claw beside the head; `open` 0-1: the half that opens pushes the one on its side outwards. */
function clawAt(o, i, S, floor, open) {
  const [l, x, z, a, side] = POSE[i], [sx, sz] = ARM[0], c = Math.cos(a), n = Math.sin(a), w = side * sz; o.scale.set(l, l, l * side); o.rotation.y = a;
  o.position.set(x - l * (sx * c + w * n), floor - S.arm.boundingBox.min.y * l, (i ? z * (2 * open - 1) : z) - l * (w * c - sx * n));
}

export const loadRiver = () => { fleshMat(); return Promise.all([loadModels(['river_prawn']), loadShapes(['claw'])]); };
/** On the board: whole, then opened like a book, then without its vein. */
export function riverBody(prep = [], old) {
  const S = shape(); if (!S) return null;
  const g = new THREE.Group(), body = new THREE.Group(), [shell, meat] = skins(), raw = (riverBody.raw ??= livingFlesh(meat)), was = old?.userData.prep, now = (step) => prep.includes(step) && was && !was.includes(step), split = prep.includes('split');
  const floor = S.low.boundingBox.min.y; body.scale.setScalar(SCALE); body.position.y = -floor * SCALE; g.add(body);
  const low = new THREE.Group(), top = new THREE.Group(), thread = new THREE.Group(), faces = []; low.name = 'low'; top.name = 'top'; body.add(low, top); g.add(thread);
  const bent = []; mesh(S.low.clone(), shell, 0, 0, 0, low); mesh(S.top.clone(), shell, 0, 0, 0, top); if (split) faces.push(mesh(lobe(1), raw, 0, 0, 0, low), mesh(lobe(-1), raw, 0, 0, 0, top));
  for (const o of [low, top]) for (const m of o.children) { const p = m.geometry.attributes.position, P = p.array.slice(), n = p.count, sag = [new Float32Array(n), new Float32Array(n)]; for (let i = 0; i < n; i++) for (const q of [0, 1]) sag[q][i] = S.sag(P[3 * i], q); m.frustumCulled = false; bent.push({ p, P, sag, turns: o === top }); }
  let bend = -1; // both halves come straight down onto the board, the turning one as well
  const settleOn = (open) => { if (bend === open) return; bend = open; const c = Math.cos(Math.PI * open), s = Math.sin(Math.PI * open); for (const { p, P, sag: [a, b], turns } of bent) { const A = p.array; for (let i = 0; i < p.count; i++) { const d = a[i] + (b[i] - a[i]) * open; A[3 * i + 1] = P[3 * i + 1] - d * (turns ? c : 1); A[3 * i + 2] = P[3 * i + 2] + (turns ? d * s : 0); } p.needsUpdate = true; } };
  const claws = POSE.map((_, i) => { const o = new THREE.Group(); o.name = 'claw' + i; mesh(S.arm, raw, 0, 0, 0, o); body.add(o); return o; });
  const path = new THREE.CatmullRomCurve3(Array.from({ length: 12 }, (_, i) => V3((-0.3 + 0.62 * i / 11) * SCALE, (0.017 - floor - S.sag(-0.3 + 0.62 * i / 11, 1)) * SCALE, (-0.012 + 0.006 * Math.sin(i * 1.9)) * SCALE))), vein = new THREE.Group(), line = mesh(new THREE.TubeGeometry(path, 60, 0.026, 6, false), mat('#2a1712', { roughness: 0.35 }), 0, 0, 0, vein);
  thread.name = 'vein'; thread.add(vein); vein.userData.off = thread.userData.off = prep.includes('vein'); line.geometry.computeBoundingBox(); const lies = line.geometry.boundingBox.getCenter(V3()), at = inBin(1, 0.12);
  layParts(g, [], prep, old, -0.38, 0.95); const lay = g.userData.settle; g.userData.slow = now('split') ? 1.5 : now('vein') ? 1.4 : 0.5;
  g.userData.settle = (t) => {
    lay(t); const cut = now('split') ? step01(0, 0.5, t) : 1, open = !split ? 0 : now('split') ? step01(0.5, 1, t) : 1, k = !prep.includes('vein') ? 0 : now('vein') ? step01(0.35, 1, t) : 1;
    top.rotation.x = Math.PI * open; settleOn(open); const back = (x, y) => (y - floor - S.sag(x, open)) * SCALE, x1 = -0.45 + 0.9 * cut, x2 = -0.3 + 0.62 * step01(0, 0.35, t); for (const f of faces) f.visible = open > 0; claws.forEach((o, i) => clawAt(o, i, S, floor, open));
    // The blade runs from head to tail through the back; for the vein only its tip goes along the groove.
    g.userData.blade = now('split') && t < 0.55 ? [x1 * SCALE, back(x1, 0.02), 0, 1 - step01(0, 0.08, t) + step01(0.48, 0.55, t)] : now('vein') && t < 0.4 ? [x2 * SCALE, back(x2, 0.01), 0, step01(0.33, 0.4, t)] : null;
    thread.visible = open > 0.3; thread.position.set(0, 0, 0); thread.scale.setScalar(1); if (k) { thread.position.copy(g.userData.lie(at, { f: 1, low: -0.02, c: lies })).multiplyScalar(k); thread.position.y += 3.2 * k * (1 - k); }
  };
  g.userData.settle(1); return g;
}

/** A mirrored shape shows its back: turn each triangle round again. */
function wind(g) {
  for (const { array: a, itemSize: n } of Object.values(g.attributes)) for (let i = 0; i < a.length; i += 3 * n) for (let j = 0; j < n; j++) [a[i + n + j], a[i + 2 * n + j]] = [a[i + 2 * n + j], a[i + n + j]];
}

let grilled = null;
/** For the grill: the open prawn in one piece, cut side up, as bitsOf() gives it. */
export function riverBits() {
  const S = shape(); if (!S) return null;
  if (!grilled) {
    const floor = S.low.boundingBox.min.y, turn = new THREE.Matrix4().makeRotationX(Math.PI), o = new THREE.Object3D(), plain = (g) => (g.index ? g.toNonIndexed() : g.clone());
    const claws = POSE.map((_, i) => { clawAt(o, i, S, floor, 1); o.updateMatrix(); const q = S.arm.clone().applyMatrix4(o.matrix); if (POSE[i][4] < 0) wind(q); return q; }), sets = [[S.low.clone(), S.top.clone().applyMatrix4(turn)], [plain(lobe(1)), plain(lobe(-1)).applyMatrix4(turn), ...claws]];
    // on the plate it rests on its shell from head to tail
    const [halfs, [up, down]] = sets, ends = new THREE.Box3(); for (const q of halfs) ends.union(new THREE.Box3().setFromBufferAttribute(q.attributes.position)); const long = ends.max.x - ends.min.x;
    const all = [...halfs, up, down].map((q) => q.attributes.position.array), P = new Float32Array(all.reduce((n, a) => n + a.length, 0)); let e0 = 0; for (const a of all) { P.set(a, e0); e0 += a.length; }
    lay(P, (i) => Math.min(1, Math.max(0, (P[3 * i] - ends.min.x) / long)), () => 0.85); e0 = 0; for (const a of all) { a.set(P.subarray(e0, e0 + a.length)); e0 += a.length; }
    const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) { const list = sets.flat().map((q) => q.attributes[n].array), all = new Float32Array(list.reduce((s, a) => s + a.length, 0)); let e = 0; for (const a of list) { all.set(a, e); e += a.length; } g.setAttribute(n, new THREE.BufferAttribute(all, n === 'uv' ? 2 : 3)); }
    let from = 0; sets.forEach((s, i) => { const n = s.reduce((a, q) => a + q.attributes.position.count, 0); g.addGroup(from, n, i); from += n; });
    g.center(); const b = g.boundingBox.getSize(V3()); grilled = [g, Math.min(2.86 / b.x, 1.58 / b.z)];
  }
  return [grilled[0], skins(), 1, grilled[1], { rx: 0, j: 0 }];
}
