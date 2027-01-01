// Everything on the counter: scanned models where there are some (assets.js), otherwise built from simple geometry.
import { beatenEgg } from './beaten.js';
import { groundOf, levelled, ledge, drop, lightAt, restOn, heightAt } from './settle.js';
import * as THREE from 'three';
import { chinaPlate, leafSquare, plateAt } from './china.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ITEMS } from './dishes.js';
import { mat } from './textures.js';
import { omeletGeo, omeletMat } from './omelet.js';
import { dice } from './dice.js';
import { layCuts, snap, layParts, inBin } from './cutting.js';
import { shrimpFlesh, SLIT, X0, LONG } from './prawn.js';
import { real, tileOf, pieceOf, scanOf, bareOf, loadModels, partsOf, loadShapes } from './assets.js';
import { peelBody, mangoBody } from './peel.js';
import { plated, place, mark } from './plating.js';
import { extras } from './extras.js';
import { mince } from './mince.js';
import { riverBody } from './river.js';
import { RAW, friedMeat, groundUp, crumb, looseMeat, nugget, rawPile, worked } from './ground.js';
import { tagged } from './tone.js';
import { served, clove, cloveMat, rosemary, rosemaryMat, makeTray, makeSlate, beside, crown, cookedCut, TRAY } from './steak.js';
export { makeTray, makeSlate, TRAY };
import { thaiFriedEgg, krapaoSides } from './krapao.js';
import { tomyumPlate } from './tomyum.js';
import { somtamPlate } from './somtam.js';
import { noodleGeo, nestGeo, noodleMat, leafGeo as greenGeo, leafMat, vegMat, wedgeGeo, petalGeo, sliceGeo, shredGeo, cutGeo, crumbGeo, crossMat, meatMat, barGeo, flat, made, cloveGeo, crushedGeo } from './food.js';
export { mat };

const TAU = Math.PI * 2, V = (x, y) => new THREE.Vector2(x, y);
export const COBALT = '#1f4fc4', ENAMEL = '#fbfaf5';

const enamel = () => mat(ENAMEL, { roughness: 0.22, side: THREE.DoubleSide });
const blue = () => mat(COBALT, { roughness: 0.25, side: THREE.DoubleSide });
const steel = (c = '#c9ced4') => mat(c, { metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide });
const iron = () => mat('#ffffff', { tex: 'iron', metalness: 0.55, roughness: 0.62, side: THREE.DoubleSide });
const wood = (c = '#a9713f') => mat(c, { roughness: 0.75, tex: 'wood' });

export function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent?.add(m); return m;
}
const lathe = (pts, seg = 40) => new THREE.LatheGeometry(pts.map(([x, y]) => V(x, y)), seg);
const G = {};
const geo = (key, make) => (G[key] ??= make());
const sphere = () => geo('sphere', () => new THREE.SphereGeometry(1, 28, 20));
const lump = () => geo('lump', () => { const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 5 + y * 3) * Math.cos(z * 6 - y * 2); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; });
const GRAIN = [[-1, 0], [-0.94, 0.42], [-0.68, 0.8], [0.02, 1], [0.6, 0.88], [0.92, 0.5], [1, 0]]; // cooked long grain: plump in the middle, rounding off to a narrow tip at both ends, one end a little fuller
/** No two grains are equally long, and one in ten is broken. */
export const lengthOf = (u) => (u < 0.1 ? 0.55 + u * 2 : 0.76 + (u - 0.1) * 0.5);
const grain = () => geo('grain', () => { const g = new THREE.LatheGeometry(GRAIN.map(([y, r]) => new THREE.Vector2(r * 0.0265, y * 0.08)), 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setXYZ(i, p.getX(i) - y * y * 1.9, y, p.getZ(i) * 0.86); } g.computeVertexNormals(); return g; });
const leafGeo = () => geo('leaf', () => {
  const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(0.34, 0.2, 0.34, 0.7, 0, 1); s.bezierCurveTo(-0.34, 0.7, -0.34, 0.2, 0, 0);
  const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.abs(x) * 0.5 + Math.sin(y * Math.PI) * 0.16); }
  g.computeVertexNormals(); return g;
});
const strand = () => geo('strand', () => new THREE.TorusGeometry(0.34, 0.042, 7, 26, 4.6));
const shrimpGeo = () => geo('shrimp', () => {
  const curve = new THREE.CatmullRomCurve3([...Array(9)].map((_, i) => { const a = -0.5 + i * 0.52; return new THREE.Vector3(Math.cos(a) * 0.36, 0, Math.sin(a) * 0.36); }));
  const g = new THREE.TubeGeometry(curve, 36, 0.17, 12), p = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 13) / 36; curve.getPointAt(t, c); const k = (0.32 + 0.68 * Math.sin(Math.min(1, t * 1.25 + 0.18) * Math.PI) ** 0.6) * (1 + 0.07 * Math.sin(t * 46)); p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, p.getY(i) * k, c.z + (p.getZ(i) - c.z) * k); }
  g.computeVertexNormals(); return g;
});
const chiliGeo = () => geo('chili', () => {
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.6, 0, 0), new THREE.Vector3(0, 0, 0.12), new THREE.Vector3(0.6, 0, -0.12));
  const g = new THREE.TubeGeometry(curve, 20, 0.12, 10), p = g.attributes.position, c = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { const t = Math.floor(i / 11) / 20; curve.getPointAt(t, c); const k = Math.min(1, t * 6 + 0.15) * (1 - t) ** 0.55 + 0.02; p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, p.getY(i) * k, c.z + (p.getZ(i) - c.z) * k); }
  g.computeVertexNormals(); return g;
});
const discGeo = () => geo('disc', () => new THREE.CylinderGeometry(1, 1, 1, 28));
const boxGeo = () => geo('box', () => new RoundedBoxGeometry(1, 1, 1, 3, 0.12));
const capsule = () => geo('capsule', () => new THREE.CapsuleGeometry(0.24, 0.8, 8, 18));
const eggGeo = () => geo('egg', () => lathe([...Array(19)].map((_, i) => { const a = (i / 18) * Math.PI; return [Math.sin(a) * 0.36 * (1 + 0.1 * Math.cos(a)), -Math.cos(a) * 0.46]; }), 28));

const scaled = (m, x, y = x, z = x) => { m.scale.set(x, y, z); return m; };
const turn = (m, x = 0, y = 0, z = 0) => { m.rotation.set(x, y, z); return m; };
function seeded(id) { let s = 7; for (const c of id) s = (s * 31 + c.charCodeAt(0)) | 0; return () => ((s = (Math.imul(s, 1103515245) + 12345) | 0) >>> 8 & 0xffff) / 65536; }

// Shapes of our own (food.js, made): heaped up [how many, how big], or laid side by side [how many, how long, how far apart].
const HEAP = { pork_mince: [42, 0.36], chicken_mince: [42, 0.36], beef_mince: [42, 0.36], pounded: [34, 0.34], satay_paste: [34, 0.34], sour_paste: [34, 0.34], cashew: [40, 0.34], sesame: [420, 0.1], mung: [360, 0.12], toasted_rice: [340, 0.13], macaroni: [44, 0.36], penne: [34, 0.42], pork_rind: [16, 0.55], fried_shallot: [44, 0.32], fried_garlic: [90, 0.2], olive: [26, 0.32], squid: [9, 0.62] };
const LAID = { chili: [6, 1.15, 0.19], green_chili: [6, 1.15, 0.19], fried_chili: [7, 1.05, 0.17], long_bean: [9, 1.9, 0.07], asparagus: [7, 1.7, 0.16], corn: [2, 1.6, 0.52], baby_corn: [5, 1.25, 0.23] };
const painted = (id) => mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: { chili: 0.16, green_chili: 0.16, olive: 0.2, corn: 0.28, baby_corn: 0.4, squid: 0.24, pork_mince: 0.36, beef_mince: 0.36, chicken_mince: 0.36, pounded: 0.3 }[id] ?? 0.55 });
function pile(id) {
  const g = new THREE.Group(), r = seeded(id), [n, s, gap] = HEAP[id] ?? LAID[id], k = new THREE.InstancedMesh(made(id), painted(id), n), o = new THREE.Object3D(); o.rotation.order = 'YXZ';
  if (id === 'squid') r();
  for (let i = 0; i < n; i++) {
    if (gap) { const row = Math.ceil(n * 0.6), top = i >= row; o.position.set((r() - 0.5) * 0.12, s * { corn: 0.17, baby_corn: 0.09, asparagus: 0.055, long_bean: 0.03 }[id] || s * 0.075, ((top ? i - row + 0.5 : i) - (row - 1) / 2) * gap); if (top) o.position.y *= 2.7; o.rotation.set(r() * 0.5, (r() - 0.5) * (gap > 0.15 && n > 2 ? 0.45 : 0.12), 0); }
    else { const t = i * 2.4, d = Math.sqrt((i + 0.5) / n), h = 0.36 * (1 - d * d); o.position.set(Math.cos(t) * d * 0.62, s * 0.16 + h * (0.55 + 0.45 * r()), Math.sin(t) * d * 0.62); if (id === 'squid') { o.position.set((i % 3 - 1) * 0.46 + (r() - 0.5) * 0.1, 0.1 + (i > 5 ? 0.17 : 0), (i > 5 ? 0 : i > 2 ? 0.3 : -0.3) + (r() - 0.5) * 0.08); o.rotation.set((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.4); } else o.rotation.set(-Math.PI / 2 + (r() - 0.5) * 1.3, r() * TAU, r() * TAU); }
    o.scale.setScalar(s * (0.88 + r() * 0.24)); o.updateMatrix(); k.setMatrixAt(i, o.matrix);
  }
  k.castShadow = k.receiveShadow = true; g.add(k); return g;
}
/** A raw ingredient, about 1.5 wide, sitting on y = 0. */
export function makeItem(...a) { return tagged(makeItemOf(...a), 'item:' + a[0]); }
function makeItemOf(id) {
  if (RAW[id]) return rawPile(id);
  const scan = real(id); if (scan) return scan;
  if (id === 'rosemary') { const g = new THREE.Group(); for (const [x, z, a] of [[-0.05, -0.16, 0.5], [0.05, 0.02, 0.85], [0, 0.2, 0.3]]) { const o = mesh(rosemary(), rosemaryMat(), x, 0.03, z, g); o.rotation.set(0, a, 0); } return g; }
  if (HEAP[id] || LAID[id]) return pile(id);
  const [, shape, a, b = a] = ITEMS[id], g = new THREE.Group(), r = seeded(id), m = mat(a), inner = mat(b);
  const stem = (x, y, z) => { for (let i = 0; i < 5; i++) turn(scaled(mesh(leafGeo(), mat('#3f7d2e', { side: THREE.DoubleSide }), x, y, z, g), 0.24), -1.2, (i / 5) * TAU, 0, (turn.o = 'YXZ')).rotation.order = 'YXZ'; };
  switch (shape) {
    case 'ball': {
      const k = ['garlic', 'shallot', 'strawberry', 'lime', 'eggplant'].includes(id) ? 0.36 : 0.5;
      const skin = mat(a, { roughness: 0.32, tex: 'skin' });
      const berry = () => geo('berry', () => lathe([[0, -1], [0.3, -0.82], [0.62, -0.42], [0.88, 0.1], [0.96, 0.5], [0.78, 0.85], [0.35, 0.98], [0, 1]]));
      const one = (x, z) => { scaled(mesh(id === 'strawberry' ? berry() : sphere(), skin, x, k * 0.92, z, g), k, k * 0.92, k); if (['garlic', 'shallot', 'onion'].includes(id)) mesh(geo('tip', () => new THREE.ConeGeometry(0.09, 0.28, 10)), skin, x, k * 1.9, z, g); };
      one(-k * 0.85, -k * 0.3); if (k < 0.5) one(k * 0.5, -k * 1.1);
      const half = new THREE.Group(); half.position.set(k * 0.95, k * 0.62, k * 0.55); half.rotation.set(0.95, 0.1, -0.12); g.add(half);
      scaled(mesh(geo('half', () => new THREE.SphereGeometry(1, 28, 12, 0, TAU, Math.PI / 2, Math.PI / 2)), skin, 0, 0, 0, half), k);
      turn(scaled(mesh(geo('circle', () => new THREE.CircleGeometry(1, 28)), inner, 0, 0.004, 0, half), k), -Math.PI / 2);
      if (id === 'avocado') scaled(mesh(sphere(), mat('#7a4a26', { roughness: 0.3 }), 0, 0.02, 0, half), 0.2);
      else if (id !== 'potato' && id !== 'garlic') for (let i = 0; i < 7; i++) { const t = (i / 7) * TAU; scaled(mesh(sphere(), mat(new THREE.Color(b).lerp(new THREE.Color(a), 0.55).getStyle()), Math.cos(t) * k * 0.55, 0.006, Math.sin(t) * k * 0.55, half), k * 0.13, 0.01, k * 0.2).rotation.y = -t + Math.PI / 2; }
      if (['tomato', 'strawberry', 'eggplant', 'bell'].includes(id)) stem(-k * 0.85, k * 1.82, -k * 0.3);
      break;
    }
    case 'root': {
      const body = geo(`root${id === 'corn' || id === 'baby_corn'}`, () => lathe([...Array(15)].map((_, i) => { const t = i / 14; return [0.27 * Math.sin(Math.min(1, t * 1.7 + 0.02) * Math.PI / 2) * (1 - 0.35 * (1 - t)) * Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.42) ** 6 * (t > 0.6))) + 0.004, (t - 0.5) * 1.6]; }), 22));
      for (const [x, z, ry, k] of [[-0.1, -0.28, 0.25, 1], [0.12, 0.26, -0.2, 0.92]]) { const p = new THREE.Group(); p.position.set(x, 0.27 * k, z); p.rotation.y = ry; p.scale.setScalar(k); g.add(p); turn(mesh(body, mat(a, { roughness: 0.42, tex: 'skin' }), 0, 0, 0, p), 0, 0, -Math.PI / 2); if (id === 'carrot' || id === 'corn' || id === 'pineapple') for (let i = 0; i < 4; i++) turn(scaled(mesh(leafGeo(), mat(id === 'corn' ? '#9cc861' : '#4b9636', { side: THREE.DoubleSide }), 0.72, 0, 0, p), 0.5), (i / 4) * TAU, 0, -1.35); }
      break;
    }
    case 'stalk': for (let i = 0; i < 6; i++) { const p = new THREE.Group(); p.position.set((r() - 0.5) * 0.14, 0.08 + (i > 3 ? 0.13 : 0), (i % 4 - 1.5) * 0.17); p.rotation.y = (r() - 0.5) * 0.2; g.add(p);
      turn(mesh(geo('rod', () => new THREE.CylinderGeometry(0.075, 0.085, 1.1, 10)), m, 0.28, 0, 0, p), 0, 0, Math.PI / 2); turn(mesh(geo('rod2', () => new THREE.CylinderGeometry(0.085, 0.1, 0.55, 10)), inner, -0.54, 0, 0, p), 0, 0, Math.PI / 2);
      if (id === 'asparagus') turn(scaled(mesh(sphere(), m, 0.86, 0, 0, p), 0.17, 0.09, 0.09)); } break;
    case 'chili': for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set((r() - 0.5) * 0.2, 0.12 + (i === 3 ? 0.17 : 0), (i % 3 - 1) * 0.34); p.rotation.y = (r() - 0.5) * 0.7; g.add(p); mesh(chiliGeo(), mat(a, { roughness: 0.22 }), 0, 0, 0, p); turn(mesh(geo('cstem', () => new THREE.CylinderGeometry(0.03, 0.04, 0.24, 8)), mat('#4b8a34'), -0.68, 0, 0, p), 0, 0, Math.PI / 2); } break;
    case 'leaf': for (let i = 0; i < 11; i++) { const l = scaled(mesh(greenGeo(id), leafMat(id), 0, 0.05 + i * 0.03, 0.05, g), 0.72 + r() * 0.25); l.rotation.order = 'YXZ'; l.rotation.set(-1.25 + r() * 0.4, i * 2.4, 0); } break;
    case 'slab': {
      const body = geo('slab', () => { const g2 = new RoundedBoxGeometry(1.5, 0.36, 0.95, 5, 0.17), p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) * (1 - 0.22 * x)); p.setY(i, p.getY(i) + 0.03 * Math.sin(x * 4)); } g2.computeVertexNormals(); return g2; });
      for (const [y, ry] of id === 'bacon' ? [[0.1, 0.1], [0.26, -0.15]] : [[0.19, 0.12]]) { const s = turn(mesh(body, mat(a, { roughness: 0.55, tex: 'meat' }), 0, y, 0, g), 0, ry); if (id === 'bacon') s.scale.y = 0.45; for (let i = 0; i < 4; i++) turn(scaled(mesh(sphere(), inner, -0.48 + i * 0.32, 0.17, (r() - 0.5) * 0.1, s), 0.035, 0.03, 0.34), 0, 0.35, 0); } break;
    }
    case 'sausage': if (id === 'chashu') { for (let i = 0; i < 4; i++) turn(scaled(mesh(...bitsOf(id).slice(0, 2), (i - 1.5) * 0.3, 0.16 + i * 0.05, (i % 2 - 0.5) * 0.16, g), 0.52, 0.09, 0.52), 0.1, i, -0.28); break; } if (id === 'crab') { for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set((i - 1) * 0.06, i === 2 ? 0.42 : 0.14, [-0.24, 0.24, 0][i]); p.rotation.y = [0.12, -0.08, 0.25][i]; g.add(p); scaled(mesh(boxGeo(), inner, 0, 0, 0, p), 1.25, 0.24, 0.3); scaled(mesh(boxGeo(), mat(a, { roughness: 0.4 }), 0, 0.11, 0, p), 1.26, 0.09, 0.31); } break; } for (let i = 0; i < 2; i++) { turn(mesh(capsule(), mat(a, { roughness: 0.3 }), -0.05, 0.24, -0.27 + i * 0.54, g), 0, 0.1 - i * 0.25, Math.PI / 2, 0).rotation.order = 'YXZ'; } for (let i = 0; i < 2; i++) turn(scaled(mesh(discGeo(), inner, 0.62, 0.05 + i * 0.09, 0.02, g), 0.24, 0.08, 0.24), 0, 0, 0.1); break;
    case 'mince': for (let i = 0; i < 26; i++) { const t = r() * TAU, d = Math.sqrt(r()) * 0.6; scaled(mesh(crumbGeo(), i % 4 ? mat(a, { roughness: 0.42, tex: 'meat' }) : mat(new THREE.Color(a).lerp(new THREE.Color('#fff'), 0.3).getStyle(), { roughness: 0.42 }), Math.cos(t) * d, 0.12 + (0.6 - d) * 0.55 * r(), Math.sin(t) * d, g), 0.15 + r() * 0.05); } break;
    case 'shrimp': for (let i = 0; i < 4; i++) { const s = turn(mesh(shrimpGeo(), mat(a, { roughness: 0.35 }), (i % 2 - 0.5) * 0.75, 0.16 + (i > 2 ? 0.08 : 0), (i > 1 ? 0.5 : -0.4) * 0.8, g), 0, r() * 3); turn(scaled(mesh(leafGeo(), mat('#e2492a', { side: THREE.DoubleSide }), 0.28, 0, -0.16, s), 0.32), -1.57, 0, -2.6); } break;
    case 'squid': for (let i = 0; i < 6; i++) turn(mesh(geo('ring', () => new THREE.TorusGeometry(0.25, 0.085, 10, 26)), mat(a, { roughness: 0.3 }), (i % 3 - 1) * 0.46, 0.1 + (i % 2) * 0.09, (i > 2 ? 0.27 : -0.27), g), Math.PI / 2 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.3); break;
    case 'shroom': for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set((i % 2 - 0.5) * 0.72, 0, (i > 1 ? 0.32 : -0.32)); p.rotation.set(i === 3 ? 0.5 : 0, 0, (r() - 0.5) * 0.3); g.add(p); mesh(geo('stemm', () => new THREE.CylinderGeometry(0.11, 0.14, 0.32, 14)), inner, 0, 0.16, 0, p); mesh(geo('cap', () => lathe([[0, 0], [0.27, 0], [0.34, 0.05], [0.31, 0.16], [0.2, 0.27], [0, 0.32]], 24)), m, 0, 0.27, 0, p); } break;
    case 'cube': for (let i = 0; i < 5; i++) turn(scaled(mesh(boxGeo(), i % 2 ? inner : m, (i > 2 ? i - 3.5 : i - 1) * 0.48, i > 2 ? 0.62 : 0.21, (r() - 0.5) * 0.25, g), 0.42), 0, (r() - 0.5) * 0.5); break;
    case 'nuts': for (let i = 0; i < 30; i++) { const t = r() * TAU, d = Math.sqrt(r()) * 0.6; turn(scaled(mesh(sphere(), i % 3 ? m : mat(new THREE.Color(a).multiplyScalar(0.86).getStyle()), Math.cos(t) * d, 0.1 + (0.6 - d) * 0.5 * r(), Math.sin(t) * d, g), id === 'fish_ball' ? 0.17 : 0.15, id === 'fish_ball' ? 0.17 : 0.1, id === 'fish_ball' ? 0.17 : 0.1), r() * 3, r() * 3); } break;
    case 'rice': { scaled(mesh(sphere(), m, 0, 0, 0, g), 0.66, 0.42, 0.66); const n = new THREE.InstancedMesh(grain(), m, 260), o = new THREE.Object3D(); for (let i = 0; i < 260; i++) { const t = r() * TAU, u = r(), s = Math.sqrt(1 - u * u); o.position.set(Math.cos(t) * s * 0.68, u * 0.44 + 0.01, Math.sin(t) * s * 0.68); o.rotation.set(r() * 6, r() * 6, r() * 6); o.updateMatrix(); n.setMatrixAt(i, o.matrix); } n.castShadow = true; g.add(n); break; }
    case 'noodle': for (let i = 0; i < 15; i++) turn(mesh(noodleGeo(id), noodleMat(id), (r() - 0.5) * 0.42, 0.06 + i * 0.022, (r() - 0.5) * 0.42, g), Math.PI / 2 + (r() - 0.5) * 0.4, (r() - 0.5) * 0.4, r() * 6).scale.setScalar(0.66 + r() * 0.24); break;
    case 'egg': for (let i = 0; i < 3; i++) turn(mesh(eggGeo(), mat(a, { roughness: 0.4 }), [-0.36, 0.36, 0][i], 0.35, [-0.18, -0.18, 0.4][i], g), Math.PI / 2 - 0.15, 0, r() * 3); break;
    case 'fried': friedEgg(g); break;
    case 'liquid': { g.add(dishOf(0.82, 0.5)); const l = mesh(new THREE.CircleGeometry(0.72, 36), mat(a, { roughness: 0.12 }), 0, 0.36, 0, g); l.rotation.x = -Math.PI / 2; break; }
    case 'bread': if (id === 'dough' || id === 'tortilla') { const k = id === 'dough' ? 1 : 3; for (let i = 0; i < k; i++) turn(scaled(mesh(discGeo(), i % 2 ? inner : m, i * 0.05, 0.07 + i * 0.09, -i * 0.04, g), 0.82, k === 1 ? 0.14 : 0.05, 0.82), 0, i); break; }
      mesh(geo('bunB', () => lathe([[0, 0], [0.56, 0], [0.62, 0.08], [0.6, 0.2], [0, 0.2]])), inner, 0, 0, 0, g); mesh(geo('bunT', () => lathe([[0, 0], [0.62, 0], [0.66, 0.08], [0.55, 0.32], [0.32, 0.46], [0, 0.5]])), mat(a, { roughness: 0.35 }), 0.05, 0.22, -0.02, g); break;
  }
  return g;
}
function friedEgg(g) {
  const w = geo('white', () => { const g2 = new THREE.SphereGeometry(1, 40, 14), p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), t = Math.atan2(z, x), k = 0.72 * (1 + 0.1 * Math.sin(t * 3 + 1) + 0.06 * Math.sin(t * 7)); p.setXYZ(i, x * k, p.getY(i) * 0.07 + 0.05, z * k); } g2.computeVertexNormals(); return g2; });
  mesh(w, mat('#fffaf0', { roughness: 0.3 }), 0, 0, 0, g); scaled(mesh(sphere(), mat('#ffab14', { roughness: 0.18 }), 0.04, 0.12, 0, g), 0.27, 0.17, 0.27);
}

