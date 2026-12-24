// Rice and other small grain. Nobody works out twelve hundred grains one by one: they ride on soft clumps, and change clumps now and then.
import * as THREE from 'three';
import { heightAt, topAt, raise } from './settle.js';

const MOST = 190, TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), lean = new THREE.Quaternion(), ax = new THREE.Vector3();
export const fine = (b) => !b.pool && b.list.length > 150;

const len = (x, y) => Math.sqrt(x * x + y * y);
/** A grain falls on whatever lies there already. */
export function sprinkle(G, room, b, p, at) {
  const a = Math.random() * TAU, d = Math.random() ** (room.heap ? 0.54 : 0.68) * room.r * (room.heap ? 0.86 : 0.95), x = at ? at.x : room.x + Math.cos(a) * d * (room.wide ?? 1), z = at ? at.z : room.z + Math.sin(a) * d, low = Math.max(heightAt(G, x, z), topAt(G, x, z)) + b.rad * 0.35;
  p.tx = x; p.tz = z; p.ty = at ? Math.min(at.y, low) : low; raise(G, x, z, p.ty + b.rad * 0.12); p.big = p.size;
  if (!at) p.q = new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * TAU).premultiply(lean.setFromAxisAngle(ax.set(Math.cos(a * 7), 0, Math.sin(a * 7)), (Math.random() - 0.5) * (Math.random() < 0.25 ? 2 : 0.9)));
}
/** Makes the clumps out of the grains as they lie. */
export function gather(b, G) {
  let size = 0.14, map; for (const p of b.list) if (!(p.blend < 1)) { p.x = p.tx; p.y = p.ty; p.z = p.tz; }
  for (;; size *= 1.14) {
    map = new Map(); for (const p of b.list) { const k = (Math.floor(p.x / size) + 64) * 16384 + (Math.floor(p.y / size) + 64) * 128 + Math.floor(p.z / size) + 64; let c = map.get(k); if (!c) map.set(k, (c = { x: 0, y: 0, z: 0, n: 0 })); c.x += p.x; c.y += p.y; c.z += p.z; c.n++; p.c = c; }
    if (map.size <= MOST) break;
  }
  const mean = b.list.length / map.size; b.clumps = [...map.values()];
  for (const c of b.clumps) { const r = size * 0.42 * Math.min(1.15, Math.max(0.55, Math.cbrt(c.n / mean))), x = c.x / c.n, z = c.z / c.n; Object.assign(c, { x, z, y: Math.max(c.y / c.n, heightAt(G, x, z) + r * 0.9), r, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, reach: 0, q: new THREE.Quaternion(), b, fly: 0, s: Math.random(), lag: Math.random(), roll: 0.55, up: 1, open: 1, sink: 0 }); }
  for (const p of b.list) { p.ax = p.x - p.c.x; p.ay = p.y - p.c.y; p.az = p.z - p.c.z; p.q0 = p.q.clone(); }
  return b.clumps;
}
/** The grains go after their clumps, each a little later than the next. */
export function carry(b, G, room, dt) {
  const cs = b.clumps, swap = dt * 6, low = b.rad * 0.3; for (const c of cs) { const up = c.fly > 0 && c.vy > 0, e = Math.min(1, dt * 9); c.open += ((up ? 1.5 : 1) - c.open) * e; c.sink += ((c.fly > 0 ? 0 : c.r * 0.8) - c.sink) * e; } // a clump rolls on its round edge, its grains lie on the metal
  for (const p of b.list) {
    let c = p.c; if (Math.random() < swap) { const d = cs[Math.floor(Math.random() * cs.length)], dx = p.x - d.x, dy = p.y + d.sink - d.y, dz = p.z - d.z; if (d !== c && dx * dx + dy * dy + dz * dz < 0.08) { q.copy(d.q).invert(); v.set(dx, dy, dz).applyQuaternion(q).divideScalar(d.open); p.ax = v.x; p.ay = v.y; p.az = v.z; p.q0.copy(p.q).premultiply(q); p.c = c = d; } }
    v.set(p.ax, p.ay, p.az).applyQuaternion(c.q).multiplyScalar(c.open); const k = 1 - Math.exp(-dt * (14 + p.lag * 30)); p.x += (c.x + v.x - p.x) * k; p.y += (c.y - c.sink + v.y - p.y) * k; p.z += (c.z + v.z - p.z) * k;
    const w = room.wide ?? 1, X = (p.x - room.x) / w, Z = p.z - room.z, d = len(X, Z); if (d > room.edge) { p.x = room.x + X / d * room.edge * w; p.z = room.z + Z / d * room.edge; }
    const y = heightAt(G, p.x, p.z) + low; if (p.y < y) p.y = y; p.q.multiplyQuaternions(c.q, p.q0); p.up = c.up * (0.86 + 0.14 * Math.min(1, Math.max(-1, (p.y + c.sink - c.y) / c.r)));
  }
}
/** Writes the grains straight into the buffer of the mesh. */
export function paint(b, at) {
  const m = b.im.instanceMatrix.array, dry = b.dry ?? 1, sx = b.S[0] * dry, sy = b.S[1], sz = b.S[2] * dry; let o = 0;
  for (const p of b.list) {
    const [px, py, pz, r] = at(p), { x, y, z, w } = r, X = x + x, Y = y + y, Z = z + z, xx = x * X, xy = x * Y, xz = x * Z, yy = y * Y, yz = y * Z, zz = z * Z, wx = w * X, wy = w * Y, wz = w * Z, a = sx * p.big, c = sy * p.big, d = sz * p.big;
    m[o] = (1 - yy - zz) * a; m[o + 1] = (xy + wz) * a; m[o + 2] = (xz - wy) * a; m[o + 3] = 0; m[o + 4] = (xy - wz) * c; m[o + 5] = (1 - xx - zz) * c; m[o + 6] = (yz + wx) * c; m[o + 7] = 0; m[o + 8] = (xz + wy) * d; m[o + 9] = (yz - wx) * d; m[o + 10] = (1 - xx - yy) * d; m[o + 11] = 0; m[o + 12] = px; m[o + 13] = py; m[o + 14] = pz; m[o + 15] = 1; o += 16;
  }
  b.im.instanceMatrix.needsUpdate = true;
}
