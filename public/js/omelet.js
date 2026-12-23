// A Thai omelette: beaten egg poured into hot oil. It puffs into blisters, browns on the high places and goes lacy at the rim.
import * as THREE from 'three';

const TAU = Math.PI * 2, RINGS = 60, SPOKES = 176;
const seeded = (s) => () => { s = (s * 16807) % 2147483647; return (s & 0xfffffff) / 0xfffffff; };
const mix = (a, b, t) => a + (b - a) * t, soft = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const PALE = [0.96, 0.66, 0.16], GOLD = [0.8, 0.34, 0.03], BROWN = [0.4, 0.13, 0.018], CREAM = [1, 0.84, 0.42];
const kept = {};

/** Radius 1, a few hundredths thick. `floor(r)` is the height of the metal below it, so it hugs the wok. */
export function omeletGeo(name, floor = () => 0) {
  if (kept[name]) return kept[name];
  const r = seeded(4711), blisters = Array.from({ length: 135 }, (_, i) => { const d = Math.sqrt(r()) * 0.97, a = r() * TAU, s = i < 26 ? 0.08 + r() * 0.07 : 0.022 + r() * 0.045; return [Math.cos(a) * d, Math.sin(a) * d, s, s * (0.42 + r() * 0.36), r()]; });
  const pos = [], cooked = [], raw = [], index = [];
  const edge = (a) => 1 + 0.05 * Math.sin(a * 2 + 0.6) + 0.035 * Math.sin(a * 5 + 1.9) + 0.022 * Math.sin(a * 11 + 0.4) + 0.016 * Math.sin(a * 23 + 2) + 0.012 * Math.sin(a * 41);
  for (let i = 0; i <= RINGS; i++) for (let j = 0; j < SPOKES; j++) {
    const u = i / RINGS, d = Math.pow(u, 0.86), a = (j / SPOKES) * TAU, x = Math.cos(a) * d, z = Math.sin(a) * d, k = edge(a), k1 = mix(1, k, d ** 3);
    let y = 0.05 + 0.014 * Math.sin(x * 5 + z * 3) * Math.cos(z * 6 - x * 2) + 0.007 * Math.sin(x * 19 + z * 8) * Math.sin(z * 17), top = 0, ring = 0, tone = 0;
    for (const [bx, bz, s, h, t] of blisters) { const q = ((x - bx) ** 2 + (z - bz) ** 2) / (s * s); if (q > 2.2) continue; const g = Math.exp(-q * 1.7); y += h * g; if (g > top) { top = g; tone = t; } if (q > 0.8) ring = Math.max(ring, 1 - Math.abs(q - 1.3) / 0.9); }
    const rim = soft(0.8, 1, d), frill = rim * (0.022 * Math.sin(a * 17 + 1) + 0.016 * Math.sin(a * 37) + 0.012 * Math.sin(a * 61 + 2)); y = mix(y, 0.03, soft(0.9, 1, d) * 0.7) + Math.max(-0.018, frill);
    if (i === RINGS) y = 0;
    const patch = 0.5 + 0.5 * Math.sin(x * 4.1 + 1.3) * Math.cos(z * 3.7 - x * 1.9), brown = Math.min(1, soft(0.35, 1, top) * (0.35 + tone * 0.6) + rim * (0.42 + 0.3 * Math.sin(a * 13) * Math.sin(a * 29 + 1)) + patch * 0.16), pale = Math.max(0, ring * 0.45 * (1 - rim) - brown * 0.3) + (1 - patch) * 0.12;
    pos.push(x * k1, y + floor(d * k1), z * k1);
    for (let c = 0; c < 3; c++) { let v = mix(mix(PALE[c], GOLD[c], 0.8 + patch * 0.35), CREAM[c], Math.min(0.3, pale * 0.55)); v = mix(v, BROWN[c], brown * 0.82); cooked.push(v); raw.push([0.98, 0.6, 0.075][c] * (0.94 + 0.06 * patch)); }
  }
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SPOKES; j++) { const a = i * SPOKES + j, b = i * SPOKES + (j + 1) % SPOKES, c = a + SPOKES, d = b + SPOKES; index.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('cooked', new THREE.Float32BufferAttribute(cooked, 3)); g.setAttribute('raw', new THREE.Float32BufferAttribute(raw, 3)); g.setIndex(index); g.computeVertexNormals();
  return (kept[name] = g);
}
/** `material.userData.done` runs from 0, liquid egg, to 1, golden. While it is liquid it lies flat and shines. */
export function omeletMat(done = 1) {
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.4, side: THREE.DoubleSide, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.7 }); m.userData.done = { value: done };
  m.onBeforeCompile = (s) => {
    s.uniforms.uDone = m.userData.done;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 cooked; attribute vec3 raw; uniform float uDone; varying vec3 vEgg; varying float vSet;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{ float d = length(position.xz), late = clamp(uDone * 1.7 - (1.0 - d) * 0.7, 0.0, 1.0); vSet = late; vEgg = mix(raw, cooked, late); }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vEgg; varying float vSet;')
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= vEgg;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.12, roughnessFactor, vSet);');
  };
  return m;
}
