// Cutting across the slices: the board was turned (or the cook walked round it), so the knife now goes the other way and slices become strips and cubes.
import * as THREE from 'three';
import { between, mesh } from './models.js';

const TURN = new THREE.Matrix4().makeRotationY(Math.PI / 2), BACK = new THREE.Matrix4().makeRotationY(-Math.PI / 2), CELL = 0.03;
/** Several pieces of the same stuff as one mesh, each moved by its [dx, dy]; the pieces themselves stay as they are. */
function fuse(gs, by) {
  const g = new THREE.BufferGeometry();
  for (const n of Object.keys(gs[0].attributes)) {
    const size = gs[0].attributes[n].itemSize, all = new Float32Array(gs.reduce((s, q) => s + q.attributes[n].count, 0) * size); let at = 0;
    gs.forEach((q, i) => { const A = q.attributes[n].array, from = at; all.set(A, at); at += A.length; if (n === 'position') for (let j = from; j < at; j += 3) { all[j] += by[i][0]; all[j + 1] += by[i][1]; } });
    g.setAttribute(n, new THREE.BufferAttribute(all, size));
  }
  return g;
}
/** The outline the blade left ([from, to, from, to, …]) sorted into separate faces: ends that meet belong together. */
function outlines(s) {
  const up = [...Array(s.length / 2).keys()], root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map();
  s.forEach((p, i) => {
    const y = Math.floor(p[1] / CELL), z = Math.floor(p[2] / CELL), me = i >> 1;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const q = seen.get((y + a) * 9973 + z + b); if (q !== undefined) up[root(me)] = root(q); }
    seen.set(y * 9973 + z, me);
  });
  const all = new Map(); for (let i = 0; i < up.length; i++) { const r = root(i); if (!all.has(r)) all.set(r, []); all.get(r).push(s[2 * i], s[2 * i + 1]); }
  return [...all.values()];
}
/** Fills one face. `side`: 1 when it looks along +x. `uv`: from a point to its place in the picture. */
function fill(s, side, uv, P, U, N) {
  const c = [0, 1, 2].map((h) => s.reduce((a, p) => a + p[h], 0) / s.length), r = Math.max(1e-3, ...s.map((p) => Math.hypot(p[1] - c[1], p[2] - c[2])));
  for (let i = 0; i < s.length; i += 2) {
    const [p, q] = ((s[i][1] - c[1]) * (s[i + 1][2] - c[2]) - (s[i][2] - c[2]) * (s[i + 1][1] - c[1])) * side > 0 ? [s[i], s[i + 1]] : [s[i + 1], s[i]];
    for (const v of [c, p, q]) { P.push(...v); U.push(...uv(v, c, r)); N.push(side, 0, 0); }
  }
}
/** Cuts every slice of `g` (from layCuts) at `cross`, fractions of its width. `wide`: from where to where that width goes; `face`: what the cut faces show;
 * `look`: 'whole' one solid piece, its layers seen from the side; 'many' several stalks, each with a face of its own; 'meat' long fibres with the fat on top; 'flat' plain stuff; a function: from a point to its place in the picture; 'open' leaves, no faces. */
