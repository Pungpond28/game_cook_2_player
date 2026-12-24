// Pictures of what hangs in the air: animated tongues of fire, Wok Hei embers, and fire-lit wisps of steam.
// Built procedurally (canvas math + GLSL shaders) so edges stay soft and silky on Safari as well as Chrome.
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

// ---- Animated GLSL Fire Tongues (1 draw call for all wok flames) ----
const FLAME_VERT = `
attribute vec3 aPos, aDim; attribute vec2 aParam;
uniform float time;
varying vec2 vUv; varying float vAlpha, vSeed, vHot;
void main() {
  float u = position.x, t = position.y, seed = aParam.x, hot = aParam.y;
  float p = t * 4.8 - time * (7.2 + 2.6 * hot) + seed;
  float sway = t * t * (0.24 * sin(p) + 0.12 * sin(p * 2.13 + seed * 1.7) + 0.05 * cos(p * 3.7 - seed));
  float taper = pow(max(0.001, 1.0 - t), 0.5) * (0.42 + 0.62 * sin(t * 3.14159));
  vec4 c = modelViewMatrix * vec4(aPos, 1.0);
  c.xy += vec2((u * taper + sway) * aDim.x, t * aDim.y);
  vUv = vec2(u, t); vAlpha = aDim.z; vSeed = seed; vHot = hot;
  gl_Position = projectionMatrix * c;
}`;

