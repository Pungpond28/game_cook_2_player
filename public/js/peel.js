// Garlic and onion on the board, taken apart by hand before the knife: a bulb is broken into cloves and each clove loses its skin;
// an onion loses its two ends, then its brown paper. The papers are torn from the scan itself, so nothing jumps when they come off.
import * as THREE from 'three';
import { mesh, between, bunchOf, cutBunch } from './models.js';
import { PEEL, SLANT, bin, inBin } from './cutting.js';

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mix = (a, b, t) => a + (b - a) * t, clamp = (t) => Math.min(1, Math.max(0, t)), ease = (t) => t * t * (3 - 2 * t);
const made = {}, once = (k, f) => (made[k] ??= f()), turn = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z, 'YXZ'));
const v = V(), sheet = (m, file, use) => new THREE.TextureLoader().load(`./models/${file}.webp`, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; use(t); m.needsUpdate = true; });
const juicy = (file, colour, more) => once(file, () => { const m = new THREE.MeshPhysicalMaterial({ color: colour, side: THREE.DoubleSide, ...more }); sheet(m, file, (t) => { m.map = m.bumpMap = t; m.color.set(file === 'clove' ? '#fff0c8' : '#ffffff'); }); return m; });
const FLESH = { onion: () => juicy('onion_in', '#eff0d2', { roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.25, bumpScale: 1.2 }), garlic: () => juicy('clove', '#f6e8bf', { roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.35, bumpScale: 1 }) };
const pale = (m, k) => { const q = m.clone(); q.side = THREE.BackSide; q.color.setRGB(...k); return q; }, front = (m) => { const q = m.clone(); q.side = THREE.FrontSide; return q; };
/** Outside and inside of the paper: [front, back]. */
const paper = (id) => once('paper' + id, () => { const m = bunchOf(id)[1]; return [front(m), pale(m, id === 'onion' ? [1.75, 1.7, 1.55] : [1.1, 1.06, 1])]; });
const cloveSkin = () => once('cloveSkin', () => [[THREE.FrontSide, '#ffffff'], [THREE.BackSide, '#fff6ea']].map(([side, c]) => { const m = new THREE.MeshStandardMaterial({ color: '#dcc3a4', side, roughness: 0.62, bumpScale: 2.5 }); sheet(m, 'clove_skin', (t) => { m.map = m.bumpMap = t; m.color.set(c); }); return m; }));
export const loadPeel = (id) => { FLESH[id]?.(); if (id === 'garlic') cloveSkin(); };

