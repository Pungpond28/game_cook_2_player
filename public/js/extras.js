// Extra models the owner laid on a dish in the studio (`more` in layout.js).
import * as THREE from 'three';
import { SCANS, pieceOf, partsOf } from './assets.js';
import { groundOf, restOn } from './settle.js';
import { settle } from './steak.js';
import { place } from './plating.js';
import { tagged } from './tone.js';

const cut = new Map();
/** One model centred with its longest side 1: 'item', or 'shape/part' of a b_*.glb. Null while it is on its way. */
export function modelOf(name) {
  if (SCANS[name]) return pieceOf(name, true);
  const [shape, part] = name.split('/'), parts = partsOf(shape); if (!parts) return null;
  const geo = parts[part] ?? Object.values(parts)[0]; if (!geo) return null;
  if (!cut.has(name)) { const g = geo.clone(); g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()); g.center(); g.scale(...Array(3).fill(1 / Math.max(s.x, s.y, s.z))); cut.set(name, [g, geo.userData.mat ?? new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: 0.5 })]); }
  return cut.get(name);
}
/** Food shows once the cook chose it; anything else only with the garnish, so nothing on the plate hints at an answer. */
export function extras(g, more, foods, garnish, kind) {
  more.forEach((e, i) => {
    if (!garnish && !foods.includes(e.model)) return;
    const key = `more${i}`, at = place(key, { x: 0, z: 0, turn: 0, tip: 0, roll: 0, size: 0.6, ...e }), p = modelOf(e.model); if (!p || at.off) return;
    const o = new THREE.Mesh(p[0], p[1]); o.scale.setScalar(at.size); o.rotation.set(at.tip, at.turn, at.roll, 'YXZ'); o.castShadow = o.receiveShadow = true; o.name = e.model === garnish ? 'garnish' : 'side'; o.userData.put = key; o.userData.tone = 'item:' + e.model;
    if (kind === 'steak') settle(g, o, at.x, at.z, 0.3); else { o.position.set(at.x, restOn(groundOf(g), o, at.x, at.z), at.z); g.add(o); }
  });
}
