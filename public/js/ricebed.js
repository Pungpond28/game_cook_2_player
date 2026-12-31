// Sticky rice in the steamer and in the mixing bowl: one flat bed of loose grains, never lumps. Two pictures taken from above lie on a surface that follows the vessel:
// steamed, and swimming in coconut milk. Freshly poured it is runny; every stroke lets the rice drink, until the grains stand out again, creamy and shiny. The spoon drags the grains along.
import * as THREE from 'three';
import { picture } from './potscene.js';
import { heightAt } from './settle.js';

let rice = null, coming = null;
export const ricePicture = () => rice;
/** Fetches the pictures once; until they are here (or if they never come) the modelled rice is used. */
export function loadRice() { return coming ??= picture('./scene/sticky_rice.webp').then((t) => { t.anisotropy = 8; return (rice = t); }).catch(() => { coming = null; return null; }); }

const RINGS = 26, ROUND = 72, POINTS = 1 + RINGS * ROUND, hidden = () => new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
const clamp = (v) => Math.min(1, Math.max(0, v));
function grid() {
  const g = new THREE.BufferGeometry(), at = new Float32Array(POINTS * 3), flat = new Float32Array(POINTS * 2), ix = [];
  for (let i = 1; i < POINTS; i++) { const r = Math.ceil(i / ROUND) / RINGS, a = (i - 1) % ROUND / ROUND * Math.PI * 2; flat[i * 2] = Math.cos(a) * r; flat[i * 2 + 1] = Math.sin(a) * r; }
  for (let k = 0; k < ROUND; k++) { const n = (k + 1) % ROUND; ix.push(0, 1 + n, 1 + k); for (let r = 0; r < RINGS - 1; r++) { const a = 1 + r * ROUND + k, b = 1 + r * ROUND + n; ix.push(a, b, a + ROUND, b, b + ROUND, a + ROUND); } }
  g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.BufferAttribute(flat.slice(), 2)); g.setAttribute('lit', new THREE.BufferAttribute(new Float32Array(POINTS).fill(1), 1)); g.setIndex(ix); return { g, flat };
}

/** Stands in for the InstancedMesh `solid`, which goes on telling how far the rice is cooked and how much it has drunk. */
export function bedOf(map, solid, bowl) {
  const { g, flat } = grid(), burn = { value: 0 }, u = { map: { value: map }, now: { value: new THREE.Vector4(0, 0, 0, 0) }, burn };
  const m = new THREE.ShaderMaterial({ transparent: true, toneMapped: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: 'attribute float lit; varying vec2 v; varying float vLit; void main(){ v = uv; vLit = lit; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    // now: cooked, how far the milk has run out over it, how much of it the rice has drunk, how much of the bed is there
    fragmentShader: `uniform sampler2D map; uniform vec4 now; uniform float burn; varying vec2 v; varying float vLit;
void main() {
  float r = length(v); vec2 p = v * .488; p *= min(1., .488 / max(length(p), 1e-4));
  vec4 a = texture2D(map, vec2(.25 + p.x * .5, .5 + p.y)), b = texture2D(map, vec2(.75 + p.x * .5, .5 + p.y));
  float l = dot(a.rgb, vec3(.35, .5, .15)), grain = smoothstep(.3, .62, l), out_ = now.y * 1.5, milk = smoothstep(out_, out_ - .35, r + (l - .5) * .3) * step(.001, now.y);
  vec3 dry = mix(vec3(l) * vec3(1.03, 1.02, .97), a.rgb, .35 + .65 * now.x); // uncooked it is chalky
  dry *= vec3(1.03, 1., .93);
  vec4 c = texture2D(map, vec2(.75 + p.x * .43, .5 + p.y * .86)); float t = dot(c.rgb, vec3(.35, .5, .15)); vec3 cream = vec3(1., .905, .735);
  vec3 flood = cream * (mix(.76, .9, smoothstep(.25, .8, t)) + .07 * (grain - .5)); // milk with the rice just under it
  vec3 drunk = mix(vec3(.5, .41, .285), cream * .88, smoothstep(.1, .85, l)) + vec3(1., .97, .9) * .13 * smoothstep(.62, .85, l); // creamy grains, a shine on top
  float full = clamp(now.z * 1.1 - .1 + (grain - .5) * .35 - .35 * smoothstep(.8, 1., r), 0., 1.), whole = 1. - smoothstep(.965, .985, r); // a little milk stays along the wall
  vec4 q = vec4(mix(dry, mix(flood, drunk, full), milk), mix(a.a, whole, milk));
  q.a *= smoothstep(now.w * 1.35, now.w * 1.35 - .3, r + (1. - grain) * .15);
  q.rgb *= vLit; q.rgb *= mix(vec3(1.), vec3(.5, .28, .13), smoothstep(0., .55, burn)); q.rgb = mix(q.rgb, vec3(.012, .01, .009) + q.rgb * .06, smoothstep(.4, 1., burn));
  if (q.a < .03) discard; gl_FragColor = q;
  #include <colorspace_fragment>
}` });
  const bed = new THREE.Mesh(g, m); bed.frustumCulled = false; bed.renderOrder = -0.2;
  const hide = hidden(); hide.userData = { burn, oil: { value: 0 } };
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.001, 0.001), hide, solid.count); im.frustumCulled = false; im.add(bed); im.userData.bed = { bed, flat, u, bowl, drag: new Float32Array(POINTS * 2), dent: new Float32Array(POINTS), base: null };
  im.addEventListener('dispose', () => { g.dispose(); m.dispose(); im.geometry.dispose(); }); return im;
}

