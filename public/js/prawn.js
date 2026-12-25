// The flesh of a peeled shrimp, as numbers only (also used by the script that makes the cooked ones): six joints, thinner towards the tail,
// and a slit along the back that opens from the head end on. x runs from head to tail, y up to the back, z across.
const mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.min(1, Math.max(0, t)), smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
//            x     back  half   side  half    (measured inside the shell of the scanned prawn)
const SPINE = [[-0.4, 0.03, 0.235, -0.54, 0.19], [-0.16, 0.05, 0.262, -0.55, 0.196], [0.1, 0.055, 0.262, -0.55, 0.19], [0.36, 0.05, 0.246, -0.548, 0.178], [0.6, 0.042, 0.222, -0.54, 0.163], [0.84, 0.028, 0.192, -0.522, 0.143], [1.08, 0.014, 0.158, -0.496, 0.12], [1.26, 0, 0.124, -0.468, 0.1], [1.4, -0.012, 0.1, -0.45, 0.085]];
export const X0 = -0.4, X1 = 1.4, LONG = X1 - X0, JOINTS = [0.16, 0.33, 0.49, 0.64, 0.79, 0.93], SLIT = [0.015, 0.84];
/** The middle and the half widths at u, 0 at the head end, 1 at the tail. */
export function core(u) {
  const x = X0 + u * LONG; let i = 0; while (i < SPINE.length - 2 && x > SPINE[i + 1][0]) i++;
  const p = SPINE[Math.max(0, i - 1)], a = SPINE[i], b = SPINE[i + 1], q = SPINE[Math.min(SPINE.length - 1, i + 2)], t = (x - a[0]) / (b[0] - a[0]);
  return [1, 2, 3, 4].map((k) => { const m = (b[k] - p[k]) / (b[0] - p[0]) * (b[0] - a[0]), n = (q[k] - a[k]) / (q[0] - a[0]) * (b[0] - a[0]), t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * n; });
}
/** How near u is to a joint (0 between two, 1 in the groove); the rings lean back over the sides. */
export const joint = (u, phi) => { const w = u - 0.018 * Math.cos(phi); let g = 0; for (const j of JOINTS) g = Math.max(g, Math.exp(-(((w - j) / 0.016) ** 2))); return g; };
/** How deep the slit is at u: it begins and ends shallow. */
const cut = (u) => smooth((u - SLIT[0]) / 0.1) * smooth((SLIT[1] - u) / 0.16);
/** The surface: `nu` rings of `na` points and `nw` more for the walls of the slit. gap, deep: how far it opens and how deep it is. bend(x, y, z) shapes it further. */
export function shrimpFlesh({ nu = 84, na = 44, nw = 10, gap = 0.4, deep = 0.72, plump = 1, bend = null } = {}) {
  const row = na + 1 + nw + 1, uv = [], idx = [], rings = 4, seat = nu * row;
  const at = (i, j, open) => {
    const u = i / (nu - 1), [cy, ry, cz, rz] = core(u), end = 1 - 0.16 * (1 - clamp(u / 0.022)) ** 2, c = cut(u), g = gap * rz * c * open;
    const skin = (phi) => {
      const co = Math.cos(phi), si = Math.sin(phi), s = 1 - 0.075 * joint(u, phi) + 0.02 * Math.sin(phi * 2) * Math.sin(u * 40), near = Math.exp(-((Math.min(phi, 2 * Math.PI - phi) / 0.62) ** 2));
      return [cy + ry * plump * end * s * (co > 0 ? co : co * 0.94) - near * 0.1 * ry * c * open, cz + rz * plump * end * s * Math.sign(si) * Math.abs(si) ** 0.92 + (phi < Math.PI ? 1 : -1) * near * g];
    };
    if (j <= na) return skin(j / na * Math.PI * 2);
    const w = (j - na - 1) / nw * 2 - 1, lip = skin(w < 0 ? Math.PI * 2 - 1e-6 : 0), top = lip[0], d = deep * ry * c, fall = 1 - Math.abs(w) ** mix(1, 1.7, open); // from the far lip to the bottom to the near one
    return [top - d * mix(1, 0.62, open) * fall, mix(cz, lip[1], Math.abs(w) ** 0.8) - 0];
  };
  for (let i = 0; i < nu; i++) for (let j = 0; j < row; j++) uv.push(i / (nu - 1), j <= na ? j / na * 0.86 : 0.885 + (j - na - 1) / nw * 0.105);
  for (let i = 0; i < nu - 1; i++) for (let j = 0; j < row - 1; j++) { if (j === na) continue; const a = i * row + j, b = a + row; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  for (let r = 0; r <= rings; r++) for (let j = 0; j <= na; j++) { const k = 1 - r / rings, f = j / na * Math.PI * 2; uv.push(0.12 + 0.08 * k * Math.cos(f), 0.937 + 0.04 * k * Math.sin(f)); }
  for (let r = 0; r < rings; r++) for (let j = 0; j < na; j++) { const a = seat + r * (na + 1) + j, b = a + na + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const count = uv.length / 2;
  /** All points and normals with the slit closed (0) or open (1). */
  const pose = (open) => {
    const P = new Float32Array(count * 3), N = new Float32Array(count * 3), put = (k, x, y, z) => { const q = bend ? bend(x, y, z) : [x, y, z]; P[k * 3] = q[0]; P[k * 3 + 1] = q[1]; P[k * 3 + 2] = q[2]; };
    for (let i = 0; i < nu; i++) for (let j = 0; j < row; j++) put(i * row + j, X0 + i / (nu - 1) * LONG, ...at(i, j, open));
    const [cy, , cz] = core(0); for (let r = 0; r <= rings; r++) for (let j = 0; j <= na; j++) { const [y, z] = at(0, j, open), k = 1 - r / rings; put(seat + r * (na + 1) + j, X0 - 0.012 * (1 - k * k), mix(cy, y, k), mix(cz, z, k)); }
    for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t] * 3, idx[t + 1] * 3, idx[t + 2] * 3], e = [0, 1, 2].map((k) => P[b + k] - P[a + k]), f = [0, 1, 2].map((k) => P[c + k] - P[a + k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (const v of [a, b, c]) for (let k = 0; k < 3; k++) N[v + k] += n[k]; }
    for (let i = 0; i < nu; i++) { const a = (i * row) * 3, b = (i * row + na) * 3, o = open * cut(i / (nu - 1)); for (let k = 0; k < 3; k++) { const p = N[a + k], q = N[b + k]; N[a + k] = p + q * (1 - o); N[b + k] = q + p * (1 - o); } } // while it is closed the two lips are one skin
    for (let v = 0; v < N.length; v += 3) { const l = Math.hypot(N[v], N[v + 1], N[v + 2]) || 1; N[v] /= l; N[v + 1] /= l; N[v + 2] /= l; }
    return { P, N };
  };
  return { uv: new Float32Array(uv), idx, count, row, nu, seat, pose, skin: (u, open) => at(Math.round(u * (nu - 1)), 0, open), floor: (u, open) => at(Math.round(u * (nu - 1)), na + 1 + nw / 2, open) };
}
