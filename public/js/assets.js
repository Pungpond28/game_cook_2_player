// Scanned models and photographed wood, made small in Blender (sources: credits.js and Poly Haven). Each file is fetched when it is first needed;
// until it arrives, or if it fails, the built geometry in models.js is used.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { IMPORTED } from './layout.js';
const LIE = Math.PI / 2;
// item → its file (when the name differs), a tint, and where each piece lies: [x, z, scale, turn, tip over, roll]
const one = [[0, 0, 1]];
// `bit` is the smaller handful used loose in the pan, when that is another file.
const clump = (file, tints, k, bit) => Object.fromEntries(Object.entries(tints).map(([id, tint]) => [id, { file, bit, tint, at: [[0, 0, k, 0.4]] }]));
export const SCANS = {
  chopsticks: { at: [[0, 0, 1, 0]] },
  pork: { file: 'pork2', at: [[-0.02, -0.22, 0.95, 0.25, LIE], [0.05, 0.26, 0.95, 0.1, LIE]] }, chicken: { at: one }, beef: { at: [[0, 0, 1, 0.3]] }, duck: { at: [[0, 0, 0.95, 0.5]] },
  bacon: { at: [[-0.3, 0, 1, 0.35], [0.02, 0.02, 1, 0.2], [0.34, 0, 1, 0.3]] }, salmon: { at: [[-0.05, -0.24, 0.85, 0.2], [0.08, 0.26, 0.85, 0.3]] }, tuna: { at: [[0, 0, 0.95, 0.3]] },
  ham: { at: [[0, 0, 1, 0.3]] }, chinese_sausage: { at: [[0, 0, 1, 0.4]] }, sausage: { at: [[0, -0.2, 0.95, 0.35], [0.05, 0.2, 0.95, 0.25]] },
  shrimp: { file: 'prawn_whole', bit: 'shrimp_bit', at: [[0, -0.34, 1.2, 0.3], [0.06, 0.02, 1.25, 0.15], [-0.02, 0.4, 1.2, 0.35]] }, river_prawn: { file: 'prawn_whole', tint: [1.25, 1.35, 1.45], at: [[0, -0.2, 1.75, 0.3], [0.04, 0.28, 1.7, 0.2]] }, dried_shrimp: { file: 'shrimp', tint: [1.25, 0.52, 0.3], at: [[-0.4, -0.3, 0.4, 0.3], [0.2, -0.36, 0.4, 1.2], [-0.12, 0, 0.42, 2.2], [0.42, 0.02, 0.4, -0.5], [-0.42, 0.32, 0.4, 0.9], [0.14, 0.36, 0.42, -0.2], [0.05, -0.12, 0.38, 2.8]] },
  garlic: { at: [[-0.3, -0.15, 0.72, 0], [0.36, 0.15, 0.62, 1.4]] }, shallot: { at: [[-0.38, -0.1, 0.62, 0], [0.1, -0.34, 0.56, 2], [0.32, 0.22, 0.6, 1, 1.2]] }, onion: { at: one },
  bell: { at: [[0, 0, 0.85, 0.4]] },
  chive: { file: 'spring_onion', tint: '#a9c98c', at: [[-0.16, 0, 1.15, 0.5, LIE], [0.04, 0.02, 1.2, 0.35, LIE], [0.22, 0, 1.1, 0.6, LIE]] }, spring_onion: { at: [[-0.16, 0, 1.15, 0.5, LIE], [0.04, 0.02, 1.2, 0.35, LIE], [0.22, 0, 1.1, 0.6, LIE]] }, lemongrass: { tint: '#fff0b4', at: [[-0.14, 0, 1.2, 0.5, LIE], [0.12, 0.02, 1.2, 0.35, LIE]] },
  galangal: { at: one }, ginger: { file: 'galangal', tint: [1.05, 0.9, 0.55], at: one }, carrot: { at: [[-0.17, 0, 1.05, 0.55], [0.2, 0.04, 1, 0.35]] }, cucumber: { bit: 'cucumber_slice', at: [[0, -0.15, 1, 0.5], [0.05, 0.18, 0.95, 0.35]] }, purple_eggplant: { at: [[-0.2, 0, 1.05, 0.5], [0.22, 0.04, 1, 0.3]] },
  papaya: { tint: [0.7, 0.98, 0.42], at: [[0, 0, 0.95, 0.35]] }, mango: { at: [[0, 0, 0.9, 0.35]] }, potato: { at: [[-0.2, -0.2, 0.75, 0.3], [0.28, 0.3, 0.65, -0.4]] }, tomato: { bit: 'tomato_slice', at: [[-0.28, -0.15, 0.82, 0], [0.42, 0.24, 0.7, 1]] }, lime: { bit: 'lime_half', at: one },
  mushroom: { tint: '#d8cfc4', at: [[-0.32, -0.25, 0.42, 0], [0.32, -0.2, 0.45, 1], [-0.2, 0.32, 0.45, 2], [0.38, 0.36, 0.4, 3], [0.02, 0.02, 0.4, 4]] }, shiitake: { at: [[-0.28, -0.12, 0.72, 0.3], [0.36, 0.2, 0.65, -0.5, -0.9]] },
  basil: { bit: 'sweet_basil_leaf', at: [[0, 0, 0.9, 0]] }, mint: { at: [[-0.25, 0, 0.85, 0.4, LIE - 0.15], [0.25, 0.05, 0.85, -0.4, LIE - 0.2]] }, kaffir: { file: 'lemon_leaf', at: [[-0.02, -0.15, 0.95, 0.3, LIE - 0.12], [0.06, 0.2, 0.85, 2.8, LIE - 0.12]] },
  cabbage: { at: [[0, 0, 0.88, 0.5]] }, lettuce: { at: [[0, 0, 0.95, 0]] }, kimchi: { file: 'napa', tint: '#ff7a48', at: [[0, 0, 0.85, 0.5, -0.4]] }, peas: { at: [[-0.2, 0, 1, 0.5], [0.32, 0.05, 0.9, 0.2]] },
  avocado: { at: one }, strawberry: { at: [[-0.34, -0.1, 0.52, 0], [0.3, -0.2, 0.48, 1], [0.12, 0.34, 0.5, 2, 1.2]] }, banana: { at: one }, blueberry: { at: [[-0.45, -0.3, 0.8, 0], [0, -0.4, 0.85, 1], [0.44, -0.2, 0.8, 2], [-0.24, 0.08, 0.85, 3], [0.24, 0.12, 0.8, 4], [-0.45, 0.42, 0.75, 5], [0.02, 0.46, 0.85, 6], [0.5, 0.36, 0.75, 7]] },
  egg: { at: [[-0.24, -0.1, 0.92, 0], [0.4, 0.15, 0.86, 1]] }, boiled_egg: { file: 'egg_half', at: [[-0.2, -0.24, 0.62, 0.3], [0.3, 0.26, 0.62, 1.9]] }, fried_egg: { at: one }, krapao_egg: { at: one }, bun: { at: one }, toast: { at: [[0, 0, 1, 0.3]] },
  peanut: { at: [[-0.32, -0.1, 0.52, 0.4, LIE], [0.1, -0.3, 0.52, 1.5, LIE], [0.36, 0.08, 0.5, -0.4, LIE], [-0.02, 0.24, 0.52, 2.2, LIE]] }, cheese: { tint: '#ffe28a', at: [[0, 0, 0.85, 0.5]] }, pineapple: { at: [[0, 0, 1.05, 0]] }, choco: { tint: '#8a6050', at: [[0, 0, 1, 0.35]] },
  ...clump('rice_mound', { rice: '#ffffff', sticky_rice: '#fffaf0', brown_rice: '#d9b48c', black_rice: '#5a4152', pandan_rice: '#c4dc96', pea_rice: '#f0ecd0' }, 1.6, 'rice'),
  ...clump('thin_mound', { thin_noodle: '#fffaf0', egg_noodle: '#ffd678', glass_noodle: '#eef0ea', spaghetti: '#ffdc8c' }, 1.65, 'noodle_thin'), ...clump('flat_mound', { wide_noodle: '#ffffff' }, 1.65, 'noodle_flat'), ...clump('udon_mound', { fettuccine: '#ffdf98' }, 1.3, 'noodle_flat'),
  ...clump('mince', { pork_mince: '#ffd2c8', chicken_mince: '#ffe6d2', beef_mince: '#e08a78' }, 1.4), ...clump('paste', { satay_paste: '#e8a050', sour_paste: '#e06a38' }, 1.3),
  slate: { tint: '#8b95a6', at: one }, ramekin: { at: one }, pepper_sauce: { at: one }, broccoli3: { at: one }, cherry: { at: one }, spears: { at: one },
  sweet_potato: { at: one }, pumpkin: { at: [[0, 0, 0.9, 0]] }, roll: { at: [[-0.35, -0.2, 0.46, 0], [0.36, -0.12, 0.46, 1], [0, 0.4, 0.46, 2]] }, board: { at: one },
  // Modelled and baked in Blender, grain by grain or leaf by leaf (E: library, scripts/pieces.py and leaves.py), and a few more scans.
  tofu: { at: [[0, 0, 0.85, 0.35]] }, crab: { at: [[-0.02, -0.34, 0.9, 0.15], [0.05, 0, 0.92, 0.1], [0, 0.34, 0.9, 0.2]] }, baby_corn: { bit: 'baby_corn_bit', at: [[0, -0.3, 0.8, 0.25], [0.06, 0.02, 0.82, 0.15], [-0.03, 0.34, 0.8, 0.3]] }, corn: { at: [[0, 0, 1, 0.35]] },
  asparagus: { at: [[0.02, -0.34, 1.12, LIE + 0.06, LIE, 0.3], [-0.04, -0.12, 1.16, LIE - 0.05, LIE, 1.9], [0.05, 0.11, 1.1, LIE + 0.03, LIE, 3.6], [-0.02, 0.34, 1.14, LIE - 0.07, LIE, 5.1]] },
  long_bean: { at: [[-0.03, -0.36, 1.16, 0.36], [-0.03, -0.24, 1.16, 0.36], [0.04, -0.12, 1.25, 0.42], [-0.03, 0.0, 1.21, 0.34], [-0.03, 0.12, 1.16, 0.33], [0.04, 0.24, 1.25, 0.43], [0.03, 0.36, 1.17, 0.35]] }, sprout: { at: [[0.11, 0.18, 0.63, 5.0], [-0.36, -0.29, 0.59, 4.8], [-0.43, 0.34, 0.61, 0.2], [0.34, -0.37, 0.6, 1.5], [-0.24, 0.06, 0.63, 0.3], [0.04, -0.18, 0.58, 6.2], [0.42, 0.33, 0.64, 5.7], [0.38, 0.0, 0.61, 3.9], [-0.18, -0.17, 0.65, 2.6], [-0.12, 0.34, 0.65, 2.2], [-0.37, -0.08, 0.6, 6.0], [-0.03, -0.37, 0.64, 4.2]] }, butter: { at: [[0, 0, 0.8, 0.35]] },
  chili: { file: 'chili_red', at: [[-0.33, -0.05, 0.72, 0.35, LIE], [-0.1, 0.06, 0.76, 0.2, LIE], [0.12, -0.04, 0.7, 0.45, LIE], [0.35, 0.05, 0.74, 0.25, LIE]] }, green_chili: { file: 'chili_green', at: [[-0.33, -0.05, 0.72, 0.35, LIE], [-0.1, 0.06, 0.76, 0.2, LIE], [0.12, -0.04, 0.7, 0.45, LIE], [0.35, 0.05, 0.74, 0.25, LIE]] }, fried_chili: { file: 'chili_fried', at: [[-0.33, -0.05, 0.72, 0.35, LIE], [-0.1, 0.06, 0.76, 0.2, LIE], [0.12, -0.04, 0.7, 0.45, LIE], [0.35, 0.05, 0.74, 0.25, LIE]] },
  cashew: { at: [[-0.36, -0.04, 0.42, 1.2], [0.43, 0.35, 0.42, 5.9], [0.35, -0.33, 0.4, 5.4], [0.06, 0.12, 0.38, 5.1], [-0.06, -0.3, 0.42, 3.5], [-0.23, 0.34, 0.39, 4.9]] }, olive: { at: [[-0.03, 0.38, 0.31, 5.7], [0.43, -0.29, 0.31, 2.7], [-0.38, -0.26, 0.28, 4.8], [0.4, 0.29, 0.29, 6.0], [0.09, -0.0, 0.3, 5.2], [-0.4, 0.2, 0.31, 2.9]] }, fish_ball: { at: [[0.05, 0.26, 0.33, 2.5], [-0.38, -0.36, 0.34, 5.3], [0.44, -0.27, 0.35, 5.1], [-0.41, 0.37, 0.35, 6.0], [0.03, -0.35, 0.32, 1.6]] }, macaroni: { at: [[-0.16, 0.28, 0.27, 1.3], [0.37, -0.3, 0.26, 5.6], [-0.39, -0.35, 0.26, 4.9], [0.36, 0.33, 0.26, 2.2], [-0.02, -0.17, 0.27, 4.2], [0.21, 0.06, 0.27, 4.5], [-0.41, -0.01, 0.27, 4.6], [0.11, 0.3, 0.27, 0.8], [0.08, -0.37, 0.26, 2.3], [-0.43, 0.32, 0.25, 6.1]] }, penne: { at: [[-0.17, -0.15, 0.37, 6.2], [0.35, 0.33, 0.37, 2.8], [0.37, -0.31, 0.36, 1.7], [-0.45, 0.37, 0.37, 6.1], [-0.1, 0.29, 0.35, 5.1], [0.21, 0.03, 0.38, 5.2], [0.09, -0.31, 0.35, 2.2], [-0.41, -0.36, 0.37, 5.6]] }, pork_rind: { at: [[-0.02, 0.17, 0.57, 4.7], [0.33, -0.26, 0.54, 1.5], [-0.34, -0.23, 0.53, 1.6]] },
  seaweed: { at: [[-0.12, -0.08, 0.75, 0.3], [0.14, 0.1, 0.72, 0.9]] }, squid: { bit: 'squid_ring', at: [[0, -0.27, 0.8, 0.2], [0.04, 0.27, 0.8, 0.1]] }, eggplant: { at: [[-0.34, -0.15, 0.48, 0], [0.3, -0.24, 0.46, 2], [0.06, 0.34, 0.48, 4]] },
  mozzarella: { bit: 'mozzarella_cut', at: [[0, 0, 0.75, 0.4]] }, dough: { at: [[0, 0, 0.95, 0]] }, tortilla: { at: [[0, 0, 0.95, 0]] }, chashu: { at: [[-0.45, 0, 0.6, 0.2, 0, 0.5], [-0.16, 0.03, 0.6, 0.1, 0, 0.5], [0.13, 0, 0.6, 0.25, 0, 0.5], [0.42, 0.02, 0.6, 0.15, 0, 0.5]] },
  fried_garlic: { at: [[0, 0, 0.95, 0]] }, fried_shallot: { at: [[0, 0, 0.95, 0]] }, sesame: { at: [[0, 0, 0.95, 0]] }, mung: { at: [[0, 0, 0.95, 0]] }, toasted_rice: { at: [[0, 0, 0.95, 0]] }, udon: { file: 'udon_mound', bit: 'udon', at: [[0, 0, 1.1, 0.4]] },
  ...Object.fromEntries(['kale', 'spinach', 'morning_glory', 'sweet_basil', 'coriander'].map((id) => [id, { bit: `${id}_leaf`, at: [[0, 0, 1.05, 0.35]] }])),
  ...IMPORTED,
};
const files = new Map(), ready = new Map(), made = new Map(), loader = new GLTFLoader(), listeners = new Set();
const fileOf = (id) => SCANS[id].file ?? id, bitOf = (id) => SCANS[id].bit ?? fileOf(id);