const FLAME_FRAG = `
uniform float time;
varying vec2 vUv; varying float vAlpha, vSeed, vHot;
void main() {
  if (vAlpha <= 0.005) discard;
  float u = vUv.x, t = vUv.y;
  float p = t * 5.6 - time * (8.4 + 3.0 * vHot) + vSeed;
  float curl = (0.14 * sin(p) + 0.08 * sin(p * 2.3 + vSeed * 1.9) + 0.045 * cos(u * 9.0 + p * 1.6)) * t;
  float halfW = max(0.07, (1.0 - pow(max(0.0001, t), 1.38) * 0.91) * (0.76 + 0.34 * sin(t * 3.14159)));
  float d = abs(u * 2.0 - curl) / halfW;
  // Forked licking tips near the top of the flame
  float fork = 0.24 * sin(u * 13.0 + p * 1.85) * smoothstep(0.32, 0.92, t);
  float body = 1.0 - smoothstep(0.08, 1.06, d - fork);
  float env = smoothstep(0.0, 0.14, t) * pow(max(0.0001, 1.0 - t), 0.68);
  float flicker = 0.84 + 0.16 * sin(time * 19.0 + vSeed * 3.1 + t * 5.0);
  float a = body * env * vAlpha * flicker;
  if (a <= 0.004) discard;
  // Blackbody ramp: blue gas foot -> blazing ivory-yellow core -> amber-gold -> vivid tangerine -> crimson tips
  float core = 1.0 - smoothstep(0.04, 0.95, d * 0.85 + t * (0.98 - vHot * 0.26));
  float mid = 1.0 - smoothstep(0.14, 1.02, d * 0.55 + t * 0.68);
  vec3 col = mix(vec3(0.82, 0.11, 0.01), vec3(1.0, 0.42, 0.05), mid);
  col = mix(col, vec3(1.0, 0.78, 0.22), core * core);
  col = mix(col, vec3(1.0, 0.98, 0.84), smoothstep(0.58, 0.98, core) * (0.65 + 0.35 * vHot));
  float gasFoot = (1.0 - smoothstep(0.0, 0.16, t)) * (1.0 - smoothstep(0.1, 0.75, d)) * (0.35 + 0.35 * vHot);
  col = mix(col, vec3(0.38, 0.72, 1.0), gasFoot);
  gl_FragColor = vec4(col * (0.95 + 0.38 * vHot), a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Animated procedural tongues of fire rendered in a single instanced draw call. */
export const makeFlames = (n) => {
  const base = new THREE.PlaneGeometry(1, 1, 10, 22); base.translate(0, 0.5, 0);
  const g = new THREE.InstancedBufferGeometry();
  g.index = base.index; g.attributes.position = base.attributes.position; g.instanceCount = n;
  const pos = new Float32Array(n * 3), dim = new Float32Array(n * 3), param = new Float32Array(n * 2);
  const aPos = new THREE.InstancedBufferAttribute(pos, 3), aDim = new THREE.InstancedBufferAttribute(dim, 3), aParam = new THREE.InstancedBufferAttribute(param, 2);
  g.setAttribute('aPos', aPos); g.setAttribute('aDim', aDim); g.setAttribute('aParam', aParam);
  const mat = new THREE.ShaderMaterial({ vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 } } });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false; m.visible = false; m.renderOrder = 4;
  m.set = (i, x, y, z, w, h, alpha, seed, hot) => {
    const k3 = i * 3, k2 = i * 2;
    pos[k3] = x; pos[k3 + 1] = y; pos[k3 + 2] = z;
    dim[k3] = w; dim[k3 + 1] = h; dim[k3 + 2] = alpha;
    param[k2] = seed; param[k2 + 1] = hot;
  };
  m.commit = () => { aPos.needsUpdate = aDim.needsUpdate = aParam.needsUpdate = true; };
  return m;
};

// ---- Rising Glowing Wok-Hei Sparks / Embers (1 draw call) ----
const EMBER_VERT = `
attribute vec4 aSpec; // (seed, angle, radiusFrac, speed)
uniform float time, level, burst, yBase, radius, dpr;
varying float vAlpha, vLife, vSeed;
void main() {
  float seed = aSpec.x, ang0 = aSpec.y, rFrac = aSpec.z, spd = aSpec.w;
  float life = fract(time * (0.45 + spd * 0.55) + seed);
  float gate = step(seed, clamp(level * 0.42 + burst * 0.95, 0.0, 1.0));
  float rise = (1.15 + 1.55 * burst + 0.65 * spd) * pow(max(0.0001, life), 0.85);
  float ang = ang0 + life * (1.4 + 0.8 * sin(seed * 19.0)) + sin(time * 2.2 + seed * 11.0) * 0.25;
  float rad = radius * (0.72 + 0.42 * rFrac) + life * (0.28 + 0.35 * sin(seed * 7.3));
  vec3 p = vec3(cos(ang) * rad, yBase + rise, sin(ang) * rad);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float fade = smoothstep(0.0, 0.12, life) * pow(max(0.0001, 1.0 - life), 1.35);
  float twinkle = 0.62 + 0.38 * sin(time * 24.0 + seed * 43.0);
  vAlpha = gate * fade * twinkle * clamp(level * 0.7 + burst * 1.15, 0.0, 1.0);
  vLife = life; vSeed = seed;
  float sz = (0.045 + 0.055 * fract(seed * 13.7)) * (1.0 - 0.45 * life) * (0.85 + 0.5 * burst);
  gl_PointSize = clamp(sz * dpr * (290.0 / max(1.0, -mv.z)), 1.5, 16.0) * step(0.01, vAlpha);
  gl_Position = projectionMatrix * mv;
}`;

const EMBER_FRAG = `
varying float vAlpha, vLife, vSeed;
void main() {
  if (vAlpha <= 0.01) discard;
  vec2 q = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(q, q);
  if (r2 > 1.0) discard;
  float core = exp(-r2 * 7.5), halo = exp(-r2 * 2.3) * 0.5;
  vec3 warm = mix(vec3(1.0, 0.46, 0.08), vec3(1.0, 0.22, 0.03), vLife);
  vec3 col = mix(warm, vec3(1.0, 0.97, 0.78), core);
  gl_FragColor = vec4(col * 1.35, (core + halo) * vAlpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Glowing golden-orange sparks that drift up on high heat and swirl during Wok Hei tosses. */
export const makeEmbers = (n = 28) => {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array(n * 3), spec = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const seed = (i + 0.5) / n;
    spec[i * 4] = seed;
    spec[i * 4 + 1] = i * 2.39996 + 0.4; // golden-angle distribution around the wok
    spec[i * 4 + 2] = (i * 0.6180339) % 1;
    spec[i * 4 + 3] = 0.25 + ((i * 0.381966) % 0.75);
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSpec', new THREE.BufferAttribute(spec, 4));
  const mat = new THREE.ShaderMaterial({
    vertexShader: EMBER_VERT, fragmentShader: EMBER_FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, level: { value: 0 }, burst: { value: 0 }, yBase: { value: 1.1 }, radius: { value: 1.6 }, dpr: { value: 1 } },
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 5;
  return pts;
};

/** Steam: a thin veil that rises, folds and curls. Where the veil is folded or seen edge-on more of it lies behind one point, so it is brighter there:
 *  that gives the bright silky lines with clear air between them. Near the wok it catches a warm firelight under-glow. */
const veil = () => { const g = new THREE.PlaneGeometry(1, 1, 36, 120); g.translate(0, 0.5, 0); return g; };
const VERT = `
uniform float time, seed, tall, wide, rush; varying float vU, vT, vP, vD;
vec2 at(float u, float t) {
  float p = t * 2.35 - time, g = smoothstep(0.0, 0.42, t) * (0.45 + 0.55 * t) * (1.0 + 0.28 * rush);
  float spread = mix(1.0, 0.38 + 0.14 * rush, smoothstep(0.0, 0.85, t));
  float x = u * spread + g * (0.25 * sin(p * 1.7 + seed) + 0.15 * sin(p * 3.3 + seed * 1.7 + u * 3.4) + 0.05 * sin(p * 6.1 + seed * 2.9 + u * 7.0)) + 0.12 * t * sin(time * 0.37 + seed);
  float y = t + g * (0.07 * sin(p * 2.9 + seed * 1.3 + u * 4.2) + 0.025 * sin(p * 5.9 + seed * 0.7 + u * 8.0));
  return vec2(x * wide, y * tall);
}
void main() {
  float u = position.x, t = position.y; vec2 q = at(u, t), a = (at(u + 0.004, t) - q) / 0.004, b = (at(u, t + 0.004) - q) / 0.004;
  vD = (a.x * b.y - a.y * b.x) / (wide * tall); vU = u; vT = t; vP = t * 2.35 - time;
  vec4 c = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); c.xy += q; gl_Position = projectionMatrix * c;
}`;
const FRAG = `
uniform float seed, dense, glow; uniform vec3 tint; varying float vU, vT, vP, vD;
float strand(float at, float w) { float d = (vU - at) / w; return exp(-d * d); }
void main() {
  float side = 1.0 - smoothstep(0.24, 0.5, abs(vU)), up = smoothstep(0.0, 0.18, vT) * pow(max(0.0001, 1.0 - vT), 1.18);
  float w = 0.048 + 0.072 * vT; // silky strands inside the veil, each wandering and fading smoothly
  float s = strand(-0.28 + 0.09 * sin(vP * 1.3 + seed), w) * (0.55 + 0.45 * sin(vP * 1.9 + seed * 3.0))
          + strand(-0.04 + 0.12 * sin(vP * 1.1 + seed * 2.0), w * 1.45) * (0.62 + 0.38 * sin(vP * 1.5 + seed * 5.0))
          + strand(0.18 + 0.10 * sin(vP * 1.45 + seed * 6.0), w * 1.15) * (0.52 + 0.48 * sin(vP * 2.05 + seed * 4.0))
          + strand(0.30 + 0.08 * sin(vP * 1.7 + seed * 4.0), w) * (0.5 + 0.5 * sin(vP * 2.25 + seed * 7.0));
  float fold = 0.62 / (abs(vD) + 0.3);
  float a = dense * side * up * (0.22 + 1.08 * s) * fold;
  // Warm firelight bouncing up onto the lower steam belly during high-heat wok cooking & tosses
  float lit = (1.0 - smoothstep(0.0, 0.62, vT)) * clamp(glow, 0.0, 1.0);
  vec3 col = mix(tint, vec3(1.0, 0.68, 0.34), lit * 0.68);
  gl_FragColor = vec4(col, 0.86 * (1.0 - exp(-a)));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
export const makeSteam = (n) => {
  const g = veil();
  return [...Array(n)].map((_, i) => {
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { time: { value: 0 }, seed: { value: 1.3 + i * 2.17 }, tall: { value: 1 }, wide: { value: 1 }, dense: { value: 0 }, glow: { value: 0 }, rush: { value: 0 }, tint: { value: new THREE.Color('#fff') } },
    }));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 5;
    return m;
  });
};
