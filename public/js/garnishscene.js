// Choosing the garnish on a counter of the same dark marble as the wok stands on: the empty counter behind, and every choice one photograph of a black plate with a gold line and the thing lying in it.
// All of a screen is shown this way or none of it: one plate that looks unlike the others would say something about the answer.
import * as THREE from 'three';
import { picture } from './potscene.js';

const DIR = './scene/garnish/', TABLES = { tall: { w: 1512, h: 2688, edge: 690, most: 941 }, wide: { w: 2688, h: 1512, edge: 328, most: 2271, right: 1 } }; // size, and where the table's far edge runs
const got = new Map(), wait = new Map();
const fetchOne = (n) => { if (!wait.has(n)) wait.set(n, picture(`${DIR}${n}.webp`).then((t) => { got.set(n, t); return t; }).catch(() => { wait.delete(n); return null; })); return wait.get(n); };
const table = (w, h) => (w > h ? 'wide' : 'tall'), names = (ids, w, h) => [`marble${w > h ? '_wide' : ''}`, ...ids.map((id) => `on/${id}`)];
/** Whether everything for these choices is here. */
export const platesReady = (ids, w, h) => names(ids, w, h).every((n) => got.has(n));
/** Fetches them; true when all came. */
export const loadPlates = (ids, w, h) => Promise.all(names(ids, w, h).map(fetchOne)).then((all) => all.every(Boolean));

const flat = new THREE.PlaneGeometry(1, 1), WIDE = 2.36; // a plate's width on the table
const paper = (map, more) => new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, userData: { tone: 'none' }, ...more });
const quad = (m, w, h) => { const q = new THREE.Mesh(flat, m); q.scale.set(w, h, 1); q.castShadow = q.receiveShadow = false; return q; };
const fades = new Map(), fade = (name, stops) => { if (!fades.has(name)) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [at, a] of stops) g.addColorStop(at, `rgba(12,6,3,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; fades.set(name, t); } return fades.get(name); };
/** What the plate does to the stone: a dark line close under its rim, and a wide soft shade away from the window, to the right and towards us. */
const shades = () => { const g = new THREE.Group(), near = quad(paper(fade('near', [[0, 0.9], [0.84, 0.9], [0.9, 0.55], [0.95, 0.2], [1, 0]])), WIDE * 1.12, WIDE * 0.77), far = quad(paper(fade('far', [[0, 0.84], [0.56, 0.8], [0.68, 0.62], [0.8, 0.32], [0.91, 0.09], [1, 0]])), WIDE * 1.52, WIDE * 1.1); near.position.set(0.035, -0.05, 0); far.position.set(0.2, -0.19, 0); far.renderOrder = 1; near.renderOrder = 1.1; g.add(far, near); return g; };
/** One choice: the plate with the food in it, upright to the camera, and the shade it throws on the stone (that stays when the plate is lifted). */
export function plateOf(id, pitch) {
  const g = new THREE.Group(), plate = quad(paper(got.get(`on/${id}`)), WIDE * 768 / 740, WIDE * 576 / 740), under = shades();
  g.add(plate); g.rotation.x = under.rotation.x = -pitch;
  return { group: g, under, order(n) { plate.renderOrder = 2 + n; } };
}
/** The table over the whole screen, behind the plates and over everything else. `at(w, h, y)`: the far edge at height y of a screen of w x h; `k`: how much of it is there. */
export function makeTable() {
  const u = { map: { value: null }, cut: { value: new THREE.Vector4(0, 0, 1, 1) }, k: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, userData: { tone: 'none' },
    vertexShader: 'uniform vec4 cut; varying vec2 v; void main(){ v = cut.xy + uv * cut.zw; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(map, v).rgb, k); \n#include <colorspace_fragment>\n }' }));
  m.frustumCulled = false; m.renderOrder = 0.5;
  return { mesh: m, fade(k) { u.k.value = k; m.visible = k > 0.01; }, at(w, h, y) {
    const own = table(w, h), has = (k) => got.get(k === 'wide' ? 'marble_wide' : 'marble'), k = has(own) ? own : own === 'wide' ? 'tall' : 'wide', t = TABLES[k]; u.map.value = has(k);
    const s = Math.max(w / t.most, y / t.edge, (h - y) / (t.h - t.edge)), x = (w - t.w * s) / (t.right ? 1 : 2), top = y - t.edge * s; u.cut.value.set(-x / s / t.w, 1 - (h - top) / s / t.h, w / s / t.w, h / s / t.h);
  } };
}
