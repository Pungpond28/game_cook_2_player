// Pictures of what hangs in the air: tongues of fire and wisps of steam. Worked out point by point,
// because blurring on a canvas does nothing in Safari and the edges came out hard there.
import * as THREE from 'three';
const picture = (w, h, at) => { // at(x -1..1, v 0 at the foot .. 1 at the tip) -> [r, g, b, a], each 0..1
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const p = at((i + 0.5) / w * 2 - 1, 1 - (j + 0.5) / h); for (let k = 0; k < 4; k++) d.data[(j * w + i) * 4 + k] = 255 * Math.min(1, Math.max(0, p[k])); }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
/** A tongue of fire: yellow at the heart, orange, then a red tip that fades away. */
export const flameMap = () => picture(64, 128, (x, v) => {
  const wide = 0.86 * v ** 0.4 * (1 - v) ** 0.8 * 1.35, d = Math.abs(x - 0.16 * Math.sin(v * 4.6) * v) / Math.max(0.02, wide), body = smooth((1 - d) * 1.25), hot = smooth(1.15 - d * 0.8 - v * 1.05);
  return [1, 0.3 + 0.55 * hot, 0.06 + 0.4 * hot * hot, body * smooth(v * 5) * (1 - v) ** 0.5];
});
/** Steam: one hair-thin strand that winds and loops as it rises, with a fainter one beside it. */
export const steamMap = (seed = 0) => {
  const W = 192, H = 384, f = new Float32Array(W * H);
  for (const [k, strong] of [[0, 1], [1, 0.45]]) { const s = seed * 2.3 + k * 1.7, n = 900; for (let i = 0; i <= n; i++) { // drawn as a line, because a loop has two places at the same height
    const t = i / n, grow = 0.12 + 0.88 * t, x = (k ? 0.16 : -0.04) + 0.34 * grow * Math.sin(t * (6.2 + seed * 0.8) + s) + 0.15 * grow * Math.sin(t * 15 + s * 2.1), v = 0.04 + 0.9 * (t + 0.045 * grow * Math.sin(t * 15 + s * 2.1 + 1.5));
    const px = (x + 1) / 2 * W, py = (1 - v) * H, r = 1.3 + 3.2 * t * (0.6 + 0.4 * Math.sin(t * 9 + s)), a = strong * (0.95 - 0.55 * t) * smooth(t * 5) * smooth((1 - t) * 2.6) * (0.72 + 0.28 * Math.sin(t * 11 + s * 3)), q = Math.ceil(r * 2.4);
    for (let j = Math.max(0, Math.floor(py - q)); j <= Math.min(H - 1, py + q); j++) for (let l = Math.max(0, Math.floor(px - q)); l <= Math.min(W - 1, px + q); l++) { const o = j * W + l; f[o] = Math.max(f[o], a * Math.exp(-((l - px) ** 2 + (j - py) ** 2) / (r * r))); }
  } }
  return picture(W, H, (x, v) => [1, 1, 1, f[Math.min(H - 1, Math.floor((1 - v) * H)) * W + Math.min(W - 1, Math.floor((x + 1) / 2 * W))]]);
};