/** Small pieces of an ingredient for the pan: geometry, material, how many and how big. */
const lying = (rx = 0, j = 0.7) => ({ rx, j });
// [geometry, material, how many, size, how it lies]
// Small things keep their own scan in the pan: how many, how long, how they lie.
const WHOLE = { shrimp: [8, 0.58, 0.5], river_prawn: [2, 1.6, 0.12], tomato: [10, 0.54, 0.6], cucumber: [14, 0.42, 0.5], dried_shrimp: [16, 0.26, 1.6], peanut: [16, 0.26, 1.6], blueberry: [12, 0.22, 1.6], strawberry: [6, 0.42, 1.6], mushroom: [8, 0.42, 1.8], shiitake: [7, 0.5, 0.9], kaffir: [9, 0.5, 0.9], bacon: [7, 0.8, 0.5],
  tofu: [11, 0.27, 1.6], crab: [7, 0.55, 0.6], baby_corn: [8, 0.5, 0.6], asparagus: [8, 0.62, 0.5], long_bean: [20, 0.55, 0.5], sprout: [26, 0.8, 0.6], cashew: [18, 0.27, 1.6], macaroni: [24, 0.3, 1.6], penne: [24, 0.36, 1.6], olive: [12, 0.24, 1.6], fish_ball: [8, 0.34, 1.6], pork_rind: [10, 0.42, 1], seaweed: [8, 0.5, 0.7], butter: [2, 0.45, 0.4],
  squid: [9, 0.52, 0.4], mozzarella: [8, 0.44, 0.3], chashu: [6, 0.62, 0.3], tortilla: [3, 1.4, 0.12], dough: [1, 2.3, 0], fried_chili: [6, 0.6, 1.2], kale: [14, 0.72, 0.9], spinach: [14, 0.62, 0.9], morning_glory: [16, 0.95, 0.5], basil: [26, 0.4, 0.9], sweet_basil: [16, 0.42, 0.9], coriander: [10, 0.45, 0.9], boiled_egg: [4, 0.6, 0.4], roll: [4, 0.6, 0.6],
  ...Object.fromEntries([[['pork_mince', 'chicken_mince', 'beef_mince'], [60, 0.25, 1.6, 0.45]], [['satay_paste', 'sour_paste'], [90, 0.12, 1.6, 0.55]]].flatMap(([ids, v]) => ids.map((id) => [id, v]))) };
const skins = new Map();
const surface = (id, key, o) => { const map = tileOf(id); if (!map) return null; const k = id + key; if (!skins.has(k)) skins.set(k, new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, side: THREE.DoubleSide, ...o })); return skins.get(k); };
// How much of each piece a cook would really cut: [how many times as many, how many times the size]. A wok is 34 cm across.
const TRIM = { ham: [2, 0.58], chinese_sausage: [1.9, 0.55], sausage: [2, 0.55], chashu: [1.3, 0.72], garlic: [2, 0.45], onion: [1.9, 0.48], shallot: [1.5, 0.62], bell: [1.9, 0.48], spring_onion: [3, [0.74, 0.44, 0.74]], chive: [3, [0.6, 0.44, 0.6]], lemongrass: [1.7, [0.72, 0.4, 0.72]], chili: [1.8, 0.6], green_chili: [1.8, 0.6], long_bean: [1.4, 0.74], sprout: [1.6, 0.7],
  morning_glory: [1.5, 0.7], kale: [1.3, 0.75], baby_corn: [1.4, 0.8], shiitake: [1.3, 0.75], basil: [1.4, 0.78], sweet_basil: [1.4, 0.78], tofu: [1.7, 0.74], squid: [1.4, 0.7], crab: [1.3, 0.72], fish_ball: [1.2, 0.85],
  eggplant: [1.6, 0.62], avocado: [1.5, 0.62], pumpkin: [1.6, 0.62], potato: [2, 0.5], lime: [1, 0.62], tomato: [1.1, 0.8], peas: [2.2, 0.45], peanut: [1.8, 0.55], cashew: [1.2, 0.78], strawberry: [1.2, 0.8], papaya: [1.7, [0.5, 0.72, 0.5]], mushroom: [1.2, 0.85],
  galangal: [1, 0.8], ginger: [1, 0.8], carrot: [1.6, 0.62], cucumber: [1, 0.85], egg: [2.6, 0.5], rice: [0.95, [0.76, 0.76, 0.86]], brown_rice: [0.95, [0.76, 0.76, 0.86]] };
const TRIMS = { slab: [2, 0.54], mince: [1.9, 0.56] };
export const blockShape = (id) => (meatMat(id, 'face') ? [barGeo(), meatMat(id, 'face')] : null);
/** The pieces of one meat as they were cut on the board: half their size each way, thinnest first. Nothing for foods that are not cut from a block. */
export function blocksOf(id, w) {
  if (!meatMat(id, 'face')) return null; const d = bodyOf(id), nx = (w?.cuts?.length ?? 0) + 1, nz = (w?.cross?.length ?? 0) + 1, ham = id === 'ham', L = ham ? cutLength(id) : d.L, W = ham ? 1.1 : 1.6, H = ham ? 0.95 : 0.72;
  const one = [L / nx, H, W / nz].map((v) => Math.min(0.34, v * 0.2)).sort((a, b) => a - b); return { size: [one[2], one[0], one[1]], n: Math.min(30, nx * nz) };
}
/** Cut finer, the same food makes more pieces; cut coarse, fewer. */
export const manyOf = (cut) => Math.min(2.2, Math.max(0.75, cut ** -1.4));
export function bitsOf(id) {
  const b = wholeBits(id), t = TRIM[id] ?? TRIMS[ITEMS[id][1]]; if (!t) return b; const [k, f] = t, s = b[3], F = Array.isArray(f) ? f : [f, f, f];
  return [b[0], b[1], Math.round(b[2] * k), (Array.isArray(s) ? s : [s, s, s]).map((v, i) => v * F[i]), b[4]];
}
const POUNDABLE = new Set(['chili', 'green_chili', 'garlic', 'shallot', 'lemongrass', 'galangal', 'peanut', 'dried_shrimp', 'long_bean', 'tomato']);
/** Pieces inside a mortar: whole when freshly dropped in (unless already chopped), then coarse crushed chunks (stage 1) and fine moist paste flecks (stage 2). */
export function mortarBits(id, stage = 0, chopped = false) {
  if (!POUNDABLE.has(id)) return bitsOf(id);
  if (stage === 0) {
    if (chopped) return bitsOf(id);
    if (id === 'chili' || id === 'green_chili') {
      const scan = pieceOf(id, true);
      return scan ? [scan[0], scan[1], 5, 0.66, lying(Math.PI / 2, 0.45)] : [made(id), painted(id), 5, 0.68, lying(0, 0.5)];
    }
    if (id === 'garlic') return [cloveGeo(), mat('#ffffff', { vertexColors: true, roughness: 0.28 }), 6, 0.34, lying(0, 0.85)];
    if (id === 'peanut') { const scan = pieceOf('peanut', true); if (scan) return [scan[0], scan[1], 12, 0.26, lying(Math.PI / 2, 0.9)]; }
    if (id === 'dried_shrimp') { const scan = pieceOf('dried_shrimp', true); if (scan) return [scan[0], scan[1], 12, 0.28, lying(0, 1.1)]; }
    if (id === 'shallot') { const scan = pieceOf('shallot', true); if (scan) return [scan[0], scan[1], 4, 0.36, lying(0, 0.7)]; }
    if (id === 'lemongrass') { const scan = pieceOf('lemongrass', true); if (scan) return [scan[0], scan[1], 4, 0.62, lying(Math.PI / 2, 0.5)]; }
    if (id === 'galangal') { const scan = pieceOf('galangal', true); if (scan) return [scan[0], scan[1], 4, 0.42, lying(0, 0.7)]; }
    if (id === 'long_bean') { const scan = pieceOf('long_bean', true); if (scan) return [scan[0], scan[1], 9, 0.64, lying(0, 0.5)]; }
    if (id === 'tomato') { const scan = pieceOf('tomato', true); if (scan) return [scan[0], scan[1], 5, 0.36, lying(0, 0.7)]; }
    return bitsOf(id);
  }
  const fine = stage >= 2;
  const spec = {
    chili: [30, 0.22, 54, 0.14], green_chili: [30, 0.22, 54, 0.14], garlic: [28, 0.2, 50, 0.13],
    shallot: [24, 0.22, 44, 0.14], lemongrass: [22, 0.24, 40, 0.15], galangal: [22, 0.24, 40, 0.15],
    peanut: [24, 0.18, 42, 0.12], dried_shrimp: [24, 0.2, 42, 0.13], long_bean: [22, 0.24, 38, 0.16],
    tomato: [18, 0.26, 32, 0.18],
  }[id];
  return [crushedGeo(id, fine ? 2 : 1), mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: fine ? 0.22 : 0.28 }), fine ? spec[2] : spec[0], fine ? spec[3] : spec[1], { ...lying(0, 1.4), soft: fine ? 0.6 : 0.35 }];
}
let leaf1 = null; // the scan is three upright leaves side by side: the last of them, on its own
function oneLeaf(g) {
  if (leaf1?.from === g) return leaf1.geo; const at = g.attributes.position, ix = g.index?.array ?? Array.from({ length: at.count }, (_, i) => i), keep = [];
  for (let i = 0; i < ix.length; i += 3) if (at.getX(ix[i]) + at.getX(ix[i + 1]) + at.getX(ix[i + 2]) > 0.6) keep.push(ix[i], ix[i + 1], ix[i + 2]);
  const o = g.clone(); o.setIndex(keep); const c = o.toNonIndexed(); c.computeBoundingBox(); const b = c.boundingBox.getSize(new THREE.Vector3()); c.center(); c.scale(...Array(3).fill(1 / Math.max(b.x, b.y, b.z))); leaf1 = { from: g, geo: c }; return c;
}
function wholeBits(id) {
  if (id === 'sticky_rice') return [riceLump(), mat('#fffaf0', { roughness: 0.34, emissive: '#6b6250', emissiveIntensity: 0.55 }), 70, [0.6, 0.46, 0.6], lying(0, 1.6)];
  if (id === 'rosemary') return [rosemary(), rosemaryMat(), 3, 0.95, lying(0, 0.12)];
  if (RAW[id]) { const [n, s, j, soft] = WHOLE[id]; return [crumb(1, 4), looseMeat(id), n, s, { ...lying(0, j), soft }]; }
  const w = WHOLE[id], scan = w && pieceOf(id), flat = id === 'fried_chili' || id === 'kaffir'; if (scan) return [id === 'kaffir' ? oneLeaf(scan[0]) : scan[0], scan[1], w[0], w[1], { ...lying(flat ? Math.PI / 2 : 0, flat ? 0.5 : w[2]), soft: w[3], ...(flat && { sink: id === 'kaffir' ? 0.12 : 0.4 }) }];
  const own = { pork_mince: [34, 0.3], chicken_mince: [34, 0.3], beef_mince: [34, 0.3], pounded: [38, 0.22], satay_paste: [26, 0.24], sour_paste: [26, 0.24], cashew: [18, 0.26], sesame: [130, 0.055], mung: [110, 0.075], toasted_rice: [110, 0.075], macaroni: [30, 0.3], penne: [24, 0.36], pork_rind: [10, 0.42], fried_shallot: [24, 0.24], fried_garlic: [44, 0.13], olive: [12, 0.22], squid: [9, 0.5], fried_chili: [6, 0.6] }[id];
  if (own) return [made(id), painted(id), own[0], own[1], id === 'squid' ? lying(0, 0.4) : lying(0, 1.6)];
  if (id === 'corn') return [made('corn_kernel'), painted(id), 60, 0.1, lying(0, 1.6)];
  if (id === 'chashu') return [sliceGeo(id, ...ITEMS[id].slice(2, 4), ITEMS[id][3]), crossMat(id, '#6b3a1e', '#d9a07c', '#e8bfa0'), 8, [0.34, 0.05, 0.34], lying()];
  const bits = shapeOf(id), [g, , n, s, lie] = bits, meat = ITEMS[id][1] === 'slab' && surface(id, 'cut', { vertexColors: true, roughness: 0.42 });
  if (meat) return [cutGeo(id, '#ffffff', { duck: '#a8623a', beef: '#ffffff', tuna: '#ffffff', ham: '#ffffff', chicken: '#ffffff', salmon: '#ffffff' }[id] ?? '#fff3ea'), meat, n, s, lie];
  if (g.userData.cross) { const [, , a, b = a] = ITEMS[id]; return [g, crossMat(id, id === 'potato' ? '#f0d88f' : a, b, new THREE.Color(b).lerp(new THREE.Color('#fffbe0'), 0.5).getStyle()), n, s, lie]; }
  return bits;
}
let rip = null, soft = null;
/** White in the middle, fading to nothing at the rim: depth without an edge. */
const softDisc = () => { if (soft) return soft; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 128; x.fillStyle = '#000'; x.fillRect(0, 0, 128, 128); const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(0.72, '#ddd'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return (soft = new THREE.CanvasTexture(c)); };
/** Slow uneven swells, so that oil catches the light in patches and not as one flat sheet. */
export const ripple = () => { if (rip) return rip; const N = 256, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = N; const e = x.createImageData(N, N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const u = (i / N) * Math.PI * 2, v = (j / N) * Math.PI * 2, h = 128 + 40 * Math.sin(u * 2 + 1.4 * Math.sin(v * 2)) + 34 * Math.sin(v * 3 + 1.7 * Math.sin(u + 1)) + 20 * Math.sin(u * 5 - v * 4), k = (j * N + i) * 4; e.data[k] = e.data[k + 1] = e.data[k + 2] = h; e.data[k + 3] = 255; } x.putImageData(e, 0, 0); rip = new THREE.CanvasTexture(c); rip.wrapS = rip.wrapT = THREE.RepeatWrapping; return rip; };
/** A liquid lies in the vessel as one pool: [geometry, material, radius, thickness, height above the vessel's foot], or null for solid food. */
const POOL = { pot: [1.44, 0.03, 0.985], fryer: [1.02, 0.16, 0.96], wok: [1.02, 0.04, 0.18], splash: [0.7, 0.03, 0.155], pan: [1.34, 0.05, 0.115], bowl: [1.12, 0.06, 0.26], oven: [1.02, 0.04, 0.5] };
const poolGeo = (round) => geo('pool' + round, () => { const g = (round ? (e) => topUV(e, 1.4) : (e) => e)(lathe([[0, 1], [0.55, 1], [0.86, 0.96], [0.96, 0.72], [1, 0.3], [0.99, 0], [0, 0]].reverse(), 72)), p = g.attributes.position; if (!round) for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 0.95 + 0.028 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 5); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals(); return g; });
/** Curry splits a little as it boils: drops of coloured oil gather on the coconut milk. */
const OIL = { green_mix: '92,124,22', massaman_mix: '150,58,10', stock: '214,120,20' }, oils = {};
const oilOf = (id) => oils[id] ??= (() => {
  const N = 1024, c = document.createElement('canvas'), x = c.getContext('2d'), r = seeded('oil' + id); c.width = c.height = N; x.fillStyle = '#fff'; x.fillRect(0, 0, N, N);
  for (let i = 0; i < 42; i++) { const X = r() * N, Y = r() * N, n = 6 + r() * 16; for (let k = 0; k < n; k++) { const a = r() * 6.28, d = r() ** 0.7 * 88, s = 3 + r() ** 3 * 20; x.beginPath(); x.ellipse(X + Math.cos(a) * d, Y + Math.sin(a) * d, s, s * (0.75 + r() * 0.25), r() * 3, 0, 6.29); x.fillStyle = `rgba(${OIL[id]},${0.3 + r() * 0.3})`; x.fill(); } }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
const surfaceOf = (id) => ({ ...(OIL[id] && { map: oilOf(id) }), bumpMap: ripple(), bumpScale: 2.2, envMapIntensity: 1.25, depthWrite: false, opacity: /coco|coconut|green|milk/.test(id) ? 0.84 : 0.4 });
export function poolOf(id, vessel) {
  const beaten = id === 'egg' && vessel === 'bowl'; if (ITEMS[id][1] !== 'liquid' && !beaten) return null; // eggs are beaten in a bowl, they only set in the heat
  if (beaten) return beatenEgg();
  const splash = id === 'sauce_mix' && (vessel === 'wok' || vessel === 'pan'), [r, h, y] = POOL[splash && vessel === 'wok' ? 'splash' : vessel] ?? POOL.bowl, thick = id === 'batter'; // a few spoons of sauce, not a soup
  return [poolGeo(vessel === 'pot'), new THREE.MeshStandardMaterial({ color: splash ? '#2a1208' : ITEMS[id][2], roughness: thick ? 0.5 : vessel === 'fryer' ? 0.4 : 0.1, transparent: true, opacity: thick || vessel === 'fryer' ? 1 : splash ? 0.8 : 0.93, side: THREE.DoubleSide, ...(vessel === 'pot' && surfaceOf(id)) }), thick ? 0.95 : r, thick ? 0.13 : h, y];
}
/** A sauce being made in the pan: smooth, velvety clearcoat glaze, and cracked pepper shows once it is in. */
export const panSauce = (color) => { const p = crust('panSauce', '#ffffff', [['#17100b', 260, 1, 3.4, 0.9], ['#3a2a1c', 160, 1, 2.4, 0.8]], {}).map, m = new THREE.MeshPhysicalMaterial({ color, roughness: 0.14, clearcoat: 0.88, clearcoatRoughness: 0.12, bumpMap: ripple(), bumpScale: 2.2, envMapIntensity: 1.35, transparent: true, opacity: 0.54 }); m.userData.speckled = () => { if (!m.map) { m.map = p; m.needsUpdate = true; } }; return [geo('panSauce', () => topUV(poolGeo(false).clone(), 2.6)), m]; };
/** The same sauce as a surface that moves: its colour and its thickness come with every point. */
export const broth = () => new THREE.MeshPhysicalMaterial({ vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40, roughness: 0.2, clearcoat: 0.9, clearcoatRoughness: 0.1, bumpMap: ripple(), bumpScale: 0.9, envMapIntensity: 1.25 });
// A soft curd of scrambled egg: folded and rounded, never faceted.
const curd = () => geo('curd', () => { const g = topUV(new THREE.SphereGeometry(1, 22, 16)), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.2 * Math.sin(x * 4 + z * 3 + 1) * Math.cos(z * 4 - y * 2) + 0.1 * Math.sin(x * 9 - z * 6) * Math.cos(y * 7 + z * 5); p.setXYZ(i, x * k, y * k + 0.35 * Math.sin(x * 2.6 + 0.6) * Math.cos(z * 2.2), z * k); } g.computeVertexNormals(); return g; });
function shapeOf(id) {
  const [, shape, a, b = a] = ITEMS[id], ds = { side: THREE.DoubleSide };
  switch (shape) {
    case 'mince': return [crumbGeo(), mat(a, { roughness: 0.45, tex: 'crumb' }), 34, 0.125];
    case 'slab': return [cutGeo(id, new THREE.Color(a).lerp(new THREE.Color(b), 0.5).getStyle(), id === 'duck' ? '#8a4420' : new THREE.Color(b).lerp(new THREE.Color('#fff4e4'), 0.7).getStyle()), vegMat(0.34, 'meat'), 12, 0.3, lying()];
    case 'sausage': if (id === 'ham') return [barGeo(), meatMat('ham', 'face'), 12, [0.2, 0.1, 0.13], lying(0, 1.2)]; return [discGeo(), mat(b), 12, [0.17, 0.08, 0.17]];
    case 'ball': 
      if (id === 'garlic') return [crumbGeo(), mat(b, { roughness: 0.4 }), 26, [0.085, 0.05, 0.07]];
      if (id === 'shallot') return [petalGeo(id, a, '#f6e6ee', 0.5), vegMat(0.3), 20, 0.2];
      if (id === 'onion') return [petalGeo(id, '#fbf6e6', '#e6dcb8', 0.7), vegMat(0.25), 18, 0.36];
      if (id === 'cabbage') return [greenGeo(id), leafMat(id), 13, 0.5, lying(-1.2, 1.2)];
      if (id === 'bell') return [petalGeo(id, a, new THREE.Color(a).lerp(new THREE.Color('#ffe2b0'), 0.35).getStyle(), 0.6), vegMat(0.22), 14, 0.4];
      if (id === 'mozzarella') return [sliceGeo(id, a, b, b), vegMat(0.3), 8, [0.3, 0.1, 0.3], lying()];
      return shape === 'ball' && id !== 'none' ? [wedgeGeo(id, a, b, id === 'avocado' ? '#c9d86a' : new THREE.Color(b).lerp(new THREE.Color('#fff3c4'), 0.5).getStyle(), id === 'tomato' ? 1.15 : undefined), vegMat(0.28), id === 'potato' ? 9 : 10, id === 'potato' ? 0.36 : 0.27, lying(0, id === 'tomato' ? 0.6 : 1.6)] : [geo('half', () => new THREE.SphereGeometry(1, 28, 12, 0, TAU, Math.PI / 2, Math.PI / 2)), mat(new THREE.Color(b).lerp(new THREE.Color(a), 0.35).getStyle(), ds), 10, 0.2];
    case 'root':
      if (id === 'papaya') return [shredGeo(id, '#f6f6cf', '#cfe09a'), vegMat(0.3), 24, 0.7, lying(-Math.PI / 2, 0.9)];
      if (id === 'mango') return [cutGeo(id, b, new THREE.Color(b).lerp(new THREE.Color('#fff'), 0.25).getStyle()), vegMat(0.24), 11, 0.34, lying()];
      if (id === 'corn') return [crumbGeo(), mat(a, { roughness: 0.3 }), 46, 0.075];
      if (id === 'baby_corn') return [sliceGeo(id, a, b, b), vegMat(0.35), 14, [0.075, 0.36, 0.075], lying(1.4, 0.8)];
      return [sliceGeo(id, a, b, new THREE.Color(b).lerp(new THREE.Color(id === 'carrot' ? '#ffc37a' : '#fffbe0'), 0.55).getStyle()), vegMat(0.3), 14, [0.2, 0.06, 0.2], lying()];
    case 'stalk': return [sliceGeo(id, a, b, b, 0.3), vegMat(0.36), 24, ['long_bean', 'asparagus'].includes(id) ? [0.055, 0.42, 0.055] : [0.055, 0.14, 0.055], lying(1.3, 1)];
    case 'chili': return [sliceGeo(id, a, new THREE.Color(a).lerp(new THREE.Color('#ffd9a8'), 0.35).getStyle(), '#ffe9b8', 0.25), vegMat(0.2), 18, [0.075, 0.05, 0.075]];
    case 'leaf': return [greenGeo(id), leafMat(id), id === 'morning_glory' ? 18 : 16, { morning_glory: 0.95, kale: 0.72, lettuce: 0.6, spinach: 0.62, kimchi: 0.55, seaweed: 0.5 }[id] ?? 0.46, lying(-1.35, id === 'morning_glory' ? 0.5 : 0.9)];
    case 'rice': return [geo('lyinggrain', () => grain().clone().rotateZ(Math.PI / 2)), mat(a, { roughness: 0.36 }), 3200, [0.68, 0.74, 0.74]]; // lies on its side, so that a turn shows
    case 'noodle': return [noodleGeo(id), noodleMat(id), { wide_noodle: 60, sprout: 26, udon: 60, fettuccine: 80 }[id] ?? 110, id === 'sprout' ? 0.8 : 0.95, { ...lying(-Math.PI / 2, 0.6), soft: id === 'sprout' ? undefined : 0.6 }];
    case 'shrimp': return [shrimpGeo(), mat(a, { roughness: 0.35 }), 7, 0.72];
    case 'squid': return [geo('ring', () => new THREE.TorusGeometry(0.25, 0.085, 10, 26)), mat(a), 9, 0.7];
    case 'shroom': return [geo('cap', () => lathe([[0, 0], [0.27, 0], [0.34, 0.05], [0.31, 0.16], [0.2, 0.27], [0, 0.32]], 24)), mat(a), 9, 0.62];
    case 'cube': return [boxGeo(), mat(b), 11, 0.24];
    case 'egg': return [curd(), crust('curd', '#f6c648', [['#ffe28a', 60, 12, 60, 0.6], ['#fff3c4', 40, 6, 30, 0.6], ['#e0982a', 50, 5, 26, 0.4], ['#b86f1c', 26, 3, 10, 0.4]], { roughness: 0.42, bumpScale: 3 }), 22, [0.21, 0.11, 0.16]];
    case 'fried': return [lump(), mat('#ffe9a8'), 10, 0.2];
    case 'liquid': return [lump(), mat(a, { roughness: 0.12 }), 12, [0.5, 0.03, 0.5]];
    case 'bread':
      if (id === 'dough') return [discGeo(), mat(a, { roughness: 0.8 }), 1, [1.15, 0.12, 1.15], lying(0, 0)];
      if (id === 'tortilla') return [discGeo(), mat(a, { roughness: 0.8 }), 3, [0.7, 0.04, 0.7], lying(0, 0.12)];
      return [discGeo(), mat(b), 4, [0.4, 0.12, 0.4]];
    default: return [sphere(), mat(a), 26, [0.11, 0.08, 0.08]];
  }
}

// ---- Chopping: the whole ingredient as a shape turned along x, cut where the knife fell ----
const BODY = {
  bell: { L: 2.3, r: (t) => 0.95 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) }, pumpkin: { L: 2.8, r: (t) => 1 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) }, avocado: { L: 2.5, r: (t) => 0.8 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (1.15 - 0.4 * t) }, sweet_potato: { L: 3.1, r: (t) => 0.8 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) },
  shiitake: { L: 1.9, r: (t) => 0.85 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), y: 0.55 }, mushroom: { L: 1.7, r: (t) => 0.8 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), y: 0.75 }, strawberry: { L: 1.8, r: (t) => 0.7 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (1.2 - 0.45 * t) }, eggplant: { L: 1.7, r: (t) => 0.8 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) },
  pineapple: { L: 3.6, r: (t) => 0.75 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4)) }, banana: { L: 3.2, r: (t) => 0.36 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4)) }, ham: { L: 2.9, r: (t) => 0.95 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 4)), y: 0.2 }, bacon: { L: 3.4, r: () => 0.42 }, chashu: { L: 3, r: (t) => 0.66 * Math.max(0, 1 - (2 * t - 1) ** 12) ** 0.5 }, squid: { L: 3.3, r: (t) => 0.6 * Math.min(1, Math.sqrt(t * 1.6)) },
  baby_corn: { L: 2.7, r: () => 0.3 },
  garlic: { L: 2.1, r: (t) => 0.12 + 0.82 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.02)) ** 0.7 * (t < 0.8 ? 1 : 0) },
  mango: { L: 2.9, r: (t) => 0.92 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (1.08 - 0.25 * t) }, papaya: { L: 3.2, r: (t) => 0.9 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) * (0.8 + 0.3 * t) },
  shallot: { L: 2.3, r: (t) => 0.66 * Math.sin(Math.PI * Math.min(1, t * 1.02) ** 0.8) ** 0.75 * (1 - 0.25 * t) + 0.03 },
  roll: { L: 3.6, r: () => 0.42 },
  ball: { L: 2.2, r: (t) => 0.95 * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)), y: 0.95 }, root: { L: 3.7, r: (t) => 0.5 * Math.min(1, Math.sqrt(t * 9)) * (0.62 + 0.38 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.86) / 0.14) ** 2)) },
  slab: { L: 3.3, r: (t) => 0.86 * Math.max(0, 1 - (2 * t - 1) ** 8) ** 0.4 * (1.05 - 0.18 * t), y: 0.42 }, sausage: { L: 3.4, r: (t) => 0.42 * Math.max(0, 1 - (2 * t - 1) ** 10) ** 0.5 },
  chili: { L: 3, r: (t) => 0.3 * Math.min(1, t * 9) ** 0.5 * (1 - t) ** 0.5 }, cube: { L: 2.3, r: () => 0.95, box: true }, stalk: { L: 3.8, r: () => 0.13, many: 5 }, leaf: { L: 3.5, r: (t) => 0.16 + 0.55 * Math.sin(Math.min(1, t * 1.1) * Math.PI * 0.62) * (0.9 + 0.1 * Math.sin(t * 40)), y: 0.45 },
};
const bodyOf = (id) => BODY[id] ?? BODY[ITEMS[id][1]] ?? BODY.sausage;
export const cutLength = (id) => bodyOf(id).L;
// Thin things are chopped as a real bunch: every stem or leaf is cut through where the knife fell. [how many, thickness, gap between them]
const BUNCH = { long_bean: [9, 1, 0.2], asparagus: [5, 1, 0.42], baby_corn: [4, 0.8, 0.62], chili: [4, 1, 0.46], green_chili: [4, 1, 0.46], fried_chili: [4, 1, 0.46], spring_onion: [7, 1.35, 0.2], chive: [9, 1.35, 0.16], lemongrass: [4, 1.7, 0.36] };
// Scanned vegetables that are cut whole, with how much thicker than the scan they lie on the board.
const WHOLE_CUT = { garlic: 1, mango: 0.9, papaya: 0.9, galangal: 1, potato: 1.1, tomato: 1, lime: 1, onion: 1, shallot: 0.8, carrot: 1.5, cucumber: 1.7,
  bell: 1, pumpkin: 1, avocado: 1, sweet_potato: 1, pineapple: 1, banana: 1, ham: 1.1, duck: 1, purple_eggplant: 1.1, chinese_sausage: 1.2, sausage: [3, 1.1, 0.72], bacon: [3, 1.2, 0.95], shiitake: [2, 1, 1.75], mushroom: [2, 1, 1.75], strawberry: [2, 1, 1.45], eggplant: [2, 1, 1.75], squid: 1, corn: 1, tofu: 0.9, crab: [3, 1, 0.9], mozzarella: 1, kale: 1, spinach: 1, morning_glory: 1, sweet_basil: 1, coriander: 1 };
