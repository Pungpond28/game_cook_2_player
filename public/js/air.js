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
/** Steam: a thin veil that rises, folds and curls. Where the veil is folded or seen edge-on more of it lies behind one point, so it is brighter there:
 *  that gives the bright silky lines with clear air between them. It moves all the time; nothing is a picture that slides up. */
const veil = () => { const g = new THREE.PlaneGeometry(1, 1, 36, 120); g.translate(0, 0.5, 0); return g; };
const VERT = `
uniform float time, seed, tall, wide, near; varying float vU, vT, vP, vD;
vec2 at(float u, float t) {
  float p = t * 2.3 - time, g = smoothstep(0.0, 0.42, t) * (0.45 + 0.55 * t);
  float x = u * mix(1.0, 0.36, smoothstep(0.0, 0.85, t)) + g * (0.25 * sin(p * 1.7 + seed) + 0.15 * sin(p * 3.3 + seed * 1.7 + u * 3.4) + 0.05 * sin(p * 6.1 + seed * 2.9 + u * 7.0)) + 0.12 * t * sin(time * 0.37 + seed);
  float y = t + g * (0.07 * sin(p * 2.9 + seed * 1.3 + u * 4.2) + 0.025 * sin(p * 5.9 + seed * 0.7 + u * 8.0));
  return vec2(x * wide, y * tall);
}
void main() {
  float u = position.x, t = position.y; vec2 q = at(u, t), a = (at(u + 0.004, t) - q) / 0.004, b = (at(u, t + 0.004) - q) / 0.004;
  vD = (a.x * b.y - a.y * b.x) / (wide * tall); vU = u; vT = t; vP = t * 2.3 - time;
  vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += q; gl_Position = projectionMatrix * c;
  c.z += near; vec4 n = projectionMatrix * c; gl_Position.z = n.z / n.w * gl_Position.w; // a thick steak must not cut the wisp off in a straight line
}`;
const FRAG = `
uniform float seed, dense; uniform vec3 tint; varying float vU, vT, vP, vD;
float strand(float at, float w) { float d = (vU - at) / w; return exp(-d * d); }
void main() {
  float side = 1.0 - smoothstep(0.26, 0.5, abs(vU)), up = smoothstep(0.0, 0.2, vT) * pow(max(0.0, 1.0 - vT), 1.1);
  float w = 0.05 + 0.07 * vT; // a few strands inside the veil, each wandering and coming and going by itself
  float s = strand(-0.27 + 0.09 * sin(vP * 1.3 + seed), w) * (0.55 + 0.45 * sin(vP * 1.9 + seed * 3.0))
          + strand(0.02 + 0.13 * sin(vP * 1.1 + seed * 2.0), w * 1.5) * (0.6 + 0.4 * sin(vP * 1.5 + seed * 5.0))
          + strand(0.27 + 0.08 * sin(vP * 1.6 + seed * 4.0), w) * (0.55 + 0.45 * sin(vP * 2.2 + seed * 7.0));
  float e = vD * vD, fold = 0.72 * e / (e + 0.16); // nothing right on a fold: the veil ends there, and that would show as a hard white line
  float a = dense * side * up * (0.24 + 1.15 * s) * fold;
  gl_FragColor = vec4(tint, 0.85 * (1.0 - exp(-a)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const makeSteam = (n) => { const g = veil(); return [...Array(n)].map((_, i) => { const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { time: { value: 0 }, seed: { value: 1.3 + i * 2.17 }, tall: { value: 1 }, wide: { value: 1 }, near: { value: 0 }, dense: { value: 0 }, tint: { value: new THREE.Color('#fff') } } })); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; return m; }); };
