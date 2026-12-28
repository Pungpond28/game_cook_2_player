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

// Every slice has a place of its own, so the studio can move it: name, item, x, z, turn, lean, size, how long the oval is; and, beside the prawns, how high its middle lies and how it rolls.
const SLICES = [
  ['lemongrass1', 'lemongrass', -0.9, 0.76, 0.35, 0.5, 0.2, 1.2, 0.72, 0.1], ['lemongrass2', 'lemongrass', 0.04, 1.1, 1.05, 0.75, 0.17, 1.75, 0.69, 0.2], ['lemongrass3', 'lemongrass', 1.242, 0.122, 0.75, -0.5, 0.16, 1.7, 0.66, 0.1],
  ['lemongrass4', 'lemongrass', 0.148, -1.289, 0.5, 0.3, 0.15, 1.35, 0.655], ['lemongrass5', 'lemongrass', -1.12, 0.166, -0.7, 0.12, 0.17, 1.5, 0.645], ['lemongrass6', 'lemongrass', 0.6, 0.93, 0.3, 0.42, 0.15, 1.7, 0.68, 0.1],
  ['galangal1', 'galangal', 0.48, -0.42, 0.4, -0.1, 0.2, 1.14, 1.212, -0.4], ['galangal2', 'galangal', -0.36, 0.76, -0.2, 0.3, 0.17, 1.35, 0.69], ['galangal3', 'galangal', 0.993, -0.779, 0.9, 0.2, 0.14, 1.1, 0.645],
];
// Name, x, z, turn, lean, size; height of the middle and roll beside the prawns.
const LEAVES = [['kaffir1', 0.24, -1.14, -0.25, 0.2, 0.5, 0.71, 0.1], ['kaffir2', 0.98, 0.72, 1.95, 0.35, 0.52, 0.7, 0.12], ['kaffir3', -0.654, 0.897, 1.4, 0.75, 0.6, 0.71, 0.1]];
const CHILLIES = [['chili1', 'chili', 0.86, -0.98, 0.35, 0.46, 0.73, 0.08], ['chili2', 'chili', -1.191, 0.641, -1.1, 0.44, 0.735, 0.08], ['chili3', 'green_chili', 1.327, -0.266, -1.2, 0.34, 0.73, 0.06], ['chili4', 'green_chili', 0.36, 1.3, 0.25, 0.44, 0.71, -0.08], ['chili5', 'chili', 1.212, 0.611, 1.2, 0.42, 0.735, 0.08]];
const PRAWNS = [['prawn1', 0.3, -0.42, -0.7, 1.95], ['prawn2', -0.26, 0.36, -0.62, 2.0]];
// Two whole river prawns, posed for this bowl: tails curling down into the broth, heads up, claws over the rim. Name, and the point each one turns about.
const WHOLE = [['prawn1', -0.2, -1.0], ['prawn2', -0.4, -0.2]];
const CAPS = [['cap1', -0.79, 0.4, 0.5, 0.7, 0.4, 0.7, 0.2], ['cap2', -0.305, 1.223, 2.2, 0.85, 0.32, 0.69, -0.2], ['cap3', 1.03, -0.03, 0.6, 0.6, 0.36, 0.7, 0.25]];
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