// Whole things no scan covers, built lying along x.
const BUILT = {
  shiitake: () => coloured([[new THREE.LatheGeometry([[0.001, 0.02], [0.3, 0.02], [0.45, -0.03], [0.5, 0.02], [0.47, 0.13], [0.36, 0.24], [0.2, 0.3], [0.001, 0.32]].map(([a, b]) => V(a, b)), 64), (x, y, z, c) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), crack = Math.sin(a * 5 + Math.sin(r * 21) * 1.3) * Math.sin(r * 19 + Math.sin(a * 3) * 1.6); if (y < 0.03 && r < 0.46) c.set('#ead9b8'); else c.set('#6a4226').lerp(BROWN, Math.min(1, r * 1.5)).lerp(CREAM, crack > 0.45 ? (crack - 0.45) * 1.5 : 0); }], [new THREE.CylinderGeometry(0.1, 0.085, 0.24, 18).translate(0, -0.08, 0), (x, y, z, c) => c.set('#e2cfaa')]]),
};
const BROWN = new THREE.Color('#94633a'), CREAM = new THREE.Color('#ecd9b2');
function coloured(parts) { // one triangle soup, each part with its own paint
  const out = { position: [], normal: [], uv: [], color: [] }, c = new THREE.Color();
  for (const [g0, paint] of parts) { const g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position; for (const n of ['position', 'normal', 'uv']) for (const v of g.attributes[n].array) out[n].push(v); for (let i = 0; i < P.count; i++) { paint(P.getX(i), P.getY(i), P.getZ(i), c); out.color.push(c.r, c.g, c.b); } }
  const g = new THREE.BufferGeometry(); for (const n in out) g.setAttribute(n, new THREE.Float32BufferAttribute(out[n], n === 'uv' ? 2 : 3)); return g;
}
const bunches = new Map();
/** A scan whose stalk is painted on the right fifth of its sheet, without that stalk and lying on its side: the knife then takes round slices. */
const STALK = new Set(['tomato']);
function bareScan(src) { const g = src.index ? src.toNonIndexed() : src.clone(), u = g.attributes.uv, keep = []; for (let i = 0; i < u.count; i += 3) if (u.getX(i) < 0.8) keep.push(i, i + 1, i + 2); g.setIndex(keep); return g.toNonIndexed().rotateZ(-Math.PI / 2); }
export function bunchOf(id) { // [geometry along x, material, capped], or null when this one is cut as a solid
  const whole = WHOLE_CUT[id], green = ITEMS[id][1] === 'leaf', leaf = green && !(whole && pieceOf(id, true)), B = whole ? [whole].flat().length > 1 ? whole : [1, whole, 0] : BUNCH[id]; if (!leaf && !B) return null;
  const scan = leaf ? null : pieceOf(id, true), built = BUILT[id]; if (!leaf && !scan && !built && !made(id)) return null;
  const key = id + (scan ? 1 : 0); if (!bunches.has(key)) {
    const src = leaf ? greenGeo(id) : built ? built() : scan ? scan[0] : made(id), base = scan && STALK.has(id) ? bareScan(src) : (src.index ? src.toNonIndexed() : src.clone()), r = seeded('cut' + id), L = cutLength(id), parts = [], o = new THREE.Object3D(); o.rotation.order = 'YXZ';
    if (scan && !built) { // longest way along the board, flattest side down
      const size = () => { base.computeBoundingBox(); return base.boundingBox.getSize(new THREE.Vector3()); }; let s = size();
      if (STALK.has(id)) ; else if (s.y >= s.x && s.y >= s.z) base.rotateZ(-Math.PI / 2); else if (s.z > s.x) base.rotateY(Math.PI / 2); s = size(); if (s.y > s.z && !STALK.has(id)) base.rotateX(Math.PI / 2); base.computeBoundingBox(); const m = base.boundingBox; base.translate(0, -(m.min.y + m.max.y) / 2, -(m.min.z + m.max.z) / 2);
    } else if (leaf) base.rotateZ(-Math.PI / 2);
    base.computeBoundingBox(); const b = base.boundingBox, len = b.max.x - b.min.x; base.translate(leaf ? -b.min.x : -(b.min.x + b.max.x) / 2, 0, 0).scale(1 / len, 1 / len, 1 / len);
    const n = leaf ? 13 : B[0], row = leaf ? n : whole ? n : Math.ceil(n * 0.6);
    for (let i = 0; i < n; i++) {
      const k = whole ? L : L * (0.9 + 0.1 * r()), top = i >= row;
      if (leaf) { const a = (i / (n - 1) - 0.5) * 0.62; o.position.set(-L / 2, (i * 5 % n) * 0.028, a * 0.35); o.rotation.set((r() - 0.5) * 1.1, -a, 0.03 + r() * 0.06); o.scale.set(k, k * 0.8, k * 0.8); }
      else { o.position.set((r() - 0.5) * (L - k), top ? B[2] * 0.8 : 0, ((top ? i - row + 0.5 : i) - (row - 1) / 2) * B[2]); o.rotation.set(whole ? 0 : r() * 6, whole ? 0 : (r() - 0.5) * 0.05, 0); o.scale.set(k, k * B[1], k * B[1]); }
      o.updateMatrix(); parts.push(base.clone().applyMatrix4(o.matrix));
    }
    const low = Math.min(...parts.map((p) => (p.computeBoundingBox(), p.boundingBox.min.y))); for (const p of parts) p.translate(0, -low, 0);
    bunches.set(key, parts);
  }
  return [bunches.get(key), leaf ? leafMat(id) : built ? vegMat(0.3) : scan ? scan[1] : painted(id), !green, !!scan];
}
/** The part of a triangle soup between two planes across x, and the faces the knife leaves. */
export function between(parts, x0, x1, capped, cutAt) {
  const names = Object.keys(parts[0].attributes), size = names.map((n) => parts[0].attributes[n].itemSize), at = names.indexOf('position'), cap = [], uv = [], side = [];
  // Whole triangles are copied as they are; only the few the blade meets are split. Room for all of them first, filled in place.
  const kinds = parts.map((g) => { const X = g.attributes.position.array, n = X.length / 9, k = new Uint8Array(n); let all = 0; for (let t = 0; t < n; t++) { const a = X[t * 9], b = X[t * 9 + 3], c = X[t * 9 + 6], lo = Math.min(a, b, c), hi = Math.max(a, b, c); if (lo >= x0 && hi <= x1) { k[t] = 1; all++; } else if (hi > x0 && lo < x1) { k[t] = 2; all += 3; } } return [k, all]; });
  const room = kinds.reduce((s, q) => s + q[1], 0) * 3, out = size.map((s) => new Float32Array(room * s)), end = size.map(() => 0);
  for (const [i, g] of parts.entries()) {
    const A = names.map((n) => g.attributes[n]), seg = [[], []], kind = kinds[i][0];
    for (let t = 0; t < A[at].count; t += 3) {
      const how = kind[t / 3]; if (!how) continue;
      if (how === 1) { for (let n = 0; n < A.length; n++) { const s = size[n], S = A[n].array, D = out[n]; let e = end[n]; for (let c = t * s, z = c + 3 * s; c < z; c++) D[e++] = S[c]; end[n] = e; } continue; }
      let poly = [0, 1, 2].map((j) => A.map((a, n) => Array.from({ length: size[n] }, (_, c) => a.getComponent(t + j, c))));
      for (const [side, plane, dir] of [[0, x0, 1], [1, x1, -1]]) {
        const next = [];
        for (let j = 0; j < poly.length; j++) {
          const p = poly[j], q = poly[(j + 1) % poly.length], dp = (p[at][0] - plane) * dir, dq = (q[at][0] - plane) * dir; if (dp >= 0) next.push(p);
          if (dp >= 0 !== dq >= 0) { const k = dp / (dp - dq), m = p.map((v, n) => v.map((c, h) => c + (q[n][h] - c) * k)); next.push(m); seg[side].push(m[at]); }
        }
        poly = next; if (poly.length < 3) break;
      }
      for (let j = 1; j < poly.length - 1; j++) for (const v of [poly[0], poly[j], poly[j + 1]]) v.forEach((c, n) => { for (const x of c) out[n][end[n]++] = x; });
    }
    if (cutAt) for (const q of [0, 1]) for (const p of seg[q]) cutAt[q].push(p); // where the blade went through, for faces made elsewhere
    if (capped) for (const [q, s] of seg.entries()) if (s.length > 4) { const out = q ? 1 : -1; const c = [0, 1, 2].map((h) => s.reduce((a, p) => a + p[h], 0) / s.length); const w = [1, 2].map((h) => Math.max(...s.map((p) => Math.abs(p[h] - c[h]))) * 2 || 1), at2 = (p) => { const a = (p[2] - c[2]) / w[1], b = (p[1] - c[1]) / w[0], l = 0.485 / (Math.hypot(a, b) || 1); return [0.5 + a * l, 0.5 + b * l]; }; for (let j = 0; j + 1 < s.length; j += 2) { const p = s[j], q = s[j + 1], [a, b] = ((p[1] - c[1]) * (q[2] - c[2]) - (p[2] - c[2]) * (q[1] - c[1])) * out > 0 ? [p, q] : [q, p]; cap.push(...c, ...a, ...b); uv.push(0.5, 0.5, ...at2(a), ...at2(b)); side.push(out, out, out); } }
  }
  const g = new THREE.BufferGeometry(); names.forEach((n, i) => g.setAttribute(n, new THREE.BufferAttribute(out[i].slice(0, end[i]), size[i])));
  let c = null; if (cap.length) { c = new THREE.BufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute(cap, 3)); c.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); const F = c.attributes.position, N = new Float32Array(cap.length); for (let i = 0; i < F.count; i++) N[i * 3] = side[i]; c.setAttribute('normal', new THREE.BufferAttribute(N, 3)); } return [g, c];
}
/** Short lengths of a bunch do not stay in line: each one turns, slides and tips a little by itself. */
function strewn(list, seed, w) {
  const r = seeded(seed), all = list.map(([body, cap]) => {
    body.computeBoundingBox(); const b = body.boundingBox, c = b.getCenter(new THREE.Vector3()), thick = b.max.y - b.min.y, free = Math.max(0, Math.min(1, 1.7 - 0.4 * w / thick)), M = new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z);
    const yaw = (r() - 0.5) * 2.2 * free, tip = r() < free * 0.45 ? 0.9 + r() * 0.6 : 0; M.premultiply(new THREE.Matrix4().makeRotationZ(tip)).premultiply(new THREE.Matrix4().makeRotationY(yaw)); for (const g of [body, cap]) g?.applyMatrix4(M);
    body.computeBoundingBox(); const y = Math.max(-body.boundingBox.min.y, tip ? 0 : c.y), T = new THREE.Matrix4().makeTranslation(c.x + (r() - 0.5) * 0.3 * free * w, y, c.z * (1 + 0.5 * free) + (r() - 0.5) * 0.2 * free); for (const g of [body, cap]) g?.applyMatrix4(T); return [body, cap];
  });
  if (!all.length) return []; // a sliver past the end of every piece
  return [0, 1].map((k) => { const gs = all.map((q) => q[k]).filter(Boolean); if (!gs.length) return null; const g = new THREE.BufferGeometry(); for (const n of Object.keys(gs[0].attributes)) { const all = new Float32Array(gs.reduce((s, q) => s + q.attributes[n].array.length, 0)); let e = 0; for (const q of gs) { all.set(q.attributes[n].array, e); e += q.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(all, gs[0].attributes[n].itemSize)); } return g; });
}
/** The piece between two cuts that lay there before this one: the knife did not touch it, so it is used again as it is. */
function kept(old, key, e0, e1, w) { return old?.userData.key === key ? old.children.find((p) => p.userData.e0 === e0 && p.userData.e1 === e1 && p.userData.w === w) : null; }
/** `L`: how long it is when that is not the usual length; `ends`: its two ends are cut flat too; `rind`: colour round the cut faces. */
export function cutBunch(id, cuts, [parts, m, capped], old, { L = cutLength(id), ends, rind, cross, fine } = {}) {
  const g = new THREE.Group(), key = g.userData.key = parts, was = snap(old), again = (i, w) => cuts.length > 1 && kept(old, key, edges[i], edges[i + 1], w), edges = [0, ...cuts, 1], [, , skinColour, inner = '#e6efc6'] = ITEMS[id], flesh = g.userData.face = meatMat(id, 'face') ?? crossMat(id, rind ?? skinColour, inner, new THREE.Color(inner).lerp(new THREE.Color('#fffbe0'), 0.5).getStyle());
  for (let i = 0; i < edges.length - 1; i++) {
    const piece = new THREE.Group(), x0 = i || ends ? (edges[i] - 0.5) * L : -9, x1 = i < edges.length - 2 || ends ? (edges[i + 1] - 0.5) * L : 9, w = (edges[i + 1] - edges[i]) * L, same = again(i, w); if (same) { g.add(same); continue; }
    const [body, cap] = capped && parts.length > 1 && cuts.length ? strewn(parts.map((p) => between([p], x0, x1, true)).filter(([b]) => b.attributes.position.count), id + edges[i] + edges[i + 1], w) : between(parts, x0, x1, capped);
    const mid = ((edges[i] + edges[i + 1]) / 2 - 0.5) * L; if (body) mesh(body, m, -mid, 0, 0, piece); if (cap) mesh(cap, flesh, -mid, 0, 0, piece); g.add(piece);
  }
  parts.wide ??= parts.reduce((w, p) => { p.computeBoundingBox(); return [Math.min(w[0], p.boundingBox.min.z), Math.max(w[1], p.boundingBox.max.z)]; }, [9, -9]);
  return mince(dice(layCuts(g, L, edges, capped && parts.length === 1, was), cross, flesh, parts.wide, !capped ? 'open' : parts.length === 1 ? (meatMat(id, 'face') ? 'meat' : 'whole') : 'many'), fine, id, cross, old);
}
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** A raw prawn, from a scan by ffish.asia (see credits.js): whole, then without head, shell and vein, which stay on the board beside it. */
const prawnSkin = () => geo('prawnSkin', () => {
  const both = [0, 1].map(() => new THREE.MeshPhysicalMaterial({ color: '#8d7c68', roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.22, side: THREE.DoubleSide })), [skin, meat] = both; skin.userData.meat = meat;
  const load = (f, set) => new THREE.TextureLoader().load(`./models/${f}.webp`, (t) => { t.flipY = false; t.anisotropy = 8; for (const m of both) { set(m, t); m.needsUpdate = true; } });
  load('prawn', (m, t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.color.setRGB(...(m === meat ? [0.86, 0.74, 0.69] : [1.25, 1.25, 1.25])); }); load('prawn_n', (m, t) => (m.normalMap = t)); return skin;
});
export const loadPrawn = () => { prawnSkin(); return loadShapes(['prawn']); };
function shrimpBody(prep = [], old) {
  const p = partsOf('prawn'); if (!p) return builtShrimp(prep, old);
  const g = new THREE.Group(), skin = prawnSkin(), meat = mat('#efc0a4', { roughness: 0.3, side: THREE.DoubleSide }), was = old?.userData.prep; // each part turns about its own middle
  const part = (...ms) => { const b = new THREE.Box3(); for (const [q] of ms) { q.computeBoundingBox(); b.union(q.boundingBox); } const c = b.getCenter(V3(0, 0, 0)), h = new THREE.Group(), o = new THREE.Group(); h.position.copy(c); h.add(o); g.add(h); for (const [q, m] of ms) mesh(q, m, -c.x, -c.y, -c.z, o); return o; };
  const head = part([p.head, skin], [p.headcap, meat]), rings = [p.shell1, p.shell2, p.shell3, p.legs].map((q) => part([q, skin])), body = fleshBody(p.tail, skin), thread = new THREE.Group(); thread.add(body.vein); thread.userData.off = prep.includes('vein'); body.vein.geometry.userData.moves = true; g.add(body.core, thread);
  const waste = (i, a, b) => { const [x, y, z, t] = inBin(i); return [x, y, z, a, b + t, 0]; };
  head.name = 'head'; rings.forEach((o, i) => (o.name = i < 3 ? 'shell' + (i + 1) : 'legs'));
  layParts(g, [[head, 'head', waste(0, 0, -0.6), 0.9, [0, 1], {}], [rings[3], 'peel', waste(1, 0.5, -0.74), 0.9, [0, 0.62], {}], ...[[-0.75, -1], [-0.9, -0.4], [-0.7, -1.2]].map(([a, b], i) => [rings[i], 'peel', waste(2 + i, a, b), 0.9, [0.08 + i * 0.12, 0.66 + i * 0.12], {}])], prep, old, -0.38, 0.95);
  const lay = g.userData.settle, now = (step) => prep.includes(step) && was && !was.includes(step), F = body.knife;
  g.userData.slow = now('vein') ? 2.3 : now('peel') ? 0.95 : 0.5;
  body.pose(1, 1); body.vein.geometry.computeBoundingBox(); const lies = body.vein.geometry.boundingBox.getCenter(V3(0, 0, 0)), at = inBin(5, 0.12); // once it is out, the vein goes after the shells
  g.userData.settle = (t) => {
    lay(t); const out = now('vein') ? Math.min(1, t * 1.3) : 1, k = !prep.includes('vein') ? 0 : now('vein') ? step01(0.78, 1, t) : 1; body.pose(prep.includes('peel') ? now('peel') ? Math.min(1, t * 1.15) : 1 : 0, prep.includes('vein') ? out : 0); g.userData.blade = now('vein') ? F(out) : null;
    thread.position.set(0, 0, 0); if (k) { thread.position.copy(g.userData.lie(at, { f: 1, low: -0.02, c: lies })).multiplyScalar(k); thread.position.y += 3.2 * k * (1 - k); }
  };
  g.userData.settle(1); return g;
}
const step01 = (a, b, t) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
/** The flesh under the shell with the tail on it, and the vein. pose(roll, cut): roll 0 = on its side as in the shell, 1 = on its belly, back up; cut 0-1 = the whole step that opens the back and takes the vein out. */
const fleshShape = () => geo('fleshShape', () => { const s = shrimpFlesh({ gap: 0.56, deep: 0.8 }), shut = s.pose(0), open = s.pose(1); return Object.assign(s, { shut, open }); });
const fleshSkin = () => geo('fleshSkin', () => { const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.18, side: THREE.DoubleSide, normalScale: new THREE.Vector2(0.7, 0.7) }), load = (f, set) => new THREE.TextureLoader().load(`./models/${f}.webp`, (t) => { t.flipY = false; t.anisotropy = 8; set(t); m.needsUpdate = true; }); load('shrimp_raw', (t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; }); load('shrimp_n', (t) => (m.normalMap = t)); return m; });
const AXIS = [0.05, -0.54], JOINT = [1.32, -0.01, -0.45], THREAD = 44, CUT = [0.13, 0.6];
function fleshBody(tailShape, skin) {
  const s = fleshShape(), q = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(s.shut.P.slice(), 3), N = new THREE.BufferAttribute(s.shut.N.slice(), 3); q.setAttribute('position', P); q.setAttribute('normal', N); q.setAttribute('uv', new THREE.BufferAttribute(s.uv, 2)); q.setIndex(s.idx);
  const core = new THREE.Group(), hinge = new THREE.Group(), turned = new THREE.Group(); core.name = 'flesh'; hinge.name = 'tail'; core.add(hinge); hinge.position.set(...JOINT); mesh(q, fleshSkin(), 0, 0, 0, core); hinge.add(turned); turned.rotation.x = -Math.PI / 2; // the scan lies on its side
  mesh(tailShape, skin, -JOINT[0], JOINT[2], -JOINT[1], turned);
  // On its belly: how high the flesh is, and how far the tail has to be lifted to lie flat on the board with it.
  let foot = 9; for (let i = 1; i < s.shut.P.length; i += 3) foot = Math.min(foot, s.shut.P[i]); const T = tailShape.attributes.position; let lift = 0;
  for (; lift < 0.9; lift += 0.01) { let low = 9; for (let i = 0; i < T.count; i += 2) low = Math.min(low, JOINT[1] + (T.getX(i) - JOINT[0]) * Math.sin(lift) + (T.getZ(i) - JOINT[1]) * Math.cos(lift)); if (low >= foot) break; }
  const thread = new THREE.TubeGeometry(new THREE.LineCurve3(V3(0, 0, 0), V3(1, 0, 0)), THREAD, 0.02, 6, false); const vein = mesh(thread, mat('#2a1712', { roughness: 0.35 }), 0, 0, 0, null); vein.name = 'vein'; const line = Array.from({ length: THREAD + 1 }, () => V3(0, 0, 0)), a = V3(0, 0, 0), b = V3(0, 0, 0), c = V3(0, 0, 0);
  const u0 = SLIT[0] + 0.03, along = (i) => u0 + i / THREAD * (SLIT[1] - 0.05 - u0), back = line.map((_, i) => s.skin(along(i), 0)), deep = line.map((_, i) => s.floor(along(i), 1));
  let last = -1;
  const pose = (roll, cut) => {
    const r = roll * roll * (3 - 2 * roll), th = Math.PI / 2 * (1 - r), co = Math.cos(th), si = Math.sin(th); core.rotation.x = th; core.position.set(0, mix2(0.54, AXIS[0] - foot, r) + 0.3 * r * (1 - r) - (AXIS[0] * co - AXIS[1] * si), mix2(0.05, 0.02, r) - (AXIS[0] * si + AXIS[1] * co)); hinge.rotation.z = lift * r; core.updateMatrix();
    const edge = mix2(-0.1, 1.15, Math.min(1, Math.max(0, (cut - CUT[0]) / (CUT[1] - CUT[0])))), o = (u) => step01(0, 0.16, edge - u) * (0.55 + 0.45 * step01(0.55, 0.8, cut)); // the two sides part behind the blade, and a little more as the vein comes out
    if (cut !== last) { last = cut; const mixRow = (i, n, from) => { const k = o(i), e = (from + n) * 3; for (let v = from * 3; v < e; v++) { P.array[v] = s.shut.P[v] + (s.open.P[v] - s.shut.P[v]) * k; N.array[v] = s.shut.N[v] + (s.open.N[v] - s.shut.N[v]) * k; } }; for (let i = 0; i < s.nu; i++) mixRow(i / (s.nu - 1), s.row, i * s.row); P.needsUpdate = N.needsUpdate = true; }
    for (let i = 0; i <= THREAD; i++) { const u = along(i), k = o(u), w = i / THREAD, off = step01(0.62 + 0.16 * w, 0.84 + 0.16 * w, cut); a.set(X0 + u * LONG, mix2(back[i][0] + 0.001, deep[i][0] + 0.02, k), mix2(back[i][1], deep[i][1], k)).applyMatrix4(core.matrix); b.set(0.3 + 1.36 * w, 0.02, 0.66 + 0.055 * Math.sin(w * 9) + 0.03 * Math.sin(w * 21 + 1)); line[i].lerpVectors(a, b, off); line[i].y += 1.5 * off * (1 - off); }
    const Q = thread.attributes.position, R = thread.attributes.normal; for (let i = 0; i <= THREAD; i++) { a.subVectors(line[Math.min(THREAD, i + 1)], line[Math.max(0, i - 1)]).normalize(); b.set(0, 1, 0).addScaledVector(a, -a.y).normalize(); c.crossVectors(a, b); const thick = 0.02 * (0.35 + 0.65 * Math.min(1, 9 * Math.min(i, THREAD - i) / THREAD)) * (1 + 0.18 * Math.sin(i * 1.7)); for (let k = 0; k <= 6; k++) { const f = k / 6 * Math.PI * 2, x = Math.cos(f), y = Math.sin(f), n = i * 7 + k; R.setXYZ(n, b.x * x + c.x * y, b.y * x + c.y * y, b.z * x + c.z * y); Q.setXYZ(n, line[i].x + R.getX(n) * thick, line[i].y + R.getY(n) * thick, line[i].z + R.getZ(n) * thick); } } Q.needsUpdate = R.needsUpdate = true; thread.computeBoundingSphere();
  };
  /** Where the tip of the knife is in the vein step: [x, y, z, how far away it is held], or nothing once it is gone. */
  const knife = (t) => { if (t >= 0.74) return null; const u = mix2(SLIT[0] + 0.02, SLIT[1] - 0.04, Math.min(1, Math.max(0, (t - CUT[0]) / (CUT[1] - CUT[0])))), [y, z] = s.skin(u, 0), d = 0.1 * step01(0, 0.12, u) * (1 - 0.6 * step01(0.7, 0.8, u)); a.set(X0 + u * LONG, y - d, z).applyMatrix4(core.matrix); return [a.x, a.y, a.z, t < CUT[0] ? 1 - step01(0, CUT[0], t) : step01(CUT[1], 0.74, t)]; };
  pose(0, 0); return { core, vein, pose, knife };
}
const mix2 = (a, b, t) => a + (b - a) * t;
/** The same built by hand, until the scan is here. */
function builtShrimp(prep = [], old) {
  const g = new THREE.Group(), all = new THREE.Group(), part = (x, y, z) => { const o = new THREE.Group(), i = new THREE.Group(); o.add(i); i.position.set(-x, -y, -z); const h = new THREE.Group(); h.position.set(x, y, z); h.add(o); all.add(h); return [o, i]; };
  const flesh = mat('#ffb899', { roughness: 0.22 }), shell = mat('#f39c64', { roughness: 0.28, side: THREE.DoubleSide }), tailM = mat('#e04b24', { roughness: 0.32 }), headM = mat('#d46030', { roughness: 0.36 });
  const spine = new THREE.CatmullRomCurve3([V3(-0.52, 0.24, 0), V3(-0.08, 0.3, -0.04), V3(0.45, 0.22, -0.02), V3(0.92, 0.1, 0.04)]);
  const tube = (r, o) => { const q = new THREE.TubeGeometry(spine, 28, r, 18, false), P = q.attributes.position; for (let i = 0; i < P.count; i++) { const u = Math.floor(i / 19) / 28, k = 1.05 - u * 0.62, c = spine.getPointAt(u); P.setXYZ(i, c.x + (P.getX(i) - c.x) * k, c.y + (P.getY(i) - c.y) * k + (o ? 0.02 * Math.abs(Math.sin(u * Math.PI * 5)) : 0), c.z + (P.getZ(i) - c.z) * k * 0.82); } q.computeVertexNormals(); return q; };
  mesh(tube(0.21), flesh, 0, 0, 0, all);
  const tail = new THREE.Group(); tail.position.set(0.94, 0.1, 0.04); tail.rotation.set(0, -0.2, -0.15); all.add(tail); for (const a of [-0.28, 0.28]) { const f = scaled(mesh(sphere(), tailM, 0.18, 0, a * 0.38, tail), 0.22, 0.04, 0.11); f.rotation.y = a; }
  const [head, hi] = part(-0.75, 0.2, 0); scaled(mesh(sphere(), headM, -0.8, 0.22, 0, hi), 0.38, 0.22, 0.2); for (const s of [-1, 1]) mesh(sphere(), mat('#141212', { roughness: 0.12 }), -1.03, 0.29, s * 0.12, hi).scale.setScalar(0.055);
  const [skin, si] = part(0.2, 0.2, 0); mesh(tube(0.235, true), shell, 0, 0, 0, si);
  const [vein, vi] = part(0.18, 0.4, 0); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-0.46, 0.45, 0), V3(-0.06, 0.5, -0.03), V3(0.42, 0.385, -0.01), V3(0.82, 0.21, 0.03)]), 22, 0.016, 8, false), mat('#1f1310', { roughness: 0.4 }), 0, 0, 0, vi);
  all.scale.setScalar(1.6); g.add(all);
  return layParts(g, [[head, 'head', [-1.6, 0, -2.6, 0, -0.6, 0], 0.9, [0, 1], {}], [skin, 'peel', [0.4, 0, -2.6, 0.2, -0.75, 0], 0.9, [0, 1], {}], [vein, 'vein', [-0.1, 0, -0.5, Math.PI / 2, 0, 0.2]]], prep, old, -0.55 * 1.6, 0.8);
}
/** The food on the board, cut at `cuts`. `old` is what lay there before, so new slices start from it (see cutting.js). */
/** The side along which a mango was halved, from t0 to t1 of its length. */
function flatSide(d, t0, t1, n) {
  const P = [], N = [], U = [], I = [], R = Math.max(...[...Array(20)].map((_, i) => d.r(i / 19)));
  for (let k = 0; k <= n; k++) { const t = t0 + (t1 - t0) * k / n, r = d.r(t); for (const s of [-1, 1]) { P.push(-0.001, (t - 0.5) * d.L, s * r); N.push(1, 0, 0); U.push(0.5 + 0.49 * s * r / R, t); } if (k < n) I.push(2 * k, 2 * k + 1, 2 * k + 2, 2 * k + 2, 2 * k + 1, 2 * k + 3); }
  const g = new THREE.BufferGeometry(); for (const [name, a, q] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, q)); g.setIndex(I); return g;
}
let mangoIn; const mangoFlesh = () => (mangoIn ??= new THREE.MeshPhysicalMaterial({ color: '#f2a21c', roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3, side: THREE.DoubleSide }));
export function cutBody(id, cuts, old, prep, cross, fine, cooked) {
  if (cooked) { const c = cookedCut(cuts, cooked.sear ?? 4, cooked.burnt ?? 0), was = snap(old); c.g.userData.key = 'cooked'; return dice(layCuts(c.g, c.L, c.edges, true, was), cross, c.skin, [-0.8, 0.8], c.look ?? 'flat'); }
  if (id === 'shrimp') return shrimpBody(prep, old);
  if (id === 'river_prawn') { const r = riverBody(prep, old); if (r) return r; const g = new THREE.Group(); g.add(makeItem(id)); return layParts(g, [], prep ?? [], old, -0.38, 0.95); } // whole, until its scan is here
  const peeled = (id === 'garlic' || id === 'onion') && peelBody(id, cuts, old, prep, cross, fine); if (peeled) return peeled;
  const half = prep === 'half' && id === 'mango', bare = half || (prep === 'bare' && id === 'mango'); // half a mango lies on its cut side
  if (id === 'mango' && !bare && prep !== 'whole') return mangoBody(cuts, old, prep, cross, { r: BODY.mango.r, L: BODY.mango.L, skin: surface('mango', 'skin', { roughness: 0.42 }) || mat(ITEMS.mango[2], { roughness: 0.42 }), flesh: (was, half) => cutBody('mango', half === 2 ? [] : cuts, was, half ? 'half' : 'bare', half === 2 ? null : cross, half === 2 ? null : fine), whole: () => cutBody('mango', [], null, 'whole') });
  const rawId = { pork_mince: 'pork', chicken_mince: 'chicken', beef_mince: 'beef' }[id] ?? id;
  const bunch = !bare && bunchOf(rawId); if (bunch) return cutBunch(rawId, cuts, bunch, old, { cross, fine });
  const [, shape, a, b = new THREE.Color(a).lerp(new THREE.Color('#fff'), 0.45).getStyle()] = ITEMS[rawId], d = bodyOf(rawId), g = new THREE.Group();
  const green = shape === 'leaf', tint = green ? { vertexColors: true, roughness: 0.75 } : { roughness: shape === 'slab' ? 0.62 : 0.5, tex: shape === 'slab' ? 'meat' : 'skin' };
  const own = meatMat(rawId, 'skin'), photo = own || (bare ? mangoFlesh() : null) || !green && surface(rawId, 'skin', { roughness: shape === 'slab' ? 0.5 : 0.42, ...(rawId === 'shallot' && { color: new THREE.Color().setRGB(0.42, 1.5, 1.7) }) });
  const skin = photo || mat(a, { ...tint, side: THREE.DoubleSide }), inside = green || d.box ? mat(b, { ...tint, roughness: 0.65, side: THREE.DoubleSide }) : own ? meatMat(rawId, 'face') : shape === 'slab' ? photo || mat(b, { ...tint, side: THREE.DoubleSide }) : crossMat(rawId, a, b, new THREE.Color(b).lerp(new THREE.Color('#fffbe0'), 0.5).getStyle()), edges = [0, ...cuts, 1], sy = d.y ?? 1, up = (d.box ? 0.95 * Math.SQRT1_2 : d.many ? 0.13 : Math.max(...[...Array(20)].map((_, i) => d.r(i / 19)))) * sy * (half ? 0 : 1), seg = d.box ? 4 : green ? 110 : 30;
  // A bunch of leaves: deep folds that open towards the tip, pale stems at the root. Cut faces use the same folds, so slices fit together.
  const key = g.userData.key = id + !!photo + (half ? 'half' : prep === 'bare'), was = snap(old), ruffle = (ge, at) => { if (!green) return ge; const P = ge.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const [t, ph] = at(P.getX(i), P.getY(i), P.getZ(i)), open = Math.max(0, Math.min(1, (t - 0.22) / 0.4)), f = Math.sin(ph * 11 + Math.sin(t * 13) * 1.6) * 0.6 + Math.sin(ph * 23 + t * 31) * 0.4, k = 1 + f * (0.1 + 0.24 * open); P.setXYZ(i, P.getX(i) * k, P.getY(i), P.getZ(i) * k); if (ge.type === 'CircleGeometry') { P.setY(i, P.getY(i) * k); P.setZ(i, 0); } const v = 0.62 + 0.38 * f * 0.9, s = 1 - open; C.set([v * (1 + s * 1.5), v * (1 + s * 0.75), v * (1 + s * 1.2)], i * 3); } ge.setAttribute('color', new THREE.BufferAttribute(C, 3)); ge.computeVertexNormals(); return ge; };
  for (let i = 0; i < edges.length - 1; i++) {
    const same = kept(old, key, edges[i], edges[i + 1], (edges[i + 1] - edges[i]) * d.L); if (same) { g.add(same); continue; }
    const t0 = edges[i], t1 = edges[i + 1], piece = new THREE.Group(), body = new THREE.Group(), n = Math.max(3, Math.ceil((t1 - t0) * 34));
    const pts = [...Array(n + 1)].map((_, k) => { const t = t0 + ((t1 - t0) * k) / n; return V(Math.max(0.001, d.r(t)), (t - 0.5) * d.L); });
    for (let j = 0; j < (d.many ?? 1); j++) {
      const p = new THREE.Group(); p.rotation.set(d.box ? 0 : 0, 0, -Math.PI / 2);
      const side = ruffle(new THREE.LatheGeometry(pts, seg, half ? Math.PI : 0, half ? Math.PI : TAU), (x, y, z) => [y / d.L + 0.5, Math.atan2(x, z)]); if (d.box) side.computeVertexNormals(); else { const U = side.attributes.uv, P = side.attributes.position; for (let q = 0; q < U.count; q++) U.setXY(q, U.getX(q) * (own ? 1 : 2), (P.getY(q) / d.L + 0.5) * 2); }
      const rot = d.box ? Math.PI / 4 : 0;
      mesh(side, skin, 0, 0, 0, p).rotation.y = rot;
      for (const [t, up] of [[t0, -1], [t1, 1]]) if (d.r(t) > 0.02) { const c = mesh(ruffle(new THREE.CircleGeometry(d.r(t), seg, half ? Math.PI / 2 : 0, half ? Math.PI : TAU), (x, y) => [t, Math.atan2(x, -up * y)]), inside, 0, (t - 0.5) * d.L + up * 0.002, 0, p); c.rotation.set(-Math.PI / 2 * up, 0, 0); if (own && up < 0) { const U = c.geometry.attributes.uv; for (let q = 0; q < U.count; q++) U.setY(q, 1 - U.getY(q)); } /* the fat lies on the same side of both faces */ if (d.box) c.rotateZ(Math.PI / 4); }
      if (half) mesh(flatSide(d, t0, t1, n), inside, 0, 0, 0, p);
      if (d.many) p.position.set((j % 2) * 0.06, j > 2 ? 0.24 : 0, j > 2 ? (j - 3.5) * 0.27 : (j - 1) * 0.27);
      body.add(p);
    }
    body.position.set((0.5 - (t0 + t1) / 2) * d.L, up, 0); body.scale.y = sy; piece.add(body); g.add(piece);
  }
  const wide = d.box ? 0.95 * Math.SQRT1_2 : d.many ? 0.4 : Math.max(...[...Array(20)].map((_, i) => d.r(i / 19)));
  if (RAW[id]) { const ways = cross?.length ?? 0, laid = layCuts(g, d.L, edges, true, was); return groundUp(dice(laid, laid.children.every((p) => worked(p.userData, fine?.some(Boolean), ways)) ? [] : cross, inside, [-wide, wide], own ? 'meat' : 'flat'), fine, id, ways, old); } // ground meat never turns into cubes
  return mince(dice(layCuts(g, d.L, edges, !d.many && !green && !half, was, half ? 1.1 : undefined), cross, inside, [-wide, wide], green ? 'open' : d.many ? 'many' : own ? 'meat' : d.box || shape === 'slab' ? 'flat' : 'whole'), fine, id, cross, old);
}

