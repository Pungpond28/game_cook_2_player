// A whole steak and what a knife makes of it. One shape per meat, cut anywhere along its length; what a cut shows
// (seared edge, grey band, pink middle) is worked out from how deep each point lies and how long the meat was seared.
import * as THREE from 'three';
import { loadShapes, partsOf, pieceOf } from './assets.js';
import { cloveShape, garlicFlesh } from './peel.js';
import { between, ripple } from './models.js';
import { STEAK_SAUCES } from './dishes.js';
import { vegetables } from './sides.js';
import { place } from './plating.js';
import { tagged } from './tone.js';

const TAU = Math.PI * 2, C = (h) => new THREE.Color(h), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, soft = (t) => t * t * (3 - 2 * t);
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = soft(x - i), v = soft(y - j), w = soft(z - k), h = (a, b, c) => hash(i + a, j + b, k + c);
  return mix(mix(mix(h(0, 0, 0), h(1, 0, 0), u), mix(h(0, 1, 0), h(1, 1, 0), u), v), mix(mix(h(0, 0, 1), h(1, 0, 1), u), mix(h(0, 1, 1), h(1, 1, 1), u), v), w) * 2 - 1;
}
// Outline seen from above, back to front: [x, left edge, right edge, thickness]. x runs -1..1 over the length.
const SHAPE = {
  beef: { long: 0.94, at: [[-1, -0.02, 0.06, 0.8], [-0.8, -0.42, 0.4, 0.98], [-0.45, -0.56, 0.52, 1], [0, -0.55, 0.47, 1], [0.35, -0.47, 0.5, 0.97], [0.7, -0.34, 0.42, 0.92], [1, 0, 0.12, 0.72]], high: 0.31, rough: 0.05, box: 3 },
  pork: { long: 0.92, at: [[-1, 0, 0.1, 0.8], [-0.75, -0.4, 0.4, 1], [-0.3, -0.5, 0.52, 1], [0.2, -0.46, 0.53, 1], [0.65, -0.3, 0.46, 0.94], [1, 0.06, 0.18, 0.7]], high: 0.28, rough: 0.035, box: 3.4 },
  chicken: { long: 0.98, at: [[-1, -0.06, 0.04, 0.8], [-0.7, -0.44, 0.38, 1.04], [-0.3, -0.52, 0.46, 1.12], [0.2, -0.44, 0.42, 1], [0.65, -0.24, 0.3, 0.78], [1, 0, 0.08, 0.5]], high: 0.34, rough: 0.03, box: 2.4 },
  salmon: { long: 0.98, at: [[-1, -0.3, 0.3, 0.86], [-0.88, -0.42, 0.42, 1], [0, -0.43, 0.43, 1.02], [0.88, -0.41, 0.41, 0.94], [1, -0.28, 0.28, 0.78]], high: 0.36, rough: 0.025, box: 2.7 },
  tuna: { long: 0.92, at: [[-1, -0.3, 0.26, 0.92], [-0.86, -0.42, 0.4, 1], [0, -0.45, 0.44, 1], [0.86, -0.4, 0.42, 1], [1, -0.26, 0.28, 0.9]], high: 0.36, rough: 0.022, box: 4 },
};
/** Colours: raw outside, seared outside, the middle from raw to cooked through, and the fat along one side. */
const LOOK = {
  beef: { raw: '#a02a2c', out: '#54290f', deep: ['#9a1226', '#d14a52', '#e08a82', '#c0907a', '#87624a'], fat: 1, face: 'm_beef_face' },
  pork: { raw: '#dd908a', out: '#a0602a', deep: ['#df8084', '#e99a92', '#eeb5a0', '#ecc6a4', '#dcb58c'], fat: 0.9, face: 'm_pork_face' },
  chicken: { raw: '#efc3b0', out: '#a9764a', deep: ['#eeaa9a', '#f3c2ac', '#f8d6ba', '#fce5c4', '#fae0b6'], fat: 0, face: 'm_chicken_face' },
  salmon: { raw: '#ea7440', out: '#b96230', deep: ['#e2602f', '#ea7747', '#ef9068', '#f0a585', '#ecb096'], fat: 0 },
  tuna: { raw: '#a02636', out: '#6b3d28', deep: ['#a01e35', '#b8404c', '#c56f68', '#c39384', '#b3917d'], fat: 0 },
};
export const cutOf = (id) => { const k = id.split('_')[0]; return SHAPE[k] ? k : 'beef'; };

