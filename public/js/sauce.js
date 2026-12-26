// The sauce in the frying pan: a film with its own thickness and colour in every spot. The spatula ploughs it aside,
// leaves the bare pan and small ridges behind it, and the sauce creeps back; what is poured in lies as a ribbon until it is stirred.
import * as THREE from 'three';
import { heightAt } from './settle.js';

const N = 92, FILM = 0.006, SPECKS = 340, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), soft = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const m4 = new THREE.Matrix4(), p3 = new THREE.Vector3(), s3 = new THREE.Vector3(), c3 = new THREE.Color();

export class Sauce {
  /** `G`: height map of the bare pan. `R`: how far the sauce spreads. `level`: its thickness at rest. */
  constructor(G, R, cz, material, level = 0.062) {
    this.G = { ...G, base: G.base.slice() }; this.R = R; this.cz = cz; this.level = level; this.d = 2 * R / (N - 1); this.thick = 0; this.calm = false; this.filled = false; this.stirred = 0;
    const n = N * N; this.h = new Float32Array(n); this.h2 = new Float32Array(n); this.c = new Float32Array(n * 3); this.c2 = new Float32Array(n * 3); this.y = new Float32Array(n); this.in = new Uint8Array(n); this.rim = new Float32Array(n); this.many = 0;
    const g = new THREE.BufferGeometry(), P = this.P = new Float32Array(n * 3), V = this.V = new Float32Array(n * 3), K = this.K = new Float32Array(n * 4), uv = new Float32Array(n * 2), ix = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const k = j * N + i, x = -R + i * this.d, z = -R + j * this.d, r = Math.hypot(x, z) / R, a = Math.atan2(z, x), e = 0.965 + 0.014 * Math.sin(a * 3 + 1) + 0.01 * Math.sin(a * 7 + 2) + 0.006 * Math.sin(a * 13);
      this.in[k] = r < e ? 1 : 0; this.many += this.in[k]; this.rim[k] = 1 - soft(e - 0.12, e, r); this.y[k] = r < 1.04 ? Math.max(0, heightAt(this.G, x, z + cz)) : 0; P[k * 3] = x; P[k * 3 + 2] = z + cz; uv[k * 2] = i / (N - 1); uv[k * 2 + 1] = j / (N - 1);
      if (i < N - 1 && j < N - 1 && r < 1.06) ix.push(k, k + N, k + 1, k + 1, k + N, k + N + 1);
    }
    for (let s = 0; s < 3; s++) { const o = this.y.slice(); for (let k = N; k < n - N; k++) this.y[k] = Math.max(o[k], (o[k] * 2 + o[k - 1] + o[k + 1] + o[k - N] + o[k + N]) / 6); } // no steps where it meets the wall
    for (let k = 0; k < n; k++) P[k * 3 + 1] = this.y[k];
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(V, 3)); g.setAttribute('color', new THREE.BufferAttribute(K, 4)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(ix);
    this.group = new THREE.Group(); this.mesh = new THREE.Mesh(g, material); this.mesh.frustumCulled = false; this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; this.group.add(this.mesh);
    this.specks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#1d130c', roughness: 0.7 }), SPECKS); this.specks.visible = false; this.specks.frustumCulled = false; this.specks.renderOrder = 2; this.group.add(this.specks);
    this.dots = Array.from({ length: SPECKS }, (_, i) => { const q = (n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); }, r = Math.sqrt(q(1)) * R * 0.9, a = q(2) * 6.28318; return { x: Math.cos(a) * r, z: Math.sin(a) * r, s: 0.0075 + 0.0135 * ((i * 0.618) % 1) ** 2, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 2, 0)) }; });
    this.group.visible = false;
  }
  fill(color) { const { h, c } = this; for (let k = 0; k < h.length; k++) { h[k] = this.in[k] ? this.level : 0; c[k * 3] = color.r; c[k * 3 + 1] = color.g; c[k * 3 + 2] = color.b; } this.filled = true; this.calm = false; this.draw(); }
  pepper() { this.specks.visible = true; }
  /** Something falls in at (x, z): a mound of its own colour, `v` thick in the middle. */
  drop(x, z, r, v, color) {
    c3.set(color); const { h, c, d, R } = this; z -= this.cz; this.span(x, z, r * 1.6, (k, px, pz) => { const q = Math.hypot(px - x, pz - z) / r, w = Math.exp(-q * q * 2.2), add = v * w; if (!this.in[k]) return; const m = clamp(add / (h[k] * 0.35 + add + 1e-5) * 1.25) * soft(0.02, 0.3, w); h[k] += add; c[k * 3] += (c3.r - c[k * 3]) * m; c[k * 3 + 1] += (c3.g - c[k * 3 + 1]) * m; c[k * 3 + 2] += (c3.b - c[k * 3 + 2]) * m; }); this.calm = false;
  }
  span(x, z, r, f) { const { d, R } = this, a = Math.max(1, Math.floor((x - r + R) / d)), b = Math.min(N - 2, Math.ceil((x + r + R) / d)), u = Math.max(1, Math.floor((z - r + R) / d)), v = Math.min(N - 2, Math.ceil((z + r + R) / d)); for (let j = u; j <= v; j++) for (let i = a; i <= b; i++) f(j * N + i, -R + i * d, -R + j * d); }
  /** The blade goes from (x, z) by (dx, dz): what lies there goes along with it, and is heaped up in front and beside it. */
  push(x, z, dx, dz, wide) {
    const { h, h2, c, c2, d, R } = this, far = wide * 1.9, len = Math.hypot(dx, dz); if (len < 1e-5) return; const ux = dx / len, uz = dz / len;
    this.span(x, z, far, (k, px, pz) => { // colour and thickness are carried along in front; what is behind the blade stays where it is
      const q = Math.hypot(px - x, pz - z), w = (1 - soft(wide * 0.7, far, q)) * (0.12 + 0.88 * soft(-0.1, 0.02, (px - x) * ux + (pz - z) * uz)), fx = clamp((px - dx * w + R) / d, 0, N - 1.001), fz = clamp((pz - dz * w + R) / d, 0, N - 1.001), i = fx | 0, j = fz | 0, a = fx - i, b = fz - j, o = j * N + i, p = (1 - a) * (1 - b), s = a * (1 - b), t = (1 - a) * b, e = a * b; let W = 0, r = 0, g = 0, l = 0, y = 0;
      for (const [n, m] of [[o, p], [o + 1, s], [o + N, t], [o + N + 1, e]]) if (this.in[n]) { W += m; y += h[n] * m; r += c[n * 3] * m; g += c[n * 3 + 1] * m; l += c[n * 3 + 2] * m; }
      if (W > 0) { h2[k] = y / W; c2[k * 3] = r / W; c2[k * 3 + 1] = g / W; c2[k * 3 + 2] = l / W; } else { h2[k] = h[k]; c2[k * 3] = c[k * 3]; c2[k * 3 + 1] = c[k * 3 + 1]; c2[k * 3 + 2] = c[k * 3 + 2]; } });
    const nx = x + dx, nz = z + dz, bite = 1 - Math.exp(-len * 26); let took = 0, room = 0;
    this.span(x, z, far, (k, px, pz) => {
      if (!this.in[k]) return; h[k] = h2[k]; c[k * 3] = c2[k * 3]; c[k * 3 + 1] = c2[k * 3 + 1]; c[k * 3 + 2] = c2[k * 3 + 2];
      const ax = px - nx, az = pz - nz, along = ax * ux + az * uz, side = Math.abs(ax * uz - az * ux), core = (1 - soft(wide * 0.78, wide * 0.98, side)) * (1 - soft(0.05, 0.12, Math.abs(along + 0.05))); // the flat edge of the blade
      if (core > 0 && h[k] > FILM) { const t = (h[k] - FILM) * core * bite; h[k] -= t; took += t; }
      const ridge = Math.exp(-(((along - 0.13) / 0.07) ** 2)) * (1 - soft(wide * 0.8, wide * 1.15, side)) + 0.9 * Math.exp(-(((side - wide * 1.08) / 0.06) ** 2)) * Math.exp(-((along / 0.12) ** 2)); h2[k] = ridge; room += ridge; });
    if (room > 0 && took > 0) this.span(x, z, far, (k) => { if (this.in[k]) h[k] += took * h2[k] / room; });
    for (const p of this.dots) { const w = 1 - soft(wide * 0.6, far, Math.hypot(p.x - x, p.z - z)); if (w > 0) { p.x += dx * w; p.z += dz * w; const r = Math.hypot(p.x, p.z), m = R * 0.92; if (r > m) { p.x *= m / r; p.z *= m / r; } } }
  }
  /** `tool`: { x, z, vx, vz, wide } or null. `color`: what it all becomes when it is mixed. `heat`: 0 when the fire is off. */
  tick(dt, tool, color, thick, heat = 1) {
    dt = Math.min(dt, 0.05); if (!this.filled) this.fill(color); this.thick += (thick - this.thick) * Math.min(1, dt * 1.5); const { h, h2, c, d } = this, z0 = this.cz; let go = 0;
    if (tool) { const l = Math.hypot(tool.vx, tool.vz) * dt; go = Math.min(1, l / dt / 1.2); const n = Math.min(6, Math.ceil(l / 0.035)); for (let i = 0; i < n; i++) this.push(tool.x + tool.vx * dt * i / n, tool.z - z0 + tool.vz * dt * i / n, tool.vx * dt / n, tool.vz * dt / n, 0.33); if (l > 0) this.calm = false; }
    this.stirred += (go - this.stirred) * Math.min(1, dt * 4);
    if (this.calm && c3.copy(color).equals(this.last ?? c3.clone().setRGB(-1, 0, 0))) return; (this.last ??= new THREE.Color()).copy(color);
    // it creeps back level, a thick sauce slowly; a thin film hardly runs at all, so the streak behind the blade stays a while
    const flow = this.level * 2.4, D = 0.042 - 0.018 * this.thick, steps = Math.max(1, Math.ceil(D * dt / (d * d) / 0.22)), a = D * dt / steps / (d * d);
    for (let s = 0; s < steps; s++) { for (let j = 1; j < N - 1; j++) for (let k = j * N + 1, e = j * N + N - 1; k < e; k++) { if (!this.in[k]) continue; const y = h[k]; let f = 0; for (const n of [k - 1, k + 1, k - N, k + N]) if (this.in[n]) { const m = (h[n] + y) / flow; f += (h[n] - y) * Math.min(1, 0.5 + m * m); } h2[k] = y + a * f; } for (let k = 0; k < h.length; k++) if (this.in[k]) h[k] = h2[k]; }
    const mix = 1 - Math.exp(-dt * (0.1 + 1.5 * this.stirred)), run = Math.min(0.2, dt * (0.5 + 3 * this.stirred)); let sum = 0, off = 0, odd = 0;
    for (let j = 1; j < N - 1; j++) for (let k = j * N + 1, e = j * N + N - 1; k < e; k++) if (this.in[k]) {
      sum += h[k]; off = Math.max(off, Math.abs(h[k] - this.level)); for (let q = 0; q < 3; q++) { const o = k * 3 + q, t = q ? q > 1 ? color.b : color.g : color.r, l = this.in[k - 1] && this.in[k + 1] ? (c[o - 3] + c[o + 3]) / 2 - c[o] : 0, m = this.in[k - N] && this.in[k + N] ? (c[o - 3 * N] + c[o + 3 * N]) / 2 - c[o] : 0; c[o] += (l + m) * run * 0.5 + (t - c[o]) * mix; odd = Math.max(odd, Math.abs(t - c[o])); }
    }
    const k0 = Math.min(1, dt * 1.5) * (this.level * this.many / Math.max(1e-6, sum) - 1); for (let k = 0; k < h.length; k++) h[k] *= 1 + k0; // what was poured in boils down again
    this.calm = off < 0.0015 && odd < 0.004 && !tool; this.draw();
  }
  draw() {
    const { h, c, P, V, K, y, rim, d } = this, at = (k) => y[k] + h[k] * rim[k];
    for (let j = 1; j < N - 1; j++) for (let k = j * N + 1, e = j * N + N - 1; k < e; k++) {
      const t = h[k] * rim[k], o = k * 3; P[o + 1] = y[k] + t + 0.004; const dx = (h[k + 1] * rim[k + 1] - h[k - 1] * rim[k - 1]) / (2 * d), dz = (h[k + N] * rim[k + N] - h[k - N] * rim[k - N]) / (2 * d), l = 1 / Math.hypot(dx, 1, dz); V[o] = -dx * l; V[o + 1] = l; V[o + 2] = -dz * l;
      const deep = 0.66 + 0.34 * soft(0.004, this.level * 0.95, t) + 0.16 * soft(this.level, this.level * 2.4, t), i = k * 4; K[i] = c[o] * deep; K[i + 1] = c[o + 1] * deep * (0.95 + 0.05 * deep); K[i + 2] = c[o + 2] * deep * (0.9 + 0.1 * deep); K[i + 3] = 0.98 * soft(0.0015, 0.017, h[k]) * soft(0.12, 0.6, rim[k]); // thin sauce is darker and lets the pan through
    }
    const g = this.mesh.geometry.attributes; g.position.needsUpdate = g.normal.needsUpdate = g.color.needsUpdate = true;
    if (this.specks.visible) { this.dots.forEach((p, i) => { const a = clamp(Math.round((p.x + this.R) / d), 0, N - 1), b = clamp(Math.round((p.z + this.R) / d), 0, N - 1); this.specks.setMatrixAt(i, m4.compose(p3.set(p.x, at(b * N + a) + 0.003, p.z + this.cz), p.q, s3.set(p.s, p.s * 0.7, p.s))); }); this.specks.instanceMatrix.needsUpdate = true; }
  }
  /** Where its surface is, in the pan. */
  top(x, z) { const { d, R } = this, k = clamp(Math.round((z - this.cz + R) / d), 0, N - 1) * N + clamp(Math.round((x + R) / d), 0, N - 1); return this.y[k] + this.h[k] * this.rim[k]; }
  dispose() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); this.specks.geometry.dispose(); this.specks.material.dispose(); this.specks.dispose(); }
}
