// Food on the move: while it is stirred or tossed every piece has its own speed and weight, is pushed by the tool,
// rolls over its neighbours, climbs the wall of the wok and slides back. When it is quiet again, settle.js lays it down.
import * as THREE from 'three';
import { heightAt } from './settle.js';

const len = (x, y, z = 0) => Math.sqrt(x * x + y * y + z * z); // much cheaper than Math.hypot
const CELL = 0.2, W = 24, H = 14, half = W / 2 * CELL, GRAVITY = 26, SPEED = 9;
const start = new Int32Array(W * W * H + 1), next = new Int32Array(W * W * H + 1); let order = new Int32Array(0), where = new Int32Array(0);
const cellOf = (p) => { const i = Math.min(W - 1, Math.max(0, Math.floor((p.x + half) / CELL))), k = Math.min(W - 1, Math.max(0, Math.floor((p.z + half) / CELL))), j = Math.min(H - 1, Math.max(0, Math.floor(p.y / CELL))); return (j * W + k) * W + i; };
const dq = new THREE.Quaternion(), axis = new THREE.Vector3();

/** One short step. `ps`: pieces { x, y, z, vx, vy, vz, r, wx, wz, s }. `tool`: { x, z, vx, vz, wide } or null. */
function step(G, room, ps, tool, h) {
  const n = ps.length, damp = Math.exp(-1.6 * h); let sp = 0, nx = 0, nz = 0; if (tool) { sp = len(tool.vx, tool.vz); if (sp > 0.05) { // the blade is held at a slant, so it gathers the food towards the middle
    const d = len(tool.x, tool.z), k = (tool.free ? 0.4 : 0.75) * Math.min(1, d / 0.7) / (d || 1); nx = tool.vx / sp - tool.x * k; nz = tool.vz / sp - tool.z * k; const l = len(nx, nz) || 1; nx /= l; nz /= l; } else tool = null; }
  for (const p of ps) {
    if (p.touch && room.pull) { const X = p.x - room.x, Z = p.z - room.z, d = len(X, Z), k = room.pull * Math.max(0, d - 0.4) / (d || 1) * h; p.vx -= X * k; p.vz -= Z * k; } // the wall of the wok sends it back
    p.vx *= damp; p.vz *= damp; p.vy = p.vy * damp - GRAVITY * h; const most = p.fly > 0 ? SPEED : 3.2, v = len(p.vx, p.vz); if (v > most) { const k = most / v; p.vx *= k; p.vz *= k; } p.vy = Math.max(-SPEED, Math.min(most, p.vy)); // nothing slows a fall
    p.ox = p.x; p.oy = p.y; p.oz = p.z; p.x += p.vx * h; p.y += p.vy * h; p.z += p.vz * h; p.touch = false;
  }
  if (tool) for (const p of ps) { // the blade shoves what is before it and lifts it a little, so it folds over
    const dx = p.x - tool.x, dz = p.z - tool.z, al = dx * nx + dz * nz, ac = Math.abs(dx * nz - dz * nx), face = 0.1 + p.r * 0.6; if (ac > tool.wide + p.r * 0.5 || al > face || al < -0.3) continue;
    const low = heightAt(G, p.x, p.z), up = p.y - low; if (up > 0.62) continue; const k = 1 - Math.max(0, up - 0.35) / 0.27, d = Math.min(0.036, (face - al) * 0.5) * k; p.x += nx * d; p.z += nz * d; p.y += d * (0.35 + p.s * 0.9) * (room.flat ?? 1);
  }
  // neighbours keep each other at a distance
  if (order.length < n) { order = new Int32Array(n * 2); where = new Int32Array(n * 2); } start.fill(0);
  for (let i = 0; i < n; i++) start[(where[i] = cellOf(ps[i])) + 1]++; for (let c = 1; c < start.length; c++) start[c] += start[c - 1]; next.set(start); for (let i = 0; i < n; i++) order[next[where[i]]++] = i;
  for (let i = 0; i < n; i++) {
    const p = ps[i], c = where[i], ci = c % W, ck = Math.floor(c / W) % W, cj = Math.floor(c / (W * W));
    for (let j = Math.max(0, cj - 1); j <= Math.min(H - 1, cj + 1); j++) for (let k = Math.max(0, ck - 1); k <= Math.min(W - 1, ck + 1); k++) for (let l = (j * W + k) * W + Math.max(0, ci - 1), e = (j * W + k) * W + Math.min(W - 1, ci + 1); l <= e; l++) for (let m = start[l]; m < start[l + 1]; m++) {
      const o = order[m]; if (o <= i) continue; const q = ps[o], dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, R = p.r + q.r, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-4, f = (R - d) / d * 0.8, mp = q.r * q.r * q.r, mq = p.r * p.r * p.r, a = f * mp / (mp + mq), b = f * mq / (mp + mq);
      p.x += dx * a; p.y += dy * a; p.z += dz * a; q.x -= dx * b; q.y -= dy * b; q.z -= dz * b; if (dy > 0) p.touch = true; else q.touch = true;
      const s = 0.12; { const ux = (p.x - p.ox) - (q.x - q.ox), uz = (p.z - p.oz) - (q.z - q.oz); p.x -= ux * s * 0.5; p.z -= uz * s * 0.5; q.x += ux * s * 0.5; q.z += uz * s * 0.5; } // they drag each other along
    }
  }
  for (const p of ps) {
    const X = (p.x - room.x) / (room.wide ?? 1), Z = p.z - room.z, d = len(X, Z), lim = room.edge - Math.max(p.r, p.reach ?? 0); if (d > lim) { p.x = room.x + X / d * lim * (room.wide ?? 1); p.z = room.z + Z / d * lim; }
    const y = heightAt(G, p.x, p.z) + p.r * 0.9;
    if (p.y < y) { // on the metal: out along the slope, and friction holds what is slow
      const e = 0.05, gx = (heightAt(G, p.x + e, p.z) - heightAt(G, p.x - e, p.z)) / (2 * e), gz = (heightAt(G, p.x, p.z + e) - heightAt(G, p.x, p.z - e)) / (2 * e), l2 = 1 + gx * gx + gz * gz, pen = Math.min(0.12, y - p.y);
      p.x -= gx * pen / l2; p.z -= gz * pen / l2; p.y = Math.max(p.y + pen, heightAt(G, p.x, p.z) + p.r * 0.9); p.touch = true;
      const tx = p.x - p.ox, tz = p.z - p.oz, t = len(tx, tz), hold = 0.16 * pen + 0.0002, k = t < hold ? 1 : hold / t; p.x -= tx * k * 0.6; p.z -= tz * k * 0.6;
    }
    p.vx = (p.x - p.ox) / h; p.vy = Math.min((p.y - p.oy) / h, p.fly > 0 ? 9 : room.up ?? 2.2); p.vz = (p.z - p.oz) / h;
    if (p.touch) { const k = 0.55 / Math.max(p.r, 0.09); p.wx += (p.vz * k - p.wx) * 0.2; p.wz += (-p.vx * k - p.wz) * 0.2; }
    const w = len(p.wx, p.wz); if (w > 0.05) { const a = Math.min(w, 11) * h * p.roll; p.q.premultiply(dq.setFromAxisAngle(axis.set(p.wx / w, 0, p.wz / w), a)); }
  }
}
/** Moves everything on by `dt` seconds. */
export function flow(G, room, ps, tool, dt) { if (!(dt > 0)) return; /* two frames in the same instant: speed is distance / time */ dt = Math.min(dt, 0.1); const n = Math.max(2, Math.ceil(dt / 0.0135)), h = dt / n; /* a slow phone gets more steps, not slow motion */ for (let i = 0; i < n; i++) { if (tool) { tool.x += tool.vx * h; tool.z += tool.vz * h; } step(G, room, ps, tool, h); } }
/** The top of the heap at every place, to darken what lies below. */
const tops = new Float32Array(40 * 40), spot = (x, z) => { const i = Math.floor((x + 2.4) / 0.12), k = Math.floor((z + 2.4) / 0.12); return i < 0 || k < 0 || i > 39 || k > 39 ? 0 : k * 40 + i; };
export function lights(ps) { tops.fill(-9); for (const p of ps) { const k = spot(p.x, p.z); tops[k] = Math.max(tops[k], p.y); } for (const p of ps) { const d = tops[spot(p.x, p.z)] - p.y - 0.05; p.up = d > 0 ? Math.exp(-d * 5) : 1; } }
