// Tom yum goong as it is served: a matte black bowl on a worn dark plate, creamy red-orange broth, two whole river prawns, and the herbs lying in sight.
import * as THREE from 'three';
import { loadShapes, partsOf, pieceOf } from './assets.js';
import { place } from './plating.js';
import { tagged } from './tone.js';
import { groundOf, levelled, restOn } from './settle.js';

const store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const turned = (pts, n = 72) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** Where the bowl stands and how high the broth is in it. */
const FOOT = 0.075, SEA = 0.57, WALL = 1.42;
/** The colour of the broth, in the bowl and in the pot. */
export const TOMYUM_BROTH = '#b03b0c';

// Every slice has a place of its own, so the studio can move it: name, item, x, z, turn, lean, size, how long the oval is.
const SLICES = [
  ['lemongrass1', 'lemongrass', -0.96, 0.56, 0.5, 0.2, 0.15, 1.6], ['lemongrass2', 'lemongrass', -0.12, 1.14, -0.3, 0.14, 0.16, 1.7], ['lemongrass3', 'lemongrass', 1.12, 0.22, 1.2, 0.18, 0.14, 1.55],
  ['lemongrass4', 'lemongrass', 0.12, -1.16, 0.2, 0.16, 0.14, 1.5], ['lemongrass5', 'lemongrass', -0.62, 0.96, 1.0, 0.26, 0.14, 1.65],
  ['galangal1', 'galangal', 0.46, 0.2, 0.4, 0.12, 0.23, 1.12], ['galangal2', 'galangal', 0.36, 1.02, 1.7, 0.12, 0.22, 1.14], ['galangal3', 'galangal', -1.14, 0.06, 0.9, 0.16, 0.2, 1.1],
];
const LEAVES = [['kaffir1', 0.84, -0.86, 0.5, 0.14, 1.0], ['kaffir2', 0.98, 0.7, 2.2, 0.16, 0.92], ['kaffir3', -0.9, 0.84, 4.0, 0.3, 0.84]];
const CHILLIES = [['chili1', 'chili', 0.02, 0.88, 0.6, 0.56], ['chili2', 'chili', 0.78, -0.5, 2.4, 0.52], ['chili3', 'green_chili', -0.5, -1.08, 1.2, 0.54], ['chili4', 'green_chili', 0.84, 1.0, -0.4, 0.5]];
const PRAWNS = [['prawn1', 0.3, -0.42, -0.7, 1.95], ['prawn2', -0.26, 0.36, -0.62, 2.0]];
// Beside the bowl, on the plate under it.
const BESIDE = [['side_lemongrass1', 'lemongrass', -1.62, 1.42, 0.75, 1.0], ['side_lemongrass2', 'lemongrass', -1.4, 1.66, 0.95, 0.9], ['side_galangal', 'galangal', -1.86, 0.86, 0.4, 0.27], ['side_galangal2', 'galangal', -1.98, 0.36, 1.4, 0.25], ['side_chili', 'chili', -0.86, 1.98, 0.3, 0.85]];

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
  x.fillStyle = stalk ? '#8a7a45' : '#6f4526'; x.fillRect(0, 0, N, N);
  if (stalk) for (let i = 0; i < 9; i++) { const R = 124 - i * 13.5, ph = r() * 6; loop(R, 0.018, ph); x.fillStyle = i % 2 ? '#d9c08e' : '#ead9b2'; x.fill(); x.strokeStyle = i < 2 ? '#8c7440' : ['#a8605c', '#94564c', '#b57a62'][i % 3]; x.lineWidth = 4 + r() * 3; x.globalAlpha = 0.85; x.stroke(); x.globalAlpha = 1; }
  else { loop(119, 0.012, 1); x.fillStyle = '#e2cb97'; x.fill(); loop(96, 0.02, 2); x.strokeStyle = '#b99a62'; x.lineWidth = 2.5; x.stroke(); }
  for (let i = 0; i < (stalk ? 260 : 700); i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 114; x.globalAlpha = 0.25 + 0.35 * r(); x.fillStyle = r() < 0.5 ? '#a98650' : '#fff3d2'; x.fillRect(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d, 1 + r() * 2.4, 1 + r() * 2.4); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ color: stalk ? '#cfae8c' : '#dcc8a0', map: t, bumpMap: t, bumpScale: 2, roughness: 0.42 });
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

