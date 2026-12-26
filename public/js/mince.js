// Chopping again over slices that are thin already: where the knife keeps falling, the slices turn into a heap of bits, finer with every chop.
import * as THREE from 'three';
import { ITEMS } from './dishes.js';
import { ZONES, FINEST } from './rules.js';

/** How much of the outside shows among the bits, and a stalk's green leaves: from which part of its length on, and their colour. */
const RIND = { carrot: 0.45, kale: 0.3, pork_mince: 0.26, chicken_mince: 0.22, beef_mince: 0.24 }, GREEN = { spring_onion: [0.38, '#3f8a2c'], lemongrass: [0.75, '#93a858'] }, DEEP = { carrot: ['#e8691a', '#f58a2c'], pork_mince: ['#f5ddd6', '#d8887c'], chicken_mince: ['#fbe6d8', '#eab8a4'], beef_mince: ['#dfb5ad', '#962e2a'] };

const MOST = 1500, CELL = 0.06, mix = (a, b, t) => a + (b - a) * t, box = new THREE.Box3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
const seeded = (n) => () => { n = (n + 0x6d2b79f5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** One bit: a small block whose corners are a little off, so no two sides are quite square. */
let bit; const block = () => (bit ??= (() => { const g = new THREE.BoxGeometry(1, 1, 1), A = g.attributes.position; for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), k = Math.sin(x * 7 + y * 13 + z * 23); A.setXYZ(i, x * (0.92 + 0.12 * k), y * (0.94 - 0.1 * k), z * (0.93 + 0.1 * Math.sin(k * 9))); } g.computeVertexNormals(); return g; })());
let stuff; const wet = () => (stuff ??= new THREE.MeshPhysicalMaterial({ color: '#fff', roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }));

/** `g`: the sliced food from cutting.js. `fine`: how often each stretch of it was chopped again. `cross`: it was cut both ways, so the bits are cubes. `old`: the food before this chop. */
export function mince(g, fine, id, cross, old) {
  for (const p of g.children) p.visible = true;
  if (!fine?.some(Boolean)) return g;
  const D = g.userData, was = old?.userData.minced ?? [], bits = [], cubes = !!cross?.length, [, , skin, inner = skin] = DEEP[id] ? [0, 0, ...DEEP[id]] : ITEMS[id], leafy = GREEN[id], leaf = new THREE.Color(leafy?.[1]), out = new THREE.Color(skin), inside = new THREE.Color(inner);
  D.minced = [...fine]; g.updateMatrixWorld(true);
  const parts = g.children.filter((p) => { const u = p.userData; u.zone = Math.min(ZONES - 1, Math.floor(((u.e0 + u.e1) / 2) * ZONES)); return fine[u.zone] && u.e1 - u.e0 < 0.12; });
  if (!parts.length) return g;
  const map = new Map(), each = Math.floor(MOST / Math.max(parts.length, 6));
  for (const p of parts) {
    const u = p.userData, n = Math.min(FINEST, fine[u.zone]), r = seeded(Math.round(u.e0 * 9973) + 7), size = Math.max(0.062, (cubes ? 0.17 : 0.18) * 0.85 ** (n - 1)); p.visible = false;
    box.setFromObject(p); const wide = box.max.z - box.min.z, z0 = (box.max.z + box.min.z) / 2, H = Math.min(u.H, box.max.y + 0.1), V = u.w * u.H * wide * 0.62, count = Math.max(4, Math.min(each, Math.round(V / (size ** 3 * (cubes ? 1 : 0.7)))));
    const fresh = fine[u.zone] !== (was[u.zone] ?? 0), slide = u.from.x - u.x, reach = Math.max(u.w, box.max.x - box.min.x) * (0.55 + 0.05 * n);
    for (let i = 0; i < count; i++) {
      const across = (r() + r() + r()) / 1.5 - 1, x = u.x + (r() + r() - 1) * reach, z = z0 + across * wide * (0.5 + 0.035 * n), k = size * (0.75 + 0.5 * r());
      const s = cubes ? [k, k * (0.85 + 0.3 * r()), k] : [k * (0.9 + 0.9 * r()), k * (0.4 + 0.25 * r()), k * (0.7 + 0.5 * r())], key = Math.round(x / CELL) * 4099 + Math.round(z / CELL), wideBy = Math.max(0, Math.round(s[0] / CELL / 2 - 0.3));
      let under = 0; for (let a = -wideBy; a <= wideBy; a++) for (let b = -wideBy; b <= wideBy; b++) under = Math.max(under, map.get(key + a * 4099 + b) ?? 0);
      const lying = under < 0.01, y = under * 0.86 + s[1] / 2; for (let a = -wideBy; a <= wideBy; a++) for (let b = -wideBy; b <= wideBy; b++) map.set(key + a * 4099 + b, y + s[1] / 2);
      Q.setFromEuler(E.set(lying ? 0 : (r() - 0.5) * 0.9, r() * 6.3, lying ? 0 : (r() - 0.5) * 0.9));
      const rind = r() < (RIND[id] ?? 0.2), green = leafy && (u.e0 + u.e1) / 2 + (r() - 0.5) * 0.16 > leafy[0]; if (green) C.copy(leaf).lerp(out, r() * 0.7); else C.copy(rind ? out : inside).lerp(rind ? inside : out, r() * 0.18); C.multiplyScalar(0.86 + 0.22 * r());
      bits.push({ x, y, z, s, q: Q.clone(), c: C.clone(), fresh, slide, from: [u.x + (x - u.x) * 0.5, y + (H - y) * r() * 0.5, z0 + (z - z0) * 0.8], hop: fresh ? 0.12 * r() : 0 });
    }
  }
  const all = new THREE.InstancedMesh(block().clone(), wet(), bits.length); all.castShadow = all.receiveShadow = true; all.frustumCulled = false; all.geometry.addEventListener('dispose', () => all.dispose());
  bits.forEach((b, i) => all.setColorAt(i, b.c));
  const settle = D.settle, lay = (t) => { const o = 1 - (1 - t) ** 3; bits.forEach((b, i) => { P.set(b.x, b.y, b.z); if (b.fresh) P.set(mix(b.from[0], b.x, o), mix(b.from[1], b.y, o) + b.hop * 4 * o * (1 - o), mix(b.from[2], b.z, o)); P.x += b.slide * (1 - o); all.setMatrixAt(i, M.compose(P, b.q, S.set(...b.s))); }); all.instanceMatrix.needsUpdate = true; };
  D.settle = (t) => { settle(t); lay(t); }; lay(1); g.add(all);
  D.top = Math.max(0.3, ...map.values(), ...g.children.filter((p) => p.userData.w && p.visible).map((p) => (p.userData.side ? p.userData.w + p.userData.H * Math.abs(Math.cos(p.userData.a)) : p.userData.H)));
  return g;
}