/** Where the broth stands in the world: the same for everything in the bowl. */
const sea = { value: 0 }, spot = new THREE.Vector3();
/** In the broth: what is under fades into it, the line itself is a bright wet edge where the soup climbs, and just above it is still soaked. */
const wet = (m) => kept('wet' + m.uuid, () => {
  const c = m.clone(), was = m.onBeforeCompile, key = m.customProgramCacheKey();
  c.onBeforeCompile = (s, r) => {
    was.call(m, s, r); s.uniforms.uSea = sea; s.uniforms.uSoup = { value: new THREE.Color('#c2480f') };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <project_vertex>', '#include <project_vertex>\n  vUp = (modelMatrix * vec4(transformed, 1.0)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp; uniform float uSea; uniform vec3 uSoup;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  float over = vUp - uSea, rim = smoothstep(0.034, 0.008, over) * smoothstep(-0.03, 0.0, over), soak = smoothstep(0.16, 0.0, over);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.98, 0.72, 0.5), 0.45 * soak);
  diffuseColor.rgb = mix(diffuseColor.rgb, uSoup * 1.5, 0.5 * rim);
  if (over < 0.0) diffuseColor.rgb = mix(diffuseColor.rgb, uSoup, 1.0 - exp(over * 9.0));`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor = mix(roughnessFactor, 0.12, max(rim, 0.5 * soak));')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  normal = normalize(mix(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), 0.65 * rim));');
  };
  c.customProgramCacheKey = () => key + 'wet'; return c;
});
/** A leaf is never flat: folded along its rib and arched, with its shading worked out again. */
const folded = (geo) => kept('folded' + geo.uuid, () => {
  const g = geo.clone(), a = g.attributes.position, sum = new Map(), T = [0, 1, 2].map(() => new THREE.Vector3()), id = (i) => [a.getX(i), a.getY(i), a.getZ(i)].map((v) => v.toFixed(3)).join();
  for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + Math.abs(a.getZ(i)) * 0.5 - a.getX(i) ** 2 * 0.55);
  for (let i = 0; i < a.count; i += 3) { T.forEach((v, j) => v.fromBufferAttribute(a, i + j)); const n = T[1].clone().sub(T[0]).cross(T[2].clone().sub(T[0])); for (let j = 0; j < 3; j++) { const k = id(i + j); sum.has(k) ? sum.get(k).add(n) : sum.set(k, n.clone()); } }
  for (let i = 0; i < a.count; i++) { const n = sum.get(id(i)).clone().normalize(); g.attributes.normal.setXYZ(i, n.x, n.y, n.z); }
  return g;
});

/** Where the soup meets what lies in it: soft shade all round, and on the side of the light the bright curved line of the soup climbing. Cut from the pieces themselves at the height of the broth. */
function shoreOf(g) {
  const N = 1024, S = 3.1, c = document.createElement('canvas'), x = c.getContext('2d'), T = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), cuts = [], low = []; c.width = c.height = N; x.lineCap = x.lineJoin = 'round';
  g.updateMatrixWorld(true); const back = g.matrixWorld.clone().invert(), M = new THREE.Matrix4(), px = (v) => (v / S + 0.5) * N;
  for (const o of g.children) {
    if (!o.userData.wet) continue; const a = o.geometry.attributes.position, ix = o.geometry.index, m = ix ? ix.count : a.count; M.multiplyMatrices(back, o.matrixWorld);
    for (let i = 0; i < m; i += 3) {
      T.forEach((v, j) => v.fromBufferAttribute(a, ix ? ix.getX(i + j) : i + j).applyMatrix4(M)); const up = T.map((v) => v.y > SEA); if ((up[0] || up[1] || up[2]) && T.every((v) => v.y < SEA + 0.4)) low.push(T.flatMap((v) => [v.x, v.z])); if (up[0] === up[1] && up[1] === up[2]) continue;
      const e = []; for (let j = 0; j < 3; j++) { const p = T[j], q = T[(j + 1) % 3]; if (up[j] !== up[(j + 1) % 3]) { const k = (SEA - p.y) / (q.y - p.y); e.push(p.x + (q.x - p.x) * k, p.z + (q.z - p.z) * k); } }
      n.copy(T[1]).sub(T[0]).cross(T[2].clone().sub(T[0])); const l = Math.hypot(n.x, n.z) || 1; cuts.push([...e, n.x / l, n.z / l]);
    }
  }
  const pass = (wide, style, off) => { x.beginPath(); for (const [ax, az, bx, bz, nx, nz] of cuts) { x.moveTo(px(ax + nx * off), px(az + nz * off)); x.lineTo(px(bx + nx * off), px(bz + nz * off)); } x.lineWidth = wide / S * N; x.strokeStyle = style; x.stroke(); };
  for (const [w, a] of [[0.3, 0.07], [0.22, 0.09], [0.15, 0.11], [0.09, 0.14]]) pass(w, `rgba(110,12,2,${a})`, 0.01);
  // the bright line follows the outline as seen from above: a piece leaning over the soup would hide a line drawn at its foot
  const sheet = () => { const k = document.createElement('canvas'); k.width = k.height = N; return k; }, mask = sheet(), y = mask.getContext('2d'); y.lineWidth = 20; y.lineCap = y.lineJoin = 'round';
  for (const t of low) { y.beginPath(); y.moveTo(px(t[0]), px(t[1])); y.lineTo(px(t[2]), px(t[3])); y.lineTo(px(t[4]), px(t[5])); y.closePath(); y.fill(); y.stroke(); }
  // light from the right: the outline moved that way, less the outline moved a little less, thins out to nothing at both ends; and it is broken, as on real soup
  for (const [near, far, style] of [[-0.012, 0.03, 'rgba(255,170,96,0.3)'], [0.004, 0.017, 'rgba(255,240,220,0.72)']]) {
    const k = sheet(), z = k.getContext('2d'), at = (d) => z.drawImage(mask, d * 0.93 / S * N, d * 0.36 / S * N); at(far); z.globalCompositeOperation = 'destination-out'; at(near);
    for (let i = 0; i < 170; i++) { const u = (Math.sin(i * 12.99) * 43758.5) % 1, v = (Math.sin(i * 78.23) * 12543.1) % 1, X = Math.abs(u) * N, Y = Math.abs(v) * N, q = z.createRadialGradient(X, Y, 8, X, Y, 44); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgba(0,0,0,0)'); z.fillStyle = q; z.fillRect(X - 44, Y - 44, 88, 88); }
    z.globalCompositeOperation = 'source-in'; z.fillStyle = style; z.fillRect(0, 0, N, N); x.drawImage(k, 0, 0);
  }
  // and along the bowl, lower left
  for (const [w, a, s, e] of [[0.03, 0.25, 0.55, 1.05], [0.012, 0.75, 0.62, 0.98]]) { x.beginPath(); x.arc(N / 2, N / 2, 1.474 / S * N, s * Math.PI, e * Math.PI); x.lineWidth = w / S * N; x.strokeStyle = `rgba(255,224,196,${a})`; x.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t;
}

/** Lay one thing: turned, leaning, on whatever is below it, never deeper than `level`. */
function lay(g, G, key, item, geo, m, p, scale, lean, level, name, soak, deep = 0.55) {
  if (p.off) return;
  if (level != null && name !== 'garnish') m = m.map(wet);
  const o = new THREE.Mesh(geo, m.length > 1 ? m : m[0] ?? m);
  o.scale.set(...scale).multiplyScalar(p.size); o.rotation.set(lean + (p.tip ?? 0), p.turn, p.roll ?? 0, 'YXZ'); o.position.set(p.x, 0, p.z); o.updateMatrixWorld(true);
  const rest = restOn(G, o, p.x, p.z), box = new THREE.Box3().setFromObject(o);
  o.position.y = p.y != null ? p.y : level == null ? rest : Math.max(soak ? 0 : rest, level - box.min.y - (box.max.y - box.min.y) * deep);
  o.castShadow = o.receiveShadow = true; o.userData.put = o.userData.piece = key; if (name) o.name = name; o.userData.wet = level != null && name !== 'garnish';
  o.onBeforeRender = () => { if (o.parent) sea.value = spot.set(0, SEA, 0).applyMatrix4(o.parent.matrixWorld).y; };
  g.add(tagged(o, 'item:' + item));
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

  const deep = new THREE.Mesh(kept('deep', () => { const q = turned([[0, 0.5], [1.28, 0.5], [1.4, 0.56], [1.485, 0.675]], 64), n = q.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return q; }), kept('deep_m', () => new THREE.MeshStandardMaterial({ color: '#ee4a0a', emissive: '#8c1600', emissiveIntensity: 0.5, roughness: 1, side: THREE.DoubleSide })));
  deep.name = 'leaf'; g.add(tagged(deep, 'tool:broth'));
  const G = levelled(groundOf(g), 0.2); for (const o of g.children) G.seen.add(o);

  const whole = foods.includes('shrimp') && partsOf('river_prawn'), prawns = !!whole?.prawn1; // then what is in the soup lies in it, beside them
  if (foods.includes('shrimp')) {
    const p = pieceOf('shrimp', true);
    if (prawns) for (const [key, x, z] of WHOLE) lay(g, G, key, 'river_prawn', kept('whole_' + key, () => whole[key].clone().translate(-x, 0, -z)), [kept('river_m', () => { const m = whole[key].userData.mat.clone(); m.color.set('#e8cfcf'); m.roughness = 1; m.envMapIntensity = 0.8; return m; })], place(key, { x, z, turn: 0, size: 1, y: 0 }), [1, 1, 1], 0, SEA);
    else if (p) for (const [key, x, z, turn, size] of PRAWNS) lay(g, G, key, 'shrimp', p[0], [boiled(p[1])], place(key, { x, z, turn, size }), [1, 1, 1], 0, SEA);
    groundOf(g);
  }
  const caps = foods.includes('mushroom') ? Object.values(partsOf('champignon') ?? {}) : [];
  if (caps.length) CAPS.forEach(([key, x, z, turn, lean, size, y, roll], i) => { const c = caps[i % caps.length]; lay(g, G, key, 'mushroom', kept('cap' + i, () => { const e = flat('cap', c).clone(); e.computeBoundingBox(); const b = e.boundingBox, m = b.getCenter(new THREE.Vector3()), l = 1 / (b.max.x - b.min.x); return e.translate(-m.x, -m.y, -m.z).scale(l, 0.4 / (b.max.y - b.min.y), l); }), [kept('cap_m', () => { const m = c.userData.mat.clone(); m.color.set('#dcb48a'); return m; })], place(key, { x, z, turn, size, y: prawns ? y : undefined, roll: prawns ? roll : undefined }), [1, 1, 1], lean, SEA + 0.05, undefined, prawns); });
  for (const id of foods) if (!['shrimp', 'lemongrass', 'galangal', 'kaffir', 'chili', caps.length && 'mushroom'].includes(id)) heap(g, id, 0.8, 1.2, SEA, 0.12, 'tomyum', 1.35, { float: SEA });
  groundOf(g);
  for (const [key, id, x, z, turn, lean, size, long, y, roll] of SLICES) if (foods.includes(id)) lay(g, G, key, id, sliced(topUV), [face(id)], place(key, { x, z, turn, size, y: prawns ? y : undefined, roll: prawns ? roll : undefined }), [long, 0.5, 1], lean, SEA, undefined, prawns, 0.3);
  const leaf = foods.includes('kaffir') && pieceOf('kaffir', true);
  if (leaf) for (const [key, x, z, turn, lean, size, y, roll] of LEAVES) lay(g, G, key, 'kaffir', folded(oneLeaf(flat('kaffir', leaf[0]))), [kept('leaf_m', () => { const m = leaf[1].clone(); m.color.multiplyScalar(0.15); m.roughness = 0.36; return m; })], place(key, { x, z, turn, size, y: prawns ? y : undefined, roll: prawns ? roll : undefined }), [1, 1, 1], lean, SEA, undefined, prawns, 0.25);
  if (foods.includes('chili')) for (const [key, id, x, z, turn, size, y, roll] of CHILLIES) { const c = pieceOf(id, true); if (c) lay(g, G, key, id, flat(id, c[0]), [c[1]], place(key, { x, z, turn, size, y: prawns ? y : undefined, roll: prawns ? roll : undefined }), [1, 1, 1], 0, SEA + 0.05, undefined, prawns); }

  // thin enough that what lies in it is seen going down; it climbs the wall at the edge, and fine beads of dark red chilli oil float on top
  const top = new THREE.Mesh(kept('top', () => topUV(turned([[0, 0], [1.4, 0], [1.455, 0.006], [1.485, 0.02], [WALL, 0.045]]), 3.1)),
    crust('ty_broth', '#e8420a', [['#ff8420', 20, 20, 70, 0.35], ['#a82a07', 22, 20, 70, 0.35], ['#ff9a48', 10, 6, 22, 0.18], ['#8c1604', 1500, 0.6, 1.7, 0.85], ['#a81d05', 160, 1.8, 4, 0.7], ['#ffb060', 220, 0.8, 2, 0.5]],
      { roughness: 0.13, bumpMap: ripple(), bumpScale: 1.3, envMapIntensity: 0.25, emissive: '#8c1600', emissiveIntensity: 0.7, transparent: true, opacity: 0.66, depthWrite: false }));
  top.position.y = SEA; top.renderOrder = 3; top.receiveShadow = true; g.add(tagged(top, 'tool:broth')); G.seen.add(top);
  const map = shoreOf(g), shore = new THREE.Mesh(kept('shore', () => { const q = turned([[0, 0.004], [1.4, 0.004], [1.455, 0.01], [1.485, 0.024]]), a = q.attributes.position; for (let i = 0; i < a.count; i++) q.attributes.uv.setXY(i, a.getX(i) / 3.1 + 0.5, a.getZ(i) / 3.1 + 0.5); return q; }), new THREE.MeshBasicMaterial({ map, color: new THREE.Color(1.5, 1.5, 1.5), side: THREE.DoubleSide, transparent: true, depthWrite: false }));
  shore.position.y = SEA; shore.renderOrder = 4; shore.name = 'leaf'; g.add(shore); G.seen.add(shore);

  if (!garnish) return;
  const sprig = garnish === 'coriander' && prawns && pieceOf('coriander', true);
  if (sprig) lay(g, G, 'sprig', 'coriander', flat('coriander', sprig[0]), [kept('sprig_m', () => { const m = sprig[1].clone(); m.color.multiplyScalar(0.8); return m; })], place('sprig', { x: 0.2, z: -0.44, turn: 0.9, size: 0.62, y: 1.36 }), [1, 1, 1], 0.1, SEA, 'garnish');
  else heap(g, garnish, garnish === 'lime' ? 0.3 : 0.45, 0.42, SEA, 0.3, 'g', garnish === 'coriander' ? 1.6 : 0.95, { float: garnish === 'coriander' ? undefined : SEA + 0.02, at: [0.18, -0.4] }).name = 'garnish';
  // only once the garnish is chosen: before that the table must not tell what goes in
  const T = levelled(groundOf(new THREE.Group()), 0.12);
  for (const [key, id, x, z, turn, size] of BESIDE) {
    const root = id === 'galangal', c = root ? [sliced(topUV), face(id)] : pieceOf(id, true); if (c) lay(g, T, key, id, root ? c[0] : flat(id, c[0]), [c[1]], place(key, { x, z, turn, size }), root ? [1.25, 1, 1] : [1, 1, 1], 0, null, 'side');
  }
  layCloth(g, crust, topUV); laySpoon(g); if (!partsOf('cutlery')) loadShapes(['cutlery']).then(() => laySpoon(g));
}
