// Lets pieces of food come to rest: on the real surface of the vessel or plate and on each other, never through a wall or in the air.
// A height map does it, not a physics engine: every piece drops onto the highest thing under its own outline.
import * as THREE from 'three';

const C = 0.06, HALF = 33, N = HALF * 2 + 1, FINE = 0.03, NONE = -9, UP = new THREE.Vector3(0, 1, 0), TAU = Math.PI * 2;
const cell = (x, z) => { const i = Math.round(x / C) + HALF, k = Math.round(z / C) + HALF; return i < 0 || k < 0 || i >= N || k >= N ? -1 : k * N + i; };
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), m = new THREE.Matrix4(), inv = new THREE.Matrix4();

/** Adds the upper surface of everything solid in `g` to its height map. What was already in there is not read twice. */
export function groundOf(g, skip = []) {
  const G = (g.userData.ground ??= { base: new Float32Array(N * N).fill(NONE), top: new Float32Array(N * N).fill(NONE), seen: new Set() }), out = new Set(skip);
  g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert();
  const put = (x, y, z) => { const q = cell(x, z); if (q < 0) return; if (y > G.base[q]) G.base[q] = y; if (y > G.top[q]) G.top[q] = y; };
  const walk = (o) => {
    if (out.has(o) || G.seen.has(o)) return; G.seen.add(o); for (const k of o.children) walk(k); if (!o.isMesh || o.isInstancedMesh) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; m.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      const at = (v, k) => v.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m); at(a, 0); at(b, 1); at(c, 2); put(a.x, a.y, a.z); put(b.x, b.y, b.z); put(c.x, c.y, c.z);
      const D = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z); if (Math.abs(D) < 1e-9) continue;
      const x1 = Math.ceil(Math.min(a.x, b.x, c.x) / FINE), x2 = Math.floor(Math.max(a.x, b.x, c.x) / FINE), z1 = Math.ceil(Math.min(a.z, b.z, c.z) / FINE), z2 = Math.floor(Math.max(a.z, b.z, c.z) / FINE);
      for (let k = z1; k <= z2; k++) for (let j = x1; j <= x2; j++) { const x = j * FINE, z = k * FINE, u = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / D, v = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / D; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) put(x, a.y + (b.y - a.y) * u + (c.y - a.y) * v, z); }
    }
  };
  for (const k of g.children) walk(k); return G;
}
/** True beside a drop, such as the side of a sushi roll: a seed put there would hang in the air. */
export const ledge = (G, x, z, d = 0.07) => { const y = G.base[cell(x, z)]; return [[d, 0], [-d, 0], [0, d], [0, -d]].some(([p, q]) => Math.abs(y - G.base[cell(x + p, z + q)]) > 0.2); };
/** Height of the bare vessel, smooth between the cells; beyond its edge the wall just goes on. */
export function heightAt(G, x, z) {
  const u = x / C + HALF, v = z / C + HALF, i = Math.min(N - 2, Math.max(0, Math.floor(u))), k = Math.min(N - 2, Math.max(0, Math.floor(v))), s = Math.min(1, Math.max(0, u - i)), t = Math.min(1, Math.max(0, v - k)), g = G.base, q = k * N + i;
  let a = g[q], b = g[q + 1], c = g[q + N], d = g[q + N + 1]; if (!(a > NONE)) a = 1; if (!(b > NONE)) b = 1; if (!(c > NONE)) c = 1; if (!(d > NONE)) d = 1;
  return (a * (1 - s) + b * s) * (1 - t) + (c * (1 - s) + d * s) * t;
}
/** Something small now lies there, as high as `y`. */
export const raise = (G, x, z, y) => { const k = cell(x, z); if (k >= 0 && G.top[k] < y) G.top[k] = y; };
/** Takes all the food off again and leaves the bare vessel. */
/** Top of whatever already lies at a place. */
export const topAt = (G, x, z) => { const k = cell(x, z); return k < 0 ? 0 : Math.max(0, G.top[k]); };
export const cleared = (G) => { G.top.set(G.base); return G; };
/** Nothing falls between the bars of a grill or the slats of a mat. */
export const levelled = (G, y) => { for (let i = 0; i < G.base.length; i++) G.base[i] = Math.max(G.base[i], y); return cleared(G); };

// A few dozen points that stand for a piece's outline; small pieces need fewer.
const OUT = new WeakMap();
function outline(geo, fine) {
  const old = OUT.get(geo); if (old?.fine === fine) return old.pts;
  const p = geo.attributes.position, want = fine ? 150 : 26, pick = new Set(), step = Math.max(1, Math.floor(p.count / want)); for (let i = 0; i < p.count; i += step) pick.add(i);
  for (let d = 0; d < 26; d++) { const t = d * 2.4, y = 1 - (2 * d + 1) / 26, r = Math.sqrt(1 - y * y), X = Math.cos(t) * r, Z = Math.sin(t) * r; let best = -1e9, k = 0; for (let i = 0; i < p.count; i++) { const v = p.getX(i) * X + p.getY(i) * y + p.getZ(i) * Z; if (v > best) { best = v; k = i; } } pick.add(k); }
  const pts = new Float32Array([...pick].flatMap((i) => [p.getX(i), p.getY(i), p.getZ(i)])); OUT.set(geo, { fine, pts }); return pts;
}

