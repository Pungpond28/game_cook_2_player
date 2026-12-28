// Looks at every piece on the plate: does it hang in the air, is it sunk into another one, does it stick out over the edge of the plate.
// Everything is measured straight up and down: each mesh becomes a grid of columns, so a whole plate takes a fraction of a second.
import * as THREE from 'three';

export const SLACK = { air: 0.03, deep: 0.05, out: 0.04 }; // less than this cannot be seen (the plate is about 4 wide)
const N = 40, v = new THREE.Vector3(), M = new THREE.Matrix4();

/** The surfaces of one mesh above and below any point of the plate. */
class Columns {
  constructor(m) {
    const g = m.geometry, P = g.attributes.position, ix = g.index?.array, n = P.count, runs = m.isInstancedMesh ? m.count : 1, tris = (ix ? ix.length : n) / 3, pos = this.pos = new Float32Array(n * runs * 3);
    for (let r = 0; r < runs; r++) { if (m.isInstancedMesh) { m.getMatrixAt(r, M); M.premultiply(m.matrixWorld); } else M.copy(m.matrixWorld); for (let i = 0; i < n; i++) v.fromBufferAttribute(P, i).applyMatrix4(M).toArray(pos, (r * n + i) * 3); }
    const b = this.box = new THREE.Box3().setFromArray(pos), T = this.tri = new Uint32Array(tris * runs * 3); this.sx = N / (b.max.x - b.min.x || 1e-6); this.sz = N / (b.max.z - b.min.z || 1e-6); const cells = this.cells = Array.from({ length: N * N }, () => []);
    for (let r = 0, t = 0; r < runs; r++) for (let i = 0; i < tris; i++, t++) {
      const a = [0, 1, 2].map((c) => (T[t * 3 + c] = r * n + (ix ? ix[i * 3 + c] : i * 3 + c)) * 3), at = (x) => Math.min(N - 1, Math.max(0, Math.floor(x)));
      const x = a.map((q) => (pos[q] - b.min.x) * this.sx), z = a.map((q) => (pos[q + 2] - b.min.z) * this.sz); for (let p = at(Math.min(...x)); p <= at(Math.max(...x)); p++) for (let q = at(Math.min(...z)); q <= at(Math.max(...z)); q++) cells[q * N + p].push(t);
    }
  }
  /** [height, faces up] of each surface over (x, z), highest first. */
  over(x, z) {
    const b = this.box; if (!(x >= b.min.x && x <= b.max.x && z >= b.min.z && z <= b.max.z)) return []; const out = [], P = this.pos;
    for (const t of this.cells[Math.min(N - 1, Math.floor((z - b.min.z) * this.sz)) * N + Math.min(N - 1, Math.floor((x - b.min.x) * this.sx))]) {
      const a = this.tri[t * 3] * 3, c = this.tri[t * 3 + 1] * 3, d = this.tri[t * 3 + 2] * 3, x1 = P[c] - P[a], z1 = P[c + 2] - P[a + 2], x2 = P[d] - P[a], z2 = P[d + 2] - P[a + 2], area = x1 * z2 - x2 * z1; if (Math.abs(area) < 1e-12) continue;
      const u = ((x - P[a]) * z2 - x2 * (z - P[a + 2])) / area, w = (x1 * (z - P[a + 2]) - (x - P[a]) * z1) / area; if (u < 0 || w < 0 || u + w > 1) continue; out.push([P[a + 1] + u * (P[c + 1] - P[a + 1]) + w * (P[d + 1] - P[a + 1]), area < 0]);
    }
    return out.sort((p, q) => q[0] - p[0]);
  }
}
/** Is this height inside the solid, and how far up is the way out. */
function within(l, y) { const below = l.find((s) => s[0] < y - 1e-4), above = l.findLast((s) => s[0] > y + 1e-4); return below && above && !below[1] && above[1] ? above[0] - y : 0; }