const span = (S, t) => { let i = 0; while (i < S.at.length - 2 && S.at[i + 1][0] < t) i++; const a = S.at[i], b = S.at[i + 1], u = soft(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)), near = Math.sqrt(1 - clamp(Math.abs(t), 0, 1) ** 9) ** 0.8; return [mix(a[1], b[1], u), mix(a[2], b[2], u), S.high * mix(a[3], b[3], u) * mix(0.35, 1, near)]; };
const N = 56, RINGS = 7;
/** The meat between two places along its length (-1..1). `fore`/`aft`: is that end a cut face? The very ends of a steak are round. */
export function meatGeo(kind, from = -1, to = 1) {
  const S = SHAPE[kind], pos = [], deep = [], fat = [], idx = [], steps = Math.max(3, Math.ceil((to - from) * S.long / 0.045));
  const edge = (t, i) => { // one point on the outline of the cut at t
    const [l, r, h] = span(S, t), a = (i / N) * TAU, c = Math.cos(a), s = Math.sin(a), e = 2 / S.box, z = (l + r) / 2 + (r - l) / 2 * Math.sign(c) * Math.abs(c) ** e, y = h / 2 * (1 + Math.sign(s) * Math.abs(s) ** e), x = t * S.long;
    const n = S.rough * (noise(x * 3.1 + 7, y * 3, z * 3.1) + 0.5 * noise(x * 8, y * 7 + 3, z * 8)), k = s > 0 ? 1 : 0.35;
    return [x, Math.max(0, y + n * s * k), z + n * c * 1.4, Math.max(0, c - 0.72) / 0.28, h, l, r];
  };
  const put = (p, d, f) => { pos.push(p[0], p[1], p[2]); deep.push(d); fat.push(f); return deep.length - 1; };
  for (let j = 0; j <= steps; j++) for (let i = 0; i <= N; i++) { const q = j / steps, t = from <= -1 && to >= 1 ? 0.5 - 0.5 * Math.cos(q * Math.PI) : from <= -1 ? 1 - Math.cos(q * Math.PI / 2) : to >= 1 ? Math.sin(q * Math.PI / 2) : q, T = mix(from, to, t), p = edge(T, i % N); put(p, -1, p[3]); }
  const W = N + 1; for (let j = 0; j < steps; j++) for (let i = 0; i < N; i++) { const a = j * W + i, b = a + W; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const [t, way] of [[from, -1], [to, 1]]) {
    const at = deep.length;
    for (let k = 0; k <= RINGS; k++) for (let i = 0; i <= N; i++) { const p = edge(t, i % N), hh = p[4] / 2, m = (p[5] + p[6]) / 2, hw = Math.max(0, (p[6] - p[5]) / 2 - hh), f = (k / RINGS) ** 1.25, z = m + clamp(p[2] - m, -hw, hw), q = [p[0] + way * 0.012 * noise(p[1] * 9, p[2] * 9, t * 9) * f, mix(p[1], hh, f), mix(p[2], z, f)]; put(q, Math.abs(t) === 1 ? -1 : f, p[3]); } // the very ends of a steak are seared, not cut
    for (let k = 0; k < RINGS; k++) for (let i = 0; i < N; i++) { const a = at + k * W + i, b = a + W; way < 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(deep, 1)); g.setAttribute('aFat', new THREE.Float32BufferAttribute(fat, 1)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= steps; j++) { const a = j * W, b = a + N, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; for (const i of [a, b]) n.setXYZ(i, x / l, y / l, z / l); }
  return g;
}

const pics = new Map();
const pic = (file, srgb, grey) => { if (!pics.has(file)) { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 512; x.fillStyle = grey; x.fillRect(0, 0, 512, 512); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; const p = new Image(); p.onload = () => { x.drawImage(p, 0, 0, 512, 512); t.needsUpdate = true; }; p.src = `./models/${file}.webp`; pics.set(file, t); } return pics.get(file); };

/** `sec` seconds on the grill set the middle; `brown` 0..1 the outside, `marks` 0..1 the bars of the grill. Change them through userData.heat. */
export function meatSkin(id, { sec = 4, brown = 1, marks = 0 } = {}) {
  const kind = cutOf(id), L = LOOK[kind], m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.28 });
  const u = { uSec: { value: clamp((sec - 2) / 8, 0, 1) }, uBrown: { value: brown }, uUnder: { value: brown }, uMarks: { value: marks }, uBurn: { value: 0 } };
  m.userData = { heat: u, whole: true };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uGrain: { value: pic('s_crust', false, '#767676') }, uFibre: { value: pic('s_flesh', false, '#808080') }, uRawPic: { value: pic(L.face ?? 's_flesh', !!L.face, L.face ? L.raw : '#808080') }, uRaw: { value: C(L.raw) }, uOut: { value: C(L.out) }, uDeep: { value: L.deep.map(C) }, uFatty: { value: L.fat }, uStripe: { value: kind === 'salmon' ? 1 : 0 }, uPic: { value: L.face ? 1 : 0 } });
    s.vertexShader = 'attribute float aDeep, aFat; varying float vDeep, vFat; varying vec3 vOn, vUp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvDeep = aDeep; vFat = aFat; vOn = position; vUp = normal;');
    s.fragmentShader = `uniform float uSec, uBrown, uUnder, uMarks, uBurn, uFatty, uStripe, uPic; uniform sampler2D uGrain, uFibre, uRawPic; uniform vec3 uRaw, uOut, uDeep[5]; varying float vDeep, vFat; varying vec3 vOn, vUp;
float sh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh(i), sh(i + vec2(1, 0)), f.x), mix(sh(i + vec2(0, 1)), sh(i + vec2(1, 1)), f.x), f.y); }
vec3 ramp(float q) { q = clamp(q, 0.0, 1.0) * 4.0; vec3 c = mix(uDeep[0], uDeep[1], clamp(q, 0.0, 1.0)); c = mix(c, uDeep[2], clamp(q - 1.0, 0.0, 1.0)); c = mix(c, uDeep[3], clamp(q - 2.0, 0.0, 1.0)); return mix(c, uDeep[4], clamp(q - 3.0, 0.0, 1.0)); }
// Ground pepper: a few dark, uneven grains, each in its own cell.
float grains(vec2 p, float some) { vec2 i = floor(p), f = fract(p) - 0.5; float r = sh(i + 3.7), a = sh(i + 9.1) * 6.28; vec2 q = f - (vec2(sh(i), sh(i + 5.0)) - 0.5) * 0.5; q = mat2(cos(a), sin(a), -sin(a), cos(a)) * q; return r < some ? 1.0 - smoothstep(0.7, 1.0, length(q * vec2(4.0, 6.0) / (0.5 + r / some * 0.6))) : 0.0; }
vec3 meatN(vec3 n, vec3 p, float h, float k) { vec3 dx = dFdx(p), dy = dFdy(p), a = cross(dy, n), b = cross(n, dx); float d = dot(dx, a); vec3 g = sign(d) * (dFdx(h) * a + dFdy(h) * b); return normalize(abs(d) * n - k * g); }
float mH, mGloss, mCoat, mCoatR;
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 w = pow(abs(normalize(vUp)), vec3(4.0)); w /= w.x + w.y + w.z;
  float big = sn(vOn.xz * 3.2 + vOn.y * 4.0), mid = sn(vOn.xz * 9.0 + vOn.y * 11.0);
  if (vDeep < -0.0001) {
    float g = texture2D(uGrain, vOn.xz * 0.62).r * w.y + texture2D(uGrain, vOn.zy * vec2(0.62, 0.9)).r * w.x + texture2D(uGrain, vOn.xy * vec2(0.62, 0.9) + 0.37).r * w.z;
    vec3 raw = mix(uRaw * (0.55 + 0.9 * texture2D(uFibre, vOn.xz * vec2(0.9, 0.5)).r), texture2D(uRawPic, vOn.xz * 0.34 + 0.5).rgb * 0.92, uPic);
    float st = abs(fract(vOn.x * 5.0 + abs(vOn.z) * 1.6 + (mid - 0.5) * 0.25) - 0.5); raw = mix(raw, vec3(0.93, 0.62, 0.45), uStripe * (1.0 - smoothstep(0.03, 0.1, st)) * 0.7);
    float brown = mix(uUnder, uBrown, smoothstep(0.08, 0.24, vOn.y)), got = clamp(brown * 1.7 - (1.0 - big * 0.55 - mid * 0.25 - g * 0.3) * 0.75, 0.0, 1.0), pale = clamp(brown * 6.0, 0.0, 1.0);
    vec3 crust = uOut * (0.42 + 1.25 * g) * mix(vec3(0.62, 0.55, 0.5), vec3(1.55, 1.4, 1.15), big * 0.55 + mid * 0.45);
    vec3 fatty = mix(vec3(0.93, 0.83, 0.74), vec3(0.4, 0.2, 0.07) * (0.5 + 0.95 * g), got);
    vec3 c = mix(mix(raw, uDeep[4] * (0.65 + 0.7 * g), pale * 0.85), crust, got);
    float fatMask = smoothstep(0.1, 0.75, vFat + (mid - 0.5) * 0.7) * uFatty;
    c = mix(c, fatty, fatMask * 0.85);
    float line = abs(fract((vOn.x * 0.86 + vOn.z * 0.5) * 3.6 + (big - 0.5) * 0.12) - 0.5), bar = (1.0 - smoothstep(0.1, 0.19, line + (g - 0.46) * 0.22 + (mid - 0.5) * 0.09)) * smoothstep(0.35, 0.75, vUp.y) * uMarks;
    c = mix(c, vec3(0.022, 0.012, 0.008) * (0.6 + g), bar * 0.88);
    float pep = max(grains(vOn.xz * 17.0, 0.2), grains(vOn.xz * 29.0 + 4.0, 0.16)) * smoothstep(0.3, 0.7, vUp.y) * smoothstep(0.15, 0.45, brown); c = mix(c, vec3(0.018, 0.013, 0.01), pep * 0.85);
    float charK = uBurn * smoothstep(0.1, 0.6, uBurn + big * 0.5);
    diffuseColor.rgb = mix(c, vec3(0.012, 0.01, 0.009) * (0.5 + g), charK);
    mH = g + pep * 0.5 - bar * 0.35;
    mGloss = mix(0.4, 0.52 + 0.26 * (1.0 - g) - fatMask * 0.22, got) + bar * 0.22;
    mGloss = mix(mGloss, 0.88, charK);
    mCoat = mix(0.38, 0.14 + 0.36 * fatMask + 0.12 * g, got) * (1.0 - bar * 0.75) * (1.0 - charK);
    mCoatR = mix(0.28, 0.42 - 0.18 * fatMask, got);
  } else {
    vec2 q = vOn.zy; float f = texture2D(uFibre, q * vec2(1.15, 0.62) + vOn.x * 1.7).r, f2 = texture2D(uFibre, q * vec2(2.3, 0.8) - vOn.x).r, h = f * 0.6 + f2 * 0.4, wob = sn(q * 9.0 + vOn.x * 7.0) - 0.5, d = clamp(vDeep + wob * 0.16 * smoothstep(0.0, 0.12, vDeep), 0.0, 1.0);
    float hot = mix(1.0, uSec, smoothstep(0.02, 0.42 + 0.4 * uSec, d)); vec3 c = ramp(hot + (h - 0.5) * 0.12) * (0.5 + 1.0 * h);
    float vein = 1.0 - smoothstep(0.012, 0.045, abs(sn(q * vec2(5.0, 7.0) + vOn.x * 3.0) - 0.5)); c = mix(c, mix(vec3(0.86, 0.62, 0.52), ramp(1.0) * 1.35, uSec), vein * 0.32 * uFatty * smoothstep(0.25, 0.6, d));
    float st = abs(fract(q.x * 5.5 + abs(q.y - 0.16) * 2.4) - 0.5); c = mix(c, vec3(0.95, 0.72, 0.58), uStripe * (1.0 - smoothstep(0.02, 0.09, st)) * 0.55);
    vec3 fat = mix(vec3(0.86, 0.66, 0.42), vec3(0.93, 0.8, 0.6), h); c = mix(c, fat, smoothstep(0.25, 0.7, vFat) * (1.0 - smoothstep(0.2, 0.45, d)) * uFatty);
    float rimK = smoothstep(0.03, 0.13 + 0.05 * wob, d);
    vec3 rim = uOut * (0.6 + 0.9 * h); c = mix(rim, c, rimK);
    float pep = grains(q * 24.0 + vOn.x * 5.0, 0.06); c = mix(c, vec3(0.03, 0.02, 0.015), pep * 0.8);
    float charK = uBurn * (1.0 - d * 0.6);
    diffuseColor.rgb = mix(c, c * 0.35, charK); mH = h;
    mGloss = mix(0.62, mix(0.18, 0.44, uSec) + (0.5 - h) * 0.22, rimK);
    mCoat = mix(0.12, mix(0.76, 0.26, uSec), rimK) * (1.0 - charK);
    mCoatR = mix(0.42, mix(0.15, 0.32, uSec), rimK);
  } }`).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mGloss, 0.14, 0.92);').replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = clamp(max(mCoat, (clearcoat - 0.6) * 2.1), 0.0, 1.0);\nmaterial.clearcoatRoughness = clamp(clearcoat > 0.9 ? min(mCoatR, 0.24) : mCoatR, 0.08, 0.85);\n#endif').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = meatN(normal, -vViewPosition, mH, vDeep < 0.0 ? 0.03 : 0.016);');
  };
  m.customProgramCacheKey = () => 'steak2'; return m;
}