// A piece that touches at one point does not stay there: it tips over that point until its weight is as low as it gets.
const ax = new THREE.Vector3(), dq = new THREE.Quaternion(), rest = { y: 0, i: 0, out: 0 };
function sitting(G, p, x, z, n, room) { // how low the piece can go like this, and on which point it stands
  let y = NONE, at = -1, out = 0, lo = 9, hi = -9;
  for (let i = 0; i < n; i++) { const h = p[i * 3 + 1], X = x + p[i * 3], Z = z + p[i * 3 + 2], k = cell(X, Z); if (h < lo) lo = h; if (h > hi) hi = h; if (k < 0 || !room.inside(X, Z)) { out++; continue; } if (G.top[k] > NONE && G.top[k] - h > y) { y = G.top[k] - h; at = i; } }
  rest.y = y - Math.min(0.02, (hi - lo) * 0.15); rest.i = at; rest.out = out; return rest;
}
function topple(G, best, p, n, room) {
  let mx = 0, my = 0, mz = 0; for (let i = 0; i < n; i++) { mx += p[i * 3] / n; my += p[i * 3 + 1] / n; mz += p[i * 3 + 2] / n; }
  let { i: at, out } = sitting(G, p, best.x, best.z, n, room), step = 0.3, now = p, t = new Float32Array(n * 3); if (at < 0) return p;
  for (let k = 0, side = 0; k < 60 && step > 0.02; k++) { // `side`: standing on an edge it can still roll along that edge, so the other ways are tried too
    const dx = now[at * 3] - mx, dz = now[at * 3 + 2] - mz, an = Math.atan2(dz, dx) + [0, 1.571, -1.571, 0.785, -0.785][side];
    dq.setFromAxisAngle(ax.set(-Math.sin(an), 0, Math.cos(an)), step); // the side it stands on goes up, the other side comes down, about the middle of the piece
    for (let i = 0; i < n; i++) { w.set(now[i * 3] - mx, now[i * 3 + 1] - my, now[i * 3 + 2] - mz).applyQuaternion(dq); t[i * 3] = w.x + mx; t[i * 3 + 1] = w.y + my; t[i * 3 + 2] = w.z + mz; }
    const r = sitting(G, t, best.x, best.z, n, room);
    if (r.i < 0 || r.out > out || r.y > best.y - 1e-3) { if (++side > 4) { side = 0; step /= 2; } continue; } side = 0;
    w.set(-mx, -my, -mz).applyQuaternion(dq); (best.off ??= new THREE.Vector3()).applyQuaternion(dq).add(w).add(ax.set(mx, my, mz));
    best.q.premultiply(dq); best.y = r.y; at = r.i; const o = now; now = t; t = o === p ? new Float32Array(n * 3) : o;
  }
  if (best.off) { const { x, y, z } = best.off; best.x += x; best.y += y; best.z += z; for (let i = 0; i < n; i++) { now[i * 3] -= x; now[i * 3 + 1] -= y; now[i * 3 + 2] -= z; } delete best.off; }
  return now;
}

const eul = new THREE.Euler(), q0 = new THREE.Quaternion(), qy = new THREE.Quaternion(), qs = new THREE.Quaternion(), nrm = new THREE.Vector3(), w = new THREE.Vector3(), buf = new Float32Array(3 * 400);
/**
 * Finds a place for one piece. `room` = { x, z, r, wide, inside(x, z), lid(x, z), float }: where to look, what is inside the vessel, how high food may stand there.
 * Returns { x, y, z, q, big } and writes the piece into the height map; `big` is 0 when there is no room left.
 */