/** Lays the bed into the vessel. `G`: its height map; `cz`: its middle; `rim`: its radius; `milk`: the pool of coconut milk, if any. */
export function layBed(b, G, cz, rim, milk) {
  const o = b.im.userData.bed; let R = o.bowl ? 0 : rim * 0.93, top = -9; const mid = Math.max(0, heightAt(G, 0, cz));
  if (o.bowl) { top = mid + 0.3; for (R = 0.5; R < rim - 0.3; R += 0.01) if (heightAt(G, R, cz) > top) break; R += 0.02; }
  o.R = R; const base = o.base = new Float32Array(POINTS);
  for (let i = 0; i < POINTS; i++) {
    const x = o.flat[i * 2], z = o.flat[i * 2 + 1], r = Math.hypot(x, z), wall = heightAt(G, x * R, cz + z * R), rough = 0.022 * (Math.sin(x * 5.1 + z * 2.3) + Math.sin(z * 6.7 - x * 3.1 + 1)) * (1 - r);
    base[i] = o.bowl ? Math.max(wall + 0.012, top + 0.05 * (1 - r * r) + rough) : mid + 0.02 + 0.15 * Math.sqrt(1 - Math.min(1, r ** 5)) + rough; // in the bowl level like a pool, on the tray a layer with a soft edge
  }
  o.milk = milk; if (milk) milk.im.visible = false; // the bed shows the milk itself
}

/** One frame: how it looks now, and what the spoon does to it. `push`: { x, z, vx, vz } of the blade, or null. Tells whether it is still moving. */
export function drawBed(b, push, cz, dt) {
  const o = b.im.userData.bed; if (!o.base) return false; const { bed, flat, drag, dent, base, R } = o, P = bed.geometry.attributes.position, U = bed.geometry.attributes.uv, L = bed.geometry.attributes.lit, n = o.u.now.value; let drunk = 0; for (const p of b.list) drunk += p.sauce; drunk /= b.list.length;
  n.set(clamp(b.heat), o.milk ? clamp((o.milk.t - 0.15) / 0.85) : clamp(drunk * 3), clamp(drunk / 0.8), clamp((b.t - 0.12) / 0.8)); const back = Math.exp(-dt * 0.9), fill = Math.exp(-dt * (2.6 - 1.4 * n.z)); let most = 0;
  for (let i = 0; i < POINTS; i++) {
    const x = flat[i * 2], z = flat[i * 2 + 1], r = Math.hypot(x, z), loose = 1 - r ** 4; let a = drag[i * 2] * back, c = drag[i * 2 + 1] * back, d = dent[i] * fill;
    if (push && b.t >= 1) { const e = x - push.x / R, f = z - (push.z - cz) / R, q = Math.exp(-(e * e + f * f) / 0.045), s = Math.hypot(push.vx, push.vz) + 1e-4, ahead = (e * push.vx + f * push.vz) / s; a += push.vx / R * dt * q * 0.8; c += push.vz / R * dt * q * 0.8; d += (Math.max(-0.075, Math.min(0.06, (ahead - 0.1) * 0.55)) * q - d * q) * Math.min(1, dt * 14); const far = Math.hypot(a, c); if (far > 0.3) { a *= 0.3 / far; c *= 0.3 / far; } }
    drag[i * 2] = a; drag[i * 2 + 1] = c; dent[i] = d; most = Math.max(most, Math.abs(d), Math.abs(a) * 0.1, Math.abs(c) * 0.1);
    P.setXYZ(i, x * R, base[i] + d * loose - (1 - n.w) * 0.05, cz + z * R); U.setXY(i, x - a * loose, z - c * loose); L.setX(i, (o.bowl ? 1.02 - 0.1 * r ** 6 : 1.02 - 0.16 * r ** 5 - 0.06 * z * -1) + d * 1.6 * loose);
  }
  P.needsUpdate = U.needsUpdate = L.needsUpdate = true; return most > 0.002;
}