/** The side of a triangle soup where f(x, y, z) > 0; triangles across the line are split, so the edge is as wavy as f. */
function side(g, f) {
  const names = Object.keys(g.attributes), A = names.map((n) => g.attributes[n]), out = names.map(() => []), P = g.attributes.position, p = P.array;
  const get = (i) => A.map((a) => Array.from({ length: a.itemSize }, (_, c) => a.getComponent(i, c)));
  for (let t = 0; t < P.count; t += 3) {
    const a = f(p[t * 3], p[t * 3 + 1], p[t * 3 + 2]), b = f(p[t * 3 + 3], p[t * 3 + 4], p[t * 3 + 5]), c = f(p[t * 3 + 6], p[t * 3 + 7], p[t * 3 + 8]), d = [a, b, c]; if (a <= 0 && b <= 0 && c <= 0) continue;
    if (a > 0 && b > 0 && c > 0) { for (let i = 0; i < A.length; i++) { const s = A[i].itemSize, q = A[i].array; for (let k = t * s; k < (t + 3) * s; k++) out[i].push(q[k]); } continue; }
    let poly = [0, 1, 2].map((j) => get(t + j)); { const next = []; for (let j = 0; j < 3; j++) { const n = (j + 1) % 3, p = poly[j], q = poly[n]; if (d[j] > 0) next.push(p); if (d[j] > 0 !== d[n] > 0) { const k = d[j] / (d[j] - d[n]); next.push(p.map((a, i) => a.map((c, h) => c + (q[i][h] - c) * k))); } } poly = next; }
    for (let j = 1; j < poly.length - 1; j++) for (const p of [poly[0], poly[j], poly[j + 1]]) p.forEach((a, i) => out[i].push(...a));
  }
  const q = new THREE.BufferGeometry(); names.forEach((n, i) => q.setAttribute(n, new THREE.Float32BufferAttribute(out[i], A[i].itemSize))); return q;
}
/** A skin round the x axis torn lengthwise into n strips. at: height of the axis. Gives each strip and the angle of its middle. */
function tear(g, n, at, a0, seed) {
  const rip = (b, k) => (x) => b + (0.16 * Math.sin(x * 4.3 + k * 2.1) + 0.09 * Math.sin(x * 11 + k * 5) + 0.05 * Math.sin(x * 27 + k)) * (n > 2 ? 1 : 0.8), lines = Array.from({ length: n }, (_, i) => rip(a0 + (i * TAU) / n, seed + i));
  return lines.map((b, i) => { const e = lines[(i + 1) % n], ang = (y, z) => Math.atan2(z, y - at); let q = side(g, (x, y, z) => Math.sin(ang(y, z) - b(x)) * (n > 2 || !i ? 1 : 1)); if (n > 2) q = side(q, (x, y, z) => Math.sin(e(x) - ang(y, z))); return [q, a0 + ((i + 0.5) * TAU) / n]; });
}
/** A strip of paper that rolls itself up as it dries: `tight` how much narrower the roll is. The object turns about the middle of the strip. */
function curl(g, mid, at, tight, seed) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, p0 = new Float32Array(n * 3), p1 = new Float32Array(n * 3), n0 = N.array.slice(), n1 = new Float32Array(n * 3), co = Math.cos(mid), si = Math.sin(mid); let cx = 0, cr = 0;
  for (let i = 0; i < n; i++) { cx += P.getX(i) / n; cr += Math.hypot(P.getY(i) - at, P.getZ(i)) / n; }
  const c = V(cx, at + cr * co, cr * si), back = (a, i, x, o, s) => { a[i * 3] = x; a[i * 3 + 1] = o * co - s * si; a[i * 3 + 2] = o * si + s * co; }; // o: outwards, s: sideways
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i) - at, z = P.getZ(i), r = Math.hypot(y, z); let f = Math.atan2(z, y) - mid; f -= TAU * Math.round(f / TAU);
    p0[i * 3] = x - c.x; p0[i * 3 + 1] = P.getY(i) - c.y; p0[i * 3 + 2] = z - c.z;
    const k = tight * (1 + 0.16 * Math.sin(x * 3 + seed)), F = f / k, R = r * k * (1 - 0.1 * Math.abs(F) / Math.PI) * (1 + 0.07 * Math.sin(F * 5 + x * 6 + seed) + 0.05 * Math.sin(F * 3 - x * 9 + seed * 2)), lift = r * (1 - k) * 0.6 + cr * (1 - k) * 0.4;
    back(p1, i, (x - c.x) * 0.94, lift + R * Math.cos(F) - cr, R * Math.sin(F));
    const no = N.getY(i) * co + N.getZ(i) * si, ns = -N.getY(i) * si + N.getZ(i) * co, d = F - f, cd = Math.cos(d), sd = Math.sin(d); back(n1, i, N.getX(i), no * cd - ns * sd, no * sd + ns * cd);
  }
  const q = new THREE.BufferGeometry(); q.userData.moves = true; q.setAttribute('position', new THREE.BufferAttribute(p0.slice(), 3)); q.setAttribute('normal', new THREE.BufferAttribute(n0.slice(), 3)); q.setAttribute('uv', g.attributes.uv);
  let last = 0; const set = (k) => { if (k === last) return; last = k; const a = q.attributes.position, b = q.attributes.normal; for (let i = 0; i < a.array.length; i++) { a.array[i] = p0[i] + (p1[i] - p0[i]) * k; b.array[i] = n0[i] + (n1[i] - n0[i]) * k; } a.needsUpdate = b.needsUpdate = true; };
  return { q, c, set, end: p1 };
}
/** One thing that is moved by hand in a step. list: [geometry about its own middle, material]; a, b: where it is before and after: [Vector3, Quaternion, scale]. It always comes to rest on the board. */
function mover(bits, step, list, a, b, { hop = 0.5, when = [0, 1], set, end, off = false, size = PEEL } = {}) {
  const o = new THREE.Group(); o.userData.off = off; if (off) b[2] = size; for (const [g, m] of list) mesh(g, m, 0, 0, 0, o); bits.add(o);
  let low = 9; const s = b[2] ?? 1; for (const P of end ? [end] : list.map(([g]) => g.attributes.position.array)) for (let i = 0; i < P.length; i += 3) low = Math.min(low, v.set(P[i], P[i + 1], P[i + 2]).applyQuaternion(b[1]).y * s);
  b[0].y += -low; if (off) { const { x, z } = b[0]; b[0].x = x * Math.cos(SLANT) - z * Math.sin(SLANT); b[0].z = x * Math.sin(SLANT) + z * Math.cos(SLANT); b[0].y -= 0.42; } bits.userData.list.push({ o, step, a, b, hop, when, set, off, k: 0 });
}
// Peel and ends do not stay on the board: they go into the bowl on the table behind it (off). Those places are the table's own: x to the right, z towards the cook, the board ending at z = -2.
const toBin = (i, x, y, z, out) => { const [a, b, c, t] = inBin(i, out); return [V(a, b, c), turn(x, y + t, z)]; };
const centred = (...gs) => { const b = new THREE.Box3(); for (const g of gs) { g.computeBoundingBox(); b.union(g.boundingBox); } const c = b.getCenter(V()); for (const g of gs) g.translate(-c.x, -c.y, -c.z); return c; };
const still = () => new THREE.Quaternion();

