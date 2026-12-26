// Bottles, jars and shakers: clear glass, what is inside as it really looks, and plain made-up labels.
// Nothing is written on them: the name is on the button under the picture.
import * as THREE from 'three';
import { SAUCES } from './dishes.js';
import { mat } from './textures.js';
import { tagged } from './tone.js';
import { partsOf, loadShapes } from './assets.js';

const TAU = Math.PI * 2, G = {}, geo = (key, make) => (G[key] ??= make());
const BOTTLES = { ...SAUCES, oil: ['น้ำมันพืช', 'bottle', '#e2ab3c', '#c98a1e'] };
const steel = () => mat('#c9ced4', { metalness: 0.85, roughness: 0.3, side: THREE.DoubleSide });
const gold = () => mat('#c0913a', { metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide });
const put = (g, m, parent) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };

// ---- Shapes ----
// Turned on a lathe: [radius, height, how round the corner is]. `at` is the label: from, to, how far round. `full` is how high it is filled.
const TURNED = {
  tall: { body: [[0, 0], [0.225, 0, 0.05], [0.225, 0.86, 0.12], [0.085, 1.16, 0.1], [0.08, 1.52], [0.1, 1.53, 0.01], [0.1, 1.58, 0.01], [0.07, 1.58]], full: 1.3, neck: [1.24, 1.42], at: [0.2, 0.74, 2.5], cap: ['screw', 0.105, 1.46, 0.16], spout: 1.6 },
  stout: { body: [[0, 0], [0.265, 0, 0.06], [0.265, 0.7, 0.2], [0.12, 1.08, 0.14], [0.11, 1.32], [0.13, 1.33, 0.01], [0.13, 1.38, 0.01], [0.1, 1.38]], full: 1.12, at: [0.17, 0.6, 2.4], cap: ['screw', 0.14, 1.26, 0.17], spout: 1.4 },
  sauce: { body: [[0, 0], [0.235, 0, 0.05], [0.235, 0.68, 0.16], [0.1, 1.2, 0.2], [0.09, 1.5], [0.11, 1.51, 0.01], [0.11, 1.56, 0.01], [0.08, 1.56]], full: 1.3, neck: [1.24, 1.4], at: [0.16, 0.6, 2.5], cap: ['screw', 0.115, 1.44, 0.17], spout: 1.58 },
  jug: { body: [[0, 0], [0.27, 0, 0.06], [0.27, 0.3, 0.03], [0.255, 0.33, 0.03], [0.27, 0.36, 0.03], [0.27, 0.82, 0.03], [0.255, 0.85, 0.03], [0.27, 0.88, 0.03], [0.27, 1.02, 0.2], [0.115, 1.34, 0.12], [0.11, 1.5], [0.08, 1.52]], full: 1.24, at: [0.39, 0.79, 2.6], cap: ['screw', 0.135, 1.38, 0.17], spout: 1.54 },
  jar: { body: [[0, 0], [0.37, 0, 0.08], [0.385, 0.62, 0.14], [0.31, 0.76, 0.05], [0.31, 0.86], [0.28, 0.86]], full: 0.66, at: [0.16, 0.53, 2.1], cap: ['lid', 0.335, 0.77, 0.15], spout: 0.88 },
  pot: { body: [[0, 0], [0.34, 0, 0.1], [0.385, 0.36, 0.3], [0.3, 0.74, 0.1], [0.3, 0.84], [0.27, 0.84]], full: 0.64, at: [0.15, 0.52, 1.9], cap: ['lid', 0.325, 0.75, 0.14], spout: 0.86 },
  mill: { body: [[0, 0], [0.265, 0, 0.07], [0.275, 0.42, 0.13], [0.205, 0.56, 0.06], [0.205, 0.9]], full: 0.88, at: [0.55, 0.87, TAU], cap: ['mill', 0.265, 0.87, 0.43], spout: 1.3, shut: true },
  shake: { body: [[0, 0], [0.25, 0, 0.06], [0.25, 0.74, 0.12], [0.2, 0.86, 0.04], [0.2, 0.94]], full: 0.72, at: [0.2, 0.58, 2.3], cap: ['dome', 0.23, 0.86, 0.26], spout: 1.12, shut: true },
};
// Made elsewhere (see credits): how high the mouth is, how tall the label is for its width.
const MODELS = {
  square: { spout: 1.5, tall: 0.34, glass: true, grow: [1, 1.8] }, hot: { spout: 1.3, tall: 0.38 }, squeeze: { spout: 1.56, tall: 0.34, tip: true },
  can: { spout: 0.98, tall: 0.31, body: 'steel' }, carton: { spout: 1.22, tall: 0.24, body: '#f6f3ea', turn: true },
};
/** Corners become curves, so the glass has soft shoulders and no edges. */
function curved(pts) {
  const out = [];
  pts.forEach(([x, y, r], i) => {
    if (!r) { out.push([x, y]); return; } const a = pts[i - 1], b = pts[i + 1], la = Math.hypot(a[0] - x, a[1] - y), lb = Math.hypot(b[0] - x, b[1] - y), ka = Math.min(r / la, 0.48), kb = Math.min(r / lb, 0.48), p = [x + (a[0] - x) * ka, y + (a[1] - y) * ka], q = [x + (b[0] - x) * kb, y + (b[1] - y) * kb];
    for (let k = 0; k <= 5; k++) { const t = k / 5, u = 1 - t; out.push([u * u * p[0] + 2 * u * t * x + t * t * q[0], u * u * p[1] + 2 * u * t * y + t * t * q[1]]); }
  });
  return out;
}
/** The seam is at the back. The texture runs by real length: `tile` is how wide one picture is. */
function turned(pts, seg = 40, tile = 0) {
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg, Math.PI, TAU); if (!tile) return g;
  const uv = g.attributes.uv, n = pts.length, wide = Math.max(...pts.map((p) => p[0])), round = Math.max(1, Math.round(TAU * wide / tile)); let len = 0;
  for (let j = 0; j < n; j++) { if (j) len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); for (let i = 0; i <= seg; i++) uv.setXY(i * n + j, i / seg * round, len / tile); }
  return g;
}
const bodyGeo = (s) => geo('body' + s, () => turned(curved(TURNED[s].body), 44));
/** The inside of the glass up to the filling line, with a thick bottom under it. */
const fillGeo = (s) => geo('fill' + s, () => {
  const { body, full } = TURNED[s], wall = 0.01, floor = 0.045, side = curved(body).filter(([x, y]) => x > 0.05 && y > floor + 0.03 && y < full).map(([x, y]) => [x - wall, y]), all = curved(body); let top = side.at(-1)[0];
  for (let i = 1; i < all.length; i++) if (all[i - 1][1] <= full && all[i][1] > full) top = all[i - 1][0] + (all[i][0] - all[i - 1][0]) * (full - all[i - 1][1]) / (all[i][1] - all[i - 1][1]) - wall;
  const foot = body[1][0] - wall; return turned([[0, floor], [foot - 0.05, floor], [foot - 0.012, floor + 0.02], [foot, floor + 0.05], ...side, [top, full - 0.004], [top - 0.012, full], [0, full - 0.006]], 40, 0.85);
});
const labelGeo = (s) => geo('label' + s, () => { const { body, at: [a, b, wide] } = TURNED[s], r = body[s === 'mill' ? 4 : 2][0] + 0.005, low = s === 'jar' ? 0.376 : r, belly = s === 'pot'; const pts = belly ? curved(body).filter(([x, y]) => x > 0.2 && y >= a && y <= b).map(([x, y]) => [x + 0.006, y]) : [[low, a], [r, b]]; const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 36, -wide / 2, wide); if (belly) { const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, (p.getY(i) - pts[0][1]) / (pts.at(-1)[1] - pts[0][1])); } return g; });
/** How wide the glass is at this height. */
function wideAt(s, y) { const p = curved(TURNED[s].body); for (let i = 2; i < p.length; i++) if (p[i][1] >= y) return p[i - 1][0] + (p[i][0] - p[i - 1][0]) * (y - p[i - 1][1]) / (p[i][1] - p[i - 1][1] || 1); return 0; }
const neckGeo = (s) => geo('neck' + s, () => { const [a, b] = TURNED[s].neck; return turned([0, 1, 2, 3, 4].map((i) => { const y = a + (b - a) * i / 4; return [wideAt(s, y) + 0.004, y]; }), 32); });
/** Fine grooves all round, so a cap can be gripped. */
function grooved(pts, n, deep, from, to) {
  const g = turned(pts, n * 4), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z); if (y < from || y > to || r < 0.02) continue; const k = 1 - deep / r * (0.5 - 0.5 * Math.cos(Math.atan2(x, z) * n)) ** 3; p.setX(i, x * k); p.setZ(i, z * k); }
  g.computeVertexNormals(); return g;
}
const capGeo = (s) => geo('cap' + s, () => {
  const [kind, r, y, h] = TURNED[s].cap, t = y + h;
  if (kind === 'screw') return grooved([[r - 0.012, y], [r, y + 0.006], [r, y + 0.03], [r - 0.008, y + 0.034], [r - 0.004, y + 0.042], [r - 0.004, t - 0.026], [r - 0.012, t - 0.008], [r - 0.03, t], [0, t]], 26, 0.012, y + 0.04, t - 0.02);
  if (kind === 'lid') return grooved([[r - 0.03, y], [r - 0.008, y - 0.004], [r, y + 0.01], [r - 0.004, y + 0.03], [r - 0.004, t - 0.04], [r - 0.012, t - 0.016], [r - 0.035, t], [r - 0.06, t - 0.004], [r - 0.075, t - 0.018], [0, t - 0.014]], 40, 0.008, y + 0.025, t - 0.03);
  if (kind === 'mill') return grooved([[r - 0.06, y], [r - 0.02, y + 0.004], [r - 0.008, y + 0.02], [r - 0.004, y + 0.24], [r - 0.012, y + 0.255], [r - 0.03, y + 0.262], [r - 0.03, y + 0.274], [r - 0.008, y + 0.284], [r + 0.004, y + 0.3], [r - 0.004, t - 0.04], [r - 0.016, t - 0.014], [r - 0.045, t], [0, t]], 22, 0.022, y + 0.012, y + 0.25);
  return grooved([[r - 0.02, y], [r, y + 0.008], [r, y + 0.1], [r - 0.012, y + 0.112], [r - 0.012, y + 0.13], [r - 0.03, y + 0.18], [r - 0.08, t - 0.024], [r - 0.15, t - 0.004], [0, t]], 32, 0.01, y + 0.01, y + 0.1);
});
const holesGeo = () => geo('holes', () => { const [, r, y, h] = TURNED.shake.cap, spots = [[0, 0]]; for (let i = 0; i < 6; i++) spots.push([Math.cos(i * TAU / 6) * 0.07, Math.sin(i * TAU / 6) * 0.07]); const pos = [], one = new THREE.CircleGeometry(0.014, 10).rotateX(-Math.PI / 2).toNonIndexed().attributes.position; for (const [x, z] of spots) for (let i = 0; i < one.count; i++) pos.push(one.getX(i) + x, y + h + 0.002 - (x || z ? 0.003 : 0), one.getZ(i) + z); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; });

