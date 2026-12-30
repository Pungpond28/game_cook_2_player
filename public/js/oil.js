// Oil in a hot wok or pan: a pool that lies on the metal, is pushed and drawn out by the blade, runs back together
// and soaks into the rice, over a wide dark wet film with droplets on the wall around it.
import * as THREE from 'three';
import { heightAt } from './settle.js';

const TAU = Math.PI * 2, RINGS = 14, RAYS = 80, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const DROPS = 54, m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), n3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

/** Colour by direction and distance from the middle, so a rim painted once follows whatever shape the pool takes. */
const polar = (at) => { // at(angle, r 0..1) -> [r, g, b, a] 0..1
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), d = g.createImageData(S, S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const x = (i + 0.5) / S * 2 - 1, y = 1 - (j + 0.5) / S * 2, p = at(Math.atan2(y, x), Math.min(1, Math.hypot(x, y)), x, y); for (let k = 0; k < 4; k++) d.data[(j * S + i) * 4 + k] = 255 * clamp(p[k]); }
  g.putImageData(d, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
};
const cloud = (x, y) => 0.5 + 0.2 * Math.sin(x * 5.1 + 1.3 + 1.6 * Math.sin(y * 3.7)) + 0.18 * Math.sin(y * 6.3 + 2.1 * Math.sin(x * 4.3 + 0.6)) + 0.12 * Math.sin((x + y) * 9.7 + 2 * Math.sin(x * 7));
/** Butter foam: small bubbles packed along the edge and in loose rafts, thinning out to clear brown butter in the middle. */
const froth = () => {
  const S = 768, H = S / 2, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); let n = 7; const rnd = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9000; i++) {
    const a = rnd() * TAU, r = Math.sqrt(rnd()) * 0.985, x = Math.cos(a) * r, y = Math.sin(a) * r, thick = smooth((r - 0.66) / 0.3) * 0.95 + smooth((cloud(x * 1.7 + 3, y * 1.7) - 0.56) / 0.22) * 0.75; if (rnd() > thick) continue;
    const s = 1.1 + 5.2 * rnd() ** 4, px = H + x * H, py = H + y * H, k = 0.45 + 0.55 * Math.min(1, thick); if (Math.hypot(x, y) + s / H > 0.99) continue;
    g.fillStyle = `rgba(${190 + 30 * rnd() | 0},${138 + 26 * rnd() | 0},70,${0.34 * k})`; g.beginPath(); g.arc(px, py, s, 0, TAU); g.fill();
    g.lineWidth = 0.8; g.strokeStyle = `rgba(238,204,142,${0.5 * k})`; g.beginPath(); g.arc(px, py, s, 0, TAU); g.stroke();
    if (s > 2) { g.fillStyle = `rgba(255,240,208,${0.7 * k})`; g.beginPath(); g.arc(px - s * 0.32, py - s * 0.36, s * 0.2, 0, TAU); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.center.set(0.5, 0.5); return t;
};
let maps = null, foam = null;
const poolMap = (lit, thick = 1, soft = lit < 1 ? 0.06 : 0.02) => polar((a, r, x, y) => { const n = cloud(x, y), rim = Math.exp(-(((r - 0.955) / 0.022) ** 2)), near = smooth((r - 0.55) / 0.4), k = 0.72 + 0.5 * n; return [(0.27 + 0.12 * near) * k + rim * 0.75 * lit, (0.135 + 0.06 * near) * k + rim * 0.46 * lit, (0.025 + 0.012 * near) * k + rim * 0.1 * lit, ((0.72 + 0.12 * near) * thick + rim * lit) * smooth((1 - r) / soft)]; });
const pictures = () => maps ??= {
  pool: poolMap(1), flat: poolMap(0.22), clear: poolMap(0.1, 0.78, 0.16), // over a wok's round wall the edge catches the light; on a flat pan it hardly does, and in a photographed wok it thins out softly
  film: polar((a, r, x, y) => { const n = cloud(x * 1.4, y * 1.4), edge = Math.exp(-(((r - 0.95) / 0.03) ** 2)); return [0.15 + 0.1 * edge, 0.065 + 0.045 * edge, 0.018, (0.5 + 0.18 * n + 0.12 * edge) * smooth((1 - r) / 0.05)]; }),
};

/** A disc made of rings, whose edge has its own speed in every direction. */
class Sheet {
  constructor(R, map, look, lumps) {
    this.R = R; this.e = new Float32Array(RAYS); this.v = new Float32Array(RAYS); this.lump = Float32Array.from({ length: RAYS }, (_, i) => lumps(i / RAYS * TAU));
    const g = new THREE.BufferGeometry(), n = 1 + RINGS * RAYS, ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    for (let i = 0; i < RAYS; i++) { const j = (i + 1) % RAYS; ix.push(0, 1 + j, 1 + i); for (let r = 0; r < RINGS - 1; r++) { const a = 1 + r * RAYS + i, b = 1 + r * RAYS + j; ix.push(a, b, a + RAYS, b, b + RAYS, a + RAYS); } } g.setIndex(ix);
    this.mesh = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map, transparent: true, depthWrite: false, ...look })); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true;
  }
  /** The blade at `t` pushes the edge near it; `k` pulls it back, `d` calms it, `c` passes it on to its neighbours. */
  edge(dt, cx, cz, size, t, push, k, d, c) {
    const { e, v } = this; for (let i = 0; i < RAYS; i++) {
      const a = i / RAYS * TAU, ca = Math.cos(a), sa = Math.sin(a); let f = -k * e[i] - d * v[i] + c * (e[(i + 1) % RAYS] + e[(i + RAYS - 1) % RAYS] - 2 * e[i]);
      if (t) { const r = size * (this.lump[i] + e[i]), dx = cx + ca * r - t.x, dz = cz + sa * r - t.z, w = Math.exp(-(dx * dx + dz * dz) / 0.075); f += (t.vx * ca + t.vz * sa) * w * push; }
      v[i] += f * dt; }
    for (let i = 0; i < RAYS; i++) { e[i] = clamp(e[i] + v[i] * dt, -0.5, 0.75); }
  }
}