// ---- Onion ----
const ENDS = [-1.03, 0.5], ONION = { L: ENDS[1] - ENDS[0], x: (ENDS[0] + ENDS[1]) / 2 };
/** What comes off the onion: its two ends, each with its middle, and three strips of paper. Made once. */
const onionEnd = (scan, i) => once('onionEnd' + i, () => { const q = between([scan], ...(i ? [ENDS[1], 9] : [-9, ENDS[0]]), true); return [...q, centred(...q)]; });
const onionStrips = (scan) => once('onionStrips', () => { const at = middle(scan); return tear(between([scan], ...ENDS, false)[0], 3, at, 0.5, 1).map(([g, mid], i) => [curl(g, mid, at, [0.4, 0.5, 0.44][i], i * 2 + 1), mid]); });
/** The onion inside its paper: the scan a little smaller all round, with lines that run from root to neck. */
const onionBody = (scan) => once('onionBody', () => {
  const g = scan.clone(), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv = new THREE.BufferAttribute(new Float32Array(P.count * 2), 2), at = middle(scan);
  for (let i = 0; i < P.count; i++) { P.setXYZ(i, P.getX(i) - N.getX(i) * 0.01, P.getY(i) - N.getY(i) * 0.04, P.getZ(i) - N.getZ(i) * 0.04); U.setXY(i, Math.atan2(P.getZ(i), P.getY(i) - at) / TAU, clamp((P.getX(i) - ENDS[0]) / ONION.L)); }
  for (let i = 0; i < P.count; i += 3) for (let j = 1; j < 3; j++) U.setX(i + j, U.getX(i + j) - Math.round(U.getX(i + j) - U.getX(i))); // no triangle runs back round the whole sheet
  let low = 9; for (let i = 0; i < P.count; i++) if (P.getX(i) > ENDS[0] && P.getX(i) < ENDS[1]) low = Math.min(low, P.getY(i)); g.translate(-ONION.x, -low, 0); g.userData.low = low; return g;
});
const middle = (g) => { g.boundingBox ?? g.computeBoundingBox(); return (g.boundingBox.min.y + g.boundingBox.max.y) / 2; };
function onionBits(scan) {
  const bits = new THREE.Group(), [out, inside] = paper('onion'), rings = made.rings; bits.userData.list = [];
  const end = (i, to, when) => { const [g, cap, m] = onionEnd(scan, i), c = m.clone(); mover(bits, 'trim', [[g, out], [cap, rings]], [c, still()], to, { hop: 0.9, when, off: true }); };
  end(0, toBin(0, 0.1, 0.5, Math.PI / 2 - 0.12, 0.4), [0, 0.42]); end(1, toBin(1, 0.4, -0.7, -0.1, 0.4), [0.5, 1]);
  onionStrips(scan).forEach(([c, mid], i) => {
    const to = [[-0.35, 0.16], [2.6, -0.22], [0.6, 0.3]][i];
    mover(bits, 'peel', [[c.q, out], [c.q, inside]], [c.c, still()], toBin(2 + i, to[0] - mid, to[1], 0), { hop: 0.95, off: true, when: [[0, 0.6], [0.2, 0.8], [0.4, 1]][i], set: c.set, end: c.end });
  }); return bits;
}