// ---- Surfaces ----
/** Clear where you look straight through, darker and brighter at the rim, with a long window light down one side. */
const glassMat = () => geo('glass', () => {
  const m = new THREE.MeshStandardMaterial({ color: '#8fa09a', transparent: true, roughness: 0.04, envMapIntensity: 1.6, depthWrite: false });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
    float facing = abs(dot(normal, normalize(vViewPosition))), rim = pow(1.0 - facing, 2.6), flatY = smoothstep(0.55, 0.1, abs(normal.y));
    float window = smoothstep(0.12, 0.05, abs(normal.x + 0.58)) * flatY * 0.6 + smoothstep(0.05, 0.015, abs(normal.x - 0.76)) * flatY * 0.38;
    float shine = max(max(totalSpecular.r, totalSpecular.g), totalSpecular.b); outgoingLight = mix(outgoingLight * 0.55, vec3(1.0), window / (window + 0.3)) + totalSpecular * 0.6;
    diffuseColor.a = clamp(0.04 + rim * 0.7 + window + shine * 0.7, 0.0, 0.92);
    #include <opaque_fragment>`); };
  return m;
});
/** Liquid lets light through: deep in the middle, glowing where it is thin and at the bottom. */
const liquidMat = (id, deep, thin) => geo('liquid' + id, () => {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.12, side: THREE.DoubleSide }), a = new THREE.Color(deep), b = new THREE.Color(thin);
  m.onBeforeCompile = (s) => {
    s.uniforms.uDeep = { value: a }; s.uniforms.uThin = { value: b };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHigh;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHigh = position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHigh; uniform vec3 uDeep, uThin;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      float through = 1.0 - abs(dot(normal, normalize(vViewPosition))); through = pow(through, 1.5) + 0.45 * smoothstep(0.3, 0.05, vHigh) + 0.22 * smoothstep(0.7, 1.3, vHigh);
      vec3 body = mix(uDeep, uThin, clamp(through, 0.0, 1.0)); diffuseColor.rgb = body * 0.6; totalEmissiveRadiance += body * 0.4;`);
  };
  return m;
});
const dice = (s) => () => { s = (s * 16807) % 2147483647; return (s & 0xfffffff) / 0xfffffff; };
const shadeOf = (hex, k) => { const c = new THREE.Color(hex).convertLinearToSRGB(), f = (v) => Math.round(255 * Math.max(0, Math.min(1, k < 0 ? v * (1 + k) : v + (1 - v) * k))); return `rgb(${f(c.r)},${f(c.g)},${f(c.b)})`; };
/** Peppercorns, crystals, flakes or paste, painted piece by piece on a picture that repeats without a seam. */
const stuffMat = (id, { back, of, n, size, form, rough = 0.7, bump = 1.5 }) => geo('stuff' + id, () => {
  const S = 256, c = document.createElement('canvas'), h = document.createElement('canvas'); c.width = c.height = h.width = h.height = S; const x = c.getContext('2d'), y = h.getContext('2d'), rnd = dice(id.length * 7919 + id.charCodeAt(0) * 31 + id.charCodeAt(1)); x.fillStyle = back; x.fillRect(0, 0, S, S); y.fillStyle = '#000'; y.fillRect(0, 0, S, S);
  for (let i = 0; i < n; i++) {
    const px = rnd() * S, py = rnd() * S, r = size * (0.7 + rnd() * 0.6), turn = rnd() * TAU, col = of[Math.floor(rnd() * of.length)], lit = rnd(), high = Math.round(90 + 165 * i / n);
    for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) {
      const X = px + dx, Y = py + dy; if (X < -r * 3 || X > S + r * 3 || Y < -r * 3 || Y > S + r * 3) continue;
      if (form === 'ball' || form === 'blot') { const g = x.createRadialGradient(X - r * 0.35, Y - r * 0.4, r * 0.1, X, Y, r); if (form === 'ball') { g.addColorStop(0, shadeOf(col, 0.22)); g.addColorStop(0.5, col); g.addColorStop(1, shadeOf(col, -0.65)); } else { const t = new THREE.Color(col).convertLinearToSRGB(), q = `${t.r * 255 | 0},${t.g * 255 | 0},${t.b * 255 | 0}`; g.addColorStop(0, `rgba(${q},.55)`); g.addColorStop(1, `rgba(${q},0)`); }
        x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, TAU); x.fill(); const k = y.createRadialGradient(X, Y, 0, X, Y, r), a = form === 'ball' ? 1 : 0.35; k.addColorStop(0, `rgba(${high},${high},${high},${a})`); k.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = k; y.beginPath(); y.arc(X, Y, r, 0, TAU); y.fill(); }
      else { const long = form === 'needle' ? 2.4 : form === 'flake' ? 1.35 : 1, thin = form === 'needle' ? 0.42 : form === 'flake' ? 0.75 : 0.85; for (const [q, fill] of [[x, shadeOf(col, (lit - 0.55) * 0.5)], [y, `rgb(${high},${high},${high})`]]) { q.save(); q.translate(X, Y); q.rotate(turn); q.fillStyle = fill; q.beginPath(); q.moveTo(-r * long, -r * thin * 0.6); q.lineTo(r * long * 0.7, -r * thin); q.lineTo(r * long, r * thin * 0.5); q.lineTo(-r * long * 0.6, r * thin); q.closePath(); q.fill(); if (q === x) { q.fillStyle = 'rgba(255,255,255,.16)'; q.fillRect(-r * long * 0.6, -r * thin * 0.7, r * long * 1.1, r * thin * 0.45); } q.restore(); } }
    }
  }
  const tex = (k, srgb) => { const t = new THREE.CanvasTexture(k); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return new THREE.MeshStandardMaterial({ map: tex(c, true), bumpMap: tex(h), bumpScale: bump, roughness: rough, side: THREE.DoubleSide });
});

// ---- Labels: made up, without a word on them ----
const MARKS = {
  drop: (x) => { x.moveTo(0, -1); x.bezierCurveTo(0.2, -0.45, 0.68, -0.05, 0.68, 0.36); x.arc(0, 0.36, 0.68, 0, Math.PI); x.bezierCurveTo(-0.68, -0.05, -0.2, -0.45, 0, -1); },
  fish: (x) => { x.moveTo(-1, 0); x.quadraticCurveTo(-0.3, -0.72, 0.5, -0.06); x.lineTo(1, -0.46); x.quadraticCurveTo(0.8, 0, 1, 0.46); x.lineTo(0.5, 0.06); x.quadraticCurveTo(-0.3, 0.72, -1, 0); },
  leaf: (x) => { for (const [a, s] of [[0, 1], [-0.95, 0.8], [0.95, 0.8]]) { const p = (u, v) => [u * s * Math.cos(a) - v * s * Math.sin(a), u * s * Math.sin(a) + v * s * Math.cos(a) + 0.6]; x.moveTo(0, 0.6); x.quadraticCurveTo(...p(0.5, -0.85), ...p(0, -1.6)); x.quadraticCurveTo(...p(-0.5, -0.85), 0, 0.6); } },
  chili: (x) => { x.moveTo(-0.62, -0.8); x.bezierCurveTo(0.1, -1, 0.62, -0.35, 0.8, 0.9); x.bezierCurveTo(0.1, 0.65, -0.72, 0.3, -0.62, -0.8); },
  sun: (x) => { for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, r = i % 2 ? 0.62 : 1; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); },
  corn: (x) => { for (const [a, b] of [[0, -0.55], [-0.5, 0.1], [0.5, 0.1], [0, 0.65]]) { x.moveTo(a + 0.36, b); x.arc(a, b, 0.36, 0, TAU); } },
  gem: (x) => { x.moveTo(0, -1); x.lineTo(0.8, -0.3); x.lineTo(0.5, 0.85); x.lineTo(-0.5, 0.85); x.lineTo(-0.8, -0.3); x.closePath(); },
  bean: (x) => { for (const s of [-0.42, 0.42]) { x.moveTo(s + 0.36, 0); x.ellipse(s, s * 0.4, 0.36, 0.62, 0.5, 0, TAU); } },
};
/** `back` paper, `ink` print, `band` a second colour; `style`: frame, band, or seal (a round one in the middle). */
const labelMat = (id, wide, high, flip) => geo('print' + id, () => {
  const [style, back, ink, band, mark] = LOOK[id].label, c = document.createElement('canvas'), x = c.getContext('2d'), W = flip ? 360 : 512, H = Math.round(W * high / wide), panel = flip ? Math.min(W, H * 1.5) : 200, rnd = dice(id.charCodeAt(0) * 977 + id.length); c.width = W; c.height = H; const mid = W / 2;
  x.fillStyle = back; x.fillRect(0, 0, W, H); for (let i = 0; i < 900; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.035)' : 'rgba(255,255,255,.05)'; x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 5, 1); } // paper
  const lines = (y, n, w) => { x.fillStyle = ink; x.globalAlpha = 0.62; for (let i = 0; i < n; i++) { let p = mid - w * (0.5 - 0.1 * i); const end = mid + w * (0.5 - 0.1 * i); while (p < end - 3) { const k = Math.min(end - p, 6 + rnd() * 16); x.fillRect(p, y + i * H * 0.06, k, Math.max(1.5, H * 0.018)); p += k + 4; } } x.globalAlpha = 1; };
  const draw = (y, r, color) => { x.save(); x.translate(mid, y); x.scale(r, r); x.fillStyle = color; x.beginPath(); MARKS[mark](x); x.fill(); x.restore(); };
  if (style === 'frame') { x.strokeStyle = ink; x.lineWidth = 3; const m = H * 0.06; if (flip && wide < TAU * 0.2) x.strokeRect(m, m, W - 2 * m, H - 2 * m); else for (const y of [m, H - m]) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); } x.lineWidth = 1; for (const y of [m + 6, H - m - 6]) { x.beginPath(); x.moveTo(m, y); x.lineTo(W - m, y); x.stroke(); } draw(H * 0.38, H * 0.2, band); lines(H * 0.7, 3, panel * 0.62); }
  else if (style === 'band') { x.fillStyle = band; x.fillRect(0, H * 0.56, W, H * 0.44); x.fillStyle = '#c9a24a'; x.fillRect(0, H * 0.555, W, 3); x.fillRect(0, 0, W, 4); x.fillRect(0, H - 4, W, 4); draw(H * 0.3, H * 0.19, ink); const old = ink; x.fillStyle = back; x.globalAlpha = 0.85; for (const [y, w] of [[0.68, 0.5], [0.77, 0.36], [0.86, 0.42]]) x.fillRect(mid - panel * w / 2, H * y, panel * w, H * 0.028); x.globalAlpha = 1; x.fillStyle = old; }
  else { x.fillStyle = band; x.fillRect(0, 0, W, H * 0.09); x.fillRect(0, H * 0.91, W, H * 0.09); x.beginPath(); x.arc(mid, H * 0.45, H * 0.29, 0, TAU); x.fill(); x.strokeStyle = '#d9b65c'; x.lineWidth = 3; x.beginPath(); x.arc(mid, H * 0.45, H * 0.25, 0, TAU); x.stroke(); draw(H * 0.45, H * 0.16, back); lines(H * 0.8, 1, panel * 0.5); }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.flipY = !!flip; return new THREE.MeshStandardMaterial({ map, roughness: 0.5, side: THREE.DoubleSide });
});

// ---- What each one looks like ----
const wet = (deep, thin) => ({ deep, thin }), paste = (back, of, more) => ({ back, of, n: 260, size: 17, form: 'blot', rough: 0.35, bump: 2, ...more }), dry = (form, n, size, back, of, more) => ({ form, n, size, back, of, ...more });
const powder = (back, of) => dry('flake', 2600, 2.2, back, of, { rough: 0.95, bump: 0.8 });
const CREAM = '#f3ead2', KRAFT = '#c39a63', NIGHT = '#1f1c1a', BLACK = '#171615';
// The colours here are only for looking at the container. What it does to the food is in SAUCES.
const LOOK = {
  fish: { shape: 'tall', in: wet('#5a1c05', '#e07a1c'), cap: '#e3b51f', label: ['band', CREAM, '#a3261a', '#a3261a', 'fish'] },
  pla_ra: { shape: 'stout', in: paste('#6b4526', ['#7d5230', '#583619', '#8a6038'], { rough: 0.2, bump: 0.4 }), cap: '#7a2f1a', label: ['frame', KRAFT, '#3a2010', '#5c2a12', 'fish'] },
  soy: { shape: 'sauce', in: wet('#120503', '#7a2a0c'), cap: '#b3221a', label: ['seal', CREAM, '#5c1a10', '#b3221a', 'bean'] },
  dark_soy: { shape: 'sauce', in: wet('#060201', '#2a0d05'), cap: BLACK, label: ['band', '#e0b23c', '#2a120a', NIGHT, 'bean'] },
  oyster: { shape: 'sauce', in: wet('#1c0a04', '#54240e'), cap: '#efe9da', label: ['band', CREAM, '#17573a', '#17573a', 'drop'] },
  mirin: { shape: 'tall', in: wet('#c79a45', '#f6e2a6'), cap: '#8f2440', label: ['frame', CREAM, '#4a1a26', '#8f2440', 'sun'] },
  vinegar: { shape: 'tall', in: wet('#c9cfca', '#f4f8f6'), cap: '#2f5fa8', label: ['band', '#f4f6f6', '#24508f', '#24508f', 'drop'] },
  red_wine: { shape: 'tall', in: wet('#38050e', '#9a1830'), cap: '#3a0a14', label: ['frame', CREAM, '#4a101c', '#7a1a2c', 'drop'] },
  oil: { shape: 'jug', in: wet('#d99a14', '#ffe07a'), cap: '#d8931c', label: ['seal', '#fbf3d6', '#6a4a10', '#c9820f', 'drop'] },
  lime_juice: { shape: 'stout', in: paste('#d3dc92', ['#dfe6a6', '#c3cf78', '#e9eebc'], { rough: 0.2, bump: 0.3 }), cap: '#3f8a34', label: ['seal', '#f5f7e4', '#2f5c26', '#3f8a34', 'sun'] },
  tamarind: { shape: 'stout', in: paste('#5a2a12', ['#6d3718', '#43200d', '#7c431f'], { rough: 0.25, bump: 0.8 }), cap: '#2f2018', label: ['band', CREAM, '#6b3416', '#6b3416', 'bean'] },
  olive_oil: { shape: 'square', in: wet('#7c7a10', '#d6cf4a'), cap: BLACK, label: ['frame', CREAM, '#33421c', '#4d6428', 'leaf'] },
  sesame_oil: { shape: 'square', in: wet('#6e2f08', '#d98a2a'), cap: '#a32a1c', label: ['seal', '#f0d27a', '#4a2410', '#a32a1c', 'drop'] },
  syrup: { shape: 'square', in: wet('#5a2006', '#d07a24'), cap: '#5a3018', label: ['frame', CREAM, '#7a2f12', '#b0441a', 'leaf'] },
  chili_sauce: { shape: 'hot', body: '#c01f12', cap: '#2f7f34', label: ['band', CREAM, '#b01c12', '#2f7f34', 'chili'] },
  ketchup: { shape: 'squeeze', body: '#b81a10', cap: '#f4f0e6', label: ['seal', CREAM, '#7a1810', '#b81a10', 'drop'] },
  mayo: { shape: 'squeeze', body: '#f7efd6', cap: '#2f66a8', label: ['band', '#fbf6e6', '#24508f', '#24508f', 'drop'] },
  mustard: { shape: 'squeeze', body: '#dba512', cap: '#a83a1e', label: ['frame', '#f8edc4', '#6a3a10', '#a83a1e', 'corn'] },
  sugar: { shape: 'jar', in: dry('cube', 3400, 2.4, '#e4ddcc', ['#fffdf6', '#f3ecdc', '#ffffff', '#e2d9c6'], { rough: 0.45 }), cap: 'steel', label: ['frame', CREAM, '#6a4a2a', '#b0803c', 'gem'] },
  palm: { shape: 'pot', in: paste('#b87a34', ['#c98d47', '#a2662a', '#d7a05c', '#b27430'], { size: 24, rough: 0.55 }), cap: '#4a2d18', label: ['frame', KRAFT, '#4a2a12', '#6a3a16', 'leaf'] },
  salt: { shape: 'mill', in: dry('cube', 900, 6.5, '#c9d0d4', ['#ffffff', '#eef2f4', '#dfe6ea', '#f8fafa'], { rough: 0.3, bump: 3 }), cap: BLACK, label: ['frame', '#24384f', '#e9e2cf', '#e9e2cf', 'gem'] },
  pepper: { shape: 'mill', in: dry('ball', 620, 12, '#0d0805', ['#3b2a1c', '#2a1d13', '#4d3826', '#5b452f', '#33241a'], { bump: 5 }), cap: BLACK, label: ['frame', CREAM, '#2a2320', '#3a2c22', 'corn'] },
  msg: { shape: 'shake', in: dry('needle', 1500, 3.6, '#d5dadd', ['#ffffff', '#f2f5f6', '#e3e9ec'], { rough: 0.25, bump: 2 }), cap: 'steel', label: ['seal', '#faf6ea', '#8a1c16', '#c0281e', 'sun'] },
  chili_flake: { shape: 'shake', in: dry('flake', 1500, 5, '#6a1008', ['#a81e10', '#c8351a', '#7d140a', '#b8280f', '#e0a452'], { bump: 3 }), cap: BLACK, label: ['frame', CREAM, '#7a1810', '#b3221a', 'chili'] },
  oregano: { shape: 'shake', in: dry('flake', 1500, 4.6, '#2f3818', ['#66733a', '#4c5a28', '#7f8a4e', '#8d8a58'], { bump: 3 }), cap: 'steel', label: ['frame', CREAM, '#33421c', '#4d6428', 'leaf'] },
  curry_powder: { shape: 'shake', in: powder('#c98412', ['#dc9a1e', '#c47c10', '#e8ac34']), cap: BLACK, label: ['band', CREAM, '#8a4a0c', '#8a4a0c', 'sun'] },
  parmesan: { shape: 'shake', in: dry('flake', 1500, 4.4, '#d8bf78', ['#f3e2a8', '#e9d391', '#fbf0c8'], { bump: 2.5 }), cap: '#2f6a3a', label: ['seal', '#faf4de', '#2f5a34', '#2f6a3a', 'corn'] },
  cocoa: { shape: 'jar', in: powder('#432314', ['#56301c', '#3a1d10', '#66402a']), cap: 'gold', label: ['frame', NIGHT, '#d8b46a', '#d8b46a', 'bean'] },
  curry_green: { shape: 'jar', in: paste('#5c7a2c', ['#6f8e3a', '#48641f', '#85a04c', '#3d5419'], { size: 9, n: 700 }), cap: 'gold', label: ['seal', CREAM, '#33501c', '#3f6a28', 'chili'] },
  curry_mas: { shape: 'jar', in: paste('#7a3614', ['#944a20', '#602808', '#a85f30', '#4c1f08'], { size: 9, n: 700 }), cap: BLACK, label: ['band', KRAFT, '#4a200c', '#6a2c10', 'chili'] },
  curry_sour: { shape: 'jar', in: paste('#bf4312', ['#d65a22', '#a0330a', '#e2783a', '#8f2c0a'], { size: 9, n: 700 }), cap: 'gold', label: ['band', CREAM, '#a33a10', '#b8481a', 'chili'] },
  chili_paste: { shape: 'pot', in: paste('#4e0e06', ['#6e1a0c', '#380803', '#84260f', '#a34316'], { size: 8, n: 800, rough: 0.16 }), cap: 'gold', label: ['frame', '#7a1810', '#f0d9a0', '#f0d9a0', 'chili'] },
  miso: { shape: 'pot', in: paste('#a8743a', ['#ba864a', '#925f2a', '#cc9c62'], { size: 9, n: 700, rough: 0.6 }), cap: BLACK, label: ['frame', CREAM, '#2a2320', '#8a2a1c', 'sun'] },
  gochujang: { shape: 'jar', in: paste('#8c140c', ['#a32014', '#740e07', '#b5301e'], { size: 20, rough: 0.2 }), cap: '#a3201a', label: ['band', '#f2e2b8', '#8a1810', NIGHT, 'chili'] },
  doubanjiang: { shape: 'jar', in: paste('#6c1a0c', ['#8a2a12', '#521006', '#a8481e', '#c07a3a'], { size: 7, n: 900, rough: 0.25 }), cap: 'gold', label: ['seal', '#f0d9a0', '#5a140c', '#8a1c12', 'bean'] },
  honey: { shape: 'pot', in: wet('#b85c04', '#ffc23a'), cap: 'gold', label: ['frame', CREAM, '#6a3a0c', '#c9820f', 'sun'] },
  butter_melt: { shape: 'jar', in: wet('#e0a824', '#ffe58a'), cap: 'steel', label: ['frame', '#fbf3d6', '#6a4a10', '#c9820f', 'drop'] },
  coconut: { shape: 'can', label: ['band', '#fbfaf2', '#2c6a40', '#2c6a40', 'leaf'] }, milk: { shape: 'carton', cap: '#c0405e', label: ['band', '#fbfaf5', '#b03a56', '#c0405e', 'drop'] }, cream: { shape: 'carton', cap: '#3a74b8', label: ['band', '#fbfaf5', '#2c5c98', '#3a74b8', 'drop'] },
};
const metalOr = (c) => (c === 'steel' ? steel() : c === 'gold' ? gold() : mat(c, { roughness: 0.38 }));
export const loadBottles = () => loadShapes(Object.keys(MODELS));
/** How high the mouth of this container is. */
export const spoutOf = (id) => (TURNED[LOOK[id].shape] ?? MODELS[LOOK[id].shape]).spout;
/** `userData.lid` is the cap, `userData.spout` how high the mouth is. */
export function makeBottle(...a) { return tagged(makeBottleOf(...a), 'tool:bottle_' + a[0]); }
function makeBottleOf(id) {
  const [, kind, inside] = BOTTLES[id], L = LOOK[id], s = L.shape, T = TURNED[s], g = new THREE.Group(), lid = new THREE.Group(); g.userData = { lid, kind, inside, spout: spoutOf(id) }; g.add(lid);
  const fill = () => (L.in.deep ? liquidMat(id, L.in.deep, L.in.thin) : stuffMat(id, L.in)), glass = (shape) => { const m = put(shape, glassMat(), g); m.castShadow = false; m.renderOrder = 2; };
  if (T) {
    put(fillGeo(s), fill(), g); glass(bodyGeo(s)); const [a, b, wide] = T.at; put(labelGeo(s), labelMat(id, wide * T.body[s === 'mill' ? 4 : 2][0], b - a, true), g).castShadow = false;
    put(capGeo(s), metalOr(L.cap), T.shut ? g : lid); if (T.neck) put(neckGeo(s), mat(L.label[3], { roughness: 0.45 }), g); if (s === 'shake') put(holesGeo(), mat('#15120f', { roughness: 1 }), g).castShadow = false; return g;
  }
  const S = MODELS[s], P = partsOf(s);
  if (!P) { put(geo('plain' + s, () => new THREE.CylinderGeometry(0.12, 0.27, S.spout, 20).translate(0, S.spout / 2, 0)), mat(L.body ?? inside, { roughness: 0.3 }), g); return g; } // only for the moment before the shapes are here
  if (S.glass) { put(P.fill, fill(), g); glass(P.body); } else { const b = put(P.body, S.body === 'steel' ? steel() : mat(S.body ?? L.body, { roughness: 0.3, side: THREE.DoubleSide }), g); if (S.turn) b.rotation.y = lid.rotation.y = Math.PI; } // the screw cap towards the guest
  { const l = put(P.label, labelMat(id, 1, S.tall, false), g); if (S.turn) l.scale.set(1.04, 1, 1.09); }
  if (P.lid) { const c = put(P.lid, metalOr(L.cap), S.tip ? g : lid); if (S.grow) { P.lid.computeBoundingBox(); const top = P.lid.boundingBox.max.y; c.scale.set(S.grow[0], S.grow[1], S.grow[0]); c.position.y = top * (1 - S.grow[1]) + 0.01; } }
  if (S.tip) put(geo('tip', () => new THREE.CylinderGeometry(0.045, 0.062, 0.13, 16).translate(0, 1.55, 0)), metalOr(L.cap), lid);
  if (s === 'can') put(geo('canTop', () => new THREE.CylinderGeometry(0.37, 0.37, 0.03, 30).translate(0, 1, 0)), steel(), lid);
  return g;
}
