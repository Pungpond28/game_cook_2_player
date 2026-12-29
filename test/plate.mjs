// Turns a top-down picture of a finished plate into the game's plate: finds the rim, cuts the table away, makes the rim a true circle.
// node test/plate.mjs <picture> <dish> [x0,y0,x1,y1 = where something green hangs over the rim]
// An oval plate (or a rim it cannot find by itself): RIM_AT=x,y,a,b,degrees in picture pixels, a = the longer half. The picture then keeps its
// shape and its slant: the longer half reaches the game's plate edge, the shorter one stays shorter.
// Thin things that reach over the rim (feelers, a spoon) are traced by hand in test/cuts/<dish>.json, in picture pixels: rim (as RIM_AT), round (the rim
// becomes a true circle), room (how far the cut-out reaches, 1 = the rim; public/js/photo.js needs the same number), fade (from, to: strands thin out there),
// strands (a line drawn along each: w = half width at its tip and at its root) and shapes (outlines kept as they are).
// Writes public/plate/<dish>.webp (on the table, 2048) and public/dish/<dish>.webp (menu card, 384).
import { existsSync, readFileSync } from 'node:fs';
import sharp from 'sharp';
const [src, id, over] = process.argv.slice(2), N = 2048, CUT = existsSync(`test/cuts/${id}.json`) ? JSON.parse(readFileSync(`test/cuts/${id}.json`, 'utf8')) : {}, ROOM = CUT.room ?? 1.04, IN = 2.5, RIM = N / 2 / ROOM, OWN = CUT.rim ?? process.env.RIM_AT?.split(',').map(Number);
const { data: a, info: { width: W, height: H } } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const at = (x, y, c) => a[(Math.min(H - 1, Math.max(0, y)) * W + Math.min(W - 1, Math.max(0, x))) * 3 + c];
// 1. the rim: along each ray, the strongest step near the outside
let e = { x: W / 2, y: H / 2, a: W * 0.477, b: H * 0.477 }, left = 0;
for (let pass = OWN ? 4 : 0; pass < 4; pass++) {
  const pts = [], reach = pass ? 0.012 : 0.022;
  for (let d = 0; d < 360; d += 2) {
    const t = d * Math.PI / 180, v = [], n = Math.round(e.a * reach);
    for (let r = -n - 5; r <= n + 5; r++) { const k = 1 + r / e.a, x = Math.round(e.x + Math.cos(t) * e.a * k), y = Math.round(e.y + Math.sin(t) * e.b * k); v.push(x < 0 || y < 0 || x >= W || y >= H ? null : [at(x, y, 0), at(x, y, 1), at(x, y, 2)]); }
    let best = 0, bi = -1; for (let i = 5; i < v.length - 5; i++) { let s = 0; for (let c = 0; c < 3; c++) { let m = 0; for (let k = 0; k < 5; k++) { if (!v[i - 1 - k] || !v[i + k]) { m = 0; break; } m += v[i - 1 - k][c] - v[i + k][c]; } s += m / 5; } if (s > best) { best = s; bi = i; } }
    if (bi >= 0 && best > 40) { const k = 1 + (bi - n - 5.5) / e.a; pts.push([e.x + Math.cos(t) * e.a * k, e.y + Math.sin(t) * e.b * k]); }
  }
  // least squares x²A + y²B + xC + yD = 1, far points dropped
  let use = pts; for (let k = 0; k < 4; k++) {
    const M = Array.from({ length: 4 }, () => Array(5).fill(0)); for (const [x, y] of use) { const u = (x - W / 2) / W, w = (y - H / 2) / W, r = [u * u, w * w, u, w]; for (let i = 0; i < 4; i++) { for (let j = 0; j < 4; j++) M[i][j] += r[i] * r[j]; M[i][4] += r[i]; } }
    for (let i = 0; i < 4; i++) { let p = i; for (let j = i; j < 4; j++) if (Math.abs(M[j][i]) > Math.abs(M[p][i])) p = j; [M[i], M[p]] = [M[p], M[i]]; for (let j = 0; j < 4; j++) if (j !== i) { const f = M[j][i] / M[i][i]; for (let c = i; c < 5; c++) M[j][c] -= f * M[i][c]; } }
    const [A, B, C, D] = M.map((r, i) => r[4] / r[i]), u = -C / 2 / A, w = -D / 2 / B, s = 1 + A * u * u + B * w * w; e = { x: u * W + W / 2, y: w * W + H / 2, a: Math.sqrt(s / A) * W, b: Math.sqrt(s / B) * W };
    const off = ([x, y]) => Math.abs(Math.hypot((x - e.x) / e.a, (y - e.y) / e.b) - 1) * e.a, sorted = pts.map(off).sort((p, q) => p - q), lim = Math.max(2, sorted[Math.floor(sorted.length * 0.6)] * 2); use = pts.filter((p) => off(p) < lim); left = [use.length, pts.length, +sorted[Math.floor(sorted.length / 2)].toFixed(2)];
  }
}
let turn = 0, flat = 1; if (OWN) { const [x, y, a, b, deg = 0] = OWN; e = { x, y, a, b: CUT.round ? b : a }; flat = CUT.round ? 1 : b / a; turn = CUT.round ? 0 : deg * Math.PI / 180; }
const far = (u, w) => { const c = Math.cos(turn), s = Math.sin(turn), p = u * c + w * s, q = (w * c - u * s) / flat, h = Math.hypot(p, q); return h && Math.hypot(u, w) * (1 - 1 / h); }; // how far outside the rim, in half widths
console.log('rim', Object.fromEntries(Object.entries(e).map(([k, v]) => [k, +v.toFixed(1)])), 'rays used/found, middle miss px', OWN ? 'given, ' + flat.toFixed(4) + ' oval' : left.join(' '));
// 2. resample so that the rim is a circle of radius RIM
const rgb = Buffer.alloc(N * N * 3), solid = new Uint8Array(N * N), box = over?.split(',').map(Number);
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const u = (x + 0.5 - N / 2) / RIM, w = (y + 0.5 - N / 2) / RIM, sx = e.x + u * e.a - 0.5, sy = e.y + w * e.b - 0.5, x0 = Math.floor(sx), y0 = Math.floor(sy), fx = sx - x0, fy = sy - y0, i = y * N + x;
  for (let c = 0; c < 3; c++) rgb[i * 3 + c] = Math.round((at(x0, y0, c) * (1 - fx) + at(x0 + 1, y0, c) * fx) * (1 - fy) + (at(x0, y0 + 1, c) * (1 - fx) + at(x0 + 1, y0 + 1, c) * fx) * fy);
  const inside = far(u, w) * RIM < -IN, r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2];
  solid[i] = inside || (box && sx > box[0] && sy > box[1] && sx < box[2] && sy < box[3] && sx >= 1 && g > r + 12 && g > b + 12 && g > 45) ? 1 : 0;
}
if (box) { // only green that is joined to the plate, holes closed
  const seen = new Uint8Array(N * N), q = [N * (N / 2) + N / 2]; seen[q[0]] = 1; while (q.length) { const i = q.pop(); for (const j of [i - 1, i + 1, i - N, i + N]) if (j >= 0 && j < N * N && solid[j] && !seen[j]) { seen[j] = 1; q.push(j); } } solid.set(seen);
}
// 3. the colour of the edge runs on under the clear part, so no dark line shows when it is made smaller
const from = new Int32Array(N * N).fill(-1); let q = []; for (let i = 0; i < N * N; i++) if (solid[i]) { from[i] = i; q.push(i); }
while (q.length) { const n = []; for (const i of q) { const x = i % N; for (const j of [x && i - 1, x < N - 1 && i + 1, i - N, i + N]) if (j !== false && j > 0 && j < N * N && from[j] < 0) { from[j] = from[i]; n.push(j); } } q = n; }
const mask = await sharp(Buffer.from(solid.map((v) => v * 255)), { raw: { width: N, height: N, channels: 1 } }).blur(0.9).toColourspace('b-w').raw().toBuffer();
const out = Buffer.alloc(N * N * 4); for (let i = 0; i < N * N; i++) { const f = Math.max(0, from[i]); for (let c = 0; c < 3; c++) out[i * 4 + c] = rgb[f * 3 + c]; out[i * 4 + 3] = mask[i]; }
// 4. what was traced by hand goes on top: { colour, cover } per pixel, joined with the plate
if (CUT.strands || CUT.shapes) {
  const px = ([x, y]) => [(x + 0.5 - e.x) / e.a * RIM + N / 2, (y + 0.5 - e.y) / e.b * RIM + N / 2], K = RIM / e.a;
  const put = (i, c, k) => { const a0 = out[i * 4 + 3] / 255, a1 = k + a0 * (1 - k); if (k <= 0) return; for (let j = 0; j < 3; j++) out[i * 4 + j] = Math.round((c[j] * k + out[i * 4 + j] * a0 * (1 - k)) / a1); out[i * 4 + 3] = Math.round(a1 * 255); };
  const smooth = (v) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); }, [f0, f1] = CUT.fade ?? [9, 10];
  for (const s of CUT.shapes ?? []) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}"><polygon points="${s.map((p) => px(p).join()).join(' ')}" fill="#fff"/></svg>`, m = await sharp(Buffer.from(svg)).extractChannel(3).blur(0.9).raw().toBuffer();
    for (let i = 0; i < N * N; i++) if (m[i]) put(i, [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]], m[i] / 255 * (1 - out[i * 4 + 3] / 255));
  }
  for (const s of CUT.strands ?? []) {
    // every 2 pixels a place on the drawn line; each may move up to 7 pixels sideways to where the picture is reddest, without jumping
    const p = [], len = s.at.slice(1).map((b, i) => Math.hypot(b[0] - s.at[i][0], b[1] - s.at[i][1])); s.at.slice(1).forEach((b, i) => { const a0 = s.at[i], n = Math.round(len[i] / 2); for (let k = 0; k < n; k++) p.push([a0[0] + (b[0] - a0[0]) * k / n, a0[1] + (b[1] - a0[1]) * k / n, -(b[1] - a0[1]) / len[i], (b[0] - a0[0]) / len[i]]); });
    const off = []; for (let o = s.own ? 0 : -7; o <= (s.own ? 0 : 7); o += 0.5) off.push(o);
    const get = (x, y, c) => { const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0; return (at(x0, y0, c) * (1 - fx) + at(x0 + 1, y0, c) * fx) * (1 - fy) + (at(x0, y0 + 1, c) * (1 - fx) + at(x0 + 1, y0 + 1, c) * fx) * fy; }, hot = (x, y) => get(x, y, 0) - get(x, y, 1);
    let best = off.map((o) => -Math.abs(o)); const way = [];
    for (const [x, y, nx, ny] of p) { const w = [], now = off.map((o, i) => { let b = -1e9, bi = i; for (let j = Math.max(0, i - 2); j <= Math.min(off.length - 1, i + 2); j++) { const v = best[j] - Math.abs(i - j) * 6; if (v > b) { b = v; bi = j; } } w.push(bi); const X = x + nx * o, Y = y + ny * o; return b + hot(X, Y) - (hot(X + nx * 4, Y + ny * 4) + hot(X - nx * 4, Y - ny * 4)) / 2; }); way.push(w); best = now; }
    let i = best.indexOf(Math.max(...best)); const line = []; for (let k = p.length - 1; k >= 0; k--) { line[k] = off[i]; i = way[k][i]; }
    const mid = (v, k, n) => { let t = 0, c = 0; for (let j = Math.max(0, k - n); j <= Math.min(v.length - 1, k + n); j++) { t += v[j]; c++; } return t / c; };
    const pts = p.map(([x, y, nx, ny], k) => [x + nx * mid(line, k, 3), y + ny * mid(line, k, 3)]), col = [0, 1, 2].map((c) => pts.map(([x, y]) => get(x, y, c))), cover = new Map();
    pts.forEach((q, k) => { const [X, Y] = px(q), d = Math.hypot(X - N / 2, Y - N / 2) / RIM, t = k / (pts.length - 1), thin = 1 - smooth((d - f0) / (f1 - f0)), w = (s.w[0] + (s.w[1] - s.w[0]) * t) * K * (0.45 + 0.55 * thin), c = col.map((v) => mid(v, k, 6)), r = Math.ceil(w + 2);
      for (let y = Math.floor(Y - r); y <= Y + r; y++) for (let x = Math.floor(X - r); x <= X + r; x++) if (x >= 0 && y >= 0 && x < N && y < N) { const a1 = Math.min(1, Math.max(0, w + 0.5 - Math.hypot(x - X, y - Y))) * thin, j = y * N + x; if (a1 > (cover.get(j)?.[0] ?? 0)) cover.set(j, [a1, s.own ? [rgb[j * 3], rgb[j * 3 + 1], rgb[j * 3 + 2]] : c]); } });
    for (const [j, [k, c]] of cover) put(j, c, k * (1 - mask[j] / 255)); // on the plate the picture itself is kept
  }
}
const pic = () => sharp(out, { raw: { width: N, height: N, channels: 4 } });
const big = await pic().webp({ quality: 92, alphaQuality: 100, exact: true }).toFile(`public/plate/${id}.webp`);
const wide = Math.round(N * Math.min(1, 1.12 / ROOM)), edge = (N - wide) >> 1; // the card shows no more than 1.12 plates, as photoCard in photo.js
const card = await sharp(await pic().extract({ left: edge, top: edge, width: wide, height: wide }).png().toBuffer()).resize(384, 384, { kernel: 'lanczos3' }).webp({ quality: 88, alphaQuality: 95 }).toFile(`public/dish/${id}.webp`);
console.log(id, 'plate', Math.round(big.size / 1024), 'KB, card', Math.round(card.size / 1024), 'KB');