// ---- Tools and tableware ----
export function dishOf(...a) { return tagged(dishOfOf(...a), 'tool:bowl'); }
function dishOfOf(r, h, rim = true) { // enamel plate or bowl
  const g = new THREE.Group();
  mesh(lathe([[0, 0.05], [r * 0.55, 0.05], [r * 0.62, 0], [r * 0.68, 0.03], [r * 0.9, h * 0.6], [r, h], [r * 0.95, h], [r * 0.86, h * 0.62], [r * 0.6, 0.1], [0, 0.09]], 56), enamel(), 0, 0, 0, g);
  if (rim) turn(mesh(new THREE.TorusGeometry(r * 0.98, 0.032, 8, 64), blue(), 0, h, 0, g), Math.PI / 2);
  return g;
}
import { makeBottle, loadBottles, spoutOf } from './bottles.js';
export { makeBottle, loadBottles, spoutOf };
/** The chef's knife: "Clean Chef / Kitchen Knife" by JackofSpades261 (see credits.js). Edge along z at height 0, handle towards +z. */
export const knifeSteel = () => geo('knifesteel', () => { const m = new THREE.MeshStandardMaterial({ color: '#dfe4ea', metalness: 1, roughness: 0.17, side: THREE.DoubleSide, envMapIntensity: 1 }); new THREE.TextureLoader().load('./models/knife_steel.webp', (t) => { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.map = t; m.color.set('#ffffff'); m.needsUpdate = true; }); return m; });
export function makeKnife(...a) { return tagged(makeKnifeOf(...a), 'tool:knife'); }
function makeKnifeOf() {
  const h = new THREE.Group(), fill = () => { const p = partsOf('chef'); if (!p || h.children.length) return; mesh(p.blade, knifeSteel(), 0, 0, 0, h); mesh(p.metal, knifeSteel(), 0, 0, 0, h); mesh(p.wood, mat('#17161a', { metalness: 0, roughness: 0.34 }), 0, 0, 0, h); };
  fill(); if (!h.children.length) loadShapes(['chef']).then(fill); return h;
}
export function makeBoard(...a) { return tagged(makeBoardOf(...a), 'tool:board'); }
function makeBoardOf() {
  const scan = real('board'); if (scan) { scan.children[0].scale.set(1, 0.84, 1.35); return scan; } // top at 0.42, like the built one
  const g = new THREE.Group(), c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d');
  x.fillStyle = '#d3a066'; x.fillRect(0, 0, 512, 512); // growth rings of a tamarind trunk
  for (let i = 60; i > 0; i--) { x.beginPath(); for (let k = 0; k <= 60; k++) { const a = (k / 60) * TAU, r = i * 4.4 * (1 + 0.035 * Math.sin(a * 3 + i * 0.05) + 0.02 * Math.sin(a * 7)); x.lineTo(262 + Math.cos(a) * r, 250 + Math.sin(a) * r); } x.strokeStyle = `rgba(${i % 5 ? '122,74,34' : '92,50,20'},${i % 5 ? 0.2 : 0.42})`; x.lineWidth = i % 5 ? 1.6 : 2.6; x.stroke(); }
  x.strokeStyle = 'rgba(80,44,18,.25)'; for (let i = 0; i < 40; i++) { x.beginPath(); const y = 120 + Math.random() * 270, a = 120 + Math.random() * 180; x.moveTo(a, y); x.lineTo(a + 40 + Math.random() * 60, y + Math.random() * 14 - 7); x.lineWidth = 1; x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  mesh(new THREE.CylinderGeometry(2.45, 2.5, 0.42, 72), [wood('#7d4c28'), new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 }), wood()], 0, 0.21, 0, g); return g;
}
/** Vessel for cooking. `floor` is where food lies, `r` how far it may spread. */
// Black iron rubbed with oil, a worn bright lip, and a texture laid flat so it does not pinch in the middle.
const pbr = (file, { srgb = false, repeat = null, flipY = true } = {}) => geo('pbr:' + file + (repeat ? repeat.join(',') : ''), () => {
  const t = new THREE.TextureLoader().load(`./models/${file}.webp`, (m) => { m.needsUpdate = true; });
  t.flipY = flipY; t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
});
const seasoned = () => geo('seasoned2', () => {
  const m = mat('#4d4a4c', { tex: 'iron', metalness: 0.72, roughness: 0.52, bumpScale: 0.5, side: THREE.DoubleSide }).clone();
  m.normalMap = pbr('s_iron_n', { repeat: [3, 2] }); m.normalScale = new THREE.Vector2(0.55, 0.55);
  m.roughnessMap = pbr('s_iron_r', { repeat: [3, 2] });
  return m;
});
const clayPbr = () => geo('clayPbr', () => new THREE.MeshStandardMaterial({
  color: '#b86e44', map: pbr('s_clay', { srgb: true, repeat: [3, 2] }),
  normalMap: pbr('s_clay_n', { repeat: [3, 2] }), normalScale: new THREE.Vector2(1.15, 1.15),
  roughnessMap: pbr('s_clay_r', { repeat: [3, 2] }), roughness: 0.92, side: THREE.DoubleSide,
}));
const spoonMat = () => geo('spoonMat', () => new THREE.MeshStandardMaterial({
  map: pbr('s_spoon', { srgb: true, flipY: false }), normalMap: pbr('s_spoon_n', { flipY: false }),
  normalScale: new THREE.Vector2(1.1, 1.1), roughness: 0.64,
}));
/** The wooden spoon, its head at the origin and its handle up. */
export function stirSpoon() {
  const spoon = new THREE.Group();
  const fallback = new THREE.Group();
  turn(mesh(new THREE.CapsuleGeometry(0.075, 1.9, 6, 12), wood('#b98750'), 0, 1.05, 0, fallback));
  scaled(mesh(sphere(), wood('#b98750'), 0, 0, 0, fallback), 0.3, 0.36, 0.1);
  spoon.add(fallback);
  const fillSpoon = () => { const p = partsOf('spoon'); if (!p?.spoon || !fallback.visible) return; const s = mesh(p.spoon, spoonMat(), 0, 0.72, 0, spoon); s.scale.setScalar(7.6); s.rotation.x = Math.PI / 2; fallback.visible = false; };
  fillSpoon(); if (fallback.visible) loadShapes(['spoon']).then(fillSpoon);
  return spoon;
}
const turnWood = () => geo('turnWood', () => new THREE.MeshStandardMaterial({
  color: '#9c6c46', map: pbr('s_spoon', { srgb: true, repeat: [2, 2] }), normalMap: pbr('s_spoon_n', { repeat: [2, 2] }),
  normalScale: new THREE.Vector2(0.95, 0.95), roughness: 0.56,
}));
/** Procedural Ang Sila speckled grey-black granite stone PBR material for Thai stone mortar & pestle. */
const granitePbr = (dark = false) => geo('granitePbr' + (dark ? 'D' : ''), () => {
  const S = 512, c = document.createElement('canvas'), b = document.createElement('canvas'), rg = document.createElement('canvas');
  c.width = c.height = b.width = b.height = rg.width = rg.height = S;
  const cx = c.getContext('2d'), bx = b.getContext('2d'), rx = rg.getContext('2d'), r = seeded(dark ? 'graniteD' : 'graniteM');
  cx.fillStyle = dark ? '#585a5c' : '#6c6e70'; cx.fillRect(0, 0, S, S);
  bx.fillStyle = '#808080'; bx.fillRect(0, 0, S, S);
  rx.fillStyle = dark ? '#c4c4c4' : '#d6d6d6'; rx.fillRect(0, 0, S, S);
  // Broad subtle mineral mottling across carved granite stone
  for (let i = 0; i < 420; i++) {
    const x = r() * S, y = r() * S, rad = 8 + r() * 26, l = Math.round((dark ? 72 : 90) + (r() - 0.5) * 44);
    cx.fillStyle = `rgba(${l},${l + 1},${l + 2},0.16)`; cx.beginPath(); cx.arc(x, y, rad, 0, TAU); cx.fill();
  }
  // Dense speckled salt-and-pepper granite crystals: dark biotite mica, pale quartz, mid feldspar (fast flat-rect loop)
  for (let i = 0; i < 6500; i++) {
    const x = r() * S, y = r() * S, w = 1.4 + r() * 3.4, h = 1.2 + r() * 3.0, kind = r();
    const tone = kind < 0.38 ? 22 + Math.round(r() * 34) : kind < 0.68 ? 168 + Math.round(r() * 58) : 90 + Math.round(r() * 50);
    cx.fillStyle = `rgba(${tone},${tone + (kind > 0.68 ? 1 : 0)},${tone + (kind < 0.36 ? 3 : -1)},${0.58 + r() * 0.38})`;
    cx.fillRect(x, y, w, h);
    if (i % 2 === 0) {
      const bv = kind < 0.38 ? 62 + Math.round(r() * 36) : kind < 0.68 ? 160 + Math.round(r() * 55) : 122;
      bx.fillStyle = `rgb(${bv},${bv},${bv})`; bx.fillRect(x, y, w, h);
    }
    if (i % 4 === 0) {
      const rv = kind < 0.38 ? 155 : kind < 0.68 ? 115 : 215;
      rx.fillStyle = `rgb(${rv},${rv},${rv})`; rx.fillRect(x, y, w, h);
    }
  }
  // Fine hand-chiseled stone pits
  for (let i = 0; i < 600; i++) {
    const x = r() * S, y = r() * S, rad = 0.8 + r() * 2.2;
    cx.fillStyle = 'rgba(18,20,22,0.42)'; cx.beginPath(); cx.arc(x, y, rad, 0, TAU); cx.fill();
    bx.fillStyle = 'rgba(35,35,35,0.7)'; bx.beginPath(); bx.arc(x, y, rad, 0, TAU); bx.fill();
  }
  const map = new THREE.CanvasTexture(c), bumpMap = new THREE.CanvasTexture(b), roughnessMap = new THREE.CanvasTexture(rg);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const t of [map, bumpMap, roughnessMap]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); t.anisotropy = 8; }
  return new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: 0.045, roughnessMap, roughness: 0.88, metalness: 0.04, envMapIntensity: 0.72, side: THREE.DoubleSide });
});
/** Low-VRAM scanned CC0 counter dressing along the far left/right back rail (hidden on plate/dish/pick). */
export function makeCounterProps(dim) {
  const g = new THREE.Group(); g.name = 'counterProps';
  const put = (o, x, y, z, ry = 0, s = 1) => { o.scale.setScalar(s); o.rotation.y = ry; o.position.set(x, y, z); o.traverse((c) => { if (c.isMesh) { c.castShadow = false; c.receiveShadow = true; } }); return o; };
  // each thing stands in a holder of its own at its foot, which is what the owner's settings move
  const stand = (key, x, z, to = g) => { const p = new THREE.Group(); p.userData.prop = key; p.userData.home = [x, z]; p.position.set(x, 0, z); to.add(p); return p; };
  const into = (p, o, tag) => { const [x, z] = p.userData.home; o.position.x -= x; o.position.z -= z; p.add(tagged(o, tag)); return o; };
  // Dark unlabelled kitchen condiment bottles tucked against the far back rail (hidden during season steps so they never compete with tappable bottles)
  const bottles = new THREE.Group(); bottles.name = 'propBottles'; g.add(bottles);
  for (const [id, x, z, ry, s] of [['olive_oil', -4.45, 0.42, 0.45, 0.94], ['soy', -4.1, 0.28, -0.3, 0.88], ['pepper', 4.42, 0.44, -0.5, 0.94], ['salt', 3.1, 0.36, 0.35, 0.84]]) {
    into(stand(id, x, z, bottles), put(makeBottle(id), x, 0, z, ry, s));
  }
  const crockMat = geo('crockMat', () => {
    const m = new THREE.MeshPhysicalMaterial({ map: pbr('s_crock', { srgb: true, flipY: false }), normalMap: pbr('s_crock_n', { flipY: false }), normalScale: new THREE.Vector2(0.9, 0.9), color: '#cfc4b6', roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.38 });
    dim?.(m); return m;
  });
  const bowlMat = geo('woodBowlMat', () => {
    const m = new THREE.MeshStandardMaterial({ map: pbr('s_woodbowl', { srgb: true, flipY: false }), normalMap: pbr('s_woodbowl_n', { flipY: false }), normalScale: new THREE.Vector2(0.95, 0.95), color: '#cbb9a6', roughness: 0.72 });
    dim?.(m); return m;
  });
  const spoonPropMat = geo('spoonPropMat', () => { const m = spoonMat().clone(); dim?.(m); return m; });
  const ground = (o, y0 = 0) => { o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) o.position.y += y0 - b.min.y; return o; };
  const nest = stand('bowl', -3.55, 0.66), jar = stand('crock', 3.74, 0.56);
  loadShapes(['woodbowl', 'crock', 'spoon']).then(() => {
    const wb = partsOf('woodbowl')?.bowl;
    if (wb) {
      const dish = ground(put(new THREE.Mesh(wb, bowlMat), -3.55, 0, 0.66, 0.4, 4.6), 0.002);
      const topY = new THREE.Box3().setFromObject(dish).max.y - 0.08;
      into(nest, dish, 'tool:wood_bowl');
      loadModels(['garlic', 'chili']).then(() => {
        const gp = pieceOf('garlic', true), cp = pieceOf('chili', true);
        if (gp) into(nest, ground(put(new THREE.Mesh(...gp), -3.68, 0, 0.62, 0.7, 0.44), topY), 'item:garlic');
        if (cp) {
          for (const [dx, dz, ry] of [[0.14, 0.08, 0.5], [0.06, -0.1, 1.35]]) {
            const c = new THREE.Mesh(...cp); c.rotation.set(Math.PI / 2, ry, 0.12); c.scale.setScalar(0.5); c.position.set(-3.55 + dx, 0, 0.66 + dz); c.castShadow = false; c.receiveShadow = true; into(nest, ground(c, topY), 'item:chili');
          }
        }
      });
    }
    const cr = partsOf('crock')?.crock;
    if (cr) {
      into(jar, ground(put(new THREE.Mesh(cr, crockMat), 3.74, 0, 0.56, -0.7, 1.85), 0.002), 'tool:crock');
      const sp = partsOf('spoon')?.spoon;
      if (sp) {
        const s = new THREE.Mesh(sp, spoonPropMat); s.scale.setScalar(4.6); s.rotation.set(-Math.PI / 2 + 0.28, -0.5, 0.14); s.position.set(3.8, 0, 0.56); s.castShadow = false; s.receiveShadow = true; into(jar, ground(s, 0.1), 'tool:spoon');
      }
    }
  });
  return g;
}
const flatUV = (g) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.3 + 0.5, p.getZ(i) * 0.3 + 0.5); };
const lip = (r, y, g) => turn(mesh(new THREE.TorusGeometry(r, 0.016, 8, 96), steel('#b9b4ad'), 0, y, 0, g), Math.PI / 2);
// Steel worn by the wok: brushed lines along it, darker at the edge, one soft light band.
const blade = () => geo('blade', () => { const W = 128, H = 256, c = document.createElement('canvas'), x = c.getContext('2d'), r = seeded('blade'); c.width = W; c.height = H; const l = x.createLinearGradient(0, 0, W, H * 0.6); for (const [t, s] of [[0, '#5b5650'], [0.3, '#807a72'], [0.5, '#a8a299'], [0.65, '#8a847c'], [1, '#4e4a45']]) l.addColorStop(t, s); x.fillStyle = l; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { x.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.09)' : 'rgba(10,12,16,.13)'; x.fillRect(r() * W, r() * H * 0.6 - 20, 1, 40 + r() * 160); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return new THREE.MeshStandardMaterial({ map: t, color: '#d6d5d2', metalness: 0.35, roughness: 0.5 }); });
/** The wok turner: a real one by epaskach (see credits.js), in our worn steel and dark wood. Handle along +Y, hollow side +Z, the middle of the blade at 0. */
/** The wooden spatula of a pan sauce (a scan, see credits.js). */
export function paddle(...a) { return tagged(paddleOf(...a), 'tool:paddle'); }
function paddleOf(g) {
  const t = new THREE.Group(), h = new THREE.Group(); h.position.set(0.72, 0.5, 0.35); h.rotation.order = 'YXZ'; h.rotation.set(-1.15, -1.25, 0); t.add(h); g.add(t);
  const fill = () => { const p = partsOf('paddle')?.paddle; if (p && !h.children.length) mesh(p, p.userData.mat, 0, 0, 0, h); };
  fill(); if (!h.children.length) loadShapes(['paddle']).then(fill); return t;
}
function spatula(...a) { return tagged(spatulaOf(...a), 'tool:spatula'); }
function spatulaOf(g) {
  const t = new THREE.Group(), h = new THREE.Group(); h.position.set(0.72, 0.5, 0.35); h.rotation.order = 'YXZ'; h.rotation.set(-1.15, -1.25, 0); t.add(h); g.add(t);
  const fill = () => { const p = partsOf('turner'); if (!p || h.children.length) return; mesh(p.blade, blade(), 0, 0, 0, h); mesh(p.metal, steel('#a8a29a'), 0, 0, 0, h); mesh(p.wood, wood('#5a2f1a'), 0, 0, 0, h); };
  fill(); if (!h.children.length) loadShapes(['turner']).then(fill); return t;
}
/** Steaming: a steel tray full of holes sits above the water, with a damp cloth on it for the rice. */
function steamer(g) {
  const holes = geo('steamHoles', () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 512; x.fillStyle = '#b4b2ac'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#17150f'; for (let k = 1; k < 13; k++) for (let i = 0; i < k * 6; i++) { const a = i / (k * 6) * TAU, q = k * 19.5; x.beginPath(); x.arc(256 + Math.cos(a) * q, 256 + Math.sin(a) * q, 5.2, 0, TAU); x.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const tray = mesh(new THREE.CircleGeometry(1.46, 64), new THREE.MeshStandardMaterial({ map: holes, metalness: 0.55, roughness: 0.38 }), 0, 0.8, 0, g); tray.rotation.x = -Math.PI / 2; tray.castShadow = false;
  const cloth = mesh(geo('steamCloth', () => { const r = 1.2, q = new THREE.RingGeometry(0.001, r, 96, 26).rotateX(-Math.PI / 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z) / r, a = Math.atan2(z, x), out = Math.max(0, d - 0.6) / 0.4; p.setXYZ(i, x * (1 + 0.05 * out * Math.sin(a * 5 + 1)), 0.03 + out * (0.02 + 0.028 * Math.sin(a * 11 + d * 3) + 0.02 * Math.sin(a * 17 + 2)) + 0.006 * Math.sin(x * 9 + z * 4), z * (1 + 0.05 * out * Math.cos(a * 4))); } q.computeVertexNormals(); return q; }), mat('#e9e2d0', { roughness: 0.95, side: THREE.DoubleSide }), 0, 0.81, 0, g); cloth.castShadow = false;
}
/** A lump of steamed sticky rice: grains stuck together all over a small soft ball, one wide. */
const riceLump = () => geo('riceLump', () => {
  const r = seeded('riceLump'), parts = [new THREE.IcosahedronGeometry(0.43, 3)], up = new THREE.Vector3(0, 1, 0), one = grain().clone(); one.computeBoundingBox(); const k = 0.17 / (one.boundingBox.max.y - one.boundingBox.min.y); one.scale(k * 1.15, k, k * 1.15);
  const o = new THREE.Object3D(), n = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i < 190; i++) { const y = 1 - 2 * (i + 0.5) / 190, a = i * 2.39996, s = Math.sqrt(1 - y * y); n.set(Math.cos(a) * s, y, Math.sin(a) * s); t.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); o.position.copy(n).multiplyScalar(0.412 + r() * 0.022); o.quaternion.setFromUnitVectors(up, t); o.updateMatrix(); parts.push(one.clone().applyMatrix4(o.matrix)); }
  const flat = parts.map((p) => { const q = p.index ? p.toNonIndexed() : p; for (const name of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(name)) q.deleteAttribute(name); return q; }), g = new THREE.BufferGeometry();
  for (const [name, w] of [['position', 3], ['normal', 3], ['uv', 2]]) { const all = new Float32Array(flat.reduce((m, q) => m + q.attributes.position.count * w, 0)); let at = 0; for (const q of flat) { if (q.attributes[name]) all.set(q.attributes[name].array, at); at += q.attributes.position.count * w; } g.setAttribute(name, new THREE.BufferAttribute(all, w)); }
  const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = 1 + 0.16 * Math.sin(x * 5 + 1) * Math.cos(z * 4 + y * 3) + 0.12 * Math.sin(y * 6 + z * 5 + 2); P.setXYZ(i, x * f, y * f, z * f); } // no two sides alike
  return g;
});
export function makeVessel(...a) { const o = makeVesselOf(...a); tagged(o.group, 'tool:' + a[0]); return o; }
function makeVesselOf(kind, steam) {
  const g = new THREE.Group(), out = { group: g, floor: 0.2, r: 1.1, curve: 0, fire: true, liquid: null };
  const handle = (y, z, len = 1.5, m = turnWood()) => turn(mesh(new THREE.CapsuleGeometry(0.11, len, 6, 14), m, 0, y, z, g), Math.PI / 2 - 0.12);
  const ears = (r, y) => { for (const s of [-1, 1]) turn(mesh(new THREE.TorusGeometry(0.24, 0.06, 10, 20, Math.PI), blue(), s * r, y, 0, g), Math.PI / 2, 0, -s * Math.PI / 2); };
  if (kind === 'pot' && !steam) { out.deep = mesh(new THREE.CircleGeometry(1.42, 48), new THREE.MeshStandardMaterial({ color: '#b9b196', roughness: 1, transparent: true, depthWrite: false, alphaMap: softDisc() }), 0, 0.6, 0, g); out.deep.rotation.x = -Math.PI / 2; out.deep.castShadow = false; } // the depth of the soup, seen through its surface
  const wet = (r, y, color, o = {}) => { out.liquid = mesh(new THREE.CircleGeometry(r, 48), new THREE.MeshStandardMaterial({ color, roughness: 0.08, transparent: true, opacity: 0.86, ...o }), 0, y, 0, g); out.liquid.rotation.x = -Math.PI / 2; out.liquid.castShadow = false; };
  if (kind === 'wok') { mesh(lathe([[0, 0], [0.5, 0.008], [0.95, 0.05], [1.25, 0.12], [1.5, 0.22], [1.72, 0.36], [1.86, 0.5], [1.9, 0.53], [1.94, 0.51], [1.92, 0.47], [1.77, 0.31], [1.54, 0.16], [1.27, 0.06], [0.95, -0.01], [0, -0.05]], 72), seasoned(), 0, 0.12, 0, g); flatUV(g.children[0].geometry); lip(1.93, 0.645, g); turn(mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.5, 14), steel('#77726e'), 0, 0.7, -2.08, g), -Math.PI / 2 + 0.1); handle(0.78, -2.75, 1.1); out.tool = spatula(g); Object.assign(out, { floor: 0.13, r: 1.28, curve: 0.16 }); }
  if (kind === 'pan') { // a flat non-stick pan: the turned shape is the same profile, for the food to lie on and to look at until the model is here
    const bed = mesh(lathe(PAN_SIDE, 72), nonstick(), 0, 0.074, 0, g); out.shell = new THREE.Group(); g.add(out.shell); out.shell.position.y = 0.074; out.shell.scale.y = 0.8; out.shell.rotation.y = Math.PI / 2 + 0.24;
    const fill = () => { const p = partsOf('pan'); if (!p || out.shell.children.length) return; mesh(p.body, nonstick(), 0, 0, 0, out.shell); mesh(p.neck, steel('#b9b6b0'), 0, 0, 0, out.shell); mesh(p.grip, mat('#141416', { roughness: 0.42 }), 0, 0, 0, out.shell); bed.visible = false; };
    fill(); if (bed.visible) loadPan().then(fill); out.tool = spatula(g); Object.assign(out, { floor: 0.1, r: 1.2 }); }
  if (kind === 'pot' || kind === 'fryer') { mesh(lathe([[0, 0.06], [1.35, 0.06], [1.46, 0.16], [1.46, 1.22], [1.55, 1.25], [1.55, 1.2], [1.5, 1.18], [1.5, 0.1], [1.38, 0], [0, 0]], 64), enamel(), 0, 0.05, 0, g); turn(mesh(new THREE.TorusGeometry(1.53, 0.05, 8, 64), blue(), 0, 1.29, 0, g), Math.PI / 2); ears(1.62, 1.02); for (const o of g.children) if (o !== out.deep) o.userData.pot = true; if (steam) { steamer(g); Object.assign(out, { floor: 0.86, r: 1 }); } else { wet(1.45, 0.98, kind === 'pot' ? '#dfe3d6' : '#e5a52a', kind === 'pot' ? { opacity: 0.3, depthWrite: false } : {}); Object.assign(out, { floor: 0.9, r: 1.12, float: true }); } }
  if (kind === 'grill') { mesh(new RoundedBoxGeometry(3.3, 0.5, 2, 4, 0.12), mat('#1a1a1c', { roughness: 0.5 }), 0, 0.36, 0, g); out.shell = new THREE.Group(); g.add(out.shell); const fill = () => { const p = partsOf('grill'); if (p && !out.shell.children.length) mesh(p.body, grillSkin(), 0, 0, 0, out.shell); }; fill(); if (!out.shell.children.length) loadGrill().then(fill); Object.assign(out, { floor: 0.69, r: 0.8, wide: 1.8, fire: false }); }
  if (kind === 'mortar') {
    // Sculpted Thai Ang Sila speckled granite stone mortar: heavy flared foot, thick rounded stone lip, subtle organic chiseled surface
    const mGeo = geo('graniteMortar', () => {
      const e = lathe([[0, 0], [0.84, 0], [0.9, 0.1], [0.86, 0.24], [0.95, 0.44], [1.16, 0.76], [1.34, 1.15], [1.42, 1.44], [1.4, 1.54], [1.28, 1.58], [1.14, 1.54], [1.05, 1.24], [0.86, 0.78], [0.58, 0.5], [0.28, 0.4], [0, 0.38]], 72);
      const p = e.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z);
        if (r > 0.25 && y > 0.08) { const a = Math.atan2(z, x), n = (Math.sin(a * 9 + y * 8) * 0.5 + Math.cos(a * 17 - y * 13) * 0.5) * 0.008; p.setXYZ(i, x + (x / r) * n, y, z + (z / r) * n); }
      }
      e.computeVertexNormals(); return e;
    });
    mesh(mGeo, granitePbr(false), 0, 0, 0, g);
    // Heavy ergonomic granite stone pestle with smooth hemispherical pounding head and smooth domed top (zero sharp vertex peak!)
    out.pestle = new THREE.Group();
    const pGeo = geo('granitePestle', () => lathe([[0, 0], [0.14, 0.025], [0.24, 0.1], [0.3, 0.22], [0.31, 0.38], [0.26, 0.62], [0.19, 0.96], [0.165, 1.32], [0.175, 1.72], [0.205, 2.02], [0.195, 2.15], [0.145, 2.24], [0.075, 2.29], [0, 2.31]], 44));
    mesh(pGeo, granitePbr(true), 0, 0, 0, out.pestle);
    out.pestle.position.set(0.35, 1.05, 0.1); out.pestle.rotation.z = -0.28; g.add(out.pestle);
    Object.assign(out, { floor: 0.62, r: 0.72, curve: 0.25, fire: false });
  }
  if (kind === 'tray') { out.shell = makeTray(); out.shell.rotation.y = 0.32; g.add(out.shell); Object.assign(out, { floor: TRAY, r: 0.95, curve: 0, fire: false }); }
  if (kind === 'mat') { for (let i = 0; i < 17; i++) turn(mesh(new THREE.CapsuleGeometry(0.085, 2.9, 4, 10), wood(i % 2 ? '#d9b777' : '#cfa964'), 0, 0.09, (i - 8) * 0.165, g)).rotation.z = Math.PI / 2; for (const x of [-0.9, 0.9]) mesh(new THREE.BoxGeometry(0.05, 0.03, 2.7), mat('#f4efe2'), x, 0.18, 0, g); Object.assign(out, { floor: 0.2, r: 0.95, curve: 0, fire: false }); }
  if (kind === 'bowl') {
    const b = dishOf(1.75, 0.95); g.add(b);
    out.spoon = stirSpoon();
    out.spoon.position.set(0.6, 0.435, 0); out.spoon.rotation.z = -0.5; g.add(out.spoon);
    Object.assign(out, { floor: 0.2, r: 1.0, curve: 0.25, fire: false });
  }
  if (kind === 'oven') { mesh(new RoundedBoxGeometry(4.1, 0.28, 3, 4, 0.1), mat('#b9452f', { roughness: 0.8 }), 0, 0.14, -0.1, g); const arch = new THREE.Shape(); arch.absarc(0, 0, 2.05, 0, Math.PI, false); arch.lineTo(-1.6, 0); arch.absarc(0, 0, 1.6, Math.PI, 0, true); arch.closePath(); const br = mesh(new THREE.ExtrudeGeometry(arch, { depth: 1.1, bevelEnabled: false, curveSegments: 32 }), mat('#c9583d', { roughness: 0.9 }), 0, 0.28, -1.75, g); br.scale.y = 0.85; const back = mesh(new THREE.CircleGeometry(1.6, 32, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#2a120a', emissive: '#ff5a14', emissiveIntensity: 0.55 }), 0, 0.28, -1.72, g); back.scale.y = 0.85; out.glow = back.material; mesh(lathe([[0, 0.02], [1.3, 0.02], [1.42, 0.12], [1.46, 0.1], [1.34, 0], [0, 0]], 56), steel(), 0, 0.29, 0.1, g); mesh(new THREE.CylinderGeometry(1.24, 1.26, 0.09, 56), mat('#f3dca6', { roughness: 0.9 }), 0, 0.36, 0.1, g); Object.assign(out, { floor: 0.42, r: 1.0, z: 0.1, fire: false }); }
  // where food may lie: radius (or half width and half depth) and the height of the rim
  out.rim = { wok: [1.84, 0.63], pan: [1.62, 0.47], pot: [1.44, 1.27], fryer: [1.44, 1.27], grill: [1.5, 1.5, 0.84], mortar: [1.16, 1.55], mat: [1.42, 1.2, 1.32], tray: [1.45, 1.2, 0.95], bowl: [1.62, 0.95], oven: [1.2, 0.75] }[kind]; out.level = { grill: 0.672, mat: 0.175, tray: TRAY }[kind];
  return out;
}
const grillSkin = () => geo('grillskin', () => { // an electric contact grill, scanned maps, its shell in gloss black
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 1, envMapIntensity: 1.2 }), load = (n, f) => new THREE.TextureLoader().load(`./models/grill_${n}.webp`, (t) => { t.flipY = false; t.anisotropy = 4; f(t); m.needsUpdate = true; });
  load('c', (t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.color.setScalar(1.7); }); load('r', (t) => { m.roughnessMap = m.metalnessMap = t; m.roughness = 0.8; }); load('n', (t) => (m.normalMap = t)); m.color.set('#17171a'); return m; });
