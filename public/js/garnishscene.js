// Choosing the garnish on the owner's own table: his empty table behind, his enamel plate under every choice, and on it the thing itself, cut out of his pictures.
// All of a screen is shown this way or none of it: one plate that looks unlike the others would say something about the answer.
import * as THREE from 'three';
import { picture } from './potscene.js';

const DIR = './scene/garnish/', TABLES = { tall: { w: 1125, h: 2000, edge: 515, most: 700 }, wide: { w: 2000, h: 1056, edge: 178, most: 1690, right: 1 } }; // size, and where the table's far edge runs
const got = new Map(), wait = new Map();
const fetchOne = (n) => { if (!wait.has(n)) wait.set(n, picture(`${DIR}${n}.webp`).then((t) => { got.set(n, t); return t; }).catch(() => { wait.delete(n); return null; })); return wait.get(n); };
const table = (w, h) => (w > h ? 'wide' : 'tall'), names = (ids, w, h) => [`table${w > h ? '_wide' : ''}`, 'plate', ...ids];
/** Whether everything for these choices is here. */
export const platesReady = (ids, w, h) => names(ids, w, h).every((n) => got.has(n));
/** Fetches them; true when all came. */
export const loadPlates = (ids, w, h) => Promise.all(names(ids, w, h).map(fetchOne)).then((all) => all.every(Boolean));

const flat = new THREE.PlaneGeometry(1, 1), WIDE = 2.36, FOOD = 1.9, LOW = 0.3; // widths on the table; how far below the plate's middle the food's foot is
const paper = (map, more) => new THREE.MeshBasicMaterial({ map, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, userData: { tone: 'none' }, ...more });
const quad = (m, w, h) => { const q = new THREE.Mesh(flat, m); q.scale.set(w, h, 1); q.castShadow = q.receiveShadow = false; return q; };
let dark; const shade = () => dark ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(10,5,2,.85)'); g.addColorStop(0.72, 'rgba(10,5,2,.66)'); g.addColorStop(0.86, 'rgba(10,5,2,.26)'); g.addColorStop(1, 'rgba(10,5,2,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
/** One choice: the plate with the food on it, upright to the camera, and the shade it throws on the wood (that stays when the plate is lifted). */
export function plateOf(id, pitch) {
  const g = new THREE.Group(), plate = quad(paper(got.get('plate'), { color: new THREE.Color(1.24, 1.17, 1.06) }), WIDE * 768 / 740, WIDE * 576 / 740), food = quad(paper(got.get(id), { color: '#fff8ee' }), FOOD, FOOD), under = quad(paper(shade()), WIDE * 1.2, WIDE * 0.86);
  food.position.set(0, FOOD * (0.5 - 30 / 512) - LOW, 0.01); g.add(plate, food); g.rotation.x = under.rotation.x = -pitch; under.position.set(0.09, 0, 0.13);
  return { group: g, food, under, order(n) { under.renderOrder = 1; plate.renderOrder = 2 + n; food.renderOrder = 2.5 + n; } };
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
