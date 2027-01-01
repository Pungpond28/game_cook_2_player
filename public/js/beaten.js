// Eggs in a mixing bowl: whole yolks in clear white at first, streaks once the spoon goes round, one yellow with small bubbles in the end. The liquid turns with the spoon and runs on for a moment after it.
import * as THREE from 'three';

const TAU = Math.PI * 2, RINGS = 44, SPOKES = 96;
let disc = null;
function surface() {
  if (disc) return disc; const pos = [0, 0, 0], index = [];
  for (let i = 1; i <= RINGS; i++) for (let j = 0; j < SPOKES; j++) { const r = i / RINGS, a = j / SPOKES * TAU; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); }
  const at = (i, j) => i ? 1 + (i - 1) * SPOKES + j % SPOKES : 0;
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SPOKES; j++) { index.push(at(i, j), at(i + 1, j + 1), at(i + 1, j)); if (i) index.push(at(i, j), at(i, j + 1), at(i + 1, j + 1)); }
  disc = new THREE.BufferGeometry(); disc.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); disc.setIndex(index); disc.computeVertexNormals(); return disc;
}
/** How high the egg stands in the bowl and how wide it is there. */
export const BEATEN = { r: 1.34, y: 0.41 };
/** One frame of it: the spoon drags the liquid round, it runs on and slows down; what lies in it goes along, half sunk. */
export function brew(u, ps, tool, at, dt) {
  const r2 = tool ? Math.max(0.05, tool.x ** 2 + tool.z ** 2) : 1, turn = tool ? Math.max(-7, Math.min(7, (tool.x * tool.vz - tool.z * tool.vx) / r2)) : 0;
  u.uSpin.value += tool ? (turn * 0.75 - u.uSpin.value) * Math.min(1, dt * 5) : -u.uSpin.value * Math.min(1, dt * 1.3); const s = u.uSpin.value;
  u.uPhase.value += s * dt; u.uBeat.value = Math.min(1, u.uBeat.value + Math.abs(s) * dt * 0.03); u.uTool.value.set(at[0], at[2], Math.min(1, u.uTool.value.z + ((tool ? 1 : 0.55) - u.uTool.value.z) * Math.min(1, dt * 6)));
  for (const p of ps) {
    const r = Math.hypot(p.x, p.z), a = s * whirl(r) * 0.8 * dt, c = Math.cos(a), n = Math.sin(a), x = p.x * c - p.z * n, z = p.x * n + p.z * c; p.vx = p.vy = p.vz = 0; p.x = x; p.z = z;
    const dx = x - at[0], dz = z - at[2], d = Math.hypot(dx, dz) || 1; if (tool && d < 0.3) { p.x += dx / d * (0.3 - d) * Math.min(1, dt * 14); p.z += dz / d * (0.3 - d) * Math.min(1, dt * 14); }
    for (const q of ps) if (q !== p) { const ex = p.x - q.x, ez = p.z - q.z, e = Math.hypot(ex, ez), min = (p.r + q.r) * 0.8; if (e < min && e > 1e-4) { const k = (min - e) / e * 0.5 * Math.min(1, dt * 10); p.x += ex * k; p.z += ez * k; } }
    const o = Math.hypot(p.x, p.z), most = BEATEN.r - 0.24 - p.r * 0.5; if (o > most) { p.x *= most / o; p.z *= most / o; }
    p.y += (BEATEN.y - p.r * 0.25 + 0.02 * Math.abs(s) * ((o / BEATEN.r) ** 2 - 0.45) - p.y) * Math.min(1, dt * 7); p.up = 1; if (p.q) { spun.setFromAxisAngle(UP, -a); p.q.premultiply(spun); }
  }
  return Math.abs(s);
}
const UP = new THREE.Vector3(0, 1, 0), spun = new THREE.Quaternion();
/** How fast the liquid goes round at a distance from the middle, when it turns with speed 1 half way out. */
export const whirl = (r) => 1.9 / (1 + 3.2 * (r / BEATEN.r) ** 2);