/** Asks again when the signal drops for a moment: 1, then 4 seconds later. */
const patient = (get, wait = 1000) => get().catch((e) => { if (wait > 4000) throw e; return new Promise((r) => setTimeout(r, wait)).then(() => patient(get, wait * 4)); });
function fetchFile(name) {
  if (!files.has(name)) files.set(name, patient(() => loader.loadAsync(`./models/${name}.glb`)).then(({ scene }) => {
    let m = null; scene.traverse((o) => { if (o.isMesh) m ??= o; }); m.removeFromParent(); m.castShadow = m.receiveShadow = true; m.material.envMapIntensity = 1; if (m.material.map) m.material.map.anisotropy = 4;
    const paint = m.geometry.attributes.color; // some scans bring an all-white coat in bytes: cut up it would count 255 times over and burn the fruit out to white
    if (paint?.normalized && paint.array.every((v) => v === 255)) { m.geometry.deleteAttribute('color'); m.material.vertexColors = false; }
    ready.set(name, m); for (const f of listeners) f(Object.keys(SCANS).filter((id) => fileOf(id) === name || bitOf(id) === name));
  }).catch((e) => console.warn('model', name, e?.message)));
  return files.get(name);
}
/** Ask for the models of these items; resolves when each has arrived or failed. */
export const loadModels = (ids) => Promise.all([...[...new Set(ids.filter((id) => SCANS[id]).flatMap((id) => [fileOf(id), bitOf(id)]))].map(fetchFile), ...ids.filter((id) => TILES.has(id)).map(fetchTile)]);
// Close-ups of the scans' surfaces, for cut meat and for whole vegetables under the knife. Mirrored where they repeat, so no seam shows.
const TILES = new Set(['pork', 'chicken', 'beef', 'salmon', 'tuna', 'duck', 'ham', 'cucumber', 'carrot', 'lime', 'mango', 'potato', 'onion', 'papaya', 'sweet_potato', 'pumpkin', 'shallot', 'strawberry', 'cabbage', 'galangal', 'ginger']);
const tiles = new Map(), pictures = new THREE.TextureLoader();
function fetchTile(id) {
  if (!tiles.has(id)) { const t = { map: null }; tiles.set(id, t); t.wait = patient(() => pictures.loadAsync(`./models/t_${id}.webp`)).then((m) => { m.colorSpace = THREE.SRGBColorSpace; m.wrapS = m.wrapT = THREE.MirroredRepeatWrapping; m.anisotropy = 4; t.map = m; for (const f of listeners) f([id]); }).catch((e) => console.warn('tile', id, e?.message)); }
  return tiles.get(id).wait;
}
/** The photographed surface of an item, or null while it is not here. */
export function tileOf(id) { if (!TILES.has(id)) return null; fetchTile(id); return tiles.get(id).map; }
const pieces = new Map();
/** The whole scan as a loose piece: centred, longest side 1. [geometry, material] or null. */
export function pieceOf(id, table = false) { // `table`: the one that lies on the table, even when the pan has its own
  const m = scanOf(id, !table); if (!m) return null;
  const key = id + table; if (!pieces.has(key)) { m.updateMatrix(); const g = m.geometry.clone().applyMatrix4(m.matrix); g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); g.center(); g.scale(...Array(3).fill(1 / Math.max(s.x, s.y, s.z))); pieces.set(key, g); }
  return [pieces.get(key), m.material];
}
/** The scan itself, without the item's tint. */
export const bareOf = (id) => (SCANS[id] && ready.get(fileOf(id))) || null;
// Bottles, jars and the rest of the shelf: only shapes, the game gives them their colours and labels.
const shapes = new Map();
/** Parts of a container by name (body, lid, label, fill), or null while it is not here. */
export function partsOf(name) {
  if (!shapes.has(name)) {
    const s = { parts: null }; shapes.set(name, s);
    s.wait = patient(() => loader.loadAsync(`./models/b_${name}.glb`)).then(({ scene }) => { const p = {}; scene.updateMatrixWorld(true); scene.traverse((o) => { if (!o.isMesh) return; p[o.name] = o.geometry.applyMatrix4(o.matrixWorld); if (o.material.map) p[o.name].userData.mat = o.material; }); s.parts = p; for (const f of listeners) f(['b_' + name]); }).catch((e) => console.warn('shape', name, e?.message));
  }
  return shapes.get(name).parts;
}
export const loadShapes = (names) => Promise.all(names.map((n) => (partsOf(n), shapes.get(n).wait)));
/** Tells the listener which items just got their model. */
export const onArrival = (f) => listeners.add(f);
const TOOLS = ['chopsticks', 'board', 'slate', 'ramekin'];
/** One mesh of the scan with this item's tint, or null while it is not here (and it is asked for). */
export function scanOf(id, bit = false) {
  const s = SCANS[id]; if (!s) return null;
  const f = bit ? bitOf(id) : fileOf(id), m = ready.get(f); if (!m) { fetchFile(f); return null; }
  s.mesh ??= {}; if (!s.mesh[f]) { const c = s.mesh[f] = m.clone(); c.material = m.material.clone(); c.material.userData.tone = (TOOLS.includes(id) ? 'tool:' : 'item:') + id; if (!s.tint) return c; if (Array.isArray(s.tint)) c.material.color.setRGB(...s.tint); else c.material.color.set(s.tint); }
  return s.mesh[f];
}
/** The ingredient as it lies on the table. Copies share geometry and material. */
export function real(id) {
  let m = scanOf(id); if (!m) return null;
  if (!made.has(id)) {
    const g = new THREE.Group(), box = new THREE.Box3();
    for (const [x, z, k, turn = 0, tip = 0, roll = 0] of SCANS[id].at) {
      const c = m.clone(); c.rotation.set(tip, turn, roll, 'YXZ'); c.scale.multiplyScalar(k); c.position.set(0, 0, 0); c.updateMatrixWorld(true); box.setFromObject(c, true);
      c.position.set(x - (tip ? (box.min.x + box.max.x) / 2 : 0), -box.min.y, z - (tip ? (box.min.z + box.max.z) / 2 : 0)); g.add(c);
    }
    made.set(id, g);
  }
  return made.get(id).clone();
}
// The red-brown counter for cooking, and dark planks running away from the guest for the finished dish. repeat: how often the picture is laid.
export const WOODS = { counter: { file: 'wood', repeat: [2.6, 1.3], bump: 0.5, color: [0.62, 0.74, 0.66] }, planks: { file: 'plank', repeat: [1.2, 2.36], bump: 0.8, color: [0.5, 0.48, 0.46] } };
/** Swap the painted counter for real wood once all its pictures are here. */
export async function loadWood(material, set = WOODS.counter) {
  const l = new THREE.TextureLoader();
  try {
    const [map, rough, normal] = await Promise.all(['dif', 'rou', 'nor'].map((n) => patient(() => l.loadAsync(`./models/${set.file}_${n}.webp`))));
    map.colorSpace = THREE.SRGBColorSpace;
    for (const t of [map, rough, normal]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...set.repeat); t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; t.anisotropy = 8; }
    Object.assign(material, { map, roughnessMap: rough, normalMap: normal, bumpMap: null, roughness: 1.15 }); material.normalScale.set(set.bump, set.bump); material.color.setRGB(...set.color); material.needsUpdate = true;
  } catch (e) { console.warn('wood', e?.message); }
}