// ---- Garlic ----
// One clove at a time lies on the board, large enough to work on; the others of the bulb wait beside the bowls.
const LONG = 1.2, BIG = 1.5, CLOVES = [[0, 0, 0.06, 1.05]], SPARE = [[-0.4, -2.72, 1.4], [0.03, -2.8, 1.7], [0.44, -2.7, 1.55], [0.05, -3.55, 0.3]]; // x, z, how it is turned, how thick
/** One clove lying along x on its flat side: a round back, two flatter sides that meet in a ridge, a blunt root end and a bent tip. grow: skin over it. */
function clove(i, grow = 0) {
  const [, , , k] = CLOVES[i], nu = 40, nv = 30, bend = [0.1, -0.12, 0.13, -0.08, 0.1][i], P = [], U = [], I = [], thick = (t) => (t < 0.34 ? mix(0.42, 1, Math.sin((Math.PI / 2) * (t / 0.34)) ** 0.8) : Math.max(0.05, Math.cos((Math.PI / 2) * ((t - 0.34) / 0.66) ** 1.25) ** 0.95 + 0.05));
  for (let j = 0; j <= nv; j++) for (let u = 0; u <= nu; u++) {
    const t = j / nv, a = (u / nu) * TAU, s = Math.sin(a), c = Math.cos(a), R = thick(t) * k, wr = grow ? 0.02 * Math.sin(a * 9 + t * 5 + i) * Math.sin(t * Math.PI) + 0.012 * Math.sin(a * 17 - t * 9) : 0;
    const y = (c > 0 ? 0.31 * c : 0.17 * -((-c) ** 0.7)) * (1 + 0.12 * s), z = 0.245 * Math.sign(s) * Math.abs(s) ** 0.86; P.push((t - 0.5) * LONG * (1 + grow * 0.6), (y * R + 0.22 * t ** 2.5 * 0.5) * (1 + grow) + wr * c, z * R * (1 + grow) + bend * (t - 0.35) ** 2 * 1.6 + wr * s); U.push(u / nu, 0.03 + 0.97 * t);
    if (j < nv && u < nu) { const q = j * (nu + 1) + u; I.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
  }
  for (const j of [0, nv]) { const q = P.length / 3, m = j * (nu + 1); let y = 0, z = 0; for (let u = 0; u < nu; u++) { y += P[(m + u) * 3 + 1] / nu; z += P[(m + u) * 3 + 2] / nu; } P.push(P[m * 3] + (j ? 0.03 : 0.012), y, z); U.push(0.5, j ? 1 : 0); for (let u = 0; u < nu; u++) I.push(...(j ? [m + u, m + u + 1, q] : [m + u + 1, m + u, q])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; v.set(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  g.scale(BIG, BIG, BIG); return g.toNonIndexed();
}
/** The peeled clove and its flesh, for the plate. */
export const cloveShape = () => clove(0), garlicFlesh = () => FLESH.garlic();
const spot = (i) => { const [x, z, yaw] = CLOVES[i]; return [V(x, 0.2, z), turn(0, yaw, 0)]; }; // where a clove lies: its middle and how it is turned
const cloves = () => once('cloves', () => CLOVES.map((_, i) => { const g = clove(i), [p, q] = spot(i); g.applyQuaternion(q); g.computeBoundingBox(); g.translate(p.x, -g.boundingBox.min.y, p.z); g.userData.y = -g.boundingBox.min.y; return g; }));
const heightOf = (i) => { const g = cloves()[i]; return g.userData.y; };
const NECK = 0.18, FOOT = -0.95, bulbEnd = (scan, i) => once('bulbEnd' + i, () => { const q = between([scan], ...(i ? [NECK, 9] : [-9, FOOT]), true); return [...q, centred(...q)]; });
const bulbStrips = (scan) => once('bulbStrips', () => { const at = middle(scan); return tear(between([scan], FOOT, NECK, false)[0], 3, at, 0.7, 4).map(([g, mid], i) => [curl(g, mid, at, [0.36, 0.42, 0.38][i], i * 3 + 2), mid]); });
const skinOf = (i) => once('skin' + i, () => clove(i, 0.07)), halvesOf = (i) => once('halves' + i, () => tear(skinOf(i), 2, 0, 0.3 + i, i * 3).map(([h, mid], j) => [curl(h, mid, 0, 0.62, i * 2 + j), mid]));
/** Made ready a little at a time while the whole bulb or onion still lies there, so no step has to wait for it. */
const ready = (id, scan) => once('ready' + id, () => { const five = [0], jobs = id === 'onion' ? [() => onionBody(scan), () => onionEnd(scan, 0), () => onionEnd(scan, 1), () => onionStrips(scan)] : [cloves, () => bulbEnd(scan, 0), () => bulbEnd(scan, 1), () => bulbStrips(scan), ...five.map((i) => () => skinOf(i)), ...five.map((i) => () => halvesOf(i))]; const next = () => { jobs.shift()?.(); if (jobs.length) setTimeout(next, 40); }; setTimeout(next, 300); return true; });
function garlicBits(scan, peeled) {
  const bits = new THREE.Group(), [out, inside] = paper('garlic'), dry = made.dry ??= new THREE.MeshStandardMaterial({ color: '#d8c19a', roughness: 0.9, side: THREE.DoubleSide }), skin = cloveSkin(), at = middle(scan); bits.userData.list = [];
  const end = (i, to, when) => { const [g, cap, m] = bulbEnd(scan, i), c = m.clone(); mover(bits, 'break', [[g, out], [cap, dry]], [c, still()], to, { hop: 0.95, when, off: true }); };
  if (!bin.n) { // the head is broken only once: later cloves come from the ones that wait
  end(1, toBin(0, 0.3, 0.75, 0, 0.3), [0, 0.6]); end(0, toBin(1, 0, 0.4, 0.12 - Math.PI / 2, 0.4), [0.1, 0.7]);
  bulbStrips(scan).forEach(([c, mid], i) => { const to = [[-0.4, 0.2], [2.7, -0.4], [0.5, -0.15]][i]; mover(bits, 'break', [[c.q, out], [c.q, inside]], [c.c, still()], toBin(2 + i, to[0] - mid, to[1], 0), { hop: 0.95, off: true, when: [i * 0.08, 0.62 + i * 0.08], set: c.set, end: c.end }); });
  SPARE.forEach(([x, z, yaw], i) => { const a = 1.8 + (i / 5) * TAU, r = 0.42; mover(bits, 'break', skin.map((m) => [skinOf(0), m]), [V(-0.42, at + r * Math.cos(a), r * Math.sin(a)), turn(a, 0, 0), 0.72 / BIG], [V(x, 0, z), turn(0, yaw, 0)], { hop: 0.6, off: true, size: 0.58, when: [0.15 + 0.07 * i, 0.7 + 0.07 * i] }); });
  }
  CLOVES.forEach((_, i) => {
    const [p, q] = spot(i); p.y = heightOf(i);
    if (!peeled) { const a = 0.6 + (i / 5) * TAU, r = 0.42; const from = [V(-0.42, at + r * Math.cos(a), r * Math.sin(a)), turn(a, 0, 0), 0.72 / BIG]; mover(bits, 'break', skin.map((m) => [skinOf(i), m]), from, [V(p.x, 0, p.z), q], { hop: 0.3, when: [0.12 + 0.07 * i, 0.68 + 0.08 * i] }); return; }
    halvesOf(i).forEach(([c, mid], j) => { const n = i * 2 + j, to = toBin(bin.n ? j : 5 + j, (j ? 2.4 : -0.5) - mid + n * 0.4, n * 1.3, 0); const start = c.c.clone().applyQuaternion(q).add(p); mover(bits, 'peel', skin.map((m) => [c.q, m]), [start, q.clone()], to, { hop: 0.85, off: true, when: [0.13 * i + 0.05 * j, 0.45 + 0.13 * i + 0.05 * j - 0.02], set: c.set, end: c.end }); });
  }); return bits;
}

/** Garlic or onion on the board after the steps in `prep`, cut at `cuts`; null while its scan is not here. `old`: what lay there before. */
export function peelBody(id, cuts, old, prep = [], cross, fine) {
  const bunch = bunchOf(id); if (!bunch?.[3]) return null;
  const scan = bunch[0][0], onion = id === 'onion', g = new THREE.Group(), D = g.userData, chopped = cuts.length > 0 || cross?.length > 0;
  if (chopped && !prep.length) prep = old?.userData.steps ?? (onion ? ['trim', 'peel'] : ['break', 'peel']); // cut in a round from before the peeling
  const was = old?.userData.steps, now = (s) => prep.includes(s) && was && !was.includes(s), bare = prep.includes('peel'), L = onion ? ONION.L : LONG * BIG * 1.03; D.steps = [...prep]; D.hand = !chopped && (onion ? prep.length === 1 : prep.length < 2); if (!chopped) D.prep = [...prep];
  if (!prep.length) { ready(id, scan); const whole = D.whole = cutBunch(id, [], bunch, null); g.add(whole); D.top = whole.userData.top; D.place = () => (onion ? ENDS[0] : 0); D.settle = () => {}; return g; }
  let lay = () => {}, at = [0, 0, 1]; const parts = onion ? once('onionParts', () => [onionBody(scan)]) : cloves(), flesh = D.flesh = bare || onion ? cutBunch(id, cuts, [parts, FLESH[id](), true], old?.userData.flesh, { L, ends: onion, rind: onion ? '#e6eac0' : '#f3dfae', cross, fine }) : null; if (flesh && !onion && prep.includes('crush')) { flesh.scale.set(1.12, 0.52, 1.3); } // pressed flat under the blade
  if (flesh) { g.add(flesh); flesh.position.x = onion ? ONION.x : 0; made.rings = onion ? flesh.userData.face : made.rings; }
  const same = was && was.join() === prep.join() && old.userData.bits, bits = D.bits = same || (onion ? onionBits(scan) : garlicBits(scan, bare)); g.add(bits);
  const top = onion ? ENDS[1] : 0, drop = onion && now('trim'), low = onion ? parts[0].userData.low : 0;
  // The food moves on the board and is drawn smaller when there is much of it; what lies on the table stays where it is.
  const to = V(), put = () => { for (const { o, a, b, hop, off, k } of bits.userData.list) { const s = off ? at[2] : 1; to.copy(b[0]); if (off) { to.x -= at[0]; to.z -= at[1]; to.divideScalar(s); } o.position.lerpVectors(a[0], to, k); o.position.y += hop * 4 * k * (1 - k); o.scale.setScalar(mix(a[2] ?? 1, (b[2] ?? 1) / s, k)); } };
  D.sat = (s) => { at = s; put(); };
  lay = (t) => {
    for (const m of bits.userData.list) { const { o, step, a, b, when, set } = m, k = m.k = !prep.includes(step) ? 0 : now(step) ? ease(clamp((t - when[0]) / (when[1] - when[0]))) : 1; o.quaternion.slerpQuaternions(a[1], b[1], k); set?.(Math.min(1, k * 1.25)); }
    put();
    if (flesh) flesh.position.y = low * (!bare ? 1 : now('peel') ? 1 - ease(clamp(t * 1.4 - 0.4)) : 0);
    D.dip = drop && t < 0.75 ? [top, t < 0.3 ? 0 : t < 0.48 ? ease((t - 0.3) / 0.18) : 1 - ease(clamp((t - 0.5) / 0.25))] : null; // the knife comes down a second time, at the neck
  };
  D.slow = now('trim') ? 1.1 : now('break') ? 1 : now('peel') ? 1.15 : undefined; D.top = flesh?.userData.top ?? 0.6; D.across = flesh?.userData.across; D.place = bare && flesh ? (t) => flesh.position.x + flesh.userData.place(t) : () => (onion ? ENDS[0] : 0);
  D.settle = (t) => { if (!same) lay(t); flesh?.userData.settle(t); }; lay(1); return g;
}

// ---- Mango ----
/** Four strips of the mango's skin, taken off its own outline, so nothing jumps when they come away. */
const mangoStrips = (o, at) => once('mangoStrips', () => {
  const n = 40, pts = [...Array(n + 1)].map((_, k) => new THREE.Vector2(Math.max(0.001, o.r(k / n) * 1.015), (k / n - 0.5) * o.L * 1.01)), g = new THREE.LatheGeometry(pts, 36), U = g.attributes.uv, P = g.attributes.position;
  for (let i = 0; i < U.count; i++) U.setXY(i, U.getX(i) * 2, (P.getY(i) / o.L + 0.5) * 2);
  g.rotateZ(-Math.PI / 2); g.translate(0, at, 0); return tear(g.toNonIndexed(), 4, at, 0.4, 2).map(([q, mid], i) => [curl(q, mid, at, [0.5, 0.56, 0.46, 0.52][i], i * 2 + 1), mid]);
});
function mangoBits(o, at) {
  const bits = new THREE.Group(), [out, inside] = once('mangoSkin', () => [front(o.skin), new THREE.MeshStandardMaterial({ color: '#f3cf6a', roughness: 0.6, side: THREE.BackSide })]); bits.userData.list = [];
  mangoStrips(o, at).forEach(([c, mid], i) => { const to = [[-0.35, 0.16], [2.6, -0.22], [0.6, 0.3], [1.7, 0.9]][i]; mover(bits, 'peel', [[c.q, out], [c.q, inside]], [c.c, still()], toBin(i, to[0] - mid, to[1], 0), { hop: 0.95, off: true, size: 0.5, when: [[0, 0.55], [0.15, 0.7], [0.3, 0.85], [0.45, 1]][i], set: c.set, end: c.end }); });
  return bits;
}
const NEAR = 0.62, FAR = 1.3; // how far the halves lie from where the mango was
/** A mango on the board: whole, then peeled, then halved lengthwise; one half lies aside, the other is cut at `cuts`. o: its outline (r, L), its skin, and how to make it peeled (flesh) and whole. */
export function mangoBody(cuts, old, prep = [], cross, o) {
  const g = new THREE.Group(), D = g.userData, was = old?.userData.steps, chopped = cuts.length > 0 || cross?.length > 0; prep ||= [];
  if (chopped && !prep.length) prep = was?.length ? was : ['peel'];
  D.steps = [...prep]; D.hand = false; if (!chopped) D.prep = [...prep];
  if (!prep.length) { const whole = o.whole(); g.add(whole); D.top = whole.userData.top; D.place = () => 0; D.settle = () => {}; return g; }
  const now = was && !was.includes('peel'), at0 = Math.max(...[...Array(20)].map((_, i) => o.r(i / 19))), halved = prep.includes('halve'), parts = halved && was && !was.includes('halve'), flesh = D.flesh = o.flesh(parts ? null : old?.userData.flesh, halved ? 1 : 0), rest = halved ? o.flesh(null, 2) : null; g.add(flesh);
  // The halves roll apart onto their cut sides, each about the long axis.
  const roll = (q, s, t) => { const k = parts ? ease(clamp(t)) : 1, a = k * Math.PI / 2; q.rotation.x = s * (Math.PI / 2 - a); q.position.set(0, at0 * Math.cos(a), s * (s > 0 ? NEAR : FAR) * k); }; if (rest) g.add(rest);
  const same = was && was.join() === prep.join() && old.userData.bits, bits = D.bits = same || mangoBits(o, at0); g.add(bits);
  let at = [0, 0, 1]; const to = V(), put = () => { for (const { o: q, a, b, hop, k } of bits.userData.list) { const s = at[2]; to.copy(b[0]); to.x -= at[0]; to.z -= at[1]; to.divideScalar(s); q.position.lerpVectors(a[0], to, k); q.position.y += hop * 4 * k * (1 - k); q.scale.setScalar(mix(a[2] ?? 1, (b[2] ?? 1) / s, k)); } };
  D.sat = (s) => { at = s; put(); };
  const lay = (t) => { for (const m of bits.userData.list) { const k = m.k = now ? ease(clamp((t - m.when[0]) / (m.when[1] - m.when[0]))) : 1; m.o.quaternion.slerpQuaternions(m.a[1], m.b[1], k); m.set?.(Math.min(1, k * 1.25)); } put(); };
  D.slow = now ? 1.15 : parts ? 0.7 : undefined; D.top = flesh.userData.top; D.along = !halved && !chopped; D.across = D.along ? () => 0 : halved ? (t) => NEAR + (flesh.userData.across?.(t) ?? 0) : flesh.userData.across; D.place = flesh.userData.place;
  D.settle = (t) => { if (!same) lay(t); flesh.userData.settle?.(t); if (rest) { roll(flesh, 1, t); roll(rest, -1, t); } }; lay(1); D.settle(1); return g;
}