// Beef is a real rib steak, scanned: raw, its colour is the scan's and nothing else. Heat only darkens it, and keeps every fibre and fat seam.
export const scan = (file, srgb) => { if (!pics.has(file)) pics.set(file, new THREE.TextureLoader().load(`./models/${file}.webp`, (t) => { t.needsUpdate = true; })); const t = pics.get(file); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
export const loadBeef = () => { scan('s_ribeye', true); scan('s_ribeye_n'); scan('s_tray', true); scan('s_tray_n'); scan('s_slices', true); return loadShapes(['ribeye', 'tray', 'tongs']).then((r) => { sliceAhead(); return r; }); };
/** Cuts the plate's slices beforehand, one at a time with a breath between, so serving never has to wait for them. */
let ahead = false;
function sliceAhead(i = 0) { const rib = partsOf('ribeye')?.steak; if (!rib || (!i && ahead)) return; ahead = true; ribCut(rib, THIN_CUTS, 4, 0, true, i); if (i < THIN_CUTS.length) setTimeout(sliceAhead, 80, i + 1); }
/** The wooden board a steak is seasoned, rested and served on: "Cutting Board Asset (ver.2)" by Kless (see credits.js). Its top lies at TRAY. */
export const TRAY = 0.2;
export function makeTray(...a) { return tagged(makeTrayOf(...a), 'tool:tray'); }
function makeTrayOf() {
  const g = new THREE.Group(), fill = () => {
    const o = partsOf('tray')?.tray; if (!o) return false; for (const c of [...g.children]) { c.geometry.dispose(); c.removeFromParent(); }
    const m = new THREE.Mesh(o, kept('trayskin', () => new THREE.MeshStandardMaterial({ map: scan('s_tray', true), normalMap: scan('s_tray_n'), normalScale: new THREE.Vector2(1.25, 1.25), color: '#96604a', roughness: 0.56 }))); m.scale.setScalar(0.88); m.castShadow = m.receiveShadow = true; g.add(m); return true;
  };
  if (!fill()) { const m = new THREE.Mesh(new THREE.BoxGeometry(3.5, TRAY, 2.3).translate(0, TRAY / 2, 0), new THREE.MeshStandardMaterial({ color: '#7a4327', roughness: 0.6 })); m.castShadow = m.receiveShadow = true; g.add(m); loadShapes(['tray']).then(fill); }
  return g;
}
/** A cooked steak on the board, sliced at `cuts` (0..1 along it): the crust outside, the doneness inside. */
export function cookedCut(cuts, sec, burn = 0, torn = false) {
  const rib = partsOf('ribeye')?.steak; if (rib) return ribCut(rib, cuts, sec, burn, torn);
  const g = new THREE.Group(), k = 1.34, L = SHAPE.beef.long * 2 * k, edges = [0, ...cuts, 1], m = meatSkin('beef', { sec });
  for (let i = 0; i < edges.length - 1; i++) {
    const a = edges[i] * 2 - 1, b = edges[i + 1] * 2 - 1, geo = meatGeo('beef', a, b).clone().scale(k, k, k); geo.computeBoundingBox();
    const o = new THREE.Mesh(geo, m), p = new THREE.Group(); o.castShadow = o.receiveShadow = true; o.position.set(-((a + b) / 4) * L, -geo.boundingBox.min.y, 0); p.add(o); g.add(p);
  }
  return { g, L, edges, skin: m };
}
export function ribSkin({ brown = 0 } = {}) {
  const m = new THREE.MeshPhysicalMaterial({ map: scan('s_ribeye', true), normalMap: scan('s_ribeye_n'), normalScale: new THREE.Vector2(1.15, 1.15), roughness: 0.5, clearcoat: 0.42, clearcoatRoughness: 0.3 });
  const u = { uSec: { value: 0 }, uBrown: { value: brown }, uUnder: { value: brown }, uMarks: { value: 0 }, uBurn: { value: 0 } }; m.userData = { heat: u, whole: true };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uGrain: { value: pic('s_crust', false, '#767676') } });
    s.vertexShader = 'varying vec3 vOn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position;');
    s.fragmentShader = `uniform float uBrown, uUnder, uBurn; uniform sampler2D uGrain; varying vec3 vOn; float mGloss, mCoat, mCoatR;
float sh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(sh(i), sh(i + vec2(1, 0)), f.x), mix(sh(i + vec2(0, 1)), sh(i + vec2(1, 1)), f.x), f.y); }
` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 raw = diffuseColor.rgb; float l = dot(raw, vec3(0.3, 0.59, 0.11)), fat = smoothstep(0.32, 0.62, raw.g / max(raw.r, 0.02)) * smoothstep(0.08, 0.28, l), big = sn(vOn.xz * 3.2 + vOn.y * 4.0), mid = sn(vOn.xz * 9.0 + vOn.y * 11.0);
  float g = texture2D(uGrain, vOn.xz * 0.62 + vOn.y * 0.3).r, brown = mix(uUnder, uBrown, smoothstep(0.12, 0.44, vOn.y)), got = clamp(brown * 2.2 - (1.0 - big * 0.5 - mid * 0.25 - g * 0.3) * 0.75, 0.0, 1.0), pale = clamp(brown * 6.0, 0.0, 1.0);
  float d = clamp(l / mix(0.13, 0.42, fat), 0.35, 1.9);
  vec3 grey = mix(vec3(0.27, 0.15, 0.1), vec3(0.5, 0.37, 0.25), fat) * mix(1.0, d, 0.7), crust = mix(vec3(0.125, 0.048, 0.019), vec3(0.3, 0.135, 0.048), fat * 0.85) * mix(1.0, d, 0.55) * (0.35 + 1.0 * g) * mix(0.55, 1.4, big * 0.5 + mid * 0.5);
  vec3 c = mix(mix(raw, grey, pale * 0.85), crust, got);
  float charK = uBurn * smoothstep(0.1, 0.6, uBurn + big * 0.5);
  // Crisp Maillard crust ridges vs glistening melted-butter & rendered-fat oil film
  float pocket = clamp(fat * 0.65 + (1.0 - g) * 0.35, 0.0, 1.0);
  float glaze = smoothstep(0.26, 0.78, sn(vOn.xz * 7.5 + vOn.y * 5.0) * 0.55 + sn(vOn.xz * 19.0 - vOn.y * 12.0) * 0.45);
  float oil = clamp(pocket * 0.7 + glaze * 0.55, 0.0, 1.0) * smoothstep(0.15, 0.6, got) * (1.0 - charK);
  diffuseColor.rgb = mix(c * mix(vec3(1.0), vec3(0.92, 0.84, 0.74), oil * 0.36), vec3(0.012, 0.01, 0.009) * (0.5 + g), charK);
  mGloss = mix(0.38, mix(0.56, 0.14, oil), got);
  mGloss = mix(mGloss, 0.88, charK);
  mCoat = mix(0.42, mix(0.22, 0.94, oil), got) * (1.0 - charK);
  mCoatR = mix(0.24, mix(0.34, 0.06, oil), got);
  #ifdef USE_CLEARCOAT
  float jBoost = max(0.0, (clearcoat - 0.6) * 2.4) * mix(0.42, 1.0, oil) * (1.0 - charK);
  mCoat = max(mCoat, jBoost);
  if (clearcoat > 0.9) mCoatR = mix(0.24, min(mCoatR, 0.055), oil);
  #endif
  }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mGloss, 0.12, 0.92);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = clamp(mCoat, 0.0, 1.0);\nmaterial.clearcoatRoughness = clamp(mCoatR, 0.04, 0.85);\n#endif');
  };
  m.customProgramCacheKey = () => 'rib4'; return m;
}
/** What lies in the pan: the scan for beef once it is here, else the shaped meat. */
export const wholeCut = (id) => { const rib = cutOf(id) === 'beef' && partsOf('ribeye')?.steak; return rib ? [rib, ribSkin(), 0.96] : [meatGeo(cutOf(id)), meatSkin(id, { brown: 0 }), 1.08]; };

const store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const part = (kind, a, b, m) => { const o = new THREE.Mesh(kept(`${kind}${a}:${b}`, () => meatGeo(kind, a, b)), m); o.castShadow = o.receiveShadow = true; return o; };
/** The whole piece, lying flat round its own middle. */
export const wholeSteak = (id, o) => part(cutOf(id), -1, 1, meatSkin(id, o));

