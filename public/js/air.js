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
/** Steam: a few strands that wind, widen and thin out as they rise. */
export const steamMap = (seed = 0) => picture(96, 192, (x, v) => {
  let a = 0; for (let k = 0; k < 3; k++) { const s = seed * 2.1 + k * 1.9, c = (k - 1) * 0.2 + (0.1 + 0.26 * v) * Math.sin(v * (5.5 + k) + s) + 0.07 * Math.sin(v * 13 + s * 3), w = 0.07 + 0.2 * v; a += (0.95 - 0.4 * v) * (0.7 + 0.3 * Math.sin(v * 9 + s * 5)) * Math.exp(-(((x - c) / w) ** 2)); }
  return [1, 1, 1, Math.min(1, a) * smooth(v * 4) * smooth((1 - v) * 2.2) * smooth((1 - Math.abs(x)) * 4)];
});
