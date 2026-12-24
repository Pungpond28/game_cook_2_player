// Food stirred in a wok: a flat, loose bed. Nothing is thrown up. The blade takes what is near it along, it glides on a little, the trail closes slowly,
// and where the food lies thin the metal shows. Every piece keeps its place between the metal and the top of the bed.
import * as THREE from 'three';
import { heightAt, raise, cleared } from './settle.js';

const N = 34, C = 0.118, HALF = N * C / 2, WIDE = 1.06, REACH = 0.6; // the bed's radius; how far the blade is felt
const FAST = 7, TAKE = 0.3, GLIDE = 2.6, FOLLOW = 28; // the fastest the food follows (a quick hand goes round at 6; any lower and a faster hand moves nothing more); how much of the hand's turning the whole bed takes on; how soon it stops by itself; how soon food goes with the blade
const mass = new Float32Array(N * N), deep = new Float32Array(N * N), least = new Float32Array(N * N), UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
const at = (g, x, z) => { // between the middles of four cells
  const u = Math.min(N - 1.01, Math.max(0, (x + HALF) / C - 0.5)), w = Math.min(N - 1.01, Math.max(0, (z + HALF) / C - 0.5)), i = u | 0, k = w | 0, a = u - i, b = w - k, o = i * N + k;
  return (g[o] * (1 - b) + g[o + 1] * b) * (1 - a) + (g[o + N] * (1 - b) + g[o + N + 1] * b) * a;
};
/** Takes a piece into the bed, as it lies or as it has just landed. */
export function join(b, p, grain) {
  const wide = grain ? b.rad : Math.max(b.rad, (b.reach || 0) * 0.7); p.vx = p.vz = 0; p.c = null;
  p.room = (grain ? 12 * b.rad ** 3 : 3 * wide * wide * b.rad) * (p.big || p.size) ** 2; p.span = grain ? 0 : wide * (p.big || p.size); p.low = b.rad * (grain ? 0.35 : 0.7);
  p.rank = -1; p.want = grain ? p.s : b.id === 'egg' ? 0.55 + p.s * 0.45 : b.reach > 0.09 ? 0.8 + p.s * 0.25 : 0.5 + p.s * 0.54; // chunks show on top, small cuts lie in the upper half, grains all through
  p.lump = Math.sin(p.x * 11 + Math.sin(p.z * 9) * 1.7) * Math.cos(p.z * 10 - p.x * 3); // neighbours hang together in small lumps
}
/** How deep the food lies, a little evened out. */
function measure(ps, cz) {
  mass.fill(0); for (const p of ps) {
    const u = (p.x + HALF) / C - 0.5, w = (p.z - cz + HALF) / C - 0.5, i = Math.floor(u), k = Math.floor(w); if (i < 0 || k < 0 || i > N - 2 || k > N - 2) continue;
    const a = u - i, b = w - k, o = i * N + k, m = p.room / (C * C); mass[o] += m * (1 - a) * (1 - b); mass[o + 1] += m * (1 - a) * b; mass[o + N] += m * a * (1 - b); mass[o + N + 1] += m * a * b;
  }
  for (let i = 1; i < N - 1; i++) for (let k = 1; k < N - 1; k++) { const o = i * N + k; deep[o] = mass[o] * 0.36 + (mass[o - 1] + mass[o + 1] + mass[o - N] + mass[o + N]) * 0.12 + (mass[o - N - 1] + mass[o - N + 1] + mass[o + N - 1] + mass[o + N + 1]) * 0.04; }
}
export const depth = (x, z) => at(deep, x, z);
const cell = (x, z) => Math.min(N - 1, Math.max(0, (x + HALF) / C | 0)) * N + Math.min(N - 1, Math.max(0, (z + HALF) / C | 0));
/** One frame. Returns the speed of the fastest pieces, to see when it is quiet. */
export function knead(G, cz, ps, tool, dt) {
  dt = Math.min(dt, 0.05); measure(ps, cz); let all = 0; for (const p of ps) all += p.room; const full = Math.max(0.05, all / (Math.PI * WIDE * WIDE) * 1.12);
  let tx = 0, tz = 0, push = 0, ux = 0, uz = 0; if (tool) { const s = Math.hypot(tool.vx, tool.vz) || 1; push = Math.min(FAST, s); ux = tool.vx / s; uz = tool.vz / s; tx = ux * push; tz = uz * push; }
  { // going round and round sets the whole bed turning, the faster the hand the faster, and it runs on a little; to and fro does not
    const x = tool ? tool.x : 0, z = tool ? tool.z - cz : 0, r2 = x * x + z * z, w = tool ? Math.max(-7, Math.min(7, (x * tz - z * tx) / Math.max(0.2, r2))) * Math.min(1, r2 / 0.16) * TAKE : 0;
    ps.whirl = (ps.whirl ?? 0) + (w - (ps.whirl ?? 0)) * (1 - Math.exp(-dt * (tool ? 4 : GLIDE)));
  }
  const whirl = ps.whirl;
  for (const p of ps) if (p.rank < 0) p.rank = Math.min(1.3, Math.max(0, (p.y - heightAt(G, p.x, p.z) - p.low) / Math.max(0.02, at(deep, p.x, p.z - cz)))); // it starts at the height where it lies
  const big = [], follow = 1 - Math.exp(-dt * FOLLOW), let_go = 1 - Math.exp(-dt * GLIDE), settle = 1 - Math.exp(-dt * 9); let fast = 0;
  for (const p of ps) {
    const z = p.z - cz, r = Math.hypot(p.x, z), d0 = at(deep, p.x, z), gx = (at(deep, p.x + 0.12, z) - at(deep, p.x - 0.12, z)) / 0.24, gz = (at(deep, p.x, z + 0.12) - at(deep, p.x, z - 0.12)) / 0.24;
    let vx = 0, vz = 0, near = 0;
    if (tool) { const dx = p.x - tool.x, dz = p.z - tool.z, d = Math.hypot(dx, dz) / REACH; if (d < 1) { near = (1 - d * d) * (0.84 + 0.14 * p.lump); const side = (dx * uz - dz * ux) * 0.9; vx = near * (tx + tz * side); vz = near * (tz - tx * side); } } // along with the blade, and a little out of its way
    const u = Math.min(1, Math.max(0, (r - WIDE * 0.6) / (WIDE * 0.5))), skirt = u > 0 ? -3.6 * u * u / (WIDE * 0.5) * full / (r || 1) : 0, sx = p.x * skirt - gx, sz = z * skirt - gz; // it wants to lie equally deep everywhere, thinning out at the rim
    const loose = Math.min(1, Math.max(0, d0 / full - 1)) * 1.2 + (near > 0 ? 0.2 : 0.3), slide = Math.min(loose, 0.5 / (Math.hypot(sx, sz) + 1e-6)); vx += sx * slide; vz += sz * slide;
    if (near > 0.02) { const w = p.ph + p.x * 9 + z * 7, s = near * push * 0.25; vx += Math.cos(w) * s; vz += Math.sin(w) * s; } // and no two go quite the same way
    const edge = WIDE * 1.06 - p.span * 0.5; if (r > edge) { const k = Math.min(1.4, (r - edge) * 4) / r; vx -= p.x * k; vz -= z * k; } // the wall lets it slide back
    const k = near > 0.02 ? follow : let_go; p.vx += (vx - p.vx) * k; p.vz += (vz - p.vz) * k; if (r > edge) { const o = (p.vx * p.x + p.vz * z) / (r * r); if (o > 0) { p.vx -= p.x * o; p.vz -= z * o; } } if (p.span > 0.06) big.push(p);
    const s = Math.hypot(p.vx, p.vz); fast = Math.max(fast, s); if (s > 0.02 && near > 0.02) p.q.premultiply(q.setFromAxisAngle(UP, (uz * p.vx - ux * p.vz + (p.lag - 0.5) * s) * dt * 1.6)); // it turns a little on the way
    p.x += p.vx * dt; p.z += p.vz * dt;
    const turn = whirl * (1 - 0.45 * Math.min(1, r / WIDE) ** 2) * (0.85 + 0.3 * p.lag) * (1 - Math.min(1, near)) * dt; p.went = Math.abs(turn) * r; // with the bed: the middle goes round faster than the rim, and no two quite alike
    if (p.went > 1e-5) { const c = Math.cos(turn), n = Math.sin(turn), x = p.x, y = p.z - cz; p.x = x * c - y * n; p.z = cz + x * n + y * c; p.q.premultiply(q.setFromAxisAngle(UP, -turn)); }
  }
  for (let i = 0; i < big.length; i++) for (let k = i + 1; k < big.length; k++) { // chunks do not lie inside each other
    const a = big[i], b = big[k], dx = b.x - a.x, dz = b.z - a.z, m = (a.span + b.span) * 0.8, d2 = dx * dx + dz * dz; if (d2 >= m * m || d2 < 1e-9) continue; const d = Math.sqrt(d2), s = Math.min(0.5 * dt, (m - d) * 0.2) / d; a.x -= dx * s; a.z -= dz * s; b.x += dx * s; b.z += dz * s;
  }
  least.fill(9); for (const p of ps) { const went = dt * Math.hypot(p.vx, p.vz) + p.went * 0.5; if (!p.span) { /* grains come up and go under on the way */ p.want += went * 1.2 * (p.rise ??= p.lag < 0.5 ? -1 : 1); if (p.want > 1) { p.want = 2 - p.want; p.rise = -1; } else if (p.want < 0) { p.want = -p.want; p.rise = 1; } } p.rank += (p.want - p.rank) * Math.min(1, went * 2.5); const o = cell(p.x, p.z - cz); if (p.rank < least[o]) least[o] = p.rank; } // whatever lies lowest there lies on the metal
  for (const p of ps) { const rank = Math.max(0, p.rank - least[cell(p.x, p.z - cz)]), d = at(deep, p.x, p.z - cz), y = heightAt(G, p.x, p.z) + p.low + rank * d, over = (1 - Math.min(1, p.rank)) * d - 0.03; p.y += (y - p.y) * settle; p.up = over > 0 ? Math.exp(-over * 5) : 1; }
  return Math.max(fast, Math.abs(whirl) * 0.6);
}
/** Quiet: everything stays exactly where it is, and what comes next falls on top of it. */
export function freeze(G, ps) {
  cleared(G); for (const p of ps) { p.sx = p.tx = p.x; p.sy = p.ty = p.y; p.sz = p.tz = p.z; p.sq = p.q; p.blend = 1; }
  for (const p of ps) { const y = p.y + p.b.rad * 0.3; raise(G, p.x, p.z, y); if (p.span > 0.06) for (let a = 0; a < 8; a++) for (const r of [0.45, 0.85]) raise(G, p.x + Math.cos(a * 0.785) * p.span * r, p.z + Math.sin(a * 0.785) * p.span * r, y); }
}