export function drop(G, geo, S, lie, room, rnd = Math.random, { one = false, big = 0.84 + rnd() * 0.32, keep = false, at = null } = {}) {
  const span = Math.max(...S) * (geo.boundingSphere ?? (geo.computeBoundingSphere(), geo.boundingSphere)).radius, pts = outline(geo, span > 0.13), n = pts.length / 3; let best = null, save = null;
  for (const shrink of keep ? [1, 0.82, 0.66, 0.5] : [1, 0.7]) {
    const s = big * shrink, tries = one ? 1 : room.tries ? room.tries : at ? 5 : span > 0.13 ? 9 : 4;
    for (let t = 0; t < tries; t++) {
      const near = at && t < 5 && shrink > 0.8, an = rnd() * TAU, d = one ? 0 : near ? t * 0.045 : Math.sqrt(rnd()) * room.r, x = (near ? at.x : room.x) + Math.cos(an) * d * (near ? 1 : room.wide ?? 1), z = (near ? at.z : room.z) + Math.sin(an) * d, j = one ? 0 : lie.j * rnd() * (t < 3 ? 1 : 0.35);
      q0.setFromEuler(eul.set(lie.rx + (rnd() - 0.5) * j, 0, (rnd() - 0.5) * j)).premultiply(qy.setFromAxisAngle(UP, near ? at.yaw : rnd() * TAU));
      if (!room.float && !one) { // lean with the wall
        const e = 2, i = cell(x, z), hx = G.base[i + e] - G.base[i - e], hz = G.base[i + e * N] - G.base[i - e * N]; if (i >= 0 && Math.abs(hx) < 0.7 && Math.abs(hz) < 0.7) q0.premultiply(qs.setFromUnitVectors(UP, nrm.set(-hx, 2 * e * C, -hz).normalize()));
      }
      let sit = NONE, lo = 9, hi = -9, out = 0, used = 0;
      for (let i = 0; i < n; i++) {
        w.set(pts[i * 3] * S[0], pts[i * 3 + 1] * S[1], pts[i * 3 + 2] * S[2]).multiplyScalar(s).applyQuaternion(q0); buf[i * 3] = w.x; buf[i * 3 + 1] = w.y; buf[i * 3 + 2] = w.z; if (w.y < lo) lo = w.y; if (w.y > hi) hi = w.y;
        const X = x + w.x, Z = z + w.z, k = cell(X, Z); if (k < 0 || !room.inside(X, Z)) { out++; continue; } if (G.top[k] > NONE) { sit = Math.max(sit, G.top[k] - w.y); used += G.top[k] > G.base[k] ? 1 : 0; }
      }
      if (sit === NONE) { if (!room.float) continue; }
      let y = room.float !== undefined ? room.float - lo - (hi - lo) * ((lie.sink ?? 0.7) + 0.35 * used / n) :  sit - Math.min(0.02, (hi - lo) * 0.15), over = 0; // lie.sink: how much of it hangs under the water
      if (room.float === undefined) for (let i = 0; i < n; i++) over = Math.max(over, y + buf[i * 3 + 1] - room.lid(x + buf[i * 3], z + buf[i * 3 + 2]));
      const bad = out / n * 4 + Math.max(0, over), score = bad * 20 + (room.float !== undefined ? used / n : (y + hi) * (room.even ? 0.25 : 1)) + rnd() * (room.tries ? 0.4 : 0.12) + (at && !near ? 0.6 : 0);
      if (!best || score < best.score) { best = { score, bad, x, y, z, q: q0.clone(), big: s }; save = buf.slice(0, n * 3); }
    }
    if (best && best.bad <= 0.002) break;
  }
  if (!best || (best.bad > 0.002 && !keep)) return { x: room.x, y: 0, z: room.z, q: new THREE.Quaternion(), big: 0 };
  if (room.float === undefined && !one) save = topple(G, best, save, n, room);
  if (lie.tuck) { let a = 9, b = -9; for (let i = 1; i < n * 3; i += 3) { a = Math.min(a, save[i]); b = Math.max(b, save[i]); } best.y -= (b - a) * lie.tuck; } // pressed into the noodles or the rice under it
  let sink = 0; if (lie.soft) { let a = 9, b = -9; for (let i = 1; i < n * 3; i += 3) { a = Math.min(a, save[i]); b = Math.max(b, save[i]); } sink = (b - a) * lie.soft; } // rice, noodles and mince sink into each other
  for (let i = 0; i < n; i++) { const k = cell(best.x + save[i * 3], best.z + save[i * 3 + 2]); if (k >= 0) G.top[k] = Math.max(G.top[k], best.y + save[i * 3 + 1] - sink); }
  return best;
}
/** How much light reaches a piece: 1 on top of the heap, less the deeper it lies. */
export const lightAt = (G, p) => { const k = cell(p.x, p.z), d = k < 0 ? 0 : Math.max(0, G.top[k] - p.y - 0.06); return Math.exp(-d * 5); };
/** Height at which a whole thing lies on what is already there (it may settle a little into loose food). */
export function restOn(G, o, x, z) {
  const B = new THREE.Box3().setFromObject(o), c = B.getCenter(a), rx = (B.max.x - B.min.x) * 0.36, rz = (B.max.z - B.min.z) * 0.36, h = [], dx = c.x - o.position.x, dz = c.z - o.position.z, lift = o.position.y - B.min.y;
  for (let i = -4; i < 5; i++) for (let k = -4; k < 5; k++) { if (i * i + k * k > 17) continue; const q = cell(x + dx + rx * i / 4, z + dz + rz * k / 4); if (q >= 0 && G.top[q] > NONE) h.push(G.top[q]); }
  h.sort((p, q) => p - q); return (h.length ? h[Math.floor(h.length * 0.8)] : 0.1) + lift;
}