export function dice(g, cross, face, [z0, z1], look) {
  const n = cross?.length ?? 0, gap = n ? Math.min(0.12, 0.4 / n) : 0, W = z1 - z0;
  g.userData.across = (f) => { let k = 0; for (const c of cross ?? []) k += c < f - 1e-6 ? 1 : c < f + 1e-6 ? 0.5 : 0; return z0 + f * W + (k - n / 2) * gap; };
  /** The strip from x0 to x1. A new cut only splits the strip it falls in: the others are kept from last time, and so is the outer face of the split one. */
  const strip = (u, x0, x1, uv) => {
    const had = u.strips.get(x0 + '_' + x1); if (had) return had;
    const from = [...u.strips.values()].find((s) => s.x0 <= x0 && s.x1 >= x1) ?? { x0: -9, x1: 9, got: u.raw, faces: [null, null] }, ends = [from.x0 === x0, from.x1 === x1], seg = [[], []], got = [], faces = ends.map((same, i) => (same ? from.faces[i] : null));
    for (const [q, m] of from.got) { const [b] = between([q], ends[0] ? -99 : x0, ends[1] ? 99 : x1, false, seg); if (b.attributes.position.count) got.push([b, m]); }
    if (look !== 'open') seg.forEach((s, side) => { if (ends[side] || s.length < 5) return; const p = [], t = [], o = []; for (const one of look === 'whole' ? [s] : outlines(s)) if (one.length > 4) fill(one, side ? 1 : -1, uv, p, t, o); faces[side] = [p, t, o]; });
    let low = 9; for (const [b] of got) { const A = b.attributes.position.array; for (let i = 1; i < A.length; i += 3) if (A[i] < low) low = A[i]; }
    return { x0, x1, got, faces, low };
  };
  for (const piece of g.children) {
    const u = piece.userData, key = n ? cross.join() + (u.side ? '' : '|') : ''; if ((u.diced ?? '') === key) continue; u.diced = key;
    if (!u.raw) {
      piece.updateMatrixWorld(true); const back = piece.matrixWorld.clone().invert(); u.raw = [];
      piece.traverse((o) => { if (o.isMesh && o.geometry.attributes.position.count) u.raw.push([(o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(TURN.clone().multiply(back).multiply(o.matrixWorld)), o.material]); });
      u.strips = new Map(); u.span = [9, -9]; for (const [q] of u.raw) { q.computeBoundingBox(); u.span = [Math.min(u.span[0], q.boundingBox.min.y), Math.max(u.span[1], q.boundingBox.max.y)]; }
    }
    piece.traverse((o) => o.isMesh && o.geometry.dispose()); piece.clear();
    const [foot, top] = u.span, H = Math.max(0.05, top - foot), sorts = new Map(), P = [], U = [], N = [], edge = [-9, ...(cross ?? []).map((f) => z0 + f * W), 9];
    const uv = typeof look === 'function' ? look : look === 'whole' ? (v) => [0.5 + (v[0] - (z0 + z1) / 2) / W * 0.97, 0.5 + ((v[1] - foot) / H - 0.5) * 0.97] : look === 'meat' ? (v) => [0.5 + v[2] * 0.2, 0.2 + ((v[1] - foot) / H) * 0.7] : look === 'many' ? (v, c, r) => [0.5 + (v[2] - c[2]) / r * 0.485, 0.5 + (v[1] - c[1]) / r * 0.485] : (v) => [v[2] * 0.5, v[1] * 0.5];
    const now = edge.slice(1).map((x1, k) => strip(u, edge[k], x1, uv)); u.strips = new Map(now.map((s) => [s.x0 + '_' + s.x1, s]));
    for (const [k, { got, faces, low }] of now.entries()) {
      if (!got.length) continue;
      // A strip from the side of something round has nothing under it any more: it comes down onto the board.
      const dx = (k - n / 2) * gap, dy = u.side ? 0 : foot - low;
      for (const [b, m] of got) { if (!sorts.has(m)) sorts.set(m, [[], []]); const s = sorts.get(m); s[0].push(b); s[1].push([dx, dy]); }
      for (const q of faces) if (q) { for (let i = 0; i < q[0].length; i += 3) P.push(q[0][i] + dx, q[0][i + 1] + dy, q[0][i + 2]); for (const v of q[1]) U.push(v); for (const v of q[2]) N.push(v); }
    }
    for (const [m, gs] of sorts) mesh(fuse(...gs).applyMatrix4(BACK), m, 0, 0, 0, piece);
    if (P.length) { const c = new THREE.BufferGeometry(); for (const [name, a, s] of [['position', P, 3], ['uv', U, 2], ['normal', N, 3]]) c.setAttribute(name, new THREE.Float32BufferAttribute(a, s)); if (typeof look === 'function') { c.setAttribute('aDeep', new THREE.Float32BufferAttribute(Float32Array.from({ length: P.length / 3 }, (_, i) => (i % 3 ? 0 : 1)), 1)); c.setAttribute('aSide', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3), 1)); } /* cooked meat: how far in each point lies */ mesh(c.applyMatrix4(BACK), face, 0, 0, 0, piece); }
  }
  return g;
}