/** Inside, then outside, of the flat pan: radius and height, as the model has them. */
const PAN_SIDE = [[0, 0.033], [0.85, 0.033], [1, 0.038], [1.13, 0.05], [1.25, 0.073], [1.34, 0.108], [1.42, 0.155], [1.47, 0.209], [1.52, 0.267], [1.57, 0.328], [1.6, 0.388], [1.64, 0.449], [1.67, 0.507], [1.7, 0.494], [1.67, 0.433], [1.63, 0.371], [1.55, 0.248], [1.43, 0.129], [1.26, 0.041], [1, 0.005], [0, 0]].map(([r, y]) => [r, y * 0.8]);
const nonstick = () => mat('#1d1d20', { roughness: 0.4, metalness: 0.25, side: THREE.DoubleSide });
export const loadPan = () => loadShapes(['pan']);
export const loadGrill = () => { grillSkin(); return loadShapes(['grill']); };
export function makeStove(...a) { return tagged(makeStoveOf(...a), 'tool:stove'); }
function makeStoveOf() {
  const g = new THREE.Group();
  const black = mat('#1b1a1b', { metalness: 0.5, roughness: 0.42 }); // a round gas ring standing on the wood
  mesh(lathe([[1.68, 0], [1.66, 0.07], [1.6, 0.1], [1.45, 0.1], [1.36, 0.06], [0, 0.06]], 72), black, 0, 0, 0, g); turn(mesh(new THREE.TorusGeometry(1.7, 0.022, 8, 96), mat('#c9973f', { metalness: 0.9, roughness: 0.3 }), 0, 0.02, 0, g), Math.PI / 2); turn(mesh(new THREE.TorusGeometry(1.24, 0.075, 12, 64), black, 0, 0.62, 0, g), Math.PI / 2); mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.34, 40), black, 0, 0.27, 0, g);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.3, b = mesh(new THREE.BoxGeometry(0.12, 0.62, 0.46), black, Math.cos(a) * 1.2, 0.36, Math.sin(a) * 1.2, g); b.rotation.y = -a + Math.PI / 2; }
  g.ring = turn(mesh(new THREE.TorusGeometry(0.92, 0.055, 10, 48), new THREE.MeshBasicMaterial({ color: '#4ea8ff', transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }), 0, 0.48, 0, g), Math.PI / 2);
  g.ring.castShadow = g.ring.receiveShadow = false;
  g.flames = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, f = mesh(geo('flame', () => { const c = new THREE.ConeGeometry(0.085, 0.46, 12, 6, true), y = c.attributes.position, l = []; c.translate(0, 0.23, 0); for (let k = 0; k < y.count; k++) { const u = 1 - y.getY(k) / 0.46; l.push(0.5 * u * u, 0.75 * u * u, u ** 1.3); } c.setAttribute('color', new THREE.Float32BufferAttribute(l, 3)); return c; }), geo('flameM', () => new THREE.MeshBasicMaterial({ color: '#5aa8ff', vertexColors: true, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false })), Math.cos(a) * 0.94, 0.44, Math.sin(a) * 0.94, g); f.castShadow = f.receiveShadow = false; f.rotation.set(Math.sin(a) * 0.72, 0, -Math.cos(a) * 0.72); g.flames.push(f); }
  return g;
}