// Slices of a real grilled steak, cut out of the scan "Florence Steak" by Alejandro Soriano (see credits.js): the cut face is its picture as it is, 1024 wide here; the sides are crust.
const CUTS = [
  [[480, 85], [530, 38], [575, 60], [640, 130], [715, 205], [780, 330], [778, 400], [750, 470], [700, 522], [650, 515], [600, 400], [540, 300], [490, 215], [465, 160]],
  [[790, 30], [815, 10], [888, 28], [905, 110], [900, 320], [920, 390], [890, 440], [830, 495], [785, 505], [772, 470], [785, 380], [760, 280], [735, 190], [750, 100]],
  [[62, 418], [180, 437], [370, 462], [460, 520], [493, 590], [500, 660], [545, 750], [470, 722], [330, 685], [200, 655], [110, 625], [50, 545]],
  [[278, 200], [335, 163], [400, 185], [465, 205], [510, 270], [560, 360], [600, 440], [625, 510], [560, 530], [495, 562], [430, 500], [375, 430], [350, 380], [285, 320]],
];
const slab = (i) => kept('slab' + i, () => {
  const N = 72, U = 0.00235, H = 0.27, line = new THREE.CatmullRomCurve3(CUTS[i].map(([x, y]) => new THREE.Vector3(x, 0, y)), true, 'centripetal').getSpacedPoints(N).slice(0, N), mid = line.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(N);
  let xx = 0, zz = 0, xz = 0; for (const p of line) { const x = p.x - mid.x, z = p.z - mid.z; xx += x * x; zz += z * z; xz += x * z; } const t = 0.5 * Math.atan2(2 * xz, xx - zz), co = Math.cos(t), si = Math.sin(t);
  const pos = [], uv = [], side = [], deep = [], idx = [], ring = (k, y, s) => { for (const p of line) { const x = p.x - mid.x, z = p.z - mid.z, n = (noise(p.x * 0.03, y * 9, p.z * 0.03) - 0.5) * 0.05; pos.push((x * co + z * si) * U * (k + (s ? n : 0)), y + (s || k > 0.97 ? 0 : (noise(p.x * k * 0.02 + 3, i, p.z * k * 0.02) - 0.5) * 0.03), (z * co - x * si) * U * (k + (s ? n : 0))); uv.push((mid.x + x * Math.min(k, 0.985)) / 1024, (mid.z + z * Math.min(k, 0.985)) / 1024); side.push(s); deep.push(1 - Math.min(1, k)); } };
  for (const k of [0.02, 0.35, 0.6, 0.78, 0.9, 0.96]) ring(k, H, 0); ring(0.99, H - 0.012, 0); ring(1.012, H - 0.04, 0.6); ring(1.03, H * 0.62, 1); ring(1.02, H * 0.3, 1); ring(0.98, 0.02, 1); ring(0.93, 0, 1);
  for (let r = 0; r < pos.length / 3 / N - 1; r++) for (let j = 0; j < N; j++) { const a = r * N + j, b = r * N + (j + 1) % N; idx.push(a, b, a + N, b, b + N, a + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aSide', new THREE.Float32BufferAttribute(side, 1)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(deep, 1)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]]; g.setIndex(idx); g.computeVertexNormals(); } return g;
});
/** One slice of the picture as a map for a face of any outline: `at(angle, k)` is the place k of the way (0..1) from its middle to its edge. */
const face = (i) => kept('face' + i, () => {
  const line = new THREE.CatmullRomCurve3(CUTS[i].map(([x, y]) => new THREE.Vector3(x, 0, y)), true, 'centripetal').getSpacedPoints(200), mid = line.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(line.length);
  let xx = 0, zz = 0, xz = 0; for (const p of line) { const x = p.x - mid.x, z = p.z - mid.z; xx += x * x; zz += z * z; xz += x * z; } const t = 0.5 * Math.atan2(2 * xz, xx - zz), co = Math.cos(t), si = Math.sin(t);
  const own = line.map((p) => { const x = p.x - mid.x, z = p.z - mid.z; return [x * co + z * si, z * co - x * si]; }), W = Math.max(...own.map((p) => Math.abs(p[0]))), H = Math.max(...own.map((p) => Math.abs(p[1])));
  const far = new Float32Array(72); for (const [a, b] of own) { const q = Math.floor(((Math.atan2(b / H, a / W) / TAU + 1) % 1) * 72); far[q] = Math.max(far[q], Math.hypot(a / W, b / H)); }
  for (let q = 0; q < 72; q++) if (!far[q]) far[q] = far[(q + 71) % 72] || 0.6;
  return (ang, k) => { const r = far[Math.floor(((ang / TAU + 1) % 1) * 72) % 72] * k, a = Math.cos(ang) * r * W, b = Math.sin(ang) * r * H; return [(mid.x + a * co - b * si) / 1024, (mid.z + a * si + b * co) / 1024]; };
});
/** Normals shared by the corners with the same number in `ids`. */
function smooth(geo, ids) {
  geo.computeVertexNormals(); const M = geo.attributes.normal.array, sum = new Float32Array((ids.reduce((a, b) => Math.max(a, b), 0) + 1) * 3);
  ids.forEach((q, i) => { for (let c = 0; c < 3; c++) sum[q * 3 + c] += M[i * 3 + c]; });
  ids.forEach((q, i) => { const x = sum[q * 3], y = sum[q * 3 + 1], z = sum[q * 3 + 2], l = Math.hypot(x, y, z) || 1; M[i * 3] = x / l; M[i * 3 + 1] = y / l; M[i * 3 + 2] = z / l; });
}
/** Real meat gives under the knife: slice `i` draws in unevenly round its outline and its cut edges pull back, so no two rims match. Works on a point of the slab (x from `a` to `b`); only ever inwards, so slices still lie against each other. */
function tear(i, a, b, cy, cz) {
  const w = b - a, s = i * 7.31;
  return (v, f) => {
    const y = v.y - cy, z = v.z - cz, r = Math.hypot(y, z) || 1, cu = y / r, cv = z / r, t = clamp((v.x - a) / w, 0, 1), f3 = f * f * f;
    const wave = 0.5 + 0.5 * noise(cu * 1.7 + s, cv * 1.7, 3.1), nick = noise(cu * 5 + s, cv * 5, t * 1.4), fine = noise(cu * 13, cv * 13 + s, t * 2.5), d = f3 * (0.05 * wave + 0.05 * Math.max(0, nick) + 0.014 * (0.5 + 0.5 * fine));
    v.y -= cu * Math.min(d, r * 0.3); v.z -= cv * Math.min(d, r * 0.3);
    const pull = (end) => 0.05 * (0.5 + 0.5 * noise(y * 9 + s, z * 9, end * 5)) + f3 * f3 * (0.1 + 0.26 * (0.5 + 0.5 * noise(cu * 4 + s, cv * 4, 9 + end * 5)) + 0.1 * Math.max(0, noise(cu * 11 + s, cv * 11, 2 + end * 5)));
    v.x += w * (pull(0) * (1 - t) - pull(1) * t); return v;
  };
}
/** The scanned steak itself, cut at `cuts`: its own crust outside, the picture of a real cut inside. */
function ribCut(rib, cuts, sec, burn, torn, only = -1) {
  const g = new THREE.Group(), k = 1.3, N = torn ? 144 : 72, edges = [0, ...cuts, 1], whole = kept('ribflat', () => (rib.index ? rib.toNonIndexed() : rib)), out = ribSkin({ brown: 1 }), m = sliceSkin(sec);
  out.userData.heat.uBurn.value = m.userData.heat.uBurn.value = burn;
  for (let i = 0; i < edges.length - 1; i++) {
    if (only >= 0 && i !== only) continue;
    const a = edges[i] * 2 - 1, b = edges[i + 1] * 2 - 1, p = new THREE.Group(), make = () => {
    const seg = [[], []], [crust] = between([whole], i ? a : -9, i < edges.length - 2 ? b : 9, false, seg), pos = [], uv = [], nor = [], side = [], deep = [], ids = [], bb = new THREE.Box3().setFromBufferAttribute(crust.attributes.position), give = torn && tear(i, Math.max(a, bb.min.x), Math.min(b, bb.max.x), (bb.min.y + bb.max.y) / 2, (bb.min.z + bb.max.z) / 2), v = new THREE.Vector3();
    if (give) { const P = crust.attributes.position, met = new Map(); for (let q = 0; q < P.count; q++) { v.fromBufferAttribute(P, q); const key = `${v.x},${v.y},${v.z}`; let w = met.get(key); if (!w) met.set(key, w = give(v, 1).clone()); P.setXYZ(q, w.x, w.y, w.z); } } // corners shared by triangles are worked out once
    seg.forEach((s, end) => {
      if (s.length < 6) return; const x = end ? b : a, ys = s.map((q) => q[1]), zs = s.map((q) => q[2]), cy = (Math.min(...ys) + Math.max(...ys)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, hy = Math.max(...ys) - cy || 1, hz = Math.max(...zs) - cz || 1, far = new Float32Array(N), at = face((i + end) % 2 ? 2 : 3);
      for (let j = 0; j + 1 < s.length; j += 2) for (const t of [0, 0.25, 0.5, 0.75, 1]) { const y = (mix(s[j][1], s[j + 1][1], t) - cy) / hy, z = (mix(s[j][2], s[j + 1][2], t) - cz) / hz, q = Math.round(((Math.atan2(y, z) / TAU + 1) % 1) * N) % N; far[q] = Math.max(far[q], Math.hypot(y, z)); }
      for (let q = 0; q < N; q++) if (!far[q]) { let l = 1, r = 1; while (l < N && !far[(q + N - l) % N]) l++; while (r < N && !far[(q + r) % N]) r++; far[q] = mix(far[(q + N - l) % N], far[(q + r) % N], l / (l + r)) || 0.9; }
      const rings = torn ? [0, 0.2, 0.38, 0.54, 0.68, 0.78, 0.86, 0.92, 0.96, 1] : [0, 0.35, 0.65, 0.85, 0.96, 1], last = rings.length - 1, dots = [], dot = (r, q) => { const f = rings[r], n = (q % N) / N * TAU, R = far[q % N] * f; v.set(x, cy + Math.sin(n) * R * hy, cz + Math.cos(n) * R * hz); if (give) give(v, f); const [s1, t1] = at(n, f * 0.985); return [v.x, v.y, v.z, s1, t1, r === last ? 0.7 : give ? 0.7 * soft(clamp((f - 1) / (0.05 + 0.13 * (0.5 + 0.5 * noise(Math.cos(n) * 3 + i * 3.7, Math.sin(n) * 3, end * 4))) + 1, 0, 1)) : 0]; },
        put = (r, q) => { const id = r * N + q % N, d = dots[id] ??= dot(r, q); pos.push(d[0], d[1], d[2]); ids.push((end * rings.length + r) * N + (r ? q % N : 0)); uv.push(d[3], d[4]); nor.push(end ? 1 : -1, 0, 0); side.push(d[5]); deep.push(1 - rings[r]); };
      for (let r = 0; r < last; r++) for (let q = 0; q < N; q++) { const quad = [[r, q], [r + 1, q], [r + 1, q + 1], [r, q], [r + 1, q + 1], [r, q + 1]]; for (const [rr, qq] of end ? quad.slice().reverse() : quad) put(rr, qq); }
    });
    const done = [crust]; if (pos.length) { const c = new THREE.BufferGeometry(); for (const [n, v, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aSide', side, 1], ['aDeep', deep, 1]]) c.setAttribute(n, new THREE.Float32BufferAttribute(v, s)); if (give) smooth(c, ids); done.push(c); }
    return done.map((geo) => geo.translate(-(a + b) / 2, 0, 0).scale(k, k, k)); };
    // The slices on the plate never change shape, only colour: cut once, kept for the next plate.
    (torn ? kept(`torn${i}:${a}:${b}`, make) : make()).forEach((geo, q) => { const o = new THREE.Mesh(geo, q ? m : out); o.castShadow = o.receiveShadow = true; p.add(o); });
    g.add(p);
  }
  const at = face(3), o = at(0, 0), way = (a) => { const p = at(a, 0.62), q = at(a + Math.PI, 0.62); return [(p[0] - q[0]) / 2, (p[1] - q[1]) / 2]; }, X = way(0), Y = way(Math.PI / 2); // a cut across the slices shows the same meat, side on
  return { g, L: 2 * k, edges, skin: m, look: (v) => { const z = clamp(v[2] / 0.8, -0.9, 0.9), y = clamp(v[1] / (0.3 * k) - 1, -0.9, 0.9); return [o[0] + z * X[0] + y * Y[0], o[1] + z * X[1] + y * Y[1]]; } };
}
/** The cut faces: the picture's own colours are medium rare; longer in the pan the pink closes in from the edge, then goes. */
export function sliceSkin(sec) {
  const m = new THREE.MeshPhysicalMaterial({ map: scan('s_slices', true), bumpMap: scan('s_slices', true), bumpScale: 2.2, roughness: 0.38, clearcoat: 0.65, clearcoatRoughness: 0.18 }), u = { uSec: { value: clamp((sec - 4) / 6, 0, 1) }, uRare: { value: clamp((4 - sec) / 2, 0, 1) }, uBurn: { value: 0 } }; m.userData = { heat: u, whole: true };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { uGrain: { value: pic('s_crust', false, '#767676') } });
    s.vertexShader = 'attribute float aSide, aDeep; varying float vSide, vDeep; varying vec3 vOn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = position; vSide = aSide; vDeep = aDeep;');
    s.fragmentShader = `uniform float uSec, uRare, uBurn; uniform sampler2D uGrain; varying float vSide, vDeep; varying vec3 vOn; float mRough, mCoat, mCoatR;
` + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
{ vec3 c = diffuseColor.rgb * 0.86; float l = dot(c, vec3(0.3, 0.59, 0.11)), pink = smoothstep(0.4, 0.64, (c.r - c.g) / max(c.r, 0.02)) * smoothstep(0.03, 0.09, c.r);
  float g = texture2D(uGrain, vec2(vOn.x + vOn.z, vOn.y * 1.6) * 0.8).r, g2 = texture2D(uGrain, vec2(vOn.z - vOn.x, vOn.y) * 1.9).r, g3 = texture2D(uGrain, vec2(vOn.z * 3.1 + vOn.x * 1.4, vOn.y * 3.4)).r;
  float done = clamp(uSec * 2.35 - vDeep * 1.65 * (1.0 - smoothstep(0.45, 1.0, uSec)), 0.0, 1.0);
  vec3 cooked = mix(vec3(0.39, 0.195, 0.135), vec3(0.265, 0.15, 0.105), uSec) * clamp(l / 0.135, 0.38, 1.65);
  c = mix(c, mix(mix(c, cooked, 0.32 * smoothstep(0.0, 0.3, uSec)), cooked, done), pink); c = mix(c, c * vec3(1.06, 0.72, 0.72), pink * uRare);
  c *= 1.0 + (g2 - 0.5) * 0.16;
  float edge = smoothstep(0.15, 0.75, vSide + (g2 - 0.5) * 0.5);
  vec3 crust = mix(vec3(0.04, 0.015, 0.007), vec3(0.22, 0.092, 0.032), smoothstep(0.25, 0.75, g * 0.6 + g2 * 0.4)); c = mix(c, crust, edge);
  float charK = uBurn * mix(0.35, 1.0, vSide);
  // Glistening beef-jus & herb-butter oil glaze + micro-droplets across fibres and seared rim
  float oil = smoothstep(0.22, 0.78, g * 0.55 + g2 * 0.45) * (1.0 - edge * 0.52) * (1.0 - charK);
  float bead = smoothstep(0.68, 0.92, g3) * (1.0 - edge * 0.38) * (1.0 - charK);
  c *= mix(vec3(1.0), vec3(0.92, 0.85, 0.79), (oil * 0.28 + bead * 0.24) * (1.0 - edge * 0.5));
  diffuseColor.rgb = mix(c, vec3(0.012, 0.01, 0.009) * (0.5 + g), charK);
  float juicy = (1.0 - edge) * (1.0 - 0.36 * uSec) * (0.72 + 0.28 * pink);
  mRough = mix(mix(0.16, 0.34, uSec) - oil * 0.08 - bead * 0.06, 0.52 + 0.24 * (1.0 - g) - oil * 0.18, edge);
  mRough = mix(mRough, 0.88, charK);
  mCoat = clamp(mix(0.14 + 0.24 * oil, 0.78 * juicy + 0.22 + 0.25 * oil, 1.0 - edge) + 0.25 * bead, 0.0, 1.0) * (1.0 - charK);
  mCoatR = mix(0.11 + 0.09 * uSec - 0.05 * oil - 0.04 * bead, 0.36 - 0.14 * oil, edge);
  #ifdef USE_CLEARCOAT
  float jBoost = max(0.0, (clearcoat - 0.6) * 2.4) * mix(0.38, 1.0, 1.0 - edge) * (1.0 - charK);
  mCoat = clamp(max(mCoat, jBoost) + 0.15 * bead * (1.0 - charK), 0.0, 1.0);
  if (clearcoat > 0.9) mCoatR = mix(0.26 - 0.1 * oil, min(mCoatR, 0.075 - 0.025 * bead), 1.0 - edge);
  #endif
  }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(mRough, 0.1, 0.92);')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat = clamp(mCoat, 0.0, 1.0);\nmaterial.clearcoatRoughness = clamp(mCoatR, 0.04, 0.85);\n#endif');
  };
  m.customProgramCacheKey = () => 'slice4'; return m;
}
/** Soft feathered organic steak-jus and herb-butter sheen texture that pools subtly under carved slices. */
const jusTex = () => kept('justex', () => {
  const c = document.createElement('canvas'), x = c.getContext('2d'), S = 256, H = S / 2; c.width = c.height = S;
  const blob = (cx, cy, rx, ry, a) => { x.save(); x.translate(cx, cy); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0.1, 0, 0, 1); g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(0.55, `rgba(255,255,255,${a * 0.65})`); g.addColorStop(0.85, `rgba(255,255,255,${a * 0.18})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore(); };
  blob(H, H, 102, 74, 0.62); blob(H - 46, H + 10, 56, 44, 0.45); blob(H + 44, H - 8, 52, 40, 0.42); blob(H + 6, H + 22, 68, 36, 0.35);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
});
/** The black slate a steak is served on. Its top lies at SLATE. */
export const SLATE = 0.1;
/** Dark veined stone laid flat over the scanned slate; the scan keeps its shape, its edge and its own relief under the polish. */
const stoneGeo = (e) => kept('stonegeo', () => { const g = e.clone(), P = g.attributes.position, uv = new Float32Array(P.count * 2); g.setAttribute('uv1', g.attributes.uv); g.deleteAttribute('tangent'); for (let i = 0; i < P.count; i++) { uv[i * 2] = P.getX(i) * 1.5 + P.getY(i) * 2; uv[i * 2 + 1] = P.getZ(i) * 1.5 + P.getY(i) * 2; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; });
export function stone(own) {
  const [map, normalMap, roughnessMap] = [['rock', true], ['rock_n'], ['rock_r']].map((a) => { const t = scan(...a); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }); if (!own) return null;
  return kept('stone', () => { const under = own.normalMap?.clone() ?? null; if (under) under.channel = 1; return new THREE.MeshPhysicalMaterial({ map, color: '#7f868f', normalMap, normalScale: new THREE.Vector2(0.7, 0.7), roughnessMap, roughness: 0.8, clearcoat: 0.45, clearcoatRoughness: 0.36, clearcoatNormalMap: under, envMapIntensity: 1.2 }); });
}
export function makeSlate(...a) { return tagged(makeSlateOf(...a), 'tool:slate'); }
function makeSlateOf() {
  const g = new THREE.Group(), p = pieceOf('slate');
  if (!p) return g; // it is drawn again when the scan is here
  const o = new THREE.Mesh(stoneGeo(p[0]), stone(p[1])), k = 4.55, b = p[0].boundingBox ?? (p[0].computeBoundingBox(), p[0].boundingBox); o.scale.setScalar(k); o.rotation.y = Math.PI / 2; o.position.y = SLATE - b.max.y * k; o.castShadow = o.receiveShadow = true; g.add(o); return g;
}
/** Thick velvety steak-sauce surface texture + viscous bump map tailored to each sauce style (black pepper, red wine, garlic cream, BBQ). */
const pepperSauceMaps = (style = 'black_pepper') => kept('saucemaps_' + style, () => {
  const cfg = STEAK_SAUCES[style] ?? STEAK_SAUCES.black_pepper;
  const S = 512, H = S / 2, col = document.createElement('canvas'), bmp = document.createElement('canvas');
  col.width = col.height = bmp.width = bmp.height = S;
  const cx = col.getContext('2d'), bx = bmp.getContext('2d');
  const g = cx.createRadialGradient(H * 0.92, H * 0.9, 12, H, H, H);
  g.addColorStop(0, cfg.cup[0]); g.addColorStop(0.45, cfg.cup[1]); g.addColorStop(0.8, cfg.cup[2]); g.addColorStop(1, cfg.cup[3]);
  cx.fillStyle = g; cx.fillRect(0, 0, S, S);
  bx.fillStyle = '#808080'; bx.fillRect(0, 0, S, S);
  for (let i = 0; i < 22; i++) {
    const a = hash(i, 1.3, 4.7) * TAU, r = (0.12 + hash(i, 2.9, 1.1) * 0.68) * H, span = 0.6 + hash(i, 5.1, 3.2) * 1.4;
    cx.strokeStyle = i % 3 ? cfg.swirl[0] : cfg.swirl[1]; cx.lineWidth = 10 + hash(i, 7.3, 2.4) * 20; cx.lineCap = 'round';
    cx.beginPath(); cx.arc(H + (hash(i, 8.2, 0.5) - 0.5) * 32, H + (hash(i, 0.9, 6.4) - 0.5) * 32, r, a, a + span); cx.stroke();
    bx.strokeStyle = i % 2 ? 'rgba(215,215,215,0.16)' : 'rgba(55,55,55,0.16)'; bx.lineWidth = 14 + hash(i, 4.4, 9.1) * 22; bx.lineCap = 'round';
    bx.beginPath(); bx.arc(H, H, r, a, a + span); bx.stroke();
  }
  const specks = cfg.corns ? 240 : cfg.herbs ? 170 : 150;
  for (let i = 0; i < specks; i++) {
    const ang = hash(i, 3.1, 7.7) * TAU, rad = Math.sqrt(hash(i, 9.2, 2.3)) * H * 0.92;
    const px = H + Math.cos(ang) * rad, py = H + Math.sin(ang) * rad, deep = hash(i, 4.8, 6.1) > 0.45;
    const sz = (deep ? 2.0 : 1.4) + hash(i, 6.5, 1.9) * (cfg.herbs ? 4.4 : 3.8), rot = hash(i, 2.2, 8.8) * TAU;
    cx.save(); cx.translate(px, py); cx.rotate(rot);
    if (cfg.herbs) cx.fillStyle = deep ? 'rgba(42,60,24,0.38)' : (hash(i, 1.7, 5.3) > 0.35 ? cfg.herbs : 'rgba(132,102,52,0.55)');
    else if (cfg.spice) cx.fillStyle = deep ? 'rgba(36,10,4,0.4)' : (hash(i, 1.7, 5.3) > 0.65 ? 'rgba(154,54,24,0.75)' : 'rgba(32,12,6,0.78)');
    else cx.fillStyle = deep ? 'rgba(26,14,7,0.42)' : (hash(i, 1.7, 5.3) > 0.72 ? 'rgba(104,76,48,0.82)' : 'rgba(20,13,9,0.88)');
    cx.beginPath(); cx.ellipse(0, 0, sz, sz * (cfg.herbs ? 0.35 + hash(i, 8.4, 3.7) * 0.3 : 0.45 + hash(i, 8.4, 3.7) * 0.45), 0, 0, TAU); cx.fill(); cx.restore();
    if (!deep) { bx.fillStyle = 'rgba(240,240,240,0.4)'; bx.beginPath(); bx.arc(px, py, sz * 1.1, 0, TAU); bx.fill(); }
  }
  const map = new THREE.CanvasTexture(col), bump = new THREE.CanvasTexture(bmp);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = bump.anisotropy = 8;
  return [map, bump];
});
/** Thick undulating gravy surface with a gentle meniscus clinging up the inside of the ramekin. */
const saucePoolGeo = () => kept('saucepool', () => {
  const R = 0.408, rings = 12, segs = 48, pos = [0, 0.006, 0], uv = [0.5, 0.5], idx = [];
  for (let r = 1; r <= rings; r++) {
    const rho = r / rings, rad = rho * R, men = 0.022 * rho ** 4;
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * TAU, x = Math.cos(a) * rad, z = Math.sin(a) * rad;
      const swell = (1 - rho * rho) * (0.007 + 0.005 * Math.sin(a * 2 + rho * 5.2) + 0.004 * noise(x * 7.5 + 2, 0.5, z * 7.5 + 4));
      pos.push(x, men + swell, z); uv.push(0.5 + x / (R * 2), 0.5 + z / (R * 2));
    }
  }
  for (let s = 0; s < segs; s++) idx.push(0, 1 + (s + 1) % segs, 1 + s);
  for (let r = 0; r < rings - 1; r++) for (let s = 0; s < segs; s++) {
    const a = 1 + r * segs + s, b = 1 + r * segs + (s + 1) % segs, c = a + segs, d = b + segs;
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
});
/** Smaller, irregularly-shaped crushed and whole black peppercorns scattered unevenly, partially submerged in the thick gravy. */
const pepperCornsGeo = () => kept('peppercorns', () => {
  const base = new THREE.IcosahedronGeometry(1, 1), bp = base.attributes.position, bi = base.index, pos = [], col = [], idx = [];
  const dark = C('#1b120d'), husk = C('#302016'), core = C('#624730'), c = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  // Hand-tuned uneven organic clusters (some close pairs, some solo, varied sizes 0.013..0.026 — never a uniform grid)
  const spots = [
    [-0.17, -0.09, 0.023, 0.42], [-0.12, -0.14, 0.015, 0.35], [-0.24, 0.07, 0.018, 0.38],
    [-0.04, -0.22, 0.021, 0.4], [0.06, -0.16, 0.014, 0.32], [0.16, -0.18, 0.024, 0.44],
    [-0.06, 0.02, 0.025, 0.45], [0.01, 0.07, 0.016, 0.36], [0.09, -0.02, 0.019, 0.38],
    [0.23, -0.03, 0.017, 0.36], [0.19, 0.08, 0.022, 0.42], [0.27, 0.12, 0.014, 0.32],
    [-0.15, 0.16, 0.022, 0.41], [-0.08, 0.23, 0.016, 0.34], [0.05, 0.21, 0.021, 0.4],
    [0.13, 0.19, 0.013, 0.3], [-0.26, -0.04, 0.015, 0.34], [0.02, -0.09, 0.014, 0.33],
  ];
  spots.forEach(([sx, sz, rad, peek], k) => {
    const start = pos.length / 3, rx = 0.78 + hash(k, 1.7, 3.3) * 0.52, ry = 0.65 + hash(k, 4.1, 2.9) * 0.42, rz = 0.78 + hash(k, 6.8, 5.2) * 0.5;
    q.setFromEuler(e.set(hash(k, 2.1, 9.4) * TAU, hash(k, 7.3, 1.8) * TAU, hash(k, 5.5, 8.2) * TAU));
    const cracked = hash(k, 3.9, 6.7) > 0.58, y0 = (peek - 0.55) * rad * 1.4;
    for (let i = 0; i < bp.count; i++) {
      v.fromBufferAttribute(bp, i);
      const lump = 1 + 0.22 * noise(v.x * 2.4 + k * 3.1, v.y * 2.4 + k, v.z * 2.4 - k * 1.7);
      v.set(v.x * rx * lump, v.y * ry * lump, v.z * rz * lump).applyQuaternion(q);
      pos.push(sx + v.x * rad, y0 + v.y * rad, sz + v.z * rad);
      c.copy(dark).lerp(husk, clamp(0.45 + 0.55 * noise(v.x * 4 + k, v.y * 4, v.z * 4), 0, 1));
      if (cracked && v.y > 0.15) c.lerp(core, 0.55);
      col.push(c.r, c.g, c.b);
    }
    if (bi) for (let i = 0; i < bi.count; i++) idx.push(start + bi.getX(i));
    else for (let i = 0; i < bp.count; i++) idx.push(start + i);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
});
/** The small black bowl of steak sauce, `w` wide, styled to match what the cook made. */
export function sauceCup(...a) { return tagged(sauceCupOf(...a), 'item:pepper_sauce'); }
function sauceCupOf(w, style = 'black_pepper') {
  const g = new THREE.Group(), bowl = pieceOf('ramekin'), cfg = STEAK_SAUCES[style] ?? STEAK_SAUCES.black_pepper, add = (geo, m, y, k) => { const o = new THREE.Mesh(geo, m); o.scale.setScalar(k); o.position.y = y; o.castShadow = o.receiveShadow = true; g.add(o); return o; }; if (!bowl) return g;
  const h = bowl[0].boundingBox ?? (bowl[0].computeBoundingBox(), bowl[0].boundingBox); tagged(add(bowl[0], bowl[1], -h.min.y * w, w), 'tool:ramekin');
  const [map, bumpMap] = pepperSauceMaps(style);
  const pool = add(saucePoolGeo(), kept('poolmat_' + style, () => new THREE.MeshPhysicalMaterial({ map, bumpMap, bumpScale: 0.95, roughness: 0.13, clearcoat: 0.96, clearcoatRoughness: 0.07, envMapIntensity: 1.4 })), w * 0.305, w);
  pool.castShadow = false;
  if (cfg.corns) {
    const corns = add(pepperCornsGeo(), kept('cornmat', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.24, clearcoat: 0.9, clearcoatRoughness: 0.1, envMapIntensity: 1.3 })), w * 0.312, w);
    corns.castShadow = false;
  }
  return g;
}
/** The vegetables and the steak sauce, always the same sides and always there together, so they never say which garnish is right. */
export function beside(g, sauce = 'black_pepper') {
  const at = place('sauce', { x: 0.32, z: 0.42, size: 0.8 }); if (!at.off) { const cup = sauceCup(at.size, sauce); cup.position.set(at.x, SLATE - 0.004, at.z); cup.name = 'side'; cup.userData.put = 'sauce'; g.add(cup); } vegetables(g);
}
/** One peeled clove cut in two and roasted: the photographed flesh, golden, with toasted patches. */
export const half = () => kept('half', () => {
  const g = cloveShape().clone(), p = g.attributes.position, n = g.attributes.normal, col = [], gold = C('#e0922a'), pale = C('#eeb04c'), toast = C('#6e330c'), c = new THREE.Color(); g.computeBoundingBox(); const at = g.boundingBox.min.y + (g.boundingBox.max.y - g.boundingBox.min.y) * 0.36;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (y < at) { p.setY(i, at); n.setXYZ(i, 0, -1, 0); } c.copy(gold).lerp(pale, clamp(0.45 + noise(x * 2 + 5, y * 2, z * 2) * 0.9, 0, 1)).lerp(toast, clamp((noise(x * 3, y * 3 + 9, z * 3) - 0.02) * 2.4, 0, 0.85)); col.push(c.r, c.g, c.b); }
  g.translate(0, -at, 0); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingBox(); return g;
});
export const halfMat = () => kept('halfmat', () => { const m = garlicFlesh().clone(); m.vertexColors = true; m.color.set('#ffffff'); m.roughness = 0.32; m.clearcoat = 0.8; m.clearcoatRoughness = 0.2; return m; });
const FINE = 0.0125, HOLE = -9;
/** Exact heights of everything solid in `g` in a square round (x, z), read off its triangles. */
function relief(g, x, z, r) {
  const N = Math.ceil(r * 2 / FINE) + 1, H = new Float32Array(N * N).fill(HOLE), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), X = x - r, Z = z - r; g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(), m = new THREE.Matrix4();
  g.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.name === 'jus') return; const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m); c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m);
      const i1 = Math.max(0, Math.ceil((Math.min(a.x, b.x, c.x) - X) / FINE)), i2 = Math.min(N - 1, Math.floor((Math.max(a.x, b.x, c.x) - X) / FINE)), k1 = Math.max(0, Math.ceil((Math.min(a.z, b.z, c.z) - Z) / FINE)), k2 = Math.min(N - 1, Math.floor((Math.max(a.z, b.z, c.z) - Z) / FINE)); if (i1 > i2 || k1 > k2) continue;
      const D = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z); if (Math.abs(D) < 1e-12) continue;
      for (let k = k1; k <= k2; k++) for (let j = i1; j <= i2; j++) { const px = X + j * FINE - a.x, pz = Z + k * FINE - a.z, u = (px * (c.z - a.z) - (c.x - a.x) * pz) / D, v = ((b.x - a.x) * pz - px * (b.z - a.z)) / D; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue; const y = a.y + u * (b.y - a.y) + v * (c.y - a.y), q = k * N + j; if (y > H[q]) H[q] = y; }
    }
  });
  return (px, pz) => { const j = Math.round((px - X) / FINE), k = Math.round((pz - Z) / FINE); return j < 0 || k < 0 || j >= N || k >= N ? HOLE : H[k * N + j]; };
}
/** Lets a loose thing come to rest at (x, z): of all the ways it can lean there, the one with its weight lowest, really touching what is under it. */
export function settle(g, o, x, z, most = 0.7) {
  o.position.set(0, 0, 0); o.updateMatrixWorld(true); const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 1200)), pts = [], mid = new THREE.Vector3(); let r = 0;
  for (let i = 0; i < p.count; i += step) { const v = new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pts.push(v); mid.add(v); } mid.divideScalar(pts.length); for (const v of pts) { v.sub(mid); r = Math.max(r, v.length()); }
  const top = relief(g, x, z, r + 0.03), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), best = { y: 9, a: 0, b: 0 };
  const sit = (a, b) => { q.setFromEuler(e.set(a, 0, b)); let y = HOLE; for (const c of pts) { v.copy(c).applyQuaternion(q); y = Math.max(y, top(x + v.x, z + v.z) - v.y); } return y; };
  for (let w = most, n = 5; w > 0.008; w /= n === 5 ? 5 : 2.5, n = 3) { const { a, b } = best; for (let i = -n; i <= n; i++) for (let k = -n; k <= n; k++) { const A = clamp(a + w * i / n, -most, most), B = clamp(b + w * k / n, -most, most), y = sit(A, B); if (y < best.y - 1e-5) Object.assign(best, { y, a: A, b: B }); } }
  q.setFromEuler(e.set(best.a, 0, best.b)); o.quaternion.premultiply(q); v.copy(mid).applyQuaternion(q); o.position.set(x - v.x, best.y - v.y - 0.006, z - v.z); g.add(o); o.updateMatrixWorld(true); return o;
}
/** The sprig bent to what it lies on, so stem and needles follow the slices instead of bridging them like a stick. */
function drape(g, x, z, k, turn) {
  const src = rosemary(), R = 1.1, top = relief(g, x, z, R), STEP = 0.05, N = Math.ceil(R * 2 / STEP) + 1, cs = Math.cos(turn), sn = Math.sin(turn);
  const spread = (from, r, f) => { const out = new Float32Array(N * N), n = Math.round(r / STEP); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let v = f ? 0 : HOLE, w = 0; for (let b = -n; b <= n; b++) for (let a = -n; a <= n; a++) if (a * a + b * b <= n * n + 0.5) { const h = from(clamp(i + a, 0, N - 1), clamp(j + b, 0, N - 1)); if (f) { v += h; w++; } else v = Math.max(v, h); } out[j * N + i] = f ? v / w : v; } return (i, j) => out[j * N + i]; };
  const soft = spread(spread((i, j) => Math.max(SLATE, top(x - R + i * STEP, z - R + j * STEP)), 0.05), 0.1, true);
  const over = (px, pz) => { const u = clamp((px + R) / STEP, 0, N - 1.001), v = clamp((pz + R) / STEP, 0, N - 1.001), i = Math.floor(u), j = Math.floor(v); return mix(mix(soft(i, j), soft(i + 1, j), u - i), mix(soft(i, j + 1), soft(i + 1, j + 1), u - i), v - j); };
  return kept(`draped${[x, z, k, turn].map((v) => v.toFixed(3))}:${[0, 0.3, -0.3].map((d) => Math.round(over(d, 0) * 500))}`, () => {
    const geo = src.clone(), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) * k, b = p.getZ(i) * k, y = p.getY(i) * k, px = a * cs + b * sn, pz = b * cs - a * sn; p.setXYZ(i, px, over(px, pz) + (y < 0 ? y * 0.15 : y) - 0.012, pz); }
    geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere(); return geo;
  });
}
/** On the middle of the slices: two halves of garlic, and the rosemary when that is what the cook chose. */
export function crown(g, garnish) {
  const lay = (o, x, z, name) => { o.castShadow = o.receiveShadow = true; o.name = name; o.userData.piece = 'garlic'; o.userData.tone = 'item:garlic'; settle(g, o, x, z); };
  [[0.36, -0.6, 0.17, 0.5], [0.1, -0.42, 0.2, -0.5]].forEach((e, i) => { const key = `garlic${i + 1}`, { x, z, size: k, turn: a, off } = place(key, { x: e[0], z: e[1], turn: e[3], size: e[2] }); if (off) return; const o = new THREE.Mesh(half(), halfMat()); o.scale.set(k * 0.82, k * 1.05, k * 1.1); o.rotation.set(0, a, 0.12); o.userData.put = key; lay(o, x, z, 'side'); });
  if (garnish === 'rosemary') { const at = place('rosemary', { x: -0.66, z: -0.38, turn: 0.2, size: 0.68 }), o = new THREE.Mesh(drape(g, at.x, at.z, at.size, at.turn), rosemaryMat()); o.userData.put = 'rosemary'; o.userData.tone = 'item:rosemary'; o.castShadow = o.receiveShadow = true; o.name = 'garnish'; o.userData.piece = 'rosemary'; o.position.set(at.x, 0, at.z); g.add(o); }
}
// The thin slices on the slate, whatever the cook's own cuts were: [cuts along the steak, size, lean from upright, one slice to the next].
const THIN_CUTS = [0.14, 0.185, 0.23, 0.275, 0.32, 0.365, 0.41, 0.455, 0.5, 0.545, 0.59, 0.635, 0.68, 0.725, 0.8], FAN = { size: 0.61, pitch: 0.16 };
const v4 = new THREE.Matrix4(), TURNS = 96;
/** A slice as a slab between its two cut faces: half its thickness, how far it reaches in each direction, and the points of both rims. */
function sliceSlab(p) {
  p.updateMatrixWorld(true); const c = new THREE.Vector3(), box = new THREE.Box3(), each = (f) => p.traverse((m) => { if (m.isMesh) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i++) f(c.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); } });
  each((c) => box.expandByPoint(c)); const y = (box.min.y + box.max.y) / 2, z = (box.min.z + box.max.z) / 2, h = Math.max(-box.min.x, box.max.x), reach = new Float32Array(TURNS), far = [];
  each((c) => { const r = Math.hypot(c.y - y, c.z - z), t = turnOf(c.y - y, c.z - z), k = t + (c.x > 0 ? TURNS : 0); reach[t] = Math.max(reach[t], r); if (!far[k] || far[k][0] < r) far[k] = [r, c.clone()]; });
  return { h, y, z, reach, rim: far.filter(Boolean).map((e) => e[1]), at: new THREE.Matrix4() };
}
const turnOf = (y, z) => Math.min(TURNS - 1, Math.floor((Math.atan2(y, z) / TAU + 0.5) * TURNS));
/** How deep slab `a` sits in slab `b` on its left; below zero they do not touch. */
function clash(a, b) {
  const q = new THREE.Vector3(), inv = new THREE.Matrix4(); let deep = -9;
  for (const [from, to, side] of [[a, b, 1], [b, a, -1]]) { inv.copy(to.at).invert().multiply(from.at); for (const c of from.rim) { q.copy(c).applyMatrix4(inv); const y = q.y - to.y, z = q.z - to.z; if (Math.hypot(y, z) < to.reach[turnOf(y, z)] * 0.98) deep = Math.max(deep, to.h - side * q.x); } }
  return deep;
}
/** Served as in the photo: thin slices leaning on each other across the slate, the rest of the steak whole in front. `strip` runs from its left end to its right one: [x, z, x, z]. */
export function served(...a) { return tagged(servedOf(...a), 'item:' + a[0]); }
function servedOf(id, sec, burn = 0) {
  const g = new THREE.Group(), [geo, skin, k] = wholeCut(id), h = skin.userData.heat, strip = [-1.3, -0.3, 1.45, -0.62], at = place('slices', { x: (strip[0] + strip[2]) / 2, z: (strip[1] + strip[3]) / 2, turn: 0, size: 1 }), one = place('meat', { x: -1.14, z: 0.8, turn: 0.5, size: 0.8 }), yaw = Math.atan2(strip[1] - strip[3], strip[2] - strip[0]) + at.turn, pitch = FAN.pitch * at.size;
  h.uBrown.value = h.uUnder.value = 1; h.uBurn.value = burn; if (h.uSec) h.uSec.value = 1; juicy(skin);
  const whole = new THREE.Mesh(geo, skin); whole.scale.setScalar(k * one.size); whole.rotation.y = one.turn; whole.position.set(one.x, SLATE, one.z); whole.userData.put = 'meat'; whole.castShadow = whole.receiveShadow = true; whole.userData.piece = 'whole'; if (!one.off) g.add(whole);
  const cut = cookedCut(THIN_CUTS, sec, burn, true), n = cut.g.children.length, v = new THREE.Vector3(); for (const p of [...cut.g.children]) p.children.forEach((o) => { juicy(o.material); });
  // Each one stands on its lower edge and falls to the left until it meets the one before; only the first lies flat.
  const all = [...cut.g.children].slice(1, -1), along = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), low = new THREE.Vector3(); let foot = 0, from = 0, prev = null;
  const row = all.map((p, i) => {
    const o = new THREE.Group(); p.position.set(0, 0, 0); p.rotation.set(0, 0, 0); p.scale.setScalar(FAN.size * at.size); const s = sliceSlab(p); o.add(p); o.rotation.y = yaw + 0.05 * Math.sin(i * 1.7 + 1);
    const lay = (lean) => {
      p.rotation.z = lean; o.position.set(0, 0, 0); o.updateMatrixWorld(true); s.at.makeRotationZ(lean).premultiply(v4.makeRotationY(o.rotation.y)); low.set(0, 9, 0); let right = -9, left = 9;
      for (const q of s.rim) { v.copy(q).applyMatrix4(s.at); if (v.y < low.y) low.copy(v); right = Math.max(right, v.dot(along)); left = Math.min(left, v.dot(along)); }
      const u = prev ? foot - low.dot(along) : 0, w = 0.02 * Math.sin(i * 2.9); o.position.set(along.x * u - along.z * w, SLATE - low.y - 0.004, along.z * u + along.x * w); s.at.setPosition(o.position); return [left, right];
    };
    if (!prev) { const [left, right] = lay(Math.PI / 2); from = left; foot = right; } else { let a = 0.2, b = 1.5; for (let t = 0; t < 14; t++) { const m = (a + b) / 2; lay(m); if (clash(s, prev) > 0.002) b = m; else a = m; } lay(a); }
    foot += pitch; prev = s; o.userData.piece = 'slice'; o.userData.put = 'slices'; o.updateMatrixWorld(true); g.add(o); return o;
  });
  const mid = (from + foot - pitch) / 2; for (const o of row) { o.position.x += at.x - along.x * mid; o.position.z += at.z - along.z * mid; }
  // The juice that ran out while it rested: rosier the rarer it is. It lies flat on the slate under the slices.
  const done = clamp((sec - 4) / 6, 0, 1), jus = new THREE.Mesh(kept('jusgeo', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), new THREE.MeshPhysicalMaterial({ color: C('#3c0f07').lerp(C('#2e1509'), done), alphaMap: jusTex(), transparent: true, opacity: mix(0.8, 0.5, done), roughness: 0.14, clearcoat: 0.92, clearcoatRoughness: 0.1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
  const co = Math.cos(at.turn) * at.size, si = Math.sin(at.turn) * at.size; jus.scale.set(3.5 * at.size, 1, 1.25 * at.size); jus.rotation.y = yaw; jus.position.set(at.x - 0.025 * co + 0.1 * si, SLATE + 0.004, at.z + 0.025 * si + 0.1 * co); jus.userData.put = 'slices'; jus.receiveShadow = true; jus.renderOrder = 1; jus.name = 'jus'; g.add(jus); if (at.off) g.remove(jus, ...row);
  return g;
}
/** Fresh from resting: its own fat and juice lie on it as a thin film. Only the shine; the colours stay the scan's. */
const juicy = (m) => { m.clearcoat = 1; m.clearcoatRoughness = 0.08; m.envMapIntensity = 1.45; return m; };

/** A forked sprig of rosemary as in the owner's photo: crowded narrow needles that all sweep forward to the tip, deep green above and greyer below. One mesh. */
export const rosemary = () => kept('rosemary', () => {
  const pos = [], col = [], idx = [], dark = C('#1c3a14'), mid = C('#2f5a20'), pale = C('#6b8259'), bark = C('#5a4226'), green = C('#4c6a2c'), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const [T, A, B, P, D, F, S, N, Q] = Array.from({ length: 9 }, () => new THREE.Vector3()), put = (p, k) => { pos.push(p.x, p.y, p.z); col.push(c.r * k, c.g * k, c.b * k); };
  const branch = (points, thick, pairs, bare, seed) => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), tube = new THREE.TubeGeometry(curve, 24, thick, 6), tp = tube.attributes.position, at = pos.length / 3;
    for (let i = 0; i < tp.count; i++) { const u = Math.floor(i / 7) / 24; curve.getPointAt(u, P); Q.fromBufferAttribute(tp, i).sub(P).multiplyScalar(mix(1, 0.45, u)).add(P); c.copy(bark).lerp(green, clamp(u * 1.7 - 0.1, 0, 1)); put(Q, 1); } for (const i of tube.index.array) idx.push(at + i);
    // Needles sit in pairs, each pair turned a quarter from the last; the nearer the tip, the shorter and the more closed.
    for (let i = 0; i < pairs * 2; i++) {
      const t = bare + (1 - bare) * (Math.floor(i / 2) + 0.5 * hash(i, 2, seed)) / pairs, r = hash(i, 5, seed), a = (i % 2) * Math.PI + (Math.floor(i / 2) % 2) * 1.35 + 0.35 + (r - 0.5) * 0.7;
      const long = (0.21 + 0.06 * hash(i, 1, seed)) * mix(1, 0.5, clamp((t - 0.7) / 0.3, 0, 1)) * mix(0.7, 1, clamp((t - bare) / 0.15, 0, 1)), open = mix(0.78, 0.2, t ** 1.6) + 0.22 * (hash(i, 4, seed) - 0.5);
      curve.getPointAt(Math.min(t, 1), P); curve.getTangentAt(Math.min(t, 1), T); A.crossVectors(T, up).normalize(); B.crossVectors(A, T); D.copy(A).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a) * 0.6).normalize();
      const base = pos.length / 3, tone = 0.75 + 0.6 * hash(i, 7, seed);
      for (let k = 0; k <= 5; k++) {
        const u = k / 5, lean = open * mix(1.12, 0.72, u), half = 0.0105 * Math.min(1, 0.55 + u * 2) * (1 - u ** 4 * 0.85); // it leaves the stem and bends back along it
        F.copy(T).multiplyScalar(Math.cos(lean)).addScaledVector(D, Math.sin(lean)); S.crossVectors(F, up).normalize(); N.crossVectors(S, F).normalize();
        for (const [x, h, shade, k2] of [[-1, 0, mid, 1], [0, 0.5, dark, 1], [1, 0, mid, 1], [0, -0.4, pale, 0.8]]) { c.copy(shade); put(Q.copy(P).addScaledVector(F, u * long).addScaledVector(S, x * half).addScaledVector(N, h * half), tone * k2 * mix(0.75, 1.15, u)); }
        if (k) for (let e = 0; e < 4; e++) { const p = base + (k - 1) * 4 + e, q = base + (k - 1) * 4 + (e + 1) % 4; idx.push(p, q, p + 4, q, q + 4, p + 4); }
      }
    }
  };
  branch([[-0.66, 0, 0.02], [-0.3, 0.02, 0.03], [0.1, 0.03, 0.1], [0.5, 0.02, 0.24]], 0.0125, 58, 0.16, 3); branch([[-0.4, 0.015, 0.025], [-0.2, 0.03, -0.05], [0.08, 0.04, -0.15], [0.36, 0.02, -0.2]], 0.009, 42, 0.12, 11);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
});
export const rosemaryMat = () => kept('rosemat', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.44, clearcoat: 0.24, clearcoatRoughness: 0.36, side: THREE.DoubleSide }));

/** One roasted clove: fat at the root, drawn to a bent tip, golden with toasted patches. */
export const clove = () => kept('clove', () => { const g = new THREE.SphereGeometry(1, 28, 20).rotateZ(-Math.PI / 2), p = g.attributes.position, col = [], gold = C('#dda548'), pale = C('#f3d592'), toast = C('#8a4a18'), c = new THREE.Color(); for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = x > -0.25 ? mix(1, 0.62, soft(clamp((x + 0.25) / 1.1, 0, 1))) : 1, n = noise(x * 2 + 5, y * 2, z * 2); y *= k * 0.66; z *= k * 0.74 * (z > 0 ? 0.7 : 1); p.setXYZ(i, (x < -0.8 ? -0.8 + (x + 0.8) * 0.3 : x) * 1.2 + 0.02 * n, (y + 0.03 * n), z + 0.2 * Math.max(0, x) ** 2); c.copy(gold).lerp(pale, clamp(0.5 + n * 0.8, 0, 1)).lerp(toast, clamp((noise(x * 3, y * 3 + 9, z * 3) - 0.08) * 2.2 + (y > 0.45 ? 0.25 : 0), 0, 0.8)); col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); return g; });
export const cloveMat = () => kept('clovemat', () => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.36, clearcoat: 0.48, clearcoatRoughness: 0.26 }));