const shown = (m) => m.isMesh && m.name !== 'jus' && [m.material].flat().some((x) => x.visible && x.depthWrite !== false && x.opacity > 0.1);
/** The height of the soup in a bowl of soup, else null. There the bowl and what stands under it are the plate, food may float, and what lies beside it (named 'side') lies on the table. */
function soup(plate) { let y = null; plate.traverseVisible((o) => { if (o.isMesh && o.userData.tone === 'tool:broth') y = o.getWorldPosition(v).y; }); return y; }
/** Everything on the plate as single pieces: { key, columns, side }; key null = the plate itself. */
export function pieces(plate) {
  plate.updateMatrixWorld(true); const units = new Map(), wet = soup(plate) !== null;
  plate.traverseVisible((m) => { if (!shown(m)) return; let key = null, one = null, side = false; for (let o = m; o; o = o.parent) { if (o.userData.piece) one ??= o; if (wet && o.name === 'side') side = true; if (o.userData.put) { key = o.userData.put; one ??= o; break; } if (o === plate) break; } if (wet && (key === 'bowl' || key === 'under')) key = null; const id = key ? one : plate; if (!units.has(id)) units.set(id, { key, side, columns: [] }); units.get(id).columns.push(new Columns(m)); });
  return [...units.values()].map((u) => ({ ...u, box: u.columns.reduce((b, c) => b.union(c.box), new THREE.Box3()) }));
}
/** The lowest point in each cell of a grid laid over the piece. */
function soles(u) { const b = u.box, low = new Map(), w = 9 / (b.max.x - b.min.x || 1), d = 9 / (b.max.z - b.min.z || 1); for (const { pos } of u.columns) for (let i = 0; i < pos.length; i += 3) { const c = Math.floor((pos[i] - b.min.x) * w) * 16 + Math.floor((pos[i + 2] - b.min.z) * d), o = low.get(c); if (!o || o[1] > pos[i + 1]) low.set(c, [pos[i], pos[i + 1], pos[i + 2]]); } return [...low.values()]; }