// How much of a piece hangs under the surface of a soup: meat and roots nearly all of it, mushrooms and tofu less, leaves lie on top.
const SINK = { leaf: 0.5, herb: 0.5, shroom: 0.68, cube: 0.72, shrimp: 0.5, slab: 0.8, squid: 0.78, nuts: 0.72, stalk: 0.82, root: 0.85, ball: 0.75, chili: 0.62 };
export const sinkOf = (id) => SINK[ITEMS[id][1]] ?? 0.75;
export const LIE = (id) => (ITEMS[id][1] === 'squid' ? { rx: -Math.PI / 2, j: 1, sink: sinkOf(id) } : { rx: 0, j: 1.6, sink: sinkOf(id) });
const UP = new THREE.Vector3(0, 1, 0), QY = new THREE.Quaternion();
export const spin = (o, a) => o.quaternion.premultiply(QY.setFromAxisAngle(UP, a)); // turn about the upright axis, last
// What heat does to the colour, as a multiplier on the raw one.
const DONE = { slab: '#b98a62', mince: new THREE.Color(0.8, 1.55, 1.7), leaf: '#b9c47c', stalk: '#d3dc9c', shrimp: '#ffd2b0', squid: '#fff0d8', shroom: '#c9a886', noodle: '#f0d9ae' };
// Meat goes from red to brown or pale, which no multiplied tint can do: keep the scan's light and dark, move its hue by `heat`.
const MEAT = { beef: ['#6e4026', '#80593f'], pork: ['#cf9c6c', '#dcbc9a'], chicken: ['#e2ae70', '#e8c69c'], duck: ['#b06a38', '#b98a66'], salmon: ['#e58d62', '#f0986e'], tuna: ['#a56f58', '#b98f7c'] }; // [fried, boiled]
const MINCED = { pork_mince: ['#a87650', '#c4a283'], chicken_mince: ['#bd8f5e', '#d6b48a'], beef_mince: ['#5f3823', '#745140'] }; // small pieces brown all over
const meatOf = (id) => ['slab', 'mince'].includes(ITEMS[id][1]) && (MINCED[id] ?? MEAT[id.split('_')[0]]);
export const meatTone = (id, wet) => { const t = meatOf(id); return t ? t[wet ? 1 : 0] : null; };
// Grill marks and a rough char over seared meat, worked out from where each point sits on the piece.
function grilled(m, ge) {
  const before = m.onBeforeCompile, s = (ge.computeBoundingSphere(), ge.boundingSphere), at = { value: new THREE.Vector4(s.center.x, s.center.y, s.center.z, 1 / s.radius) };
  m.roughness = 0.5; m.onBeforeCompile = (k, r) => {
    before(k, r); k.uniforms.uAt = at;
    k.vertexShader = 'uniform vec4 uAt; varying vec3 vOn;\n' + k.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvOn = (position - uAt.xyz) * uAt.w;');
    k.fragmentShader = `varying vec3 vOn;
float gh(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float gn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(gh(i), gh(i + vec3(1,0,0)), f.x), mix(gh(i + vec3(0,1,0)), gh(i + vec3(1,1,0)), f.x), f.y), mix(mix(gh(i + vec3(0,0,1)), gh(i + vec3(1,0,1)), f.x), mix(gh(i + vec3(0,1,1)), gh(i + vec3(1,1,1)), f.x), f.y), f.z); }
` + k.fragmentShader.replace('float lum =', `float gA = gn(vOn * 7.0), gB = gn(vOn * 26.0), gC = gn(vOn * 70.0); float lum =`).replace('uTone * (0.5 + 1.5 * lum), uHeat);', `uTone * (0.45 + 0.9 * lum) * mix(vec3(0.62, 0.5, 0.42), vec3(1.35, 1.12, 0.85), gA * 0.5 + gB * 0.5) * (0.8 + 0.4 * gC), uHeat);
float gl = abs(fract((vOn.x + vOn.z) * 1.9 + (gA - 0.5) * 0.12) - 0.5); diffuseColor.rgb *= mix(0.2, 1.0, smoothstep(0.07, 0.15, gl + (gB - 0.5) * 0.06));`);
  };
  m.customProgramCacheKey = () => 'grilled'; return m;
}
export function sear(m, id, heat, wet = false) {
  const tone = meatOf(id); if (!tone) return m;
  const c = m.clone(), u = { value: heat }, col = { value: new THREE.Color(tone[wet ? 1 : 0]) }; c.userData.heat = u;
  c.onBeforeCompile = (s) => { s.uniforms.uHeat = u; s.uniforms.uTone = col; s.fragmentShader = 'uniform float uHeat; uniform vec3 uTone;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat lum = dot(diffuseColor.rgb, vec3(0.35, 0.45, 0.2)); diffuseColor.rgb = mix(diffuseColor.rgb, uTone * (0.5 + 1.5 * lum), uHeat);'); };
  c.customProgramCacheKey = () => 'sear'; return c;
}
export const doneTint = (id) => id === 'tofu' && !wetPlate ? new THREE.Color('#f0b45c') : meatOf(id) ? new THREE.Color(1, 1, 1) : id === 'river_prawn' ? new THREE.Color(2.3, 1.05, 0.5) : id === 'onion' ? new THREE.Color(1.3, 1.24, 1.02) : new THREE.Color(id === 'garlic' ? '#f3c668' : id === 'potato' ? '#fff0c8' : id === 'shallot' ? '#f4dcc0' : id === 'basil' ? '#93a45c' : DONE[ITEMS[id][1]] ?? '#f6e6cc');
// A cooked prawn: its own picture has the orange bands over white flesh, as in the pan (live.js).
const prawn = (m) => { const c = m.clone(); c.roughness = 0.34; return c; };
const cooked = (id, m) => { const key = m.uuid + id + wetPlate; if (!COOKED.has(key)) { const c = id === 'shrimp' ? prawn(m) : meatOf(id) ? sear(m, id, 1, wetPlate) : m.clone(); if (id !== 'shrimp') c.color.multiply(doneTint(id)); COOKED.set(key, c); } return COOKED.get(key); };
const COOKED = new Map(); let rawPlate = false, wetPlate = false;
// Baked and fried surfaces: a base colour with soft blots on it, seen from above. spots = [colour, how many, smallest, largest, strength].
const crust = (key, base, spots, o = {}) => geo('crust' + key, () => {
  const N = 384, c = document.createElement('canvas'), x = c.getContext('2d'), r = seeded(key); c.width = c.height = N; x.fillStyle = base; x.fillRect(0, 0, N, N);
  for (const [col, n, a, b, k] of spots) for (let i = 0; i < n; i++) {
    const t = r() * TAU, d = Math.sqrt(r()) * N * 0.52, R = a + (b - a) * r(), px = N / 2 + Math.cos(t) * d, py = N / 2 + Math.sin(t) * d, g = x.createRadialGradient(0, 0, 0, 0, 0, R);
    g.addColorStop(0, col); g.addColorStop(0.55, col); g.addColorStop(1, col + '00'); x.save(); x.translate(px, py); x.rotate(r() * 6); x.scale(1, 0.55 + r() * 0.45); x.globalAlpha = k * (0.5 + 0.5 * r()); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fill(); x.restore();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.5, roughness: 0.7, side: THREE.DoubleSide, ...o });
});
// Lay a texture flat over a shape as seen from above; `w` is the shape's own width.
const topUV = (g, w = 2) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getZ(i) / w + 0.5 + p.getY(i) * 0.2); return g; };
const BREAD = [['#c98238', 60, 14, 60, 0.4], ['#f3cf8e', 50, 8, 40, 0.35], ['#a35d22', 90, 3, 14, 0.3]];
const breadMat = () => crust('bread', '#dda053', BREAD, { roughness: 0.55 });
const TINTS = new Map(), COATS = new WeakMap();
// A clone does not take the shader changes along: carry them over, and lay the colour on last, over the cooked meat.
const coated = (c, m, color) => {
  const under = COATS.get(m); if (under) { m = under.m; color = under.color.clone().multiply(color); } // a second coat mixes into the first
  COATS.set(c, { m, color });
  const u = { value: color }, key = m.customProgramCacheKey();
  c.onBeforeCompile = (s, g) => { m.onBeforeCompile(s, g); s.uniforms.uCoat = u; s.fragmentShader = 'uniform vec3 uCoat;\n' + s.fragmentShader.replace('#include <roughnessmap_fragment>', 'diffuseColor.rgb *= uCoat;\n#include <roughnessmap_fragment>'); };
  c.customProgramCacheKey = () => key + 'coat';
};
const tinted = (m, color) => { const key = m.uuid + (color.isColor ? [color.r, color.g, color.b] : color); if (!TINTS.has(key)) { const c = m.clone(); if (Object.hasOwn(m, 'onBeforeCompile')) coated(c, m, new THREE.Color(color)); else c.color.multiply(new THREE.Color(color)); TINTS.set(key, c); } return TINTS.get(key); };
const TAN = new THREE.Color(0.6, 0.34, 0.16), COAL = new THREE.Color(0.035, 0.028, 0.024), at01 = (x) => Math.min(1, Math.max(0, x));
/** What burning does to a colour: multiply by this. 0 leaves it alone, 0.5 is brown, 1 is black. */
export const charTone = (k, out = new THREE.Color()) => out.set('#ffffff').lerp(TAN, at01(k / 0.5)).lerp(COAL, at01((k - 0.4) / 0.6));
const charred = (m, k) => { if (!m.color) return m; const key = m.uuid + 'char' + k; if (!TINTS.has(key)) { const c = m.clone(), t = charTone(k); if (Object.hasOwn(m, 'onBeforeCompile')) coated(c, m, t); else c.color.multiply(t); c.emissive?.multiply(t); TINTS.set(key, c); } return TINTS.get(key); };
const tintAll = (o, color) => { o.traverse((c) => { if (c.isMesh) c.material = tinted(c.material, color); }); return o; };
const reachOf = (ge, S) => { ge.computeBoundingBox(); const b = ge.boundingBox; return Math.max((b.max.x - b.min.x) * S[0], (b.max.y - b.min.y) * S[1], (b.max.z - b.min.z) * S[2]) / 2; }; // half the length of a piece: it must not hang over the rim
/** Fried mince: rough lumps of every size, a few big ones and many crumbs, piled higher in the middle. `turn` 0: the lumps, 1: the crumbs that fill the gaps. */
const FRIED = { pork_mince: ['#b57a48', '#6b3d1e', '#d8ab78'], chicken_mince: ['#bd8447', '#7a4a20', '#dcb27c'], beef_mince: ['#7e4a29', '#432211', '#a4744a'] };
function crumbled(g, id, at, cut, dark, turn) {
  const k = at.size, many = turn ? 240 : 190, r = seeded(id + 'fried' + turn), G = groundOf(g), tones = (FRIED[id] ?? FRIED.pork_mince).map((c) => new THREE.Color(c).multiplyScalar(1.08 - 0.3 * dark)), o = new THREE.Object3D(), tone = new THREE.Color();
  const m = friedMeat(), kinds = [0, 1, 2, 3].map((i) => nugget(i + 11, turn ? 3 : 5, 0.85)), sets = kinds.map((q, i) => new THREE.InstancedMesh(q, m, Math.ceil((many - i) / 4)));
  const sizes = Array.from({ length: many }, () => (turn ? 0.06 + 0.075 * r() ** 1.6 : 0.115 + 0.27 * r() ** 3) * k * cut).sort((a, b) => b - a), far = (x, z) => Math.hypot(x - at.x, z - at.z) / k;
  sizes.forEach((s, i) => {
    const S = [s, s * (0.72 + 0.26 * r()), s * (0.78 + 0.22 * r())], ge = kinds[i % 4], p = drop(G, ge, S, { rx: 0, j: 1.4, tuck: turn ? 0.5 : 0.28 }, { x: at.x, z: at.z, r: (turn ? 0.74 : 0.7) * k, tries: turn ? 3 : 6, even: true, inside: (x, z) => far(x, z) < (turn ? 0.84 : 0.76), lid: (x, z) => 0.14 + (turn ? 0.5 : 0.42) * k * Math.max(0, 1 - (far(x, z) / 0.9) ** 2) }, r, { big: 1 });
    o.position.set(p.x, p.y - (turn ? 0.035 : 0), p.z); o.quaternion.copy(p.q); o.scale.set(...S).multiplyScalar(p.big); o.updateMatrix(); sets[i % 4].setMatrixAt(i >> 2, o.matrix);
    const u = r(); tone.copy(tones[0]).lerp(tones[u < 0.7 ? 1 : 2], u < 0.7 ? r() * 0.8 : r() * 0.7).multiplyScalar((0.7 + 0.3 * lightAt(G, p)) * (0.92 + 0.2 * r())); sets[i % 4].setColorAt(i >> 2, tone);
  });
  for (const q of sets) { q.castShadow = q.receiveShadow = true; g.add(tagged(q, 'item:' + id)); }
}
function heap(g, id, ...a) { const n = g.children.length, o = heapOf(g, id, ...a); for (const c of g.children.slice(n)) tagged(c, 'item:' + id); return o; }
function heapOf(g, id, n, R, y0, h, seed = 'x', big = 1, { at = [0, 0], float, over = false, tuck = 0, room: own } = {}) { // a pile of bits that lie on the plate, on the mound and on each other
  const [ge, m, n0, s, lie0 = LIE(id)] = bitsOf(id), lie = { sink: sinkOf(id), ...lie0, ...(tuck && { tuck }), ...(float && { j: 0.35 }) }, c = Math.max(1, Math.round(n0 * n)), im = new THREE.InstancedMesh(ge, id === 'papaya' ? tinted(m, new THREE.Color(1.2, 1.24, 0.86)) : rawPlate && id !== 'shrimp' ? m : cooked(id, m), c), o = new THREE.Object3D(), r = seeded(id + seed), S = (Array.isArray(s) ? s : [s, s, s]).map((k) => k * big), G = groundOf(g), E = R + 0.22, edge = Math.min(1.72, 1.88 - reachOf(ge, S)), far = (x, z) => Math.hypot(x - at[0], z - at[1]);
  const room = { x: at[0], z: at[1], r: R, float, tries: over ? 3 : 5, even: over, inside: (x, z) => far(x, z) < E && Math.hypot(x, z) < edge && !(over && h > 1 && ledge(G, x, z)), lid: over ? () => y0 + h + 0.3 : (x, z) => y0 + 0.16 + (h + 0.12) * Math.max(0, 1 - (far(x, z) / E) ** 2), ...own }, got = [], tone = new THREE.Color();
  for (let i = 0; i < c; i++) { const p = drop(G, ge, S, lie, room, r, { keep: over && c <= 14 }); got.push(p); o.position.set(p.x, p.y, p.z); o.quaternion.copy(p.q); o.scale.set(...S).multiplyScalar(p.big); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  got.forEach((p, i) => im.setColorAt(i, tone.setScalar((0.78 + 0.22 * lightAt(G, p)) * (0.93 + 0.12 * r())))); im.castShadow = im.receiveShadow = true; g.add(im); return im;
}
const BRIGHT = new THREE.Color(1.5, 1.62, 1.86); // the scanned rice is a little brown; cooked rice is white
// The big heap of rice or noodles on a plate, in one piece: R wide, h high, in the dish's colour. False until its scan is here.
function mound(g, id, R, y, h, shade, x = 0, z = 0) {
  const s = bareOf(id); if (!s) return false; s.geometry.computeBoundingBox(); const b = s.geometry.boundingBox, o = new THREE.Mesh(s.geometry, tinted(s.material, ITEMS[id][1] === 'rice' ? new THREE.Color(shade).multiply(BRIGHT) : shade));
  o.scale.set(2 * R / (b.max.x - b.min.x), h / (b.max.y - b.min.y), 2 * R / (b.max.z - b.min.z)); o.position.set(x, y - b.min.y * o.scale.y, z); o.rotation.y = 0.7; o.castShadow = o.receiveShadow = true; g.add(o); return true;
}
// A round tortilla folded along x: a soft bend at the bottom, two half-moon sides leaning out.
function shellGeo() {
  const R = 0.98, b = 0.17, am = 1.3, rings = 14, segs = 56, v = [], ix = [];
  for (let i = 0; i <= rings; i++) for (let k = 0; k <= segs; k++) {
    const d = (R * i) / rings, t = (k / segs) * TAU, s = d * Math.sin(t), a = Math.min(Math.abs(s) / b, am), rest = Math.max(0, Math.abs(s) - b * am), wob = Math.sin(t * 5) * 0.025 * (i / rings) ** 3;
    v.push(d * Math.cos(t), b * (1 - Math.cos(a)) + Math.sin(am) * rest, Math.sign(s) * (b * Math.sin(a) + Math.cos(am) * rest + wob));
    if (i && k) { const q = i * (segs + 1) + k, o = q - segs - 1; ix.push(o - 1, o, q, o - 1, q, q - 1); }
  }
  const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); ge.setIndex(ix); ge.computeVertexNormals(); return ge;
}
// Dough never rises evenly: push a turned shape in and out beyond radius `from`.
const rough = (e, from) => { const p = e.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = Math.hypot(x, z); if (d < from) continue; const a = Math.atan2(z, x), n = Math.sin(a * 5 + 1) * 0.5 + Math.sin(a * 11 + 2) * 0.35 + Math.sin(a * 23) * 0.25, k = 1 + 0.018 * n; p.setXYZ(i, x * k, y * (1 + 0.22 * n + 0.12 * Math.sin(a * 37 + d * 30)), z * k); } e.computeVertexNormals(); return e; };
// A puddle of sauce: thin, glossy, with an uneven edge and wet clearcoat highlight.
const puddle = (g, color, r, x = 0, z = 0) => { const l = scaled(mesh(geo('puddle', () => { const e = topUV(lathe([[0, 0], [1, 0], [0.95, 0.03], [0.8, 0.045], [0, 0.05]], 72)), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.035 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5) + 0.025 * Math.sin(a * 11 + 2); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } e.computeVertexNormals(); return e; }), geo('pudM' + color, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.14, clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 1.25 })), x, 0.075, z, g), r, 1, r); l.castShadow = false; return l; };
// A small white ceramic ramekin/bowl of glossy sauce that stands on a plate or wooden board.
const cup = (g, color, x, z, r = 0.36, { y = 0.1, speckled = false } = {}) => { const c = new THREE.Group(), d = dishOf(1.75, 0.95); d.scale.setScalar(r / 1.75); c.add(d); const m = geo('cupM' + color + (speckled ? 'p' : ''), () => new THREE.MeshPhysicalMaterial({ color, ...(speckled ? { map: crust('cupPep', '#ffffff', [['#17100b', 220, 1, 3.2, 0.88], ['#3a2a1c', 140, 1, 2.2, 0.78]], {}).map } : {}), roughness: 0.14, clearcoat: 0.9, clearcoatRoughness: 0.1, bumpMap: ripple(), bumpScale: 0.8, envMapIntensity: 1.3 })); const l = mesh(new THREE.CircleGeometry(r * 0.9, 40), m, 0, 0.72 * r / 1.75, 0, c); l.rotation.x = -Math.PI / 2; l.castShadow = false; c.position.set(x, y, z); g.add(c); return c; };
// Slices laid in a row beside the food, each one leaning on the one before it. Every slice lies on the real plate: where the plate
// begins to rise it tips up with it, and it is let down (the far one first, so that the cut faces look at the cook) until its first point touches the china or the slice below.
function row(g, id, ...a) { const n = g.children.length, o = rowOf(g, id, ...a); for (const c of g.children.slice(n)) tagged(c, 'item:' + id); return o; }
function rowOf(g, id, a0, n, r = 1.17, size = 1) {
  const [ge, m, , s] = bitsOf(id); ge.computeBoundingBox(); const q = ge.boundingBox.getSize(new THREE.Vector3()), S = (Array.isArray(s) ? s : [s, s, s]).map((k) => k * size), w = Math.max(q.x * S[0], q.z * S[2]), th = q.y * S[1], da = w * 0.52 / r;
  const lean = Math.min(0.5, th / (w * 0.4)) + 0.08, tip = Math.atan2(plateAt(r + w / 2) - plateAt(r - w / 2), w), v = new THREE.Vector3(), up = new THREE.Vector3(), ring = []; let last = null;
  for (const f of [0.35, 0.7, 1]) for (let k = 0; k < 40; k++) ring.push([Math.cos(k / 40 * TAU) * f * w / 2, Math.sin(k / 40 * TAU) * f * w / 2]);
  for (let i = 0; i < n; i++) {
    const a = a0 + (n - 1 - i) * da, p = new THREE.Group(), one = scaled(mesh(ge, m, 0, 0, 0, p), ...S); one.rotation.set(0, i * 2.2, i % 2 * Math.PI); p.rotation.order = 'YZX'; p.rotation.set(i ? -lean : 0, -a, tip); p.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); p.name = 'side'; p.updateMatrix();
    const at = ([x, z], y) => v.set(x, y, z).applyMatrix4(p.matrix); let y = 0;
    for (const e of ring) { at(e, -th / 2); y = Math.max(y, plateAt(Math.hypot(v.x, v.z)) - v.y); if (last) { const h = last.over(v.x, v.z); if (h !== null) y = Math.max(y, h - v.y); } }
    p.position.y = y + 0.003; p.updateMatrix(); up.set(0, 1, 0).transformDirection(p.matrix); const c = at([0, 0], th / 2).clone(), N = up.clone(); // the top face of this one, for the next to lie on
    last = { over: (x, z) => { const h = c.y - (N.x * (x - c.x) + N.z * (z - c.z)) / N.y; return Math.hypot(x - c.x, h - c.y, z - c.z) <= w / 2 ? h : null; } }; g.add(p);
  }
}
// Rice turned out of a bowl: a round dome whose skin is real grains, with little pieces of `bits` pressed in among them.
const domeAt = (R, h, u, a) => { const t = u ** 0.62 * Math.PI / 2, r = Math.sin(t) ** 0.88, y = Math.cos(t) ** 0.88; return [R * r * Math.cos(a), h * y, R * r * Math.sin(a)]; };
function dome(g, id, ...a) { const n = g.children.length, o = domeOf(g, id, ...a); for (const c of g.children.slice(n)) tagged(c, 'item:' + id); return o; }
function domeOf(g, id, R, h, shade, x = 0, z = 0, bits = [], y0 = 0.09, cuts = {}) {
  const G = new THREE.Group(), r = seeded('dome' + id + R), col = new THREE.Color(shade), sticky = id === 'sticky_rice', o = new THREE.Object3D(), n = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3(), M = new THREE.Matrix4(); G.position.set(x, y0, z); g.add(G);
  const under = geo('ricedome', () => { const p = []; for (let i = 0; i <= 20; i++) { const q = domeAt(1, 1, i / 20, 0); p.push([q[0], q[1]]); } p[0][0] = 0; p[20][1] = 0; return lathe(p.reverse(), 48); });
  scaled(mesh(under, mat('#' + col.clone().multiplyScalar(sticky ? 0.86 : 0.9).getHexString(), { roughness: 0.75, side: THREE.DoubleSide }), 0, 0, 0, G), R - 0.012, h - 0.012, R - 0.012);
  const place = (u, a, sink) => { const [px, py, pz] = domeAt(R, h, u, a); n.set(px / (R * R), py / (h * h), pz / (R * R)).normalize(); o.position.set(px, py, pz).addScaledVector(n, -sink); X.set(r() - 0.5, r() - 0.5, r() - 0.5).cross(n).normalize(); Z.crossVectors(X, n); o.quaternion.setFromRotationMatrix(M.makeBasis(X, n, Z)); };
  const L = sticky ? 0.044 : 0.064, W = sticky ? 0.024 : 0.0205, N = Math.round(1.55 * 2 * Math.PI * R * (R + h) / 2 / (4 * L * W * 0.72)), tone = new THREE.Color();
  const im = new THREE.InstancedMesh(geo('ricegrain', () => grain().clone().rotateZ(Math.PI / 2).scale(12.5, 37.7, 37.7)), mat('#ffffff', { roughness: 0.32, emissive: '#' + col.clone().multiplyScalar(sticky ? 0.1 : 0.16).getHexString() }), N); im.name = 'grains'; im.receiveShadow = true; im.userData.clump = sticky; // comes out of the bowl in lumps, not grain by grain
  for (let i = 0; i < N; i++) { place((i + r()) / N, i * 2.39996 + r() * 0.4, W * (r() * 0.9 - 0.25)); o.rotateZ((r() - 0.5) * 0.5); const k = lengthOf(r()), w = W * (0.88 + r() * 0.26); o.scale.set(L * k, w, w * 1.05); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, tone.copy(col).multiplyScalar((sticky ? 0.93 : 1.06) + 0.2 * r())); }
  G.add(im);
  bits.forEach(([b, c0, wide, meat], q) => { const c = Math.round(c0 * manyOf(cuts[b] ?? 1)); // meat: `wide` is how wide a piece is on the plate, it lies proud of the rice and a little browned
    const [ge, mt, , s] = bitsOf(b); ge.computeBoundingBox(); const bb = ge.boundingBox.getSize(new THREE.Vector3()), s3 = Array.isArray(s) ? s : [s, s, s], size = (cuts[b] ?? 1) * (meat ? wide / Math.max(bb.x * s3[0], bb.z * s3[2]) : wide), S = s3.map((k) => k * size), skin = cooked(b, mt), B = new THREE.InstancedMesh(ge, meat && ['pork', 'chicken'].includes(b) ? tinted(skin, new THREE.Color(b === 'pork' ? '#c4c0b4' : '#a37f62')) : meat && b === 'egg' ? tinted(skin, new THREE.Color('#fff0b8')) : skin, c); const mid = ge.boundingBox.getCenter(new THREE.Vector3()), th = (ge.boundingBox.max.y - ge.boundingBox.min.y) * S[1]; B.name = 'grains'; B.castShadow = B.receiveShadow = true;
    for (let i = 0; i < c; i++) { place(0.02 + 0.9 * (i + r()) / c, i * 2.39996 + q * 1.7 + r(), meat && b !== 'egg' ? -th * 0.12 : th * (meat ? 0.05 : 0.12)); o.scale.set(...S).multiplyScalar(0.8 + r() * 0.4); o.updateMatrix(); X.copy(mid).negate().applyMatrix4(M.copy(o.matrix).setPosition(0, 0, 0)); o.position.add(X); o.updateMatrix(); B.setMatrixAt(i, o.matrix); }
    G.add(tagged(B, 'item:' + b));
  });
  return G;
}
// A fried egg goes on top of the rice and sags over it, so no edge of it hangs in the air.
function drape(o, R, h, x, z, y0) {
  const at = (d) => h * Math.max(0, 1 - Math.min(1, d / R) ** (2 / 0.88)) ** 0.44, v = new THREE.Vector3(), n = new THREE.Vector3(), N = new THREE.Matrix3(), box = new THREE.Box3().setFromObject(o), low = box.min.y, c = box.getCenter(new THREE.Vector3()), g = new THREE.Group();
  o.updateMatrixWorld(true); o.traverse((m) => {
    if (!m.isMesh) return; const e = m.geometry.clone(), P = e.attributes.position, Q = e.attributes.normal, p = new Float32Array(P.count * 3), q = new Float32Array(P.count * 3); N.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); n.fromBufferAttribute(Q, i).applyMatrix3(N); const X = v.x - c.x + 0.04, Z = v.z - c.z + 0.12, d = Math.hypot(X, Z), k = (at(d + 0.02) - at(Math.max(0, d - 0.02))) / 0.04 / (d || 1);
      p.set([X, v.y - low + at(d) + 0.012, Z], i * 3); n.set(n.x - k * X * n.y, n.y, n.z - k * Z * n.y).normalize(); q.set([n.x, n.y, n.z], i * 3);
    }
    e.setAttribute('position', new THREE.BufferAttribute(p, 3)); e.setAttribute('normal', new THREE.BufferAttribute(q, 3)); e.computeBoundingSphere(); e.computeBoundingBox(); const w = mesh(e, m.material, 0, 0, 0, g); w.castShadow = w.receiveShadow = true;
  }); g.position.set(x, y0, z); return g;
}
// A lime is served cut: two halves lying on their skin, so that the skin is seen to touch the plate.
function halves(...a) { return tagged(halvesOf(...a), 'item:' + a[0]); }
function halvesOf(id) {
  const g = new THREE.Group(), [, , a, b] = ITEMS[id], R = 0.62;
  for (const [x, z, tilt, turnY] of [[-0.5, 0.55, 0.1, 0.45], [0.3, -0.45, 0.2, -0.5]]) {
    const h = new THREE.Group(), q = new THREE.Group(); q.add(h); q.position.set(x, R, z); q.rotation.y = turnY; h.rotation.x = tilt; g.add(q);
    const cut = scanOf(id, true); if (cut) { const c = mesh(cut.geometry, cut.material, 0, 0, 0, h); c.scale.setScalar(R); c.rotation.y = x * 3; continue; }
    mesh(geo('limehalf', () => new THREE.SphereGeometry(1, 32, 14, 0, TAU, Math.PI / 2, Math.PI / 2)), mat(a, { roughness: 0.35, tex: 'skin' }), 0, 0, 0, h).scale.set(R, R * 1.05, R);
    const face = mesh(geo('halfface', () => flat(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2))), crossMat(id, a, b, "#eef5cf"), 0, 0.004, 0, h); face.scale.setScalar(R);
  }
  const low = new THREE.Box3().setFromObject(g, true).min.y + 0.1; // the round skin gives a little where it rests
  for (const c of g.children) c.position.y -= low;
  return g;
}
const RICE = { rice: '#fbf7ec', sticky_rice: '#fdf8ea', brown_rice: '#d2ab7c' };
const SHADE = { brown_rice: '#d9b48c' };
const bananaMat = () => geo('bananaM', () => { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 1024; c.height = 384; const s = x.createLinearGradient(0, 0, 0, 384); s.addColorStop(0, '#2f6b22'); s.addColorStop(0.47, '#4f9130'); s.addColorStop(0.53, '#5a9c36'); s.addColorStop(1, '#2c6420'); x.fillStyle = s; x.fillRect(0, 0, 1024, 384);
      for (let i = -40; i < 340; i++) { const a = i * 3.4, w = Math.sin(i * 12.9) * 0.5 + 0.5; for (const d of [-1, 1]) { x.strokeStyle = w > 0.55 ? `rgba(150,200,90,${0.1 + w * 0.16})` : `rgba(14,50,12,${0.14 + w * 0.3})`; x.lineWidth = 0.8 + w * 1.4; x.beginPath(); x.moveTo(a, 192); x.quadraticCurveTo(a + 26, 192 + d * 60, a + 66, 192 + d * 192); x.stroke(); } }
      x.fillStyle = '#a9c86a'; x.fillRect(0, 187, 1024, 10); x.fillStyle = 'rgba(40,80,20,.5)'; x.fillRect(0, 197, 1024, 3);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshStandardMaterial({ map: t, color: '#b4b8a8', bumpMap: t, bumpScale: 1.5, roughness: 0.42, side: THREE.DoubleSide }); });
