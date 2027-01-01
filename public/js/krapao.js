// Dedicated 3D elements for Pad Krapao: crispy-edged Thai fried egg, prik nam pla dipping cup, fresh basil crown, and Thai fork & spoon.
import * as THREE from 'three';
import { partsOf, pieceOf, loadShapes, loadModels } from './assets.js';
import { place } from './plating.js';
import { tagged } from './tone.js';
import { cloveGeo } from './food.js';

const TAU = Math.PI * 2;
const store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

/** A crisp-edged fried egg, scanned from a real one: 1.3 across, lying on y = 0. Null until the scan is here. */
export function thaiFriedEgg() {
  const p = pieceOf('krapao_egg'); if (!p) return null;
  const [geo, m] = p, g = new THREE.Group(), o = new THREE.Mesh(geo, kept('krapao_egg_mat', () => { const c = m.clone(); c.side = THREE.DoubleSide; c.envMapIntensity = 1.1; return c; }));
  geo.computeBoundingBox(); o.scale.setScalar(1.3); o.position.y = -geo.boundingBox.min.y * 1.3; g.add(o); return g;
}

/** The same egg frying in a pan, 1.5 across and bent to the metal below it (`floor(r)`), as [geometry, material]. `userData.done` is how far it is cooked. Null until the scan is here. */
export function fryingEgg(floor, name = '') {
  const p = pieceOf('krapao_egg'); if (!p) return null;
  return [kept('krapao_egg_pan' + name, () => { const g = p[0].clone().scale(1.5, 1.5, 1.5), a = g.attributes.position; g.computeBoundingBox(); const y0 = g.boundingBox.min.y, thick = new Float32Array(a.count); for (let i = 0; i < a.count; i++) { thick[i] = a.getY(i) - y0; a.setY(i, thick[i] + floor(Math.hypot(a.getX(i), a.getZ(i)))); } g.setAttribute('thick', new THREE.BufferAttribute(thick, 1)); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }),
    kept('krapao_egg_pan_mat', () => cooksRaw(p[1].clone())), 1, 1, 0];
}
/** The scanned egg, from just cracked to fried: `userData.done` 0 is a clear runny white round a wet yolk, lying flat; it turns white from the thin edge inwards, and only then browns into the egg of the scan. */
function cooksRaw(c) {
  c.side = THREE.DoubleSide; c.envMapIntensity = 1.1; c.transparent = true; const done = c.userData.done = { value: 0 };
  c.onBeforeCompile = (s) => {
    s.uniforms.uDone = done;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float thick; uniform float uDone; varying vec2 vEggAt;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{ vEggAt = position.xz; float d = length(position.xz - vec2(-0.03, 0.08)), y = smoothstep(0.42, 0.2, d), up = smoothstep(0.15, 0.85, uDone);
  transformed.y -= thick * (1.0 - up) * mix(0.72, 0.1, y); transformed.xz *= 1.0 + 0.07 * (1.0 - up) * (1.0 - y); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float uDone; varying vec2 vEggAt; float eggSet, eggYolk;
float eh(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float en(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(eh(i), eh(i + vec2(1, 0)), f.x), mix(eh(i + vec2(0, 1)), eh(i + 1.0), f.x), f.y); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 t = diffuseColor.rgb; float d = length(vEggAt - vec2(-0.03, 0.08)), n = en(vEggAt * 6.0) * 0.6 + en(vEggAt * 15.0) * 0.4;
  eggYolk = smoothstep(0.46, 0.36, d) * smoothstep(0.42, 0.7, (t.r - t.b) / max(t.r, 0.05));
  float deep = 1.0 - smoothstep(0.3, 0.72, d), late = smoothstep(0.6, 1.0, uDone);
  eggSet = smoothstep(0.0, 0.32, uDone * 1.55 - deep * 0.62 - n * 0.34 - 0.06);
  vec3 white = vec3(0.86, 0.82, 0.72) * (0.9 + 0.1 * n), clear = vec3(0.62, 0.5, 0.3);
  vec3 w = mix(mix(clear, white, eggSet), t, late), y = mix(vec3(0.95, 0.36, 0.015), t, 0.35 + 0.65 * late);
  diffuseColor.rgb = mix(w, y, eggYolk);
  float a = mix(0.2 + 0.28 * smoothstep(0.45, 0.8, n) + 0.14 * deep, 1.0, eggSet); diffuseColor.a = mix(a, 1.0, max(eggYolk, late)); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(0.1, 0.3, eggSet), roughnessFactor, smoothstep(0.55, 1.0, uDone) * (1.0 - 0.6 * eggYolk));');
  };
  return c;
}

const SEA = 0.265, inside = (y) => 0.262 + 0.68 * (y - 0.1); // how high the sauce stands in the cup, and how wide the cup is inside at a height, of its width
/** One chilli seed: a small flat round with a blunt tip, 1 across. */
const seedGeo = () => kept('pnp_seed_geo', () => { const s = new THREE.SphereGeometry(0.5, 10, 6), p = s.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x > 0 ? x * 1.25 : x, p.getY(i) * 0.36, p.getZ(i) * (x > 0 ? 1 - x * 0.7 : 1)); } s.computeVertexNormals(); return s; });
/** A small white cup of clear amber fish sauce, full of chopped red and green chilli, sliced garlic and loose chilli seeds, at different depths. */
export function prikNamPla(w, sliceOf) {
  const g = new THREE.Group(), bowl = pieceOf('ramekin'); if (!bowl) return g;
  const porcelain = kept('white_ceramic_cup', () => new THREE.MeshPhysicalMaterial({ color: '#f3eee4', roughness: 0.18, clearcoat: 0.82, clearcoatRoughness: 0.12, envMapIntensity: 1.15 }));
  const b = bowl[0].boundingBox ?? (bowl[0].computeBoundingBox(), bowl[0].boundingBox), o = new THREE.Mesh(bowl[0], porcelain);
  o.scale.setScalar(w); o.position.y = -b.min.y * w; o.castShadow = o.receiveShadow = true; g.add(tagged(o, 'tool:ramekin'));
  // the sauce: an amber bottom, a clear layer that only stains what is seen through it, and the shine on top
  const disc = kept('pnp_disc', () => new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2));
  const layer = (y, r, order, mat) => { const l = new THREE.Mesh(disc, mat); l.scale.setScalar(r * w); l.position.y = y * w; l.renderOrder = order; g.add(tagged(l, 'item:fish')); };
  layer(0.12, inside(0.12), 0, kept('pnp_deep', () => new THREE.MeshStandardMaterial({ color: '#8a4a10', roughness: 1, envMapIntensity: 0.2 })));
  layer(SEA, inside(SEA) + 0.004, 2, kept('pnp_stain', () => new THREE.MeshBasicMaterial({ color: '#d98a34', transparent: true, depthWrite: false, toneMapped: false, blending: THREE.MultiplyBlending, premultipliedAlpha: true })));
  layer(SEA + 0.001, inside(SEA) + 0.004, 3, kept('pnp_shine', () => new THREE.MeshPhysicalMaterial({ color: '#000000', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, roughness: 0.1, specularIntensity: 0.5, envMapIntensity: 0.4 })));
  // chopped small and packed close, as it is made: id, how many, size, thickness of that, turn, the share at the surface, how far a piece may tip
  const clove = [cloveGeo(), [kept('pnp_garlic', () => new THREE.MeshPhysicalMaterial({ color: '#ffeccb', vertexColors: true, roughness: 0.3, clearcoat: 0.4, envMapIntensity: 0.5 }))]], seed = [seedGeo(), [kept('pnp_seed', () => new THREE.MeshPhysicalMaterial({ color: '#f3dfa6', roughness: 0.35, clearcoat: 0.4, envMapIntensity: 0.5 }))]];
  for (const [id, n, size, thick, k0, top, tip] of [['chili', 66, 0.041, 1.0, 0, 0.6, 1.5], ['green_chili', 52, 0.039, 1.0, 1.1, 0.6, 1.5], ['garlic', 34, 0.1, 0.36, 2.3, 0.85, 0.6], ['seed', 230, 0.023, 1, 4.1, 0.95, 0.8]]) {
    const [geo, m] = id === 'garlic' ? clove : id === 'seed' ? seed : sliceOf(id, id === 'chili' ? '#ff7a5c' : '#b8d878'), im = new THREE.InstancedMesh(geo, m.length > 1 ? m : m[0], n), t = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = i * 2.39996 + k0 + hash(i, k0, 3) * 0.9, up = hash(i, k0, 5) < top, y = up ? SEA + (id === 'seed' ? 0.004 + 0.024 * hash(i, k0, 7) * (1 - i / n) : id === 'garlic' ? 0.016 + 0.018 * hash(i, k0, 7) : -0.016 + 0.016 * hash(i, k0, 7)) : 0.16 + 0.08 * hash(i, k0, 8), d = w * (inside(y) - 0.012 - size * 0.7) * Math.sqrt((i + 0.5) / n);
      t.position.set(Math.cos(a) * d, w * y, Math.sin(a) * d);
      t.rotation.set((hash(i, k0, 9) - 0.5) * tip, hash(i, k0, 11) * TAU, (hash(i, k0, 13) - 0.5) * tip); t.scale.setScalar(w * size * (0.75 + 0.5 * hash(i, k0, 15))); t.scale.y *= thick; t.updateMatrix(); im.setMatrixAt(i, t.matrix); }
    im.castShadow = id !== 'seed'; im.receiveShadow = true; g.add(tagged(im, 'item:' + (id === 'seed' ? 'chili' : id)));
  }
  return g;
}

