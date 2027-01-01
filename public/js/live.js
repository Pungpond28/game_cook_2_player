// Food that changes piece by piece in the pan: raw to cooked, dry to coated with sauce, and an egg that sets as a sheet and tears.
import * as THREE from 'three';
import { mat, doneTint, meatTone } from './models.js';
import { ITEMS } from './dishes.js';
import { livingFlesh } from './river.js';

// What the raw piece looks like beside its scan: [how much colour it lacks, tint]. Prawns and squid are grey and glassy before the heat.
const RAW = { shrimp: [0.8, '#d9d6d8'], squid: [0.5, '#f1ecec'], noodle: [0.35, '#fffdf6'] };
// How strongly sauce takes to each kind of food.
const SOAK = { noodle: 0.86, rice: 0.72, cube: 0.6, slab: 0.45, mince: 0.82, shroom: 0.55, shrimp: 0.3, squid: 0.62, egg: 0.45, leaf: 0.2, stalk: 0.34 };
export const soak = (id) => (id === 'papaya' ? 0.6 : SOAK[ITEMS[id][1]] ?? 0.25); // thin shreds take the dressing up

/** The material of `id` with its look driven per piece: instance colour = (light, cooked 0-1, sauce 0-1). */
/** Noodles in the wok: every hank bends over the one heap they make together instead of lying there as a stiff sheet, never through the steel, and it is dark between them deep down. `at` is the height of the steel at 0, 0.5, 1 and 1.5 from the middle. */
export function draped(m, at) {
  const U = { uTop: { value: 1 }, uSteel: { value: new THREE.Vector4(...at) } }, before = m.onBeforeCompile, key = m.customProgramCacheKey?.bind(m); m.userData.top = U.uTop;
  m.onBeforeCompile = (s, r) => { before?.call(m, s, r); Object.assign(s.uniforms, U);
    s.vertexShader = 'uniform float uTop; uniform vec4 uSteel; varying float vDeep;\nfloat steelAt(float d) { float k = clamp(d * 2.0, 0.0, 3.4); return k < 1.0 ? mix(uSteel.x, uSteel.y, k) : k < 2.0 ? mix(uSteel.y, uSteel.z, k - 1.0) : mix(uSteel.z, uSteel.w, k - 2.0); }\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vDeep = 1.0;
#ifdef USE_INSTANCING
{ vec3 w = (instanceMatrix * vec4(transformed, 1.0)).xyz, c = instanceMatrix[3].xyz; float r2 = dot(w.xz, w.xz), c2 = dot(c.xz, c.xz), y = w.y - 0.34 * clamp(r2 - c2, -0.8, 0.9), low = steelAt(sqrt(r2)) + 0.018;
  y = low + log(1.0 + exp((y - low) * 22.0)) / 22.0; mat3 R = mat3(instanceMatrix); transformed += transpose(R) * vec3(0.0, y - w.y, 0.0) / dot(R[0], R[0]);
  float top = max(low + 0.09, uTop - 0.34 * r2); vDeep = smoothstep(-0.02, 1.0, (y - low + 0.02) / (top - low)); }
#endif`);
    s.fragmentShader = 'varying float vDeep;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb *= mix(vec3(0.27, 0.19, 0.12), vec3(1.0), vDeep);\n#include <roughnessmap_fragment>'); };
  m.customProgramCacheKey = () => 'draped' + (key?.() ?? ''); return m;
}
export function living(m, id, wet, sauce) {
  if (Array.isArray(m)) { // shell and flesh of one piece: both burn together
    const all = m.map((q) => (q.userData.flesh ? livingFlesh(q) : living(q, id, wet, sauce))), one = (k) => ({ get value() { return all[0].userData[k].value; }, set value(v) { for (const q of all) q.userData[k].value = v; } });
    return Object.assign(all, { userData: { burn: one('burn'), oil: one('oil') }, dispose() { for (const q of all) q.dispose(); } });
  }
  const c = m.clone(), tone = meatTone(id, wet), egg = id === 'egg', [grey, raw] = RAW[ITEMS[id][1]] ?? [0, '#ffffff'], done = egg ? new THREE.Color('#ffc23c') : doneTint(id).clone();
  if (id === 'tofu') done.set(wet ? '#f6e6cc' : '#e9ad55');
  const U = { uKind: { value: id === 'shrimp' ? 1 : ITEMS[id][1] === 'mince' && !tone ? 2 : 0 }, uGrey: { value: grey }, uRaw: { value: new THREE.Color(egg ? '#ffffff' : raw) }, uDone: { value: done }, uTone: { value: new THREE.Color(tone || '#000') }, uMeat: { value: tone ? 1 : 0 }, uSauce: { value: sauce }, uOil: { value: 0 }, uBurn: { value: 0 }, uNear: { value: 0 } }; c.userData.burn = U.uBurn; c.userData.oil = U.uOil; if (id === 'shrimp') c.userData.near = U.uNear; /* seen large, beside a photograph */ // uOil: how much of the frying oil it has soaked up
  c.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'varying vec3 vLive; varying float vBit;\n' + s.vertexShader.replace('#include <color_vertex>', `vLive = vec3(1.0); vBit = fract(float(gl_InstanceID) * 0.618034);
#ifdef USE_INSTANCING_COLOR
vLive = instanceColor;
#endif
#ifdef USE_COLOR
vColor = color;
#elif defined(USE_INSTANCING_COLOR)
vColor = vec3(1.0);
#endif`);
    s.fragmentShader = 'varying vec3 vLive; varying float vBit; uniform float uGrey, uMeat, uKind, uOil, uBurn, uNear; uniform vec3 uRaw, uDone, uTone, uSauce;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float lum = dot(diffuseColor.rgb, vec3(0.35, 0.45, 0.2)), hueK = (fract(vLive.x * 57.0) - 0.5) * 0.12;
vec3 rawC = mix(diffuseColor.rgb, vec3(lum), uGrey) * uRaw, doneC = mix(diffuseColor.rgb * uDone, uTone * (0.5 + 1.5 * lum), uMeat);
if (uKind > 1.5) { float red = step(0.58, fract(vLive.x * 91.7)); vec3 crumb = mix(vec3(0.93, 0.72, 0.36), vec3(0.62, 0.05, 0.02), red); rawC = crumb * (0.55 + 1.1 * lum); doneC = rawC * vec3(0.92, 0.72, 0.5); } // garlic and chilli, crumb by crumb
else if (uKind > 0.5) { doneC = diffuseColor.rgb; float up = dot(normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0), normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); vec3 soft = mix(doneC, vec3(1.0, 0.56, 0.4) * (0.35 + 0.65 * lum), 0.5); doneC = mix(doneC, soft * mix(0.35, 0.95, smoothstep(-0.7, 0.75, up)), uNear); } // its picture is that of a cooked prawn, orange in bands over white
vec3 now = mix(rawC, doneC, vLive.y); float l2 = dot(now, vec3(0.35, 0.45, 0.2));
now = mix(now, uSauce * (0.3 + 1.5 * l2), vLive.z); now *= mix(vec3(1.0), vec3(1.03, 0.93, 0.7), uOil * (1.0 - vLive.z * 0.7));
diffuseColor.rgb = now * vLive.x * vec3(1.0 + hueK, 1.0, 1.0 - hueK);
if (uBurn > 0.0) { float ch = min(1.0, uBurn * (0.85 + 0.5 * vBit)); diffuseColor.rgb *= mix(vec3(1.0), vec3(0.6, 0.34, 0.16), smoothstep(0.0, 0.55, ch)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.01, 0.009) + diffuseColor.rgb * 0.06, smoothstep(0.4, 1.0, ch)); } // brown, then black, some bits before others`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, min(roughnessFactor, 0.3), max(vLive.z, uOil * 0.75)); roughnessFactor = mix(roughnessFactor, 0.85, uBurn * 0.8);');
  };
  c.customProgramCacheKey = () => 'living'; return c;
}