/** The problems on the plate: [{ key, kind: 'air' | 'deep' | 'out', by, into, way }]. `way` = [x, z] in the world: the shortest push that ends it. */
export function inspect(plate, slack = SLACK) {
  const all = pieces(plate), sea = soup(plate), base = all.find((u) => !u.key), found = []; if (!base) return found; const cx = (base.box.min.x + base.box.max.x) / 2, cz = (base.box.min.z + base.box.max.z) / 2, on = (x, z) => base.columns.some((c) => c.over(x, z).length), feet = new Map(all.map((u) => [u, soles(u)]));
  const add = (o) => { const was = found.find((f) => f.key === o.key && f.kind === o.kind && f.into === o.into); if (!was) found.push(o); else if (o.by > was.by) Object.assign(was, o); };
  const near = (a, b, r) => a.min.x < b.max.x + r && a.max.x > b.min.x - r && a.min.z < b.max.z + r && a.max.z > b.min.z - r && a.min.y < b.max.y + r && a.max.y > b.min.y - r;
  /** How far point q of one piece must go sideways, or up, to be out of the solid u. */
  const escape = (u, [x, y, z]) => { let best = Math.max(...u.columns.map((c) => within(c.over(x, z), y))), way = null; if (best <= slack.deep) return [best, null]; let side = 9; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, dx = Math.cos(a), dz = Math.sin(a); for (let r = 0.02; r < Math.min(side, 1.6); r += 0.02) if (!u.columns.some((c) => within(c.over(x + dx * r, z + dz * r), y))) { side = r; way = [dx * r, dz * r]; break; } } return [Math.min(best, side), way]; };
  for (const u of all) {
    if (!u.key) continue; const pts = feet.get(u), others = all.filter((o) => o !== u && near(u.box, o.box, 0.3)); let out = 0, away = null; const touch = [], gaps = [];
    if (!u.side) for (const { pos } of u.columns) { const step = Math.max(3, Math.floor(pos.length / 9000) * 3); for (let i = 0; i < pos.length; i += step) { const x = pos[i], z = pos[i + 2]; if (on(x, z)) continue; const r = Math.hypot(cx - x, cz - z) || 1, dx = (cx - x) / r, dz = (cz - z) / r; let s = 0.02; while (s < r && !on(x + dx * s, z + dz * s)) s += 0.02; if (s > out) { out = s; away = [dx * s, dz * s]; } } }
    const rests = sea !== null && on((u.box.min.x + u.box.max.x) / 2, (u.box.min.z + u.box.max.z) / 2); // a prawn may hang its head and claws over the rim of a bowl
    if (out > slack.out && !rests) add({ key: u.key, kind: 'out', by: out, way: away });
    for (const q of pts) {
      let gap = u.side ? Math.max(0, q[1]) : 9, inside = false;
      for (const o of others) { let sunk = false; for (const c of o.columns) { const l = c.over(q[0], q[2]); if (!l.length) continue; if (within(l, q[1])) { sunk = true; continue; } const under = l.find((s) => s[0] <= q[1] + 0.02); if (under) gap = Math.min(gap, q[1] - under[0]); } if (sunk) { inside = true; if (o.key) { const [by, way] = escape(o, q); if (by > slack.deep) add({ key: u.key, kind: 'deep', by, into: o.key, way }); } } }
      if (inside || gap <= slack.air) touch.push(q); else if (gap < 9) gaps.push(gap);
    }
    // it stands when what touches lies on both sides of its middle, along x or along z
    const mx = (u.box.min.x + u.box.max.x) / 2, mz = (u.box.min.z + u.box.max.z) / 2, both = (i, c) => touch.some((q) => q[i] <= c + 0.02) && touch.some((q) => q[i] >= c - 0.02);
    const afloat = sea !== null && !u.side && u.box.min.y <= sea + slack.air && u.box.max.y >= sea;
    if (!afloat && !(u.side && touch.length) && !(both(0, mx) && both(2, mz))) add({ key: u.key, kind: 'air', by: gaps.sort((a, b) => a - b)[gaps.length >> 1] ?? 0, whole: !touch.length });
  }
  return found;
}

/** The nearest ways to move a piece to a bare part of the plate, clear of everything else: [[x, z] in the world, …], shortest first. */
export function clearings(plate, key, most = 2) {
  const S = 0.07, all = pieces(plate), base = all.find((u) => !u.key), own = all.filter((u) => u.key === key), taken = new Set(), at = (x, z) => Math.round(x / S) * 4096 + Math.round(z / S), feet = []; if (!base || !own.length) return [];
  const spots = (u, f) => { for (let i = Math.floor(u.box.min.x / S); i <= Math.ceil(u.box.max.x / S); i++) for (let k = Math.floor(u.box.min.z / S); k <= Math.ceil(u.box.max.z / S); k++) if (u.columns.some((c) => c.over(i * S, k * S).length)) f(i * S, k * S); }, on = new Set();
  for (const u of all) if (u.key && u.key !== key) spots(u, (x, z) => { for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) taken.add(at(x + i * S, z + k * S)); }); spots(base, (x, z) => on.add(at(x, z))); for (const u of own) spots(u, (x, z) => feet.push([x, z]));
  const fits = (dx, dz) => feet.every(([x, z]) => { const q = at(x + dx, z + dz); return !taken.has(q) && on.has(q) && on.has(at(x + dx + S, z + dz)) && on.has(at(x + dx - S, z + dz)) && on.has(at(x + dx, z + dz + S)) && on.has(at(x + dx, z + dz - S)); }), out = [];
  for (let r = S; feet.length && r < 4 && out.length < most; r += S) for (let i = 0; i < 32; i++) { const dx = Math.cos(i * Math.PI / 16) * r, dz = Math.sin(i * Math.PI / 16) * r; if (fits(dx, dz) && !out.some((o) => Math.hypot(o[0] - dx, o[1] - dz) < 0.4)) { out.push([dx, dz]); if (out.length >= most) break; } }
  return out;
}
