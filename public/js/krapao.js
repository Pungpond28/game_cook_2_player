// Dedicated 3D elements for Pad Krapao: crispy-edged Thai fried egg, prik nam pla dipping cup, fresh basil crown, and Thai fork & spoon.
import * as THREE from 'three';
import { partsOf, pieceOf, loadShapes, loadModels } from './assets.js';
import { place } from './plating.js';
import { tagged } from './tone.js';

const TAU = Math.PI * 2;
const store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };

/** A crisp-edged fried egg, scanned from a real one: 1.3 across, lying on y = 0. Null until the scan is here. */
export function thaiFriedEgg() {
  const p = pieceOf('krapao_egg'); if (!p) return null;
  const [geo, m] = p, g = new THREE.Group(), o = new THREE.Mesh(geo, kept('krapao_egg_mat', () => { const c = m.clone(); c.side = THREE.DoubleSide; c.envMapIntensity = 1.1; return c; }));
  geo.computeBoundingBox(); o.scale.setScalar(1.3); o.position.y = -geo.boundingBox.min.y * 1.3; g.add(o); return g;
}

const SEA = 0.265, inside = (y) => 0.262 + 0.68 * (y - 0.1); // how high the sauce stands in the cup, and how wide the cup is inside at a height, of its width
/** A small white cup of clear brown fish sauce: real slices of chilli and garlic lie in it at different depths, a few break the surface. */
export function prikNamPla(w, sliceOf) {
  const g = new THREE.Group(), bowl = pieceOf('ramekin'); if (!bowl) return g;
  const porcelain = kept('white_ceramic_cup', () => new THREE.MeshPhysicalMaterial({ color: '#f3eee4', roughness: 0.18, clearcoat: 0.82, clearcoatRoughness: 0.12, envMapIntensity: 1.15 }));
  const b = bowl[0].boundingBox ?? (bowl[0].computeBoundingBox(), bowl[0].boundingBox), o = new THREE.Mesh(bowl[0], porcelain);
  o.scale.setScalar(w); o.position.y = -b.min.y * w; o.castShadow = o.receiveShadow = true; g.add(tagged(o, 'tool:ramekin'));
  // two layers of clear brown: the lower one makes what lies deep darker
  const disc = kept('pnp_disc', () => new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2));
  const layer = (y, r, key, props) => { const l = new THREE.Mesh(disc, kept(key, () => new THREE.MeshPhysicalMaterial({ transparent: true, depthWrite: false, ...props }))); l.scale.setScalar(r * w); l.position.y = y * w; l.renderOrder = y > 0.2 ? 3 : 2; g.add(tagged(l, 'item:fish')); };
  layer(0.12, inside(0.12), 'pnp_deep', { color: '#3a1502', opacity: 0.96, roughness: 0.9, specularIntensity: 0, envMapIntensity: 0.2 });
  layer(SEA, inside(SEA) + 0.004, 'pnp_top', { color: '#6a2a00', opacity: 0.62, roughness: 0.14, specularIntensity: 0.35, clearcoat: 0.2, clearcoatRoughness: 0.03, envMapIntensity: 0.3 });
  const thin = 0.5; // the slices of the table are thicker than a cook cuts them for this
  for (const [id, n, size, k0, tint] of [['chili', 26, 0.076, 0, '#ff7a5c'], ['green_chili', 12, 0.07, 1.1, '#b8d878'], ['garlic', 9, 0.06, 2.3, '#fff2d8']]) {
    const [geo, m] = sliceOf(id, tint), im = new THREE.InstancedMesh(geo, m.length > 1 ? m : m[0], n), t = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = i * 2.39996 + k0 + hash(i, k0, 3) * 0.6, up = hash(i, k0, 5) > 0.42, y = up ? SEA - 0.006 + 0.014 * hash(i, k0, 7) : 0.17 + 0.06 * hash(i, k0, 8), d = w * (inside(y) - 0.02 - size * 0.8) * Math.sqrt((i + 0.5) / n);
      t.position.set(Math.cos(a) * d, w * y, Math.sin(a) * d);
      t.rotation.set((hash(i, k0, 9) - 0.5) * 0.9, hash(i, k0, 11) * TAU, (hash(i, k0, 13) - 0.5) * 0.9); t.scale.setScalar(w * size * (0.8 + 0.4 * hash(i, k0, 15))); t.scale.y *= thin; t.updateMatrix(); im.setMatrixAt(i, t.matrix); }
    im.castShadow = im.receiveShadow = true; g.add(tagged(im, 'item:' + id));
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