let flake = null;
/** A torn bit of set egg: thin, bent, with a ragged edge. */
export function flakes() {
  if (!flake) {
    const g = new THREE.SphereGeometry(1, 20, 10), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), k = 0.8 + 0.2 * Math.sin(a * 3 + 0.7) + 0.13 * Math.sin(a * 7 + 2) + 0.08 * Math.sin(a * 11); p.setXYZ(i, x * k, y * 0.24 + 0.3 * Math.sin(x * 2.3 + 0.5) * Math.cos(z * 1.9) + 0.07 * Math.sin(x * 8 + z * 6), z * k * 0.8); }
    g.computeVertexNormals(); flake = [g, mat('#fff6e2', { roughness: 0.34 })];
  }
  return [flake[0], flake[1], 34, 0.125, { rx: 0, j: 0.9 }];
}

const YOLKS = [[-0.24, 0.1], [0.27, -0.12]];
/** How yellow the sheet is at a place: 1 in a yolk, 0 in the white. */
export const yolkAt = (x, z) => Math.max(...YOLKS.map(([a, b]) => { const d = Math.hypot(x - a, z - b); return d < 0.2 ? 1 : d < 0.32 ? 0.5 : 0.06; }));
export const SHEET = 0.78; // radius of the sheet
const edge = (a) => SHEET * (0.9 + 0.07 * Math.sin(a * 3 + 1) + 0.04 * Math.sin(a * 7) + 0.025 * Math.sin(a * 13 + 2));
/** Two eggs cracked into the pan: the white runs out and sets over whatever is under it; `h(x, z)` is that height. */
const MORE = [[0.02, 0.4], [0.34, 0.32], [-0.36, 0.3], [0.05, -0.42]]; // yolks beyond the second
export function eggSheet(h, cx, cz, eggs = 2) {
  const g = new THREE.Group(), R = 26, A = 72, pos = [], col = [], idx = [];
  for (let r = 0; r <= R; r++) for (let i = 0; i < A; i++) {
    const a = i / A * Math.PI * 2, u = r / R, d = u * edge(a), x = Math.cos(a) * d, z = Math.sin(a) * d, frill = Math.max(0, u - 0.8) * 5;
    pos.push(x, h(cx + x, cz + z) + 0.016 + 0.03 * (1 - u * u) + 0.012 * Math.sin(a * 17 + r) * frill + 0.006 * Math.sin(x * 19) * Math.cos(z * 23), z); const b = Math.max(0, u - 0.9) * 10 * (0.5 + 0.5 * Math.sin(a * 5 + 1)); col.push(1 - 0.14 * b, 0.985 - 0.38 * b, 0.95 - 0.66 * b);
  }
  for (let r = 0; r < R; r++) for (let i = 0; i < A; i++) { const a = r * A + i, b = r * A + (i + 1) % A; idx.push(a, b, a + A, b, b + A, a + A); }
  const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); s.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); s.setIndex(idx); s.computeVertexNormals();
  const white = new THREE.Mesh(s, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, side: THREE.DoubleSide, transparent: true, opacity: 0.5 })); white.receiveShadow = white.castShadow = true; g.add(white);
  const y = new THREE.SphereGeometry(0.2, 28, 14); y.scale(1, 0.42, 1); const ym = new THREE.MeshStandardMaterial({ color: '#ffa614', roughness: 0.12, transparent: true });
  for (const [a, b] of [...YOLKS, ...MORE].slice(0, eggs)) { const o = new THREE.Mesh(y, ym); o.position.set(a, h(cx + a, cz + b) + 0.05, b); o.castShadow = o.receiveShadow = true; g.add(o); }
  g.position.set(cx, 0, cz); g.userData.white = white.material; g.userData.yolk = ym; return g;
}