// Dark lacquered chopsticks with a gold band and pale gold ends.
const lacquer = (e) => geo('lacquer', () => { const g = e.clone(), p = g.attributes.position, c = new Float32Array(p.count * 3), q = new THREE.Color(); for (let i = 0; i < p.count; i++) { const x = p.getX(i); q.set(x > 0.4 ? '#b8904e' : x > 0.372 ? '#e0b250' : '#2c1710'); q.toArray(c, i * 3); } g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g; });
/** What lies on the table around a finished dish: chopsticks across the rim, two chillies out of focus behind. Each has a place of its own the studio can move. */
export function makeSetting(sticks, thai) {
  const g = new THREE.Group(), at = (n, x, z, y = 0) => { const h = new THREE.Group(); h.position.set(x, 0, z); h.userData.prop = n; h.userData.home = [x, z]; if (y) h.userData.rim = y; g.add(h); return h; };
  const rod = sticks && at('chopsticks', -1.5, 0.12, 0.36), hot = thai && [[1.75, -2.2, 0.5], [2.15, -1.95, 0.9]].map(([x, z, a], i) => [at(`chili${i + 1}`, x, z), a]);
  if (sticks) loadModels(['chopsticks']).then(() => { const s = bareOf('chopsticks'); if (!s) return; const c = s.clone(); c.geometry = lacquer(s.geometry); c.scale.setScalar(3.6); c.position.y = 0.36; c.rotation.set(0, 1.42 + Math.PI, 0); rod.add(tagged(c, 'tool:chopsticks')); });
  if (thai) loadModels(['chili']).then(() => { for (const [h, a] of hot) { const s = bareOf('chili'); if (!s) return; const c = new THREE.Group(), p = s.clone(); p.material = geo('chiliDim', () => { const m = s.material.clone(); m.color.multiplyScalar(0.5); return m; }); p.rotation.set(Math.PI / 2, 0, 0); p.scale.setScalar(1.15); c.add(p); c.rotation.y = a; const b = new THREE.Box3().setFromObject(c); c.position.y = -b.min.y; h.add(tagged(c, 'item:chili')); } });
  return g;
}
// Sauced noodles on the plate: stir-fried in tamarind they are amber, not pink.
const NOODLE_TONE = { '#d98c48': '#c98238', '#f6dfa0': '#ffdf98', '#7d4a00': '#9a5c22' }, glossy = (n, c) => geo('glossy' + n + c, () => { const m = noodleMat(n, c).clone(); m.roughness = 0.3; m.envMapIntensity = c === '#ffdf98' ? 0.7 : 1.05; if (c === '#ffdf98') m.emissive = new THREE.Color('#4a2c08'); return m; });
// Which plate each dish is served on, by its kind and colour; a trailing + adds a square of banana leaf.
const CHINA = { 'noodle#d98c48': 'slate+', 'rice#ffd05c': 'teal', 'side#7a3b22': 'cream', 'krapao#7a3b22': 'ivory', 'noodle#7d4a00': 'stone+', 'salad#b98a6a': 'clay+', 'noodle#e6e2cc': 'celadon', 'skewer#e0a23a': 'clay+', 'omelette#eeb040': 'platter', 'dessert#fbf6e6': 'onyx+', 'pakbung#7a6a2e': 'celadon', 'noodle#f6dfa0': 'stone', 'burger#8a4a26': 'stone', 'sushi#fbf8ef': 'stone', 'rice#fbf8ef': 'stone', 'taco#efc25e': 'clay', 'pancake#dc9c4a': 'plum', 'steak#6a2e1e': 'cream', 'side#b8301a': 'teal' };
/** The finished dish. `foods` are the ingredients that went in, `garnish` is optional. */
export const makePlate = (look, foods, garnish, extra = {}) => plated(look, (layout) => plateOf(look, foods, garnish, extra, layout));
const RICE_AT = { x: -0.06, z: -0.14, size: 1 };
const KRAPAO_RICE = { x: -0.66, z: 0.16, size: 1 }, KRAPAO_MEAT = { x: 0.56, z: 0.14, size: 1 };
function plateOf(look, foods, garnish, extra, layout) {
  rawPlate = ['sushi', 'dessert', 'somtam'].includes(look[0]); wetPlate = ['soup', 'tomyum'].includes(look[0]);
  let [kind, color0, sides = []] = look; const color = /e2622c|e07a2a|b5642e/.test(color0) ? '#' + new THREE.Color(color0).multiplyScalar(0.62).offsetHSL(0, -0.14, -0.05).getHexString() : color0 === '#a9c66a' ? '#8a9a58' : color0, g = new THREE.Group(), m = mat(color, { roughness: 0.6 });
  if (kind === 'tomyum' || kind === 'somtam') {
    if (kind === 'somtam') somtamPlate(g, layout.bare ? [] : foods, garnish, { heap, bananaMat, ripple, bitsOf, halves });
    else tomyumPlate(g, layout.bare ? [] : foods, garnish, { heap, crust, topUV, ripple });
    if (layout.more) extras(g, layout.more, foods, garnish, kind);
    if (extra.burn > 0) for (const c of g.children.slice(1)) if (!['leaf', 'garnish', 'side'].includes(c.name)) c.traverse((o) => { if (o.isMesh) o.material = charred(o.material, extra.burn); });
    return g;
  }
  const pasta = ['macaroni', 'penne'], isStaple = (id) => pasta.includes(id) || (id !== 'sprout' && ['rice', 'noodle'].includes(ITEMS[id][1]));
  const main = foods.filter((id) => !isStaple(id)).slice(0, 4), staple = (fallback) => foods.find(isStaple) ?? fallback;
  const deep = kind === 'soup'; let top = 0.5, gx = 0.45, gz = 0.35;
  const [china, leafy] = (CHINA[kind + color0] ?? 'cream').split('+'); if (kind === 'steak') { g.add(makeSlate()); } else g.add(deep ? dishOf(1.75, 0.95) : chinaPlate(china)); if (leafy !== undefined && !deep) { const l = mesh(leafSquare(), bananaMat(), 0, 0, 0, g); l.receiveShadow = true; l.rotation.y = 0.35; l.name = 'leaf'; if (kind === 'dessert') { l.rotation.y = 0.26; l.scale.set(1.04, 1, 0.8); } }
  if (layout.bare && !deep) kind = 'bare';
  const all = (R, y, h, n = 0.8, big = 1, o) => main.forEach((id, i) => heap(g, id, n, R, y, h, kind + i, big, { over: true, ...o, ...(kind === 'noodle' && id === 'tomato' && { room: { inside: (x, z) => { const d = Math.hypot(x, z); return d > 0.6 && d < 1.2; } } }) }));
  const liquid = (r, y) => { const l = mesh(new THREE.CircleGeometry(r, 48), mat(color, { roughness: 0.12 }), 0, y, 0, g); l.rotation.x = -Math.PI / 2; };
  const brothy = kind === 'soup' && !foods.some((id) => isStaple(id) && ITEMS[id][1] === 'noodle');
  if (brothy) { // everything hangs in the broth: the meat first, so that it gets the room, then what gave the taste
    const milky = new THREE.Color(color).getHSL({}).l > 0.4 && !/e2622c|e07a2a/.test(color0), deepC = '#' + new THREE.Color(color).multiplyScalar(milky ? 0.72 : 0.42).getHexString(), oil = milky ? (new THREE.Color(color).getHSL({}).h > 0.17 ? '#6f8430' : '#d99448') : '#d88a34';
    const d = mesh(new THREE.CircleGeometry(1.34, 48), mat(deepC, { roughness: 1 }), 0, 0.5, 0, g); d.rotation.x = -Math.PI / 2; d.castShadow = false; levelled(groundOf(g), 0.3); for (const o of g.children) groundOf(g).seen.add(o);
    const lvl = 0.76, first = (id) => (['stalk', 'root'].includes(ITEMS[id][1]) || ['lemongrass', 'galangal', 'kaffir', 'chili', 'sweet_basil'].includes(id) ? 1 : 0), list = [...foods.filter((id) => !isStaple(id))].sort((a, b) => first(a) - first(b)).slice(0, 5);
    list.forEach((id, i) => heap(g, id, first(id) ? 0.55 : 0.95, 1.2, lvl, 0.12, kind + i, first(id) ? 1.1 : 1.5, { float: lvl }));
    const s = mesh(geo('broth', () => topUV(new THREE.CylinderGeometry(1.61, 1.61, 0.004, 56), 3.2)), crust('broth2' + color, color, [['#' + new THREE.Color(color).multiplyScalar(0.7).getHexString(), 22, 30, 90, 0.3], ['#fff6e0', 14, 14, 60, 0.14], [oil, milky ? 130 : 190, 2, 8, 0.8], [oil, milky ? 16 : 26, 8, 15, 0.45]], { roughness: 0.09, bumpMap: ripple(), bumpScale: 1.6, envMapIntensity: 1.3, transparent: true, opacity: milky ? 0.9 : 0.74, depthWrite: false }), 0, lvl, 0, g); s.castShadow = false; s.renderOrder = 3;
    if (garnish) heap(g, garnish, ITEMS[garnish][1] === 'liquid' ? 0 : ['lime', 'boiled_egg'].includes(garnish) ? 0.3 : 0.4, 0.7, lvl, 0.1, 'g', 0.8, { float: lvl + 0.015 }).name = 'garnish';
  } else if (kind === 'soup') { levelled(groundOf(g), 0.5); liquid(1.62, 0.74); const dark = '#' + new THREE.Color(color).multiplyScalar(0.55).getHexString(), oil = '#' + new THREE.Color(color).lerp(new THREE.Color('#ff9a2a'), 0.55).getHexString(); mesh(geo('broth', () => topUV(new THREE.CylinderGeometry(1.6, 1.6, 0.012, 56), 3.2)), crust('broth' + color, color, [[dark, 26, 30, 90, 0.35], ['#fff6e0', 16, 14, 60, 0.18], [oil, 110, 2, 9, 0.75], ['#fffbe8', 40, 1, 3, 0.5]], { roughness: 0.12, bumpScale: 0.6 }), 0, 0.75, 0, g); const st = foods.find((id) => isStaple(id) && ITEMS[id][1] === 'noodle'); for (const o of g.children) groundOf(g).seen.add(o); if (st) heap(g, st, 1, 1, 0.55, 0.3, 's'); main.forEach((id, i) => heap(g, id, i ? 0.9 : 1.2, 1.12, 0.55, 0.42, kind + i, 1.12, { over: true })); top = 0.86; gx = 0.05; gz = 0.1; }
  if (kind === 'rice') { const rice = staple('rice'), plain = color === '#fbf8ef', soy = extra.soy ?? 2, soyK = Math.min(1, soy / 3.5);
    const shade = new THREE.Color(ITEMS[rice][2]).lerp(new THREE.Color(color), 0.62).lerp(new THREE.Color('#a8560f'), 0.24 + soyK * 0.34).offsetHSL(0, 0.14, 0).multiplyScalar(0.86).getStyle();
    if (plain) dome(g, rice, 1.2, 0.55, RICE[rice] ?? ITEMS[rice][2]); else { const at = place('rice', RICE_AT), from = g.children.length; dome(g, rice, 0.86 * at.size, 0.64 * at.size, shade, at.x, at.z, main.map((id) => (id === 'egg' ? [id, 26, 0.17, true] : id === 'spring_onion' ? [id, 42, 0.72] : id === 'garlic' ? [id, 18, 0.8] : id === 'carrot' ? [id, 22, 0.8] : id === 'onion' ? [id, 26, 0.8] : [id, id === 'shrimp' ? 12 : 17, { shrimp: 0.38, chinese_sausage: 0.2, ham: 0.2 }[id] ?? 0.27, true])), 0.09, extra.cuts); mark(g, from, 'rice'); } if (plain) { const t = foods.filter((id) => !isStaple(id)).slice(0, 5); t.forEach((id, i) => { const a = (i / t.length) * TAU + 0.5; heap(g, id, 1.5, 0.5, 0.4, 0.42, 'b' + i, 0.95, { at: [Math.cos(a) * 0.66, Math.sin(a) * 0.66], over: true, tuck: 0.15 }); }); } // each topping in a place of its own
    top = 0.68; }
  if (kind === 'krapao') {
    const rAt = place('rice', KRAPAO_RICE), rFrom = g.children.length;
    if (!rAt.off) dome(g, 'rice', 0.82 * rAt.size, 0.62 * rAt.size, RICE.rice, rAt.x, rAt.z, [], 0.09);
    mark(g, rFrom, 'rice');
    const mAt = place('krapao', KRAPAO_MEAT), mFrom = g.children.length;
    if (!mAt.off) {
      const soy = extra.soy ?? 2.5, darkK = Math.min(1, soy / 4.5);
      const glaze = new THREE.Color('#4a210c').lerp(new THREE.Color('#280e04'), darkK * 0.6).getStyle();
      tagged(puddle(g, glaze, 0.66 * mAt.size, mAt.x, mAt.z), 'item:sauce_mix').scale.y = 0.36;
      const meat = main.find((id) => !['basil', 'chili', 'garlic'].includes(id)) ?? 'pork_mince';
      const minced = ITEMS[meat]?.[1] === 'mince', cutS = extra.cuts?.[meat] ?? 1, k = mAt.size, o0 = { at: [mAt.x, mAt.z] };
      const coat = (im, hex, rough = 0.34) => { const l = [im.material].flat().map((mt) => { const c = tinted(mt, new THREE.Color(hex)); c.roughness = Math.min(c.roughness ?? 0.45, rough); c.envMapIntensity = 1.2; return c; }); im.material = l.length === 1 ? l[0] : l; };
      if (minced) crumbled(g, meat, mAt, Math.min(1.25, Math.max(0.7, cutS)), darkK, 0); // the lumps first; the crumbs come after the basil, so that some of the leaves are in among the meat
      else coat(heap(g, meat, 1.45 * manyOf(cutS) * k, 0.68 * k, 0.12, 0.56 * k, 'km', 0.94 * cutS * k, { ...o0, over: true, tuck: 0.32 }), '#d8a87e', 0.24);
      const basilMat = (mt) => { const c = tinted(mt, new THREE.Color('#d8f0b0')); c.roughness = 0.3; return c; };
      const bm = heap(g, 'basil', (minced ? 0.8 : 1.25) * mAt.size, 0.62 * mAt.size, 0.22, 0.56 * mAt.size, 'kb', 0.94 * mAt.size, { at: [mAt.x, mAt.z], over: true, tuck: 0.14 });
      bm.material = [bm.material].flat().map(basilMat); if (bm.material.length === 1) bm.material = bm.material[0];
      if (minced) { crumbled(g, meat, mAt, Math.min(1.25, Math.max(0.7, cutS)), darkK, 1); const more = heap(g, 'basil', 0.4 * mAt.size, 0.56 * mAt.size, 0.24, 0.62 * mAt.size, 'kb2', 0.86 * mAt.size, { at: [mAt.x, mAt.z], over: true, tuck: 0.16 }); more.material = bm.material; }
      const chiliGeo = crushedGeo('chili', 1), chiliM = mat('#ffffff', { vertexColors: true, side: THREE.DoubleSide, roughness: 0.18 });
      const r = seeded('kpc'), G = groundOf(g), ci = new THREE.InstancedMesh(chiliGeo, chiliM, 20), o = new THREE.Object3D();
      for (let i = 0; i < 20; i++) {
        const p = drop(G, chiliGeo, [0.115 * mAt.size, 0.095 * mAt.size, 0.115 * mAt.size], { rx: 0, j: 1.2, tuck: 0.16 }, { x: mAt.x, z: mAt.z, r: 0.58 * mAt.size, tries: 3, even: true, inside: (x, z) => Math.hypot(x - mAt.x, z - mAt.z) < 0.68 * mAt.size, lid: () => 0.72 }, r);
        o.position.set(p.x, p.y, p.z); o.quaternion.copy(p.q); o.scale.set(0.115 * mAt.size, 0.095 * mAt.size, 0.115 * mAt.size).multiplyScalar(p.big); o.updateMatrix(); ci.setMatrixAt(i, o.matrix);
      }
      ci.castShadow = ci.receiveShadow = true; g.add(tagged(ci, 'item:chili'));
      const gm = heap(g, 'garlic', 0.55 * mAt.size, 0.56 * mAt.size, 0.2, 0.52 * mAt.size, 'kg', 0.76 * mAt.size, { at: [mAt.x, mAt.z], over: true, tuck: 0.3 }); gm.position.y -= 0.03; // the flakes are finer than the height map they are laid on
      gm.material = [gm.material].flat().map((mt) => tinted(mt, new THREE.Color('#f4d68c'))); if (gm.material.length === 1) gm.material = gm.material[0];
    }
    mark(g, mFrom, 'krapao');
    if (garnish) {
      // 3 crisp fresh cucumber slices tucked neatly along the top-left rim behind the rice & egg
      const cBase = { x: Math.cos(-2.16) * 1.12, z: Math.sin(-2.16) * 1.12, size: 1.22 }, cAt = place('side_cucumber', cBase), cFrom = g.children.length;
      if (!cAt.off) row(g, 'cucumber', Math.atan2(cAt.z, cAt.x), 3, Math.hypot(cAt.x, cAt.z) || 0.01, cAt.size);
      mark(g, cFrom, 'side_cucumber');
      krapaoSides(g, (id, tint) => { const [geo, m] = shapeOf(id); return [geo, [m].flat().map((k) => tinted(k, new THREE.Color(tint)))]; });
    }
    top = 0.64; gx = rAt.x; gz = rAt.z;
  }
  if (kind === 'side') { const id = foods.includes('brown_rice') ? 'brown_rice' : 'rice', s = new THREE.Group(); s.position.set(-0.7, 0, -0.1); g.add(s); dome(s, id, 0.8, 0.7, RICE[id]); const p = new THREE.Group(); p.position.set(0.62, 0, 0.2); g.add(p); const dry = foods.includes('basil'); puddle(p, new THREE.Color(color).multiplyScalar(dry ? 0.8 : 0.6).getStyle(), dry ? 0.74 : 0.98).scale.y = dry ? 0.7 : 2.4; const coat = new THREE.Color('#ffffff').lerp(new THREE.Color(color), 0.42); main.forEach((id, i) => { const im = heap(g, id, (ITEMS[id][1] === 'mince' ? 1.1 : 0.8) * (dry ? 1.7 : 1), dry ? 0.66 : 0.74, 0.12, dry ? 0.44 : 0.34, 'k' + i, 0.88, { at: [0.62, 0.2], over: ITEMS[id][1] !== 'mince', tuck: 0.42 }); im.material = [im.material].flat().map((m) => tinted(m, coat)); if (im.material.length === 1) im.material = im.material[0]; }); top = 0.62; gx = -0.7; gz = -0.1; }
  if (kind === 'noodle') { const n = staple('thin_noodle'), small = pasta.includes(n), shade = new THREE.Color(ITEMS[n][2]).lerp(new THREE.Color(color), small ? 0.45 : n === 'glass_noodle' ? (color === '#e6e2cc' ? 0.25 : 0.8) : n === 'wide_noodle' ? 0.94 : 0.72).getStyle();
    if (n === 'glass_noodle') { const clear = geo('glassM' + color, () => { const q = noodleMat(n, color === '#e6e2cc' ? '#fff3dc' : shade).clone(); Object.assign(q, { opacity: 0.8, roughness: 0.12, envMapIntensity: 1.5, emissive: color === '#e6e2cc' ? new THREE.Color('#5a5444') : new THREE.Color(color).multiplyScalar(0.22), depthWrite: true }); return q; }); puddle(g, '#c98a45', 1.2).scale.y = 0.4; for (const [k, R, y, h, s] of [[2.4, 1.18, 0.12, 0.36, 1.25], [1.9, 0.9, 0.22, 0.6, 1.2], [1.1, 0.5, 0.4, 0.76, 1.1]]) { const im = heap(g, n, k, R, y, h, 'n' + R, s); im.material = clear; im.castShadow = false; } } // clear strands: the plate shows through
    else if (small) { scaled(mesh(sphere(), mat(new THREE.Color(shade).multiplyScalar(0.6).getStyle()), 0, 0.08, 0, g), 0.85, 0.24, 0.85); heap(g, n, 6.5, 1.1, 0.14, 0.74, 'n', 1.15).material = mat(NOODLE_TONE[color] ?? shade, { roughness: 0.32 }); }
    else { puddle(g, new THREE.Color(color).multiplyScalar(0.7).getStyle(), 1.2).scale.y = 0.4; mesh(geo('nest' + n, () => nestGeo(n)), glossy(n, NOODLE_TONE[color] ?? new THREE.Color(shade).multiplyScalar(1.12).getStyle()), 0, 0.12, 0, g); }
    all(1.08, 0.42, 0.42, color === '#d98c48' ? 0.42 : 0.55, n === 'glass_noodle' ? 1 : 0.95, { tuck: 0.3 }); top = 0.86; }
  if (kind === 'pakbung') { puddle(g, '#6e4016', 1.08).scale.y = 0.4; heap(g, foods[0], foods[0] === 'long_bean' ? 9 : 6.2, 1.02, 0.12, 0.92, 'a', foods[0] === 'long_bean' ? 1.25 : 1.1); heap(g, foods[1], 0.7, 0.85, 0.3, 0.6, 'm', 0.85, { over: true }); heap(g, 'garlic', 0.9, 1, 0.3, 0.5, 'b', 1, { over: true }); heap(g, 'chili', 1, 1, 0.3, 0.52, 'c', 1, { over: true }); top = 0.7; }
  if (kind === 'salad') { const minced = ITEMS[foods[0]][1] === 'mince'; puddle(g, '#8a5226', 1.22).scale.y = 0.4; heap(g, foods[0], minced ? 5 : 2.8, minced ? 1.08 : 1.1, 0.12, minced ? 0.8 : 0.6, 'b'); main.slice(1).forEach((id, i) => heap(g, id, 0.9, 0.95, 0.2, 0.6, kind + i, 0.9, { over: true, tuck: 0.2 })); top = 0.7; }
  if (kind === 'skewer') { // strips of meat threaded on bamboo, charred at the edges
    const meat = foods.find((id) => ITEMS[id][1] === 'slab') ?? 'pork', [ge, m] = bitsOf(meat), char = ['a', 'b', 'c'].map((k) => crust('grill' + k, { a: '#c47c33', b: '#b06a28', c: '#d08d42' }[k], [['#e0a552', 40, 10, 46, 0.5], ['#7a3d14', 40, 6, 26, 0.55], ['#2e150a', 26, 4, 16, 0.6], ['#f0c070', 30, 2, 8, 0.4]], { roughness: 0.35, bumpScale: 4 }));
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.position.set(0.05, 0.28, -0.95 + i * 0.46); p.rotation.y = 0.12; g.add(p); turn(mesh(geo('stick', () => new THREE.CylinderGeometry(0.03, 0.03, 2.72, 8)), wood('#dcb87a'), 0.16, 0, 0, p), 0, 0, Math.PI / 2); ge.computeBoundingBox(); const q = ge.boundingBox.getSize(new THREE.Vector3()); for (let k = 0; k < 6; k++) turn(scaled(mesh(ge, char[(i + k) % 3], -0.92 + k * 0.33, 0, 0, p), 0.4 / q.x, 0.19 / q.y, 0.42 / q.z), 0.25 * Math.sin(k * 2.3 + i), k * 2.1 % 0.5 - 0.25, 0.12 * Math.cos(k + i)); }
    if (foods[1] && foods[1] !== meat) heap(g, foods[1], 0.45, 0.3, 0.14, 0.2, 'v', 0.9, { at: [-0.85, 0.98], over: true }); cup(g, '#b8752e', -0.12, 1.22, 0.4); heap(g, 'cucumber', 0.5, 0.26, 0.14, 0.12, 'q', 0.9, { at: [0.72, 1.18] }); top = 0.16; gx = 1.3; gz = 0.86; }
  if (kind === 'omelette') { const o = scaled(mesh(omeletGeo('flat'), geo('omeletM', () => omeletMat(1)), -0.25, 0.13, 0.14, g), 1.16, 1.25, 1.1); o.rotation.y = 0.4; main.filter((id) => id !== 'egg').forEach((id, i) => heap(g, id, 0.22, 0.86, 0.24, 0.05, 'o' + i, 0.62, { at: [-0.25, 0.14], over: true })); if (garnish) cup(g, '#c3260d', 1.13, -0.42, 0.42); top = 0.24; }
  if (kind === 'dessert') { dome(g, staple('sticky_rice'), 0.82, 0.66, RICE[staple('sticky_rice')] ?? ITEMS[staple('sticky_rice')][2], -0.55, -0.2); const f = main.find((id) => ['mango', 'banana', 'pineapple', 'strawberry'].includes(id)) ?? 'mango';
    if (f === 'mango') { const cheek = geo('cheek', () => { const e = topUV(new THREE.SphereGeometry(1, 28, 20), 2.4), p = e.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.15); e.computeVertexNormals(); return e; }), flesh = crust('mango', '#f9ad1f', [['#ffc94a', 60, 8, 50, 0.4], ['#ee9410', 70, 4, 22, 0.3]], { roughness: 0.22, bumpScale: 0.8 }); for (let i = 0; i < 6; i++) turn(scaled(mesh(cheek, flesh, 0.41 + i * 0.158, 0.2, 0.39 - i * 0.144, g), 0.13, 0.24, 0.52 - Math.abs(i - 2.5) * 0.04), 0.1, 0.62, -0.35); }
    else heap(g, f, 1.4, 0.5, 0.16, 0.35, 'f', 1, { at: [0.75, 0.2] });
    cup(g, '#fffaf0', 0.03, 0.88, 0.33); top = 0.62; gx = -0.55; gz = -0.2; }
  if (kind === 'pizza') { mesh(geo('pizzaB', () => topUV(rough(lathe([[0, 0.1], [1.3, 0.1], [1.36, 0.17], [1.43, 0.22], [1.51, 0.22], [1.58, 0.16], [1.61, 0.08], [1.57, 0], [0, 0]], 120), 1.25), 3.3)), crust('pizzarim', '#e2ae66', [['#f6d9a0', 70, 8, 34, 0.6], ['#c07a30', 160, 4, 20, 0.5], ['#8a4a18', 45, 2, 7, 0.45], ['#fff0cc', 90, 2, 8, 0.5]], { roughness: 0.8, bumpScale: 5 }), 0, 0.12, 0, g);
    mesh(geo('pizzaT', () => { const e = topUV(new THREE.CylinderGeometry(1.42, 1.42, 0.04, 64), 2.84); return e; }), crust('pizza', '#c23a18', [['#e2621f', 50, 10, 40, 0.5], ['#fff0bf', 34, 26, 62, 0.95], ['#ffe08a', 60, 8, 34, 0.6], ['#fffbe6', 40, 6, 24, 0.7], ['#b8641c', 70, 4, 13, 0.55], ['#7a3510', 40, 2, 6, 0.6]], { roughness: 0.34, bumpScale: 4 }), 0, 0.24, 0, g);
    main.filter((x) => !['tomato', 'mozzarella', 'cheese'].includes(x)).forEach((id, i) => heap(g, id, 0.8, 1.1, 0.29, 0.04, 'z' + i, 1, { over: true })); top = 0.36; }
  if (kind === 'burger') { const bun = makeItem('bun'), scan = !!real('bun'), box = new THREE.Box3().setFromObject(bun), w = box.max.x - box.min.x;
    mesh(geo('bunB', () => topUV(lathe([[0, 0], [0.56, 0], [0.62, 0.08], [0.6, 0.2], [0, 0.2]]), 1.3)), breadMat(), 0, 0.12, 0, g).scale.setScalar(1.7);
    for (let i = 0; i < 9; i++) { const l = scaled(mesh(greenGeo('lettuce'), leafMat('lettuce'), 0, 0.5, 0, g), 1.25); l.rotation.order = 'YXZ'; l.rotation.set(1.5, i * 0.7, 0); }
    scaled(mesh(geo('patty', () => { const e = topUV(new THREE.SphereGeometry(1, 72, 40)), p = e.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.035 * Math.sin(x * 19 + z * 7) * Math.cos(z * 17 - x * 5) + 0.025 * Math.sin(x * 31 + y * 9) * Math.sin(z * 37); p.setXYZ(i, x * k, Math.sign(y) * Math.abs(y) ** 0.45 * k, z * k); } e.computeVertexNormals(); return e; }), crust('patty', '#6b3a22', [['#8a5230', 90, 5, 20, 0.6], ['#3a1c10', 120, 3, 12, 0.6], ['#a06a42', 60, 2, 7, 0.5]], { roughness: 0.5, bumpScale: 5 }), 0, 0.64, 0, g), 1.06, 0.16, 1.06);
    const f = main.find((id) => ['cheese', 'bacon', 'pineapple', 'fried_egg', 'avocado'].includes(id)) ?? 'cheese'; if (f === 'cheese') turn(scaled(mesh(boxGeo(), mat('#ffb52e', { roughness: 0.3 }), 0, 0.84, 0, g), 1.65, 0.05, 1.65), 0, 0.5); else heap(g, f, 1, 0.75, 0.84, 0.04, 'f', 1, { over: true });
    const [, , ta, tb] = ITEMS.tomato, tm = crossMat('tomato', ta, tb, new THREE.Color(tb).lerp(new THREE.Color('#fffbe0'), 0.5).getStyle()); for (const [x, z] of [[-0.42, 0.25], [0.42, 0.2], [0, -0.45]]) scaled(mesh(geo('roundslice', () => flat(new THREE.CylinderGeometry(1, 1, 1, 40))), tm, x, 0.93, z, g), 0.45, 0.09, 0.45);
    if (scan) tintAll(bun, '#f0b878'); bun.scale.set(2 / w, 1.55 / w, 2 / w); bun.position.set(0, scan ? 0.92 : 0.98, 0); bun.position.y -= box.min.y * bun.scale.y; g.add(bun); top = 0.3; gx = 1.35; gz = 0.7; }
  if (kind === 'sushi') { const f = main.find((id) => ['salmon', 'tuna', 'crab', 'shrimp', 'ham'].includes(id)) ?? 'salmon', k = main.find((id) => ['avocado', 'cucumber', 'cheese', 'mango', 'carrot'].includes(id)) ?? 'cucumber', nori = mat('#16291f', { tex: 'skin', roughness: 0.6 });
    const core = (id) => { const c = ITEMS[id][3] ?? ITEMS[id][2]; return crust('core' + id, c, [['#ffffff', 26, 4, 16, 0.22], [ITEMS[id][2], 30, 4, 18, 0.35]], { roughness: 0.28, bumpScale: 1 }); };
    for (let i = 0; i < 7; i++) { const p = new THREE.Group(); p.position.set(((i % 4) - (i < 4 ? 1.5 : 1)) * 0.72, 0.13, i < 4 ? -0.4 : 0.45); p.rotation.y = i * 1.3; g.add(p); mesh(geo('nori', () => new THREE.CylinderGeometry(0.33, 0.33, 0.42, 28, 1, true)), nori, 0, 0.21, 0, p); mesh(geo('srice', () => new THREE.CylinderGeometry(0.315, 0.315, 0.36, 28)), mat('#f4efe2', { roughness: 0.6 }), 0, 0.2, 0, p); mound(p, 'rice', 0.3, 0.35, 0.07, '#ffffff'); for (const [id, x] of [[f, -0.085], [k, 0.09]]) scaled(mesh(boxGeo(), core(id), x, 0.35, 0, p), 0.16, 0.2, 0.2); } top = 0.6; gx = 1.36; gz = 0.62; }
  if (kind === 'taco') { for (let i = 0; i < 3; i++) { const p = new THREE.Group(); p.position.set((i - 1) * 0.12, 0.12, -0.8 + i * 0.72); p.rotation.set(0.1, (i - 1) * 0.07, 0); g.add(p); mesh(geo('shell', () => { const e = shellGeo(), p = e.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u[i * 2] = p.getX(i) / 2 + 0.5; u[i * 2 + 1] = (Math.sign(p.getZ(i)) * p.getY(i)) / 2.2 + 0.5; } e.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return e; }), crust('taco', '#ffdf9c', [['#fff3d2', 70, 8, 40, 0.6], ['#e6b45c', 60, 4, 18, 0.4], ['#9a6028', 70, 2, 6, 0.5]], { roughness: 0.75, bumpScale: 3, emissive: new THREE.Color('#8a5a1e') }), 0, 0, 0, p); main.forEach((id, k) => heap(p, id, 0.6, 0.24, 0.1, 0.5, 't' + i + k, 0.85, { over: true, tuck: 0.2, room: { wide: 3, inside: (x, z) => Math.abs(x) < 0.82 && Math.abs(z) < 0.34, lid: (x) => 0.35 + 0.65 * (1 - x * x) } })); } top = 0.95; gx = 0.1; gz = 0.62; }
  if (kind === 'pancake') { for (let i = 0; i < 4; i++) { const p = mesh(geo('cake', () => { const e = topUV(rough(lathe([[0, 0], [0.96, 0], [1.03, 0.035], [1.05, 0.08], [1.02, 0.13], [0.95, 0.16], [0.8, 0.17], [0, 0.17]], 96), 0.9), 2.3), n = e.attributes.normal, c = []; for (let i = 0; i < n.count; i++) { const s = Math.max(0, 1 - Math.abs(n.getY(i)) * 1.25); c.push(1 + 0.55 * s, 1 + 1.7 * s, 1 + 4.2 * s); } e.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return e; }), crust('cake', '#c07a34', [['#d6953f', 60, 14, 60, 0.5], ['#9a5219', 90, 4, 20, 0.35], ['#efc98a', 150, 1, 5, 0.6]], { roughness: 0.75, bumpScale: 2.5, vertexColors: true }), [0, 0.07, -0.05, 0.03][i], 0.1 + i * 0.17, [0, -0.04, 0.05, 0][i], g); p.rotation.y = i * 1.7; p.scale.setScalar(1.05); } scaled(mesh(sphere(), mat('#8a4212', { roughness: 0.1 }), 0, 0.8, 0, g), 0.75, 0.035, 0.7); main.filter((x) => !['butter', 'egg'].includes(x)).forEach((id, i) => heap(g, id, 0.7, 0.5, 0.82, 0.16, 'p' + i, 1, { over: true })); top = 1.05; gx = 0.1; gz = 0.1; }
  if (kind === 'steak') {
    const s = main.find((id) => ITEMS[id][1] === 'slab') ?? 'beef', meat = served(s, extra.sear ?? 4, extra.burn ?? 0); g.add(meat); meat.name = 'side'; // it chars by itself
    if (garnish) beside(g, extra.sauce); crown(g, garnish);
    top = 0.58; gx = -0.12; gz = 1.12;
  }
  // What a cook puts beside this dish; only once the garnish is chosen, so it never hints at the answer.
  if (garnish && !['steak', 'krapao'].includes(kind)) sides.filter((id) => id !== garnish).forEach((id, i) => {
    const key = 'side_' + id, from = g.children.length;
    if (ITEMS[id][1] === 'root') { const a0 = kind === 'omelette' ? -1.5 : 2.15, base = { x: Math.cos(a0) * 1.17, z: Math.sin(a0) * 1.17, size: 1 }, at = place(key, base); if (!at.off) at.x === base.x && at.z === base.z ? row(g, id, a0, kind === 'omelette' ? 4 : 5, 1.17, at.size) : row(g, id, Math.atan2(at.z, at.x), 5, Math.hypot(at.x, at.z) || 0.01, at.size); }
    else { const [x, z] = kind === 'rice' ? [0.35, 1.3] : [[-1.2, 0.75], [-0.75, 1.15]][i], at = place(key, { x, z, size: 0.8 }); if (!at.off) heap(g, id, 0.45, kind === 'rice' ? 0.36 : 0.24, 0.14, 0.2, 'e', at.size, { at: [at.x, at.z], over: true }).name = 'side'; }
    mark(g, from, key);
  });
  if (garnish && layout.more?.some((e) => e.model === garnish)) { extras(g, layout.more, foods, garnish, kind); return g; }
  const SPRINKLE = { sesame: 0.8, mung: 0.8, toasted_rice: 0.8, fried_garlic: 0.6, fried_shallot: 0.8 };
  if (brothy || (kind === 'steak' && garnish === 'rosemary')); else if (SPRINKLE[garnish]) { const [x, z, R] = { side: [0.62, 0.2, 0.6], krapao: [0.56, 0.14, 0.6], dessert: [-0.55, -0.2, 0.5], steak: [-0.35, 0.05, 0.6], burger: [0, 0, 0.5], skewer: [0, -0.2, 0.9] }[kind] ?? [0, 0, 0.85]; heap(g, garnish, SPRINKLE[garnish], R, 0.2, 1.7, 'g', 1, { at: [x, z], over: true }).name = 'garnish'; }
  else if (garnish === 'fried_egg' && kind === 'krapao') {
    const rAt = place('rice', KRAPAO_RICE), eAt = place('garnish_fried_egg', { x: rAt.x, z: rAt.z, size: 0.94 });
    if (!eAt.off) { const scan = thaiFriedEgg(), t = scan ?? makeItem('fried_egg'); t.scale.setScalar(eAt.size * (scan ? 1.14 : 0.7)); const w = tagged(drape(t, 0.94 * rAt.size, 0.56 * rAt.size, eAt.x, eAt.z, 0.145), 'item:fried_egg'); w.userData.put = 'garnish_fried_egg'; w.name = 'garnish'; g.add(w); }
  }
  else if (garnish && kind !== 'taco' && garnish !== 'lime' && !isStaple(garnish) && ITEMS[garnish][1] !== 'fried') { const [x, z] = kind === 'skewer' ? [1.22, 0.72] : ['burger', 'steak', 'sushi'].includes(kind) ? [gx - 0.05, gz] : kind === 'omelette' ? [-0.23, 0.09] : [1.02, 0.78]; const at = place('garnish_' + garnish, { x, z, size: 0.9 }), h = heap(g, garnish, 0.45, 0.3, 0.14, 0.24, 'g', at.size, { at: [at.x, at.z], over: true }); h.name = 'garnish'; h.userData.put = 'garnish_' + garnish; } // cut, and laid beside the food
  else if (garnish === 'fried_egg' && kind === 'side' && foods.includes('basil')) { const t = makeItem(garnish); t.scale.setScalar(0.66); const at = place('rice', KRAPAO_RICE), w = drape(t, 0.86 * at.size, 0.58 * at.size, at.x, at.z, 0.09); w.userData.put = 'rice'; w.name = 'garnish'; g.add(w); }
  else if (garnish === 'fried_egg' && kind === 'rice' && color !== '#fbf8ef') { const t = makeItem(garnish); t.scale.setScalar(0.66); const at = place('rice', RICE_AT), w = drape(t, 0.86 * at.size, 0.64 * at.size, at.x, at.z, 0.09); w.userData.put = 'rice'; w.name = 'garnish'; g.add(w); }
  else if (garnish) { const t = garnish === 'lime' ? halves('lime') : ['sticky_rice', 'rice'].includes(garnish) ? dome(new THREE.Group(), garnish, 0.95, 0.72, RICE[garnish], 0, 0, [], 0) : makeItem(garnish); const side = ['noodle', 'salad', 'somtam', 'pakbung', 'rice', 'side', 'krapao'].includes(kind) && ITEMS[garnish][1] !== 'fried'; if (side) { gx = kind === 'rice' && garnish === 'lime' ? 0.96 : 1.06; gz = kind === 'somtam' ? 0.55 : kind === 'rice' && garnish === 'lime' ? 0.44 : 0.58; top = 0.26; } const at = place('garnish_' + garnish, { x: gx, z: gz, size: ITEMS[garnish][1] === 'fried' ? 0.95 : garnish === 'lime' ? 0.4 : side ? (kind === 'somtam' ? 0.42 : 0.5) : 0.56 }); gx = at.x; gz = at.z; t.userData.put = 'garnish_' + garnish; t.scale.setScalar(at.size); if (garnish === 'lime' && kind !== 'taco') { for (const h of [...t.children]) { const x = gx + h.position.x * at.size, z = gz + h.position.z * at.size, o = new THREE.Group(); h.position.set(0, h.position.y, 0); o.add(h); o.scale.setScalar(at.size); o.position.set(x, restOn(groundOf(g), o, x, z) + new THREE.Box3().setFromObject(o).min.y, z); t.add(o); } t.scale.setScalar(1); } // each half finds its own rest: one on the rim must not lift the other
    else t.position.set(gx, kind === 'taco' ? top : restOn(groundOf(g), t, gx, gz), gz); t.name = 'garnish'; g.add(t); }
  if (layout.more) extras(g, layout.more, foods, garnish, kind);
  if (extra.burn > 0) for (const c of g.children.slice(1)) if (!['leaf', 'garnish', 'side'].includes(c.name)) c.traverse((o) => { if (o.isMesh) o.material = charred(o.material, extra.burn); }); // what was in the pan, not what is laid beside it
  return g;
}