/** Lay one thing: turned, leaning, on whatever is below it, never deeper than `sea`. */
function lay(g, G, key, item, geo, m, p, scale, lean, sea, name) {
  if (p.off) return;
  const o = new THREE.Mesh(geo, m.length > 1 ? m : m[0] ?? m);
  o.scale.set(...scale).multiplyScalar(p.size); o.rotation.set(lean + (p.tip ?? 0), p.turn, p.roll ?? 0, 'YXZ'); o.position.set(p.x, 0, p.z); o.updateMatrixWorld(true);
  const rest = restOn(G, o, p.x, p.z), box = new THREE.Box3().setFromObject(o);
  o.position.y = sea == null ? rest : Math.max(rest, sea - box.min.y - (box.max.y - box.min.y) * 0.55);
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
    crust('ty_under', '#0e0b0a', [['#1d1511', 70, 6, 34, 0.3], ['#050404', 70, 4, 22, 0.4], ['#4a3422', 70, 0.6, 1.8, 0.3]], { roughness: 0.78, envMapIntensity: 0.35 })), 'under', { x: 0.1, z: -0.03, size: 1.13 });
  const bowl = put(new THREE.Mesh(kept('bowl', () => turned([[0, 0.05], [0.9, 0.05], [0.98, 0], [1.06, 0.03], [1.42, 0.36], [1.66, 0.72], [1.72, 0.9], [1.7, 0.925], [1.665, 0.9], [1.6, 0.72], [1.36, 0.4], [1, 0.11], [0, 0.09]])),
    kept('bowl_m', () => new THREE.MeshStandardMaterial({ color: '#171614', roughness: 0.62, envMapIntensity: 0.9, side: THREE.DoubleSide }))), 'bowl', { x: 0, z: 0, size: 1 });
  bowl.position.y = FOOT; bowl.name = 'leaf';

  const deep = new THREE.Mesh(kept('deep', () => new THREE.CircleGeometry(1.26, 56).rotateX(-Math.PI / 2)), kept('deep_m', () => new THREE.MeshStandardMaterial({ color: '#5f1a08', roughness: 1 })));
  deep.position.y = 0.4; deep.name = 'leaf'; g.add(tagged(deep, 'tool:broth'));
  const G = levelled(groundOf(g), 0.2); for (const o of g.children) G.seen.add(o);

  if (foods.includes('shrimp')) {
    const p = pieceOf('shrimp', true);
    if (p) for (const [key, x, z, turn, size] of PRAWNS) lay(g, G, key, 'shrimp', p[0], [boiled(p[1])], place(key, { x, z, turn, size }), [1, 1, 1], 0, SEA);
    groundOf(g);
  }
  for (const id of foods) if (!['shrimp', 'lemongrass', 'galangal', 'kaffir', 'chili'].includes(id)) heap(g, id, 0.8, 1.2, SEA, 0.12, 'tomyum', 1.35, { float: SEA });
  groundOf(g);
  for (const [key, id, x, z, turn, lean, size, long] of SLICES) if (foods.includes(id)) lay(g, G, key, id, sliced(topUV), [face(id)], place(key, { x, z, turn, size }), [long, 1, 1], lean, SEA + 0.02);
  const leaf = foods.includes('kaffir') && pieceOf('kaffir', true);
  if (leaf) for (const [key, x, z, turn, lean, size] of LEAVES) lay(g, G, key, 'kaffir', flat('kaffir', leaf[0]), [kept('leaf_m', () => { const m = leaf[1].clone(); m.color.multiplyScalar(0.45); m.roughness = 0.28; return m; })], place(key, { x, z, turn, size }), [1, 1, 1], lean, SEA + 0.03);
  if (foods.includes('chili')) for (const [key, id, x, z, turn, size] of CHILLIES) { const c = pieceOf(id, true); if (c) lay(g, G, key, id, flat(id, c[0]), [c[1]], place(key, { x, z, turn, size }), [1, 1, 1], 0, SEA + 0.03); }

  // creamy, so little shows through; fine beads of dark red chilli oil on top
  const top = new THREE.Mesh(kept('top', () => topUV(new THREE.CylinderGeometry(WALL, WALL, 0.004, 64), 3.1)),
    crust('ty_broth', TOMYUM_BROTH, [['#d4621f', 18, 20, 70, 0.3], ['#7a1c06', 30, 24, 84, 0.45], ['#e88a48', 10, 6, 26, 0.16], ['#5c0d03', 620, 1.1, 3.2, 0.85], ['#8a1905', 110, 3, 6.5, 0.7]],
      { roughness: 0.13, bumpMap: ripple(), bumpScale: 1.3, envMapIntensity: 0.7, transparent: true, opacity: 0.93, depthWrite: false }));
  top.position.y = SEA; top.renderOrder = 3; top.receiveShadow = true; g.add(tagged(top, 'tool:broth')); G.seen.add(top);

  if (!garnish) return;
  heap(g, garnish, garnish === 'lime' ? 0.3 : 0.45, 0.42, SEA, 0.3, 'g', 0.95, { float: garnish === 'coriander' ? undefined : SEA + 0.02, at: [0.05, -0.05] }).name = 'garnish';
  // only once the garnish is chosen: before that the table must not tell what goes in
  const T = levelled(groundOf(new THREE.Group()), 0.12);
  for (const [key, id, x, z, turn, size] of BESIDE) {
    const root = id === 'galangal', c = root ? [sliced(topUV), face(id)] : pieceOf(id, true); if (c) lay(g, T, key, id, root ? c[0] : flat(id, c[0]), [c[1]], place(key, { x, z, turn, size }), root ? [1.25, 1, 1] : [1, 1, 1], 0, null, 'side');
  }
  layCloth(g, crust, topUV); laySpoon(g); if (!partsOf('cutlery')) loadShapes(['cutlery']).then(() => laySpoon(g));
}
