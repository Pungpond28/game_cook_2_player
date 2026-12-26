// Kitchen tongs that take hold of a steak by its end, turn it over and leave. The shape is "Tongs" by AtandMi
// (see credits.js), split into two arms that swing about the spring: length 1 along +Z, opening along Y.
import * as THREE from 'three';
import { loadShapes, partsOf } from './assets.js';
import { tagged } from './tone.js';

const LONG = 3.5, JAW = 0.035, HAND = new THREE.Vector3(3.5, 1.75, 0.95), OUT = new THREE.Vector3(1.6, 0.9, 0.5); // LONG: hinge to tip; JAW: how far a jaw's teeth are from the middle as modelled
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1), end = new THREE.Vector3(), way = new THREE.Vector3(), q = new THREE.Quaternion();
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (t) => t * t * (3 - 2 * t);
export const loadTongs = () => loadShapes(['tongs']);
export function makeTongs(...a) { return tagged(makeTongsOf(...a), 'tool:tongs'); }
function makeTongsOf() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#c3c7cb', metalness: 0.95, roughness: 0.27, side: THREE.DoubleSide }), arms = [];
  const fill = () => { const p = partsOf('tongs'); if (!p || arms.length) return; for (const n of ['up', 'down']) { const m = new THREE.Mesh(p[n], steel); m.castShadow = true; m.scale.setScalar(LONG); g.add(m); arms.push(m); } };
  fill(); if (!arms.length) loadTongs().then(fill);
  g.visible = false;
  /** `u`: -0.5 coming, 0 closed on the meat, 0.75 the meat lies again, 1.5 gone. `m`: where the meat is now, `box`: its shape, `over`: how far it is turned. */
  g.follow = (u, m, box, over) => {
    g.visible = u < 1.5; if (!g.visible) return;
    end.set(box.max.x * 0.8, (box.min.y + box.max.y) / 2, 0).applyMatrix4(m);
    const thick = (box.max.y - box.min.y) * way.setFromMatrixColumn(m, 1).length(), far = u < 0 ? 1 - ease(clamp((u + 0.5) / 0.4)) : ease(clamp((u - 0.85) / 0.6));
    way.copy(HAND).sub(end).normalize(); g.position.copy(end).addScaledVector(way, LONG * 0.93).addScaledVector(OUT, far * 1.7);
    g.quaternion.setFromUnitVectors(Z, way.negate()).multiply(q.setFromAxisAngle(Z, over * Math.PI));
    const open = Math.max(u < 0 ? 1 - ease(clamp((u + 0.12) / 0.12)) : ease(clamp((u - 0.75) / 0.12)), 0), a = Math.max(0, thick / 2 / LONG - JAW) + open * 0.06;
    if (arms.length) { arms[0].quaternion.setFromAxisAngle(X, -a); arms[1].quaternion.setFromAxisAngle(X, a); }
  };
  return g;
}