export class Oil {
  /** `G`: height map of the bare vessel. `floor`: how wide the pool and the wet film spread. */
  constructor(G, wide, wet, wall, flat = false, photo = false) {
    this.G = { ...G, base: G.base.slice() }; this.group = new THREE.Group(); this.now = 0; this.want = 0; this.rate = 1; this.soaked = 0; this.sinking = false;
    this.x = this.z = this.vx = this.vz = this.spin = this.turning = this.t = 0; this.trail = []; this.wet = 0;
    const { pool: lit, flat: dull, clear, film } = pictures(), pool = photo ? clear : flat ? dull : lit;
    this.film = new Sheet(wet, film, { roughness: 0.2, envMapIntensity: 0.7 }, (a) => 0.9 + 0.05 * Math.sin(a * 3 + 0.6) + 0.045 * Math.sin(a * 7 + 1) + 0.04 * Math.abs(Math.sin(a * 6.5 + 2)) + 0.02 * Math.sin(a * 19));
    this.pool = new Sheet(wide, pool, { roughness: 0.07, clearcoat: photo ? 0.5 : 1, clearcoatRoughness: 0.03, envMapIntensity: photo ? 0.75 : 1.15 }, (a) => 0.94 + 0.045 * Math.sin(a * 3 + 1) + 0.03 * Math.sin(a * 5 + 2.4) + 0.012 * Math.sin(a * 11));
    this.film.mesh.renderOrder = 1; this.pool.mesh.renderOrder = 2; this.foamy = 0;
    if (flat) { this.foam = new THREE.Mesh(this.pool.mesh.geometry, new THREE.MeshPhysicalMaterial({ map: foam ??= froth(), transparent: true, depthWrite: false, opacity: 0, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.3, envMapIntensity: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })); this.foam.position.y = 0.002; this.foam.frustumCulled = false; this.foam.receiveShadow = true; this.foam.renderOrder = 3; this.foam.visible = false; this.group.add(this.foam); }
    this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 5), new THREE.MeshStandardMaterial({ color: '#c9741c', roughness: 0.12, envMapIntensity: 1.2 }), DROPS); this.beads.frustumCulled = false;
    this.spots = Array.from({ length: DROPS }, (_, i) => { const f = (k) => { const s = Math.sin(i * k + 1.7) * 43758.5; return s - Math.floor(s); }, r = wet * 0.8 + (wall - wet * 0.8) * f(12.98) ** 0.8, a = i * 2.39996 + f(7.1) * 0.9; return [Math.cos(a) * r, Math.sin(a) * r, 0.007 + 0.013 * f(3.3) ** 3]; });
    this.group.add(this.film.mesh, this.pool.mesh, this.beads); this.draw(); this.dots(0);
  }
  /** It spreads as it is poured. */
  pour(slow = true) { this.want = 1; this.rate = 1.25; if (!slow) { this.now = this.wet = 1; this.dots(1); this.draw(); } }
  /** The rice takes it in. */
  soak(slow = true) { this.want = 0; this.sinking = true; this.rate = 0.5; if (!slow) { this.now = 0; this.soaked = 1; this.wet = 0.35; this.dots(0.5); this.draw(); } }
  /** How much the melted butter in it foams, 0..1: it comes up quickly and settles slowly. */
  froth(k, dt) { if (!this.foam) return; this.foamy += (k - this.foamy) * Math.min(1, dt * (k > this.foamy ? 1.6 : 0.5)); this.foam.material.opacity = this.foamy; this.foam.visible = this.foamy > 0.01 && this.pool.mesh.visible; if (k > 0.05) foam.rotation = 0.05 * Math.sin(this.t * 1.1) + 0.02 * Math.sin(this.t * 3.7); }
  dots(k) { this.beaded = k; this.spots.forEach(([x, z, r], i) => { const e = 0.05, y = heightAt(this.G, x, z); n3.set(heightAt(this.G, x - e, z) - heightAt(this.G, x + e, z), 2 * e, heightAt(this.G, x, z - e) - heightAt(this.G, x, z + e)).normalize(); m4.compose(p3.set(x, y + 0.004, z), q4.setFromUnitVectors(UP, n3), s3.set(r, r * 0.45, r).multiplyScalar(Math.max(1e-4, k))); this.beads.setMatrixAt(i, m4); }); this.beads.instanceMatrix.needsUpdate = true; }
  /** One frame. `tool`: { x, z, vx, vz } while the blade moves, else null. `heat` 0..1.5 makes it shimmer. */
  tick(dt, tool, heat) {
    if (!(dt > 0) || (!this.want && this.now < 1e-3 && !this.sinking)) return; dt = Math.min(dt, 0.05); this.t += dt;
    this.now += clamp(this.want - this.now, -this.rate * dt, this.rate * dt); if (this.sinking) this.soaked = Math.min(1, this.soaked + dt * 0.5);
    const wet = this.sinking ? 0.35 : this.now; this.wet += (wet - this.wet) * Math.min(1, dt * 2.5); const bead = this.sinking ? 0.5 : this.wet; if (Math.abs(bead - this.beaded) > 0.04) this.dots(this.beaded + (bead - this.beaded) * 0.3);
    for (const p of this.trail) p.age += dt; while (this.trail.length && this.trail[0].age > 0.7) this.trail.shift();
    if (tool) { const l = this.trail.at(-1); if (!l || Math.hypot(l.x - tool.x, l.z - tool.z) > 0.09) this.trail.push({ x: tool.x, z: tool.z, age: 0 }); if (this.trail.length > 12) this.trail.shift(); }
    const near = tool ? Math.exp(-(((tool.x - this.x) ** 2 + (tool.z - this.z) ** 2) / 0.36)) : 0, h = dt / 2;
    for (let i = 0; i < 2; i++) {
      this.vx += ((tool ? tool.vx * near * 9 : 0) - this.x * 15 - this.vx * 4.2) * h; this.vz += ((tool ? tool.vz * near * 9 : 0) - this.z * 15 - this.vz * 4.2) * h; this.x += this.vx * h; this.z += this.vz * h;
      const size = this.pool.R * Math.sqrt(Math.max(0, this.now)); if (size > 0.02) this.pool.edge(h, this.x, this.z, size, tool, 26, 34, 5, 260); this.film.edge(h, 0, 0, this.film.R, tool, 9, 3.2, 3.4, 40);
    }
    const d = Math.hypot(this.x, this.z), lim = 0.55; if (d > lim) { this.x *= lim / d; this.z *= lim / d; }
    if (tool) { const dx = tool.x - this.x, dz = tool.z - this.z; this.turning += (dx * tool.vz - dz * tool.vx) * near * dt * 7; } this.turning *= Math.exp(-1.7 * dt); this.spin += this.turning * dt; // what floats in it goes round with the blade
    this.heat = heat; this.draw();
  }
  draw() {
    const now = Math.max(0, this.now), t = this.t, hot = Math.min(1, this.heat ?? 0); this.pool.mesh.visible = !(this.sinking && now < 0.004);
    this.lay(this.film, 0, 0, this.film.R * (0.25 + 0.75 * Math.min(1, this.wet * 1.6)), () => 0.006, 0); this.film.mesh.material.opacity = Math.min(1, this.wet * 1.3);
    if (this.pool.mesh.visible) this.lay(this.pool, this.x, this.z, this.pool.R * Math.sqrt(now), (u, x, z) => {
      let y = 0.012 + 0.04 * now * (1 - u ** 4) + now * 0.0035 * (0.4 + hot) * (1 - u) * (Math.sin(x * 15 + t * 4.1 + Math.sin(z * 9 + t)) + Math.sin(z * 17 - t * 3.3 + Math.sin(x * 11)));
      for (const p of this.trail) { const q = ((x - p.x) ** 2 + (z - p.z) ** 2) / 0.02; if (q < 6) y += now * 0.03 * (1 - p.age / 0.7) * (Math.exp(-((Math.sqrt(q) - 1.5) ** 2) * 2.2) * 0.8 - Math.exp(-q)); } // a groove behind the blade, with a low wave on each side
      return Math.max(0.01, y);
    }, this.spin);
  }
  lay(s, cx, cz, size, thick, spin) {
    const g = s.mesh.geometry, P = g.attributes.position.array, U = g.attributes.uv.array; P[0] = cx; P[2] = cz; P[1] = heightAt(this.G, cx, cz) + thick(0, cx, cz); U[0] = U[1] = 0.5;
    for (let i = 0; i < RAYS; i++) {
      const a = i / RAYS * TAU, ca = Math.cos(a), sa = Math.sin(a), R = Math.max(1e-4, size * (s.lump[i] + s.e[i]));
      for (let r = 0; r < RINGS; r++) { const u = ((r + 1) / RINGS) ** 0.8, k = 1 + r * RAYS + i, x = cx + ca * R * u, z = cz + sa * R * u, w = a + spin * (1.2 - u * 0.5); P[k * 3] = x; P[k * 3 + 2] = z; P[k * 3 + 1] = heightAt(this.G, x, z) + thick(u, x, z); U[k * 2] = 0.5 + 0.5 * u * Math.cos(w); U[k * 2 + 1] = 0.5 + 0.5 * u * Math.sin(w); }
    }
    g.attributes.position.needsUpdate = g.attributes.uv.needsUpdate = true; g.computeVertexNormals();
  }
  dispose() { this.group.removeFromParent(); for (const o of this.group.children) { o.geometry.dispose(); o.material.dispose(); } this.beads.dispose(); }
}
