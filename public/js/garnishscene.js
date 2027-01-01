// Choosing the garnish on the owner's own table: his empty table behind, a black plate with a gold line (his enamel plate, recoloured) under every choice, and on it the thing itself, cut out of his pictures.
// All of a screen is shown this way or none of it: one plate that looks unlike the others would say something about the answer.
import * as THREE from 'three';
import { picture } from './potscene.js';

const DIR = './scene/garnish/', TABLES = { tall: { w: 1125, h: 2000, edge: 515, most: 700 }, wide: { w: 2000, h: 1056, edge: 178, most: 1690, right: 1 } }; // size, and where the table's far edge runs
const got = new Map(), wait = new Map();
const fetchOne = (n) => { if (!wait.has(n)) wait.set(n, picture(`${DIR}${n}.webp`).then((t) => { got.set(n, t); return t; }).catch(() => { wait.delete(n); return null; })); return wait.get(n); };
const table = (w, h) => (w > h ? 'wide' : 'tall'), names = (ids, w, h) => [`table${w > h ? '_wide' : ''}`, 'plate_black', ...ids];
/** Whether everything for these choices is here. */
export const platesReady = (ids, w, h) => names(ids, w, h).every((n) => got.has(n));
/** Fetches them; true when all came. */
export const loadPlates = (ids, w, h) => Promise.all(names(ids, w, h).map(fetchOne)).then((all) => all.every(Boolean));

