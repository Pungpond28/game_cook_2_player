// How cut food lies on the board: the thickest piece stays standing, thin slices fall away from the knife with their
// cut faces up, each one resting on the one before. The food runs along x; every piece turns about the foot of its own middle.
import * as THREE from 'three';

export const PEEL = 0.6, SLANT = 0.78; // how large what is thrown away is drawn; how the cutting line lies on the board (as in kitchen.js)
const V3 = () => new THREE.Vector3(), STEPS = 24, v = new THREE.Vector3(), mix = (a, b, t) => a + (b - a) * t;
/** The bowl for peel and shells, on the table behind the board (its place is the table's own; `y`: how high it stands, see kitchen.show). n: how many were peeled into it before. */
export const BOWL = { r: 1.2, h: 0.72, z: -3.25, x: 1.8, y: 0 }, bin = { n: 0 };
/** Where the i-th thing thrown away from one of the food lies in the bowl, and how much further it is turned: each heap on top of the one before. */
export function inBin(i, out = 0.26) { const k = Math.min(bin.n, 3), a = 0.7 + i * 2.4 + k * 1.3; return [BOWL.x + Math.cos(a) * out, BOWL.y + 0.11 + 0.045 * i + 0.13 * k, BOWL.z + Math.sin(a) * out, k * 1.9]; }
/** Height of the lowest point of a piece turned by each of a few angles, so it always rests on the board. */
function measure(piece) {
  piece.updateMatrixWorld(true); const low = new Float32Array(STEPS + 1).fill(9e9), seen = []; let H = 0, foot = 9e9;
  piece.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position, by = Math.max(1, Math.floor(P.count / 1500)); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (i % by === 0) seen.push(v.x, v.y); H = Math.max(H, v.y); foot = Math.min(foot, v.y); } });
  for (let k = 0; k <= STEPS; k++) { const a = (k / STEPS - 0.5) * Math.PI, s = Math.sin(a), c = Math.cos(a); for (let i = 0; i < seen.length; i += 2) low[k] = Math.min(low[k], seen[i] * s + seen[i + 1] * c); }
  low[STEPS / 2] = foot; return { H, low };
}
function setPose(piece, x, a) { const k = (a / Math.PI + 0.5) * STEPS, i = Math.min(STEPS - 1, Math.max(0, Math.floor(k))), low = piece.userData.low; piece.position.set(x, -mix(low[i], low[i + 1], k - i), 0); piece.rotation.z = a; }

/** Food that is taken apart step by step (a shrimp). `parts`: name, its object, the step that takes it off, where it lies then ([x, 0, z, turn x, y, z]), how high it hops, and from when to when in the step it moves.
 * One with `off` goes on the table behind the board instead: its place is then the table's own, as in peel.js, however the food itself is moved (sat).
 * Only `prep`, the steps done, says how it looks; from `old`, the food before the last step, the newly taken parts move to their place. */
export function layParts(g, parts, prep, old, knifeAt, top) {
  const was = old?.userData.prep, ease = (t) => t * t * (3 - 2 * t);
  let at = [0, 0, 1], last = 1; const rest = V3();
  for (const [o, step, to, , , off] of parts) { // however it is turned, it comes to rest on the board
    if (off) { o.userData.off = prep.includes(step); o.rotation.order = 'YXZ'; o.scale.setScalar(PEEL); }
    o.position.set(to[0], 0, to[2]); o.rotation.set(to[3], to[4], to[5]); g.updateMatrixWorld(true); let low = 9;
    o.traverse((c) => { if (!c.isMesh) return; const P = c.geometry.attributes.position; for (let i = 0; i < P.count; i++) low = Math.min(low, v.fromBufferAttribute(P, i).applyMatrix4(c.matrixWorld).y); });
    const f = o.parent.getWorldScale(v).y; if (off) { o.scale.setScalar(1); o.parent.getWorldPosition(v); Object.assign(off, { f, low: low - v.y, c: v.clone() }); } else to[1] = -low / f;
  }
  const lie = (to, off) => { if (!off) return rest.set(to[0], to[1], to[2]); const [x, z, s] = at; return rest.set((to[0] * Math.cos(SLANT) - to[2] * Math.sin(SLANT) - x) / s, (to[1] - 0.42 - off.low) / s, (to[0] * Math.sin(SLANT) + to[2] * Math.cos(SLANT) - z) / s).sub(off.c).divideScalar(off.f); };
  Object.assign(g.userData, { prep: [...prep], slow: 0.5, top, place: () => knifeAt, lie, sat: (s) => { if (s.every((q, i) => q === at[i])) return; at = [...s]; g.userData.settle(last); }, settle: (t) => { last = t; for (const [o, step, to, hop = 0.5, [a, b] = [0, 1], off] of parts) {
    const k = !prep.includes(step) ? 0 : was && !was.includes(step) ? ease(Math.min(1, Math.max(0, (t - a) / (b - a)))) : 1; o.position.copy(lie(to, off)).multiplyScalar(k); o.position.y += hop * 4 * k * (1 - k); if (off) o.scale.setScalar(mix(1, PEEL / at[2], k)); o.rotation.set(to[3] * k, to[4] * k, to[5] * k); } } });
  g.userData.settle(1); return g;
}

