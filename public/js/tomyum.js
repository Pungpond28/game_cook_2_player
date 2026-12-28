// Tom yum goong as it is served: a matte black bowl on a worn dark plate, creamy red-orange broth, two whole river prawns, and the herbs lying in sight.
import * as THREE from 'three';
import { loadShapes, partsOf, pieceOf } from './assets.js';
import { place } from './plating.js';
import { tagged } from './tone.js';
import { groundOf, levelled, restOn } from './settle.js';

const store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const turned = (pts, n = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** Where the bowl stands and how high the broth is in it. */
const FOOT = 0.075, SEA = 0.68, WALL = 1.5;
/** The colour of the broth, in the bowl and in the pot. */
export const TOMYUM_BROTH = '#b03b0c';

// Every slice has a place of its own, so the studio can move it: name, item, x, z, turn, lean, size, how long the oval is; on the prawns also how high it lies and how it rolls with the shell.
const SLICES = [
  ['lemongrass1', 'lemongrass', -0.98, 0.84, 0.75, 0.2, 0.19, 1.55], ['lemongrass2', 'lemongrass', -0.3, 1.24, 0.2, 0.2, 0.18, 1.6], ['lemongrass3', 'lemongrass', 1.22, 0.34, 0.6, 0.18, 0.18, 1.6],
  ['lemongrass4', 'lemongrass', 0.42, -1.28, 0.3, 0.18, 0.17, 1.5], ['lemongrass5', 'lemongrass', -1.24, 0.4, 0.9, 0.26, 0.15, 1.6],
  ['galangal1', 'galangal', 0.48, -0.42, 0.4, -0.1, 0.2, 1.14, 1.212, -0.4], ['galangal2', 'galangal', -0.42, 0.86, 0.2, 0.2, 0.2, 1.2], ['galangal3', 'galangal', 1.26, -0.08, 0.9, 0.16, 0.17, 1.1],
];
const LEAVES = [['kaffir1', 0.78, -1.08, 0.25, 0.1, 0.66], ['kaffir2', 1.1, 0.68, 1.9, 0.12, 0.66], ['kaffir3', -0.6, 1.0, 1.45, 0.12, 0.74]];
const CHILLIES = [['chili1', 'chili', 0.66, -0.7, 0.5, 0.56], ['chili2', 'chili', -0.12, 1.36, 0.1, 0.56], ['chili3', 'green_chili', 1.3, -0.4, 2.5, 0.4], ['chili4', 'green_chili', 0.4, 1.32, 0.25, 0.44]];
const PRAWNS = [['prawn1', 0.3, -0.42, -0.7, 1.95], ['prawn2', -0.26, 0.36, -0.62, 2.0]];
// Whole river prawns on their side, heads to the far left, tails curling to the near left: name, x, z, turn, roll, size, height.
const WHOLE = [['prawn1', -0.78, -0.94, 1.0, -1.1, 4.15, 0.92], ['prawn2', -1.02, -0.2, 1.0, -1.1, 4.2, 0.98]];
const FAT = [1.22, 1.16, 1]; // a river prawn is far thicker than the scan of it
const CAPS = [['cap1', -0.86, 0.48, 0.4, 0.3, 0.46], ['cap2', 0.76, 1.12, 2.0, 0.24, 0.42], ['cap3', 1.06, -0.62, 3.4, 0.3, 0.42]];
// Beside the bowl, on the plate under it.
const BESIDE = [['side_lemongrass1', 'lemongrass', -2.1, 1.02, 0.75, 1.0], ['side_lemongrass2', 'lemongrass', -1.95, 1.3, 0.95, 0.9], ['side_galangal', 'galangal', -1.72, 1.78, 0.4, 0.29], ['side_galangal2', 'galangal', -1.4, 2.08, 1.4, 0.27], ['side_chili', 'chili', -0.7, 1.98, -0.35, 0.8]];

/** The same shape lying down: its longest side along x, its thinnest upright. */
const flat = (id, geo) => kept('flat' + id + geo.uuid, () => {
  geo.computeBoundingBox(); const s = geo.boundingBox.getSize(new THREE.Vector3()).toArray(), by = [0, 1, 2].sort((a, b) => s[b] - s[a]), e = [0, 1, 2].map((i) => new THREE.Vector3().setComponent(by[i], 1));
  if (e[0].clone().cross(e[2]).dot(e[1]) < 0) e[1].negate(); // turned, never mirrored
  const m = new THREE.Matrix4().set(...e[0].toArray(), 0, ...e[2].toArray(), 0, ...e[1].toArray(), 0, 0, 0, 0, 1); if (m.determinant() < 0) m.premultiply(new THREE.Matrix4().makeScale(1, 1, -1));
  return geo.clone().applyMatrix4(m);
});
/** The cut face of a stalk or a root, drawn from above: rings for lemongrass, a pale fibrous disc with a brown rim for galangal. */
const face = (id) => kept('face' + id, () => {
  const N = 256, c = document.createElement('canvas'), x = c.getContext('2d'), stalk = id === 'lemongrass'; c.width = c.height = N; let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const loop = (R, wob, ph) => { x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * 2 * Math.PI, d = R * (1 + wob * Math.sin(a * 2 + ph) + wob * 0.6 * Math.sin(a * 5 + ph * 2)); x.lineTo(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d); } x.closePath(); };
  x.fillStyle = stalk ? '#d8cf98' : '#a87c4c'; x.fillRect(0, 0, N, N);
  if (stalk) for (let i = 0; i < 9; i++) { const R = 124 - i * 13.5, ph = r() * 6; loop(R, 0.018, ph); x.fillStyle = i % 2 ? '#efe0b4' : '#fbf3da'; x.fill(); x.strokeStyle = i < 1 ? '#b9ad6a' : ['#a8413f', '#bd6a58', '#8e3a3c'][i % 3]; x.lineWidth = 4 + r() * 4; x.globalAlpha = 0.9; x.stroke(); x.globalAlpha = 1; }
  else { loop(119, 0.012, 1); x.fillStyle = '#f0e2bd'; x.fill(); loop(96, 0.02, 2); x.strokeStyle = '#b99a62'; x.lineWidth = 2.5; x.stroke(); }
  for (let i = 0; i < (stalk ? 260 : 700); i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 114; x.globalAlpha = 0.25 + 0.35 * r(); x.fillStyle = r() < 0.5 ? '#a98650' : '#fff3d2'; x.fillRect(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d, 1 + r() * 2.4, 1 + r() * 2.4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ color: stalk ? '#e8d0ac' : '#e6d0a8', map: t, bumpMap: t, bumpScale: 2, roughness: 0.42 });
});
/** The scan is a sprig: only its largest leaf. */
const oneLeaf = (geo) => kept('oneleaf' + geo.uuid, () => {
  const a = geo.attributes.position, ix = geo.index ? [...geo.index.array] : [...Array(a.count).keys()], ids = new Map(), up = [];
  const at = [...Array(a.count).keys()].map((i) => { const k = [a.getX(i), a.getY(i), a.getZ(i)].map((v) => v.toFixed(4)).join(); if (!ids.has(k)) { ids.set(k, up.length); up.push(up.length); } return ids.get(k); });
  const root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
  for (let i = 0; i < ix.length; i += 3) { up[root(at[ix[i]])] = root(at[ix[i + 1]]); up[root(at[ix[i + 1]])] = root(at[ix[i + 2]]); }
  const size = new Map(); for (const i of ix) size.set(root(at[i]), (size.get(root(at[i])) ?? 0) + 1);
  const big = [...size].sort((p, q) => q[1] - p[1])[0][0], g = geo.clone(); g.clearGroups(); g.setIndex(ix.filter((_, i) => root(at[ix[i - i % 3]]) === big));
  const h = g.toNonIndexed(); h.computeBoundingBox(); const b = h.boundingBox, m = b.getCenter(new THREE.Vector3()), d = b.getSize(new THREE.Vector3()), k = 1 / Math.max(d.x, d.y, d.z);
  h.translate(-m.x, -m.y, -m.z).scale(k, k, k);
  // lying on its face: the way most of its surface looks is turned upright
  const p = h.attributes.position, n = new THREE.Vector3(0, 1, 0), T = [0, 1, 2].map(() => new THREE.Vector3()), faces = [];
  for (let i = 0; i < p.count; i += 3) { T.forEach((v, j) => v.fromBufferAttribute(p, i + j)); faces.push(T[1].clone().sub(T[0]).cross(T[2].clone().sub(T[0]))); }
  n.copy(faces.reduce((x, y) => (y.lengthSq() > x.lengthSq() ? y : x))).normalize();
  for (let i = 0; i < 6; i++) { const s = new THREE.Vector3(); for (const q of faces) s.addScaledVector(q, Math.sign(q.dot(n))); n.copy(s).normalize(); }
  return h.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(n, new THREE.Vector3(0, 1, 0)));
});
const sliced = (topUV) => kept('sliced', () => topUV(turned([[0, -0.17], [0.94, -0.17], [1, -0.12], [1, 0.11], [0.95, 0.165], [0, 0.17]], 40), 2.02));
/** Cooked: the raw skin's light and dark become cream and orange-red. The prawn's own picture is left as it is. */
const boiled = (m) => kept('boiled' + m.uuid, () => {
  const c = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey(); c.color.set('#ffffff'); c.roughness = 0.3;
  c.onBeforeCompile = (s, g) => { was.call(m, s, g); s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  float lum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); float k = smoothstep(0.03, 0.42, lum);
  diffuseColor.rgb = mix(mix(vec3(0.42, 0.035, 0.008), vec3(0.95, 0.19, 0.04), smoothstep(0.0, 0.5, k)), vec3(1.0, 0.62, 0.42), smoothstep(0.55, 1.0, k));`); };
  c.customProgramCacheKey = () => key + 'boiled'; return c;
});

// How high the inside of the bowl stands, by distance from its middle.
const INNER = [[0, 0.1], [0.54, 0.15], [0.72, 0.26], [0.9, 0.29], [1.08, 0.36], [1.26, 0.45], [1.44, 0.58], [1.62, 0.81], [1.72, 0.925]];
const inner = (r) => { const i = INNER.findIndex((q) => q[0] > r); if (i < 1) return i ? FOOT + 0.925 : FOOT + 0.1; const [a, b] = [INNER[i - 1], INNER[i]]; return FOOT + a[1] + (b[1] - a[1]) * (r - a[0]) / (b[0] - a[0]); };
const RESTED = new Map();
/** The same shape resting against the bowl: whatever would pass through its wall is held just above it. */
function inBowl(o, key) {
  o.updateMatrixWorld(true); const was = RESTED.get(key), now = o.geometry.uuid + o.matrix.elements.map((v) => v.toFixed(4)).join();
  if (was?.now === now) { o.geometry = was.geo; return; }
  const geo = o.geometry.clone(), a = geo.attributes.position, back = o.matrix.clone().invert(), v = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) {
    const fore = a.getZ(i) < -0.12; let moved = false; v.fromBufferAttribute(a, i).applyMatrix4(o.matrix); let r = Math.hypot(v.x, v.z);
    // a claw that would go through the wall folds down along the inside of it
    if (r > 1.4 && !fore) { const k = (1.4 + 0.2 * (1 - Math.exp((1.4 - r) / 0.5))) / r; v.x *= k; v.z *= k; r *= k; moved = true; }
    const y = (r < 1.72 ? inner(r) : fore ? FOOT + 0.925 : 0.24) + 0.015;
    if (v.y < y) { v.y = y + (v.y - y) * 0.004; moved = true; }
    if (moved) { v.applyMatrix4(back); a.setXYZ(i, v.x, v.y, v.z); }
  }
  o.geometry = geo; was?.geo.dispose(); RESTED.set(key, { now, geo });
}

/** Lay one thing: turned, leaning, on whatever is below it, never deeper than `sea`. */
function lay(g, G, key, item, geo, m, p, scale, lean, sea, name, soak, deep = 0.55) {
  if (p.off) return;
  const o = new THREE.Mesh(geo, m.length > 1 ? m : m[0] ?? m);
  o.scale.set(...scale).multiplyScalar(p.size); o.rotation.set(lean + (p.tip ?? 0), p.turn, p.roll ?? 0, 'YXZ'); o.position.set(p.x, 0, p.z); o.updateMatrixWorld(true);
  const rest = restOn(G, o, p.x, p.z), box = new THREE.Box3().setFromObject(o);
  o.position.y = p.y != null ? p.y : sea == null ? rest : Math.max(soak ? 0 : rest, sea - box.min.y - (box.max.y - box.min.y) * deep);
  if (item === 'river_prawn') inBowl(o, key);
  o.castShadow = o.receiveShadow = true; o.userData.put = o.userData.piece = key; if (name) o.name = name; g.add(tagged(o, 'item:' + item));
}

function layCloth(g, crust, topUV) {
  const p = place('cloth', { x: 2.75, z: 1.5, turn: 1.23, size: 1 }); if (p.off) return;
  const o = new THREE.Mesh(kept('cloth', () => { const q = new THREE.PlaneGeometry(2.5, 1.7, 40, 28).rotateX(-Math.PI / 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, 0.012 + 0.009 * Math.sin(a.getX(i) * 4.1 + a.getZ(i) * 1.7) * Math.sin(a.getZ(i) * 3.3)); q.computeVertexNormals(); return topUV(q, 2.6); }),
    crust('ty_cloth', '#15130f', [['#231f1a', 60, 8, 40, 0.3], ['#0a0908', 900, 0.6, 1.6, 0.6]], { roughness: 0.96 }));
  o.position.set(p.x, 0, p.z); o.rotation.y = p.turn; o.scale.setScalar(p.size); o.receiveShadow = true; o.name = 'side'; o.userData.put = o.userData.piece = 'cloth'; g.add(tagged(o, 'tool:cloth'));
}
function laySpoon(g) {
  const part = partsOf('cutlery')?.spoon; if (!part || g.children.some((c) => c.userData.put === 'spoon')) return;
  const p = place('spoon', { x: 2.72, z: 1.3, turn: -0.34, size: 2.3 }); if (p.off) return;
  const o = new THREE.Mesh(kept('spoon', () => { const e = part.clone(); e.computeBoundingBox(); const c = e.boundingBox.getCenter(new THREE.Vector3()); const long = Math.max(...e.boundingBox.getSize(new THREE.Vector3()).toArray()); return e.translate(-c.x, -e.boundingBox.min.y, -c.z).scale(1 / long, 1 / long, 1 / long); }),
    kept('spoon_m', () => new THREE.MeshStandardMaterial({ color: '#2b2826', metalness: 0.85, roughness: 0.34, envMapIntensity: 1 })));
  o.scale.setScalar(p.size); o.rotation.y = p.turn; o.position.set(p.x, 0.024, p.z); o.castShadow = o.receiveShadow = true; o.name = 'side'; o.userData.put = o.userData.piece = 'spoon'; g.add(tagged(o, 'tool:spoon'));
}

/** The whole plate. The helpers come from models.js, which imports this file. */
export function tomyumPlate(g, foods, garnish, { heap, crust, topUV, ripple }) {
  // the worn plate under the bowl comes first: the shadow on the table is taken from it
  const put = (o, key, base) => { const p = place(key, base); if (p.off) o.visible = false; o.position.x += p.x; o.position.z += p.z; o.rotation.y = p.turn ?? 0; if (p.size) o.scale.multiplyScalar(p.size); o.castShadow = o.receiveShadow = true; o.userData.put = o.userData.piece = key; g.add(tagged(o, 'tool:' + key)); return o; };
  put(new THREE.Mesh(kept('under', () => topUV(turned([[0, 0.02], [1.3, 0], [1.5, 0.02], [2.12, 0.1], [2.16, 0.13], [2.12, 0.145], [1.55, 0.08], [1.4, 0.07], [0, 0.07]]), 4.4)),
    crust('ty_under', '#080707', [['#12100f', 70, 6, 34, 0.3], ['#030303', 70, 4, 22, 0.4], ['#33261b', 70, 0.6, 1.8, 0.3]], { roughness: 0.6, metalness: 0.8, envMapIntensity: 0.35 })), 'under', { x: 0.1, z: -0.03, size: 1.13 });
  const real = partsOf('tybowl'), black = kept('bowl_m', () => new THREE.MeshStandardMaterial({ color: '#171614', roughness: 0.62, envMapIntensity: 0.9, side: THREE.DoubleSide }));
  const bowl = put(new THREE.Mesh(real?.glaze ? kept('tybowl', () => real.glaze.clone().scale(1.72 / 0.12, 0.925 / 0.0729, 1.72 / 0.12)) : kept('bowl', () => turned([[0, 0.05], [0.9, 0.05], [0.98, 0], [1.06, 0.03], [1.42, 0.36], [1.66, 0.72], [1.72, 0.9], [1.7, 0.925], [1.665, 0.9], [1.6, 0.72], [1.36, 0.4], [1, 0.11], [0, 0.09]])),
    black), 'bowl', { x: 0, z: 0, size: 1 });
  bowl.position.y = FOOT; bowl.name = 'leaf';
  if (real?.foot) { const o = new THREE.Mesh(kept('tyfoot', () => real.foot.clone().scale(1.72 / 0.12, 0.925 / 0.0729, 1.72 / 0.12)), kept('foot_m', () => new THREE.MeshStandardMaterial({ color: '#171513', roughness: 0.8, envMapIntensity: 0.6 }))); o.castShadow = o.receiveShadow = true; bowl.add(o); }

  const deep = new THREE.Mesh(kept('deep', () => new THREE.CircleGeometry(1.26, 56).rotateX(-Math.PI / 2)), kept('deep_m', () => new THREE.MeshStandardMaterial({ color: '#5f1a08', roughness: 1 })));
  deep.position.y = 0.4; deep.name = 'leaf'; g.add(tagged(deep, 'tool:broth'));
  const G = levelled(groundOf(g), 0.2); for (const o of g.children) G.seen.add(o);

  const prawns = foods.includes('shrimp') && !!pieceOf('river_prawn', true); // then what is in the soup lies in it, beside them
  if (foods.includes('shrimp')) {
    const p = pieceOf('shrimp', true), whole = pieceOf('river_prawn', true);
    if (whole) for (const [key, x, z, turn, roll, size, y] of WHOLE) lay(g, G, key, 'river_prawn', whole[0], [kept('river_m', () => { const m = whole[1].clone(); m.color.set('#ffd2b4'); m.roughness = 0.36; m.envMapIntensity = 1.1; return m; })], place(key, { x, z, turn, size, roll, y }), FAT, 0, SEA);
    else if (p) for (const [key, x, z, turn, size] of PRAWNS) lay(g, G, key, 'shrimp', p[0], [boiled(p[1])], place(key, { x, z, turn, size }), [1, 1, 1], 0, SEA);
    groundOf(g);
  }
  const caps = foods.includes('mushroom') ? Object.values(partsOf('champignon') ?? {}) : [];
  if (caps.length) CAPS.forEach(([key, x, z, turn, lean, size], i) => { const c = caps[i % caps.length]; lay(g, G, key, 'mushroom', kept('cap' + i, () => { const e = flat('cap', c).clone(); e.computeBoundingBox(); const b = e.boundingBox, m = b.getCenter(new THREE.Vector3()), l = 1 / (b.max.x - b.min.x); return e.translate(-m.x, -m.y, -m.z).scale(l, l * 2.4, l); }), [c.userData.mat], place(key, { x, z, turn, size }), [1, 1, 1], lean, SEA + 0.05, undefined, prawns); });
  for (const id of foods) if (!['shrimp', 'lemongrass', 'galangal', 'kaffir', 'chili', caps.length && 'mushroom'].includes(id)) heap(g, id, 0.8, 1.2, SEA, 0.12, 'tomyum', 1.35, { float: SEA });
  groundOf(g);
  for (const [key, id, x, z, turn, lean, size, long, y, roll] of SLICES) if (foods.includes(id)) lay(g, G, key, id, sliced(topUV), [face(id)], place(key, { x, z, turn, size, y: prawns ? y : undefined, roll: prawns ? roll : undefined }), [long, 0.5, 1], lean, SEA, undefined, prawns, 0.3);
  const leaf = foods.includes('kaffir') && pieceOf('kaffir', true);
  if (leaf) for (const [key, x, z, turn, lean, size] of LEAVES) lay(g, G, key, 'kaffir', oneLeaf(flat('kaffir', leaf[0])), [kept('leaf_m', () => { const m = leaf[1].clone(); m.color.multiplyScalar(0.45); m.roughness = 0.28; return m; })], place(key, { x, z, turn, size }), [1, 1, 1], lean, SEA, undefined, prawns, 0.25);
  if (foods.includes('chili')) for (const [key, id, x, z, turn, size] of CHILLIES) { const c = pieceOf(id, true); if (c) lay(g, G, key, id, flat(id, c[0]), [c[1]], place(key, { x, z, turn, size }), [1, 1, 1], 0, SEA + 0.05, undefined, prawns); }

  // creamy, so little shows through; fine beads of dark red chilli oil on top
  const top = new THREE.Mesh(kept('top', () => topUV(new THREE.CylinderGeometry(WALL, WALL, 0.004, 64), 3.1)),
    crust('ty_broth', TOMYUM_BROTH, [['#d4621f', 18, 20, 70, 0.3], ['#7a1c06', 30, 24, 84, 0.45], ['#e88a48', 10, 6, 26, 0.16], ['#5c0d03', 620, 1.1, 3.2, 0.85], ['#8a1905', 110, 3, 6.5, 0.7]],
      { roughness: 0.13, bumpMap: ripple(), bumpScale: 1.3, envMapIntensity: 0.7, transparent: true, opacity: 0.93, depthWrite: false }));
  top.position.y = SEA; top.renderOrder = 3; top.receiveShadow = true; g.add(tagged(top, 'tool:broth')); G.seen.add(top);

  if (!garnish) return;
  const sprig = garnish === 'coriander' && prawns && pieceOf('coriander', true);
  if (sprig) lay(g, G, 'sprig', 'coriander', flat('coriander', sprig[0]), [kept('sprig_m', () => { const m = sprig[1].clone(); m.color.multiplyScalar(0.6); return m; })], place('sprig', { x: 0.02, z: -0.6, turn: 0.9, size: 0.78, y: 1.25 }), [1, 1, 1], 0.1, SEA, 'garnish');
  else heap(g, garnish, garnish === 'lime' ? 0.3 : 0.45, 0.42, SEA, 0.3, 'g', garnish === 'coriander' ? 1.6 : 0.95, { float: garnish === 'coriander' ? undefined : SEA + 0.02, at: [0.18, -0.4] }).name = 'garnish';
  // only once the garnish is chosen: before that the table must not tell what goes in
  const T = levelled(groundOf(new THREE.Group()), 0.12);
  for (const [key, id, x, z, turn, size] of BESIDE) {
    const root = id === 'galangal', c = root ? [sliced(topUV), face(id)] : pieceOf(id, true); if (c) lay(g, T, key, id, root ? c[0] : flat(id, c[0]), [c[1]], place(key, { x, z, turn, size }), root ? [1.25, 1, 1] : [1, 1, 1], 0, null, 'side');
  }
  layCloth(g, crust, topUV); laySpoon(g); if (!partsOf('cutlery')) loadShapes(['cutlery']).then(() => laySpoon(g));
}