const flat = new THREE.PlaneGeometry(1, 1), WIDE = 2.36, FOOD = 1.9, BACK = 0.5; // widths on the table; how far behind the plate's middle its rim begins
/** How each thing lies in its plate, in hundredths: its size, and where its foot is from the plate's middle (right, up). Measured from the pictures, so that what lies flat stays inside the rim and only what stands rises over it. */
const FIT = { asparagus: [85, -6, -55], avocado: [95, 6, -46], baby_corn: [88, -6, -55], banana: [86, 0, -54], basil: [85, 0, -55], bell: [72, 0, -54], boiled_egg: [82, -6, -55], butter: [86, -6, -55], cabbage: [79, 0, -55], carrot: [86, 0, -55], cashew: [95, 0, -55], cheese: [77, 0, -40], chili: [93, -6, -55], chive: [87, -6, -55], coriander: [90, -6, -55], corn: [88, -6, -55], cucumber: [87, -6, -55], eggplant: [84, 0, -55], fried_chili: [93, -6, -55], fried_egg: [91, -6, -55], fried_garlic: [95, -6, -55], fried_shallot: [95, 0, -55], galangal: [86, 6, -55], garlic: [80, 6, -48], ginger: [92, 6, -55], green_chili: [95, 0, -52], kaffir: [95, 0, -55], kale: [86, 0, -55], lemongrass: [91, -6, -55], lettuce: [93, 0, -50], lime: [95, -6, -55], long_bean: [91, 6, -55], mango: [94, 6, -55], mint: [87, -6, -55], morning_glory: [83, 0, -55], mung: [95, 0, -55], mushroom: [86, -6, -55], olive: [95, 0, -55], onion: [72, 0, -55], papaya: [87, 0, -55], peanut: [94, 0, -55], pineapple: [82, 6, -44], pork_rind: [91, 0, -55], potato: [92, 6, -55], rosemary: [87, -6, -55], seaweed: [91, -6, -55], sesame: [95, 0, -54], shallot: [92, 0, -55], spinach: [95, 6, -55], spring_onion: [86, -6, -55], sprout: [95, -6, -55], strawberry: [95, 0, -55], sweet_basil: [88, -6, -55], tomato: [86, 0, -48] };
const paper = (map, more) => new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, userData: { tone: 'none' }, ...more });
const quad = (m, w, h) => { const q = new THREE.Mesh(flat, m); q.scale.set(w, h, 1); q.castShadow = q.receiveShadow = false; return q; };
const fades = new Map(), fade = (name, stops) => { if (!fades.has(name)) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [at, a] of stops) g.addColorStop(at, `rgba(12,6,3,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; fades.set(name, t); } return fades.get(name); };
/** What the plate does to the wood, as the small plate in the owner's own table picture does: a dark line close under its rim, and a wide soft shade away from the window, to the right and towards us. */
const shades = () => { const g = new THREE.Group(), near = quad(paper(fade('near', [[0, 0.9], [0.84, 0.9], [0.9, 0.55], [0.95, 0.2], [1, 0]])), WIDE * 1.12, WIDE * 0.77), far = quad(paper(fade('far', [[0, 0.84], [0.56, 0.8], [0.68, 0.62], [0.8, 0.32], [0.91, 0.09], [1, 0]])), WIDE * 1.52, WIDE * 1.1); near.position.set(0.035, -0.05, 0); far.position.set(0.2, -0.19, 0); far.renderOrder = 1; near.renderOrder = 1.1; g.add(far, near); return g; };
/** The dark line where a thing touches the plate: its own outline, a little lower and softened. None of it behind the plate's rim. */
const touch = new Map(), N = 128;
function contact(id, fit) {
  if (touch.has(id)) return touch.get(id);
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(got.get(id).image, 0, 0, N, N);
  const d = x.getImageData(0, 0, N, N), p = d.data; let a = new Float32Array(N * N), b = new Float32Array(N * N); const R = 2;
  for (let j = 3; j < N; j++) for (let i = 1; i < N; i++) a[j * N + i] = p[((j - 3) * N + i - 1) * 4 + 3] > 235 ? 1 : 0;
  for (let n = 0; n < 4; n++) { const step = n % 2 ? N : 1; for (let j = R; j < N - R; j++) for (let i = R; i < N - R; i++) { let v = 0; for (let k = -R; k <= R; k++) v += a[j * N + i + k * step]; b[j * N + i] = v / (2 * R + 1); } [a, b] = [b, a]; }
  for (let j = 0; j < N; j++) { const y = ((1 - 30 / 512) - (j + 0.5) / N) * FOOD * fit[0] / 100 + fit[2] / 100, k = Math.min(1, Math.max(0, (BACK + 0.15 - y) / 0.3)); for (let i = 0; i < N; i++) { const o = (j * N + i) * 4; p[o] = 16; p[o + 1] = 11; p[o + 2] = 8; p[o + 3] = 190 * k * a[j * N + i]; } }
  x.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; touch.set(id, t); return t;
}
/** One choice: the plate with the food on it, upright to the camera, and the shade it throws on the wood (that stays when the plate is lifted). */
export function plateOf(id, pitch) {
  const g = new THREE.Group(), plate = quad(paper(got.get('plate_black')), WIDE * 768 / 740, WIDE * 576 / 740), fit = FIT[id] ?? [90, 0, -50], size = FOOD * fit[0] / 100, food = quad(paper(got.get(id), { color: '#fff3e2' }), size, size), foot = quad(paper(contact(id, fit)), size, size), under = shades();
  food.position.set(fit[1] / 100, size * (0.5 - 30 / 512) + fit[2] / 100, 0.01); foot.position.copy(food.position); g.add(plate, foot, food); g.rotation.x = under.rotation.x = -pitch;
  return { group: g, food, under, order(n) { plate.renderOrder = 2 + n; foot.renderOrder = 2.4 + n; food.renderOrder = 2.5 + n; } };
}
/** The table over the whole screen, behind the plates and over everything else. `at(w, h, y)`: the far edge at height y of a screen of w x h; `k`: how much of it is there. */
export function makeTable() {
  const u = { map: { value: null }, cut: { value: new THREE.Vector4(0, 0, 1, 1) }, k: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, userData: { tone: 'none' },
    vertexShader: 'uniform vec4 cut; varying vec2 v; void main(){ v = cut.xy + uv * cut.zw; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(map, v).rgb, k); \n#include <colorspace_fragment>\n }' }));
  m.frustumCulled = false; m.renderOrder = 0.5;
  return { mesh: m, fade(k) { u.k.value = k; m.visible = k > 0.01; }, at(w, h, y) {
    const own = table(w, h), has = (k) => got.get(k === 'wide' ? 'table_wide' : 'table'), k = has(own) ? own : own === 'wide' ? 'tall' : 'wide', t = TABLES[k]; u.map.value = has(k);
    const s = Math.max(w / t.most, y / t.edge, (h - y) / (t.h - t.edge)), x = (w - t.w * s) / (t.right ? 1 : 2), top = y - t.edge * s; u.cut.value.set(-x / s / t.w, 1 - (h - top) / s / t.h, w / s / t.w, h / s / t.h);
  } };
}