const SHAPE = `
uniform float uPhase, uSpin, uBeat, uEggs; uniform vec3 uTool;
float bh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float bn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(bh(i), bh(i + vec2(1, 0)), f.x), mix(bh(i + vec2(0, 1)), bh(i + 1.0), f.x), f.y); }
mat2 turned(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float whirl(float r) { return 1.9 / (1.0 + 3.2 * r * r); }
// where this drop was before the liquid turned: two layers that wind up in turn, so that it can go round for ever
vec2 drop(vec2 p, float k, out float w) { float c = 2.6, f = fract(uPhase / c + 0.5 * k); w = 1.0 - abs(2.0 * f - 1.0); return turned(uPhase + (f - 0.5) * c * (whirl(length(p) / ${BEATEN.r}) - 1.0)) * p; }
float yolks(vec2 q) { float best = 0.0, torn = smoothstep(0.0, 0.3, uBeat); q += torn * 0.42 * (vec2(bn(q * 2.6), bn(q * 2.6 + 17.0)) - 0.5);
  for (int i = 0; i < 6; i++) { if (float(i) >= uEggs) break; float a = float(i) * 2.2 + 0.5; vec2 c = vec2(cos(a), sin(a)) * (uEggs < 1.5 ? 0.12 : 0.44 + 0.12 * float(i - (i / 2) * 2)); best = max(best, 1.0 - length(q - c) / 0.29); }
  return best; }
float high(vec2 p) { float r = length(p) / ${BEATEN.r}, w; vec2 q = drop(p, 0.0, w), d = p - uTool.xy; float near = exp(-dot(d, d) * 9.0), ring = exp(-pow(length(d) - 0.42, 2.0) * 60.0);
  float whole = 1.0 - smoothstep(0.02, 0.2, uBeat), y = yolks(q);
  return 0.02 * abs(uSpin) * (r * r - 0.45) - uTool.z * (0.035 * near - 0.016 * ring) + 0.006 * abs(uSpin) * sin(r * 21.0 - atan(p.y, p.x) * 2.0 * sign(uSpin) ) * smoothstep(0.1, 0.5, r) + whole * 0.085 * sqrt(max(0.0, min(1.0, y * 1.8))); }`;

export function beatenEgg() {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.17, clearcoat: 0.55, clearcoatRoughness: 0.08, envMapIntensity: 0.6, side: THREE.DoubleSide });
  const u = m.userData.brew = { uPhase: { value: 0 }, uSpin: { value: 0 }, uBeat: { value: 0 }, uEggs: { value: 1 }, uTool: { value: new THREE.Vector3(0, 0, 0) } };
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vAt;${SHAPE}`)
      .replace('#include <beginnormal_vertex>', `vec2 at = position.xz * ${BEATEN.r}; vAt = at; float h0 = high(at), e = 0.02; vec3 objectNormal = normalize(vec3((h0 - high(at + vec2(e, 0.0))) * ${BEATEN.r}, e, (h0 - high(at + vec2(0.0, e))) * ${BEATEN.r}));`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += h0 * smoothstep(1.0, 0.9, length(position.xz));');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vAt;${SHAPE}
vec4 egg(vec2 q) { // colour, and how much of a bubble is there
  vec2 w = q + 0.55 * (vec2(bn(q * 2.1 + 5.0), bn(q * 2.1 + 41.0)) - 0.5); float a = bn(w * 3.4), b = bn(w * 8.0 + 11.0), y = yolks(q), mixed = smoothstep(0.1, 1.0, uBeat), c = 0.0;
  vec3 clear = vec3(0.74, 0.50, 0.15), yolk = vec3(0.90, 0.22, 0.004), even = vec3(0.86, 0.34, 0.016);
  float round_ = smoothstep(0.0, 0.05, y), streak = smoothstep(0.3, 0.62, a * 0.7 + b * 0.3);
  vec3 col = mix(mix(clear, yolk, max(round_ * (1.0 - smoothstep(0.15, 0.5, uBeat)), streak * smoothstep(0.04, 0.3, uBeat))), even * (0.9 + 0.2 * a), mixed * 0.82);
  col = mix(col, vec3(0.93, 0.56, 0.11), smoothstep(0.62, 0.9, b) * 0.35 * smoothstep(0.1, 0.4, uBeat));
  for (int k = 0; k < 2; k++) { vec2 g = q * (k == 0 ? 11.0 : 21.0) + 7.0 * float(k), i = floor(g); float r = bh(i), s = 0.1 + 0.24 * bh(i + 5.0), e = length(fract(g) - 0.5 - 0.3 * vec2(bh(i + 3.0) - 0.5, bh(i + 8.0) - 0.5)); if (r > 1.0 - 0.42 * uBeat * smoothstep(0.2, 0.75, bn(q * 1.7 + 3.0))) c = max(c, smoothstep(s, s - 0.05, e) * (0.3 + 0.7 * smoothstep(s - 0.13, s - 0.03, e))); }
  return vec4(mix(col, vec3(0.98, 0.83, 0.5), c * 0.55), c); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float w0, w1; vec2 q0 = drop(vAt, 0.0, w0), q1 = drop(vAt, 1.0, w1); vec4 c = mix(egg(q1), egg(q0), w0 / (w0 + w1)); float r = length(vAt) / ${BEATEN.r};
  c.rgb = mix(c.rgb, vec3(0.92, 0.55, 0.14), smoothstep(0.93, 1.0, r) * 0.5); diffuseColor.rgb = c.rgb; }`);
  };
  return [surface(), m, BEATEN.r, 1, BEATEN.y];
}