/** How the pieces lie this very moment, even half fallen. Taken before some of them are used again. */
export const snap = (old) => old?.children.filter((p) => p.userData.w).map((p) => ({ ...p.userData, x: p.position.x, a: p.rotation.z }));
/** `lean` false: the pieces never fall over (bunches, leaves). `old`: snap() of the food before this cut, whose slices keep the side they fell to. */
export function layCuts(g, L, edges, lean, old, loose = 0.55) {
  const pieces = [...g.children], list = pieces.map((piece, i) => { const w = (edges[i + 1] - edges[i]) * L, u = Object.assign(piece.userData, piece.userData.low ? null : measure(piece), { w, e0: edges[i], e1: edges[i + 1], own: true }); u.thin = lean && edges.length > 2 && w < 0.55 * u.H; return u; }), n = list.length;
  let m = n - 1; for (let i = n - 2; i >= 0; i--) if (list[i].w > list[m].w * 1.02) m = i;
  const was = new Map((old ?? []).map((p) => [p.e0 + '-' + p.e1, p.side])); let right = false;
  list.forEach((u, i) => { if (!u.thin) { u.side = 0; right = false; return; } u.side = was.get(u.e0 + '-' + u.e1) || (i <= m ? -1 : 1); if (u.side > 0) right = true; else if (right) u.side = 1; });
  const gap = lean ? Math.min(0.26, 1.2 / n) : Math.min(0.2, loose / n); let total = 0;
  for (const [loose, least] of [[1.7, 0.2], [1.5, 0.2], [1.32, 0.16], [1.18, 0.12], [1.07, 0.09], [1, 0.06], [1, 0.03]]) { // least: how far apart even the thinnest slices lie
    let x = 0, i = 0; total = 0;
    while (i < n) {
      if (!list[i].side) { const u = list[i++]; if (x) x += list[i - 2].side ? 0.07 : gap; u.x = x + u.w / 2; u.a = 0; x += u.w; continue; }
      const side = list[i].side, run = []; while (i < n && list[i].side === side) run.push(list[i++]); if (side > 0) run.reverse(); // from the one lying flat inwards
      let base = 0, flat = 0, far = 0;
      run.forEach((u, k) => { if (k) { const b = run[k - 1], p = Math.max(b.w * loose, least); base += p; flat = Math.max(flat, Math.atan2(b.w * Math.cos(flat), p - b.w * Math.sin(flat))); } u.a = Math.PI / 2 - flat; u.base = base; far = Math.min(far, base - u.H * Math.cos(flat)); });
      const near = base + run.at(-1).w * Math.sin(flat), wide = near - far; if (x) x += 0.07;
      for (const u of run) { const d = u.base - far, q = d + (u.w / 2) * Math.cos(u.a); u.x = x + (side < 0 ? q : wide - q); u.foot = x + (side < 0 ? d : wide - d); u.a *= -side; }
      x += wide;
    }
    total = x; if (total < 4) break; // as far as the board goes
  }
  for (const u of list) { u.x -= total / 2; if (u.side) u.foot -= total / 2; }
  g.userData.top = Math.max(...list.map((u) => (u.side ? u.w + u.H * Math.abs(Math.cos(u.a)) : u.H)));
  /** Where the knife stands over the food when it is `t` of the way along it. */
  g.userData.place = (t) => { const u = list.find((q) => t <= q.e1) ?? list[n - 1], k = (t - u.e0) / (u.e1 - u.e0); return u.side ? u.foot + (u.side < 0 ? k : k - 1) * u.w * Math.abs(Math.cos(u.a)) : u.x + (k - 0.5) * u.w; };
  // Every new slice starts where it was in the piece it was cut from.
  for (const u of list) { const p = old?.find((q) => q.e0 <= u.e0 + 1e-6 && q.e1 >= u.e1 - 1e-6), d = p ? ((u.e0 + u.e1 - p.e0 - p.e1) / 2) * L : 0; u.from = p ? { x: p.x + d * Math.cos(p.a), a: p.a } : { x: u.x, a: u.a }; }
  g.userData.settle = (t) => { const out = 1 - (1 - t) ** 3, fall = Math.min(1, t * 1.15) ** 1.7; list.forEach((u, i) => { const p = pieces[i]; setPose(p, mix(u.from.x, u.x, out), mix(u.from.a, u.a, fall)); }); };
  g.userData.settle(1); return g;
}