/** Places the prik nam pla dipping cup and Thai stainless fork & spoon cleanly beside the Pad Krapao plate. */
export function krapaoSides(g, sliceOf) {
  // 1. Prik nam pla dipping cup (top-right beside the plate, matching reference photo 1)
  const pnp = place('prik_nam_pla', { x: 2.26, z: -1.16, size: 0.84 });
  if (!pnp.off) {
    const cup = prikNamPla(pnp.size, sliceOf);
    cup.position.set(pnp.x, 0, pnp.z);
    cup.name = 'side'; cup.userData.put = 'prik_nam_pla';
    g.add(cup);
  }
  // 2. Stainless steel fork & spoon side by side on the right (handles facing the diner, matching reference photo 1)
  const layCutlery = () => {
    const p = partsOf('cutlery'); if (!p) return;
    if (g.children.some((c) => c.userData.put === 'fork' || c.userData.put === 'spoon')) return;
    const steel = kept('krapao_steel', () => new THREE.MeshStandardMaterial({ color: '#d8dde2', metalness: 1, roughness: 0.18, envMapIntensity: 1.3 }));
    for (const [k, x, z, turn, size] of [['fork', 2.22, 0.66, -0.26, 4.4], ['spoon', 2.58, 0.82, -0.26, 4.4]]) {
      const part = p[k]; if (!part) continue;
      const at = place(k, { x, z, turn, size }); if (at.off) continue;
      const geo = kept('kp_c_' + k, () => { const e = part.clone(); e.computeBoundingBox(); const c = e.boundingBox.getCenter(new THREE.Vector3()); e.translate(-c.x, -e.boundingBox.min.y, -c.z); e.computeBoundingBox(); return e; });
      const o = new THREE.Mesh(geo, steel);
      o.scale.setScalar(at.size); o.rotation.y = at.turn; o.position.set(at.x, 0.002, at.z);
      o.castShadow = o.receiveShadow = true; o.name = 'side'; o.userData.put = k; o.userData.piece = k; o.userData.tone = 'tool:' + k;
      g.add(o);
    }
  };
  layCutlery();
  if (!partsOf('cutlery')) loadShapes(['cutlery']).then(layCutlery);
  if (!pieceOf('ramekin')) loadModels(['ramekin']);
}
