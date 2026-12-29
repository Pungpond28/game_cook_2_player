// Serving plates: wide painted rims with a gold edge, drawn here, one design per kind of dish.
import { tagged } from './tone.js';
import * as THREE from 'three';
import { rng } from './textures.js';

const TAU = Math.PI * 2, R = 2.3, W = 4096, H = 256, kept = new Map(), once = (k, f) => (kept.has(k) ? kept.get(k) : (kept.set(k, f()), kept.get(k)));
const FIT = 0.89; // the plate next to the food: food covers a little over half of it
export const PLATE_R = R * FIT;
const GOLD = '#c79a4e';

const leaf = (x, px, py, a, L, w, fill, vein) => { x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = fill; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.45, -w, L, 0); x.quadraticCurveTo(L * 0.45, w, 0, 0); x.fill(); if (vein) { x.strokeStyle = vein; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, 0); x.lineTo(L * 0.9, 0); x.stroke(); } x.restore(); };
const flower = (x, px, py, s, a) => {
  for (let i = 0; i < 5; i++) { x.save(); x.translate(px, py); x.rotate(a + (i / 5) * TAU); const q = x.createRadialGradient(0, 0, s * 0.1, s * 0.5, 0, s); q.addColorStop(0, '#b8446c'); q.addColorStop(0.4, '#e29ab0'); q.addColorStop(1, '#f3d9da'); x.fillStyle = q; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * 0.35, -s * 0.62, s * 1.05, -s * 0.5, s, 0); x.bezierCurveTo(s * 1.05, s * 0.5, s * 0.35, s * 0.62, 0, 0); x.fill(); x.restore(); }
  x.fillStyle = '#e8c46a'; x.beginPath(); x.arc(px, py, s * 0.17, 0, TAU); x.fill();
};
const vine = (x, n, amp, color, w = 3) => { x.strokeStyle = color; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= W; i += 8) x.lineTo(i, H / 2 + Math.sin((i / W) * TAU * n) * amp); x.stroke(); };
const grain = (x, n, colors, r) => { for (let i = 0; i < n; i++) { x.fillStyle = colors[(r() * colors.length) | 0]; x.globalAlpha = 0.12 + r() * 0.3; x.beginPath(); x.arc(r() * W, r() * H, 0.8 + r() * 2.2, 0, TAU); x.fill(); } x.globalAlpha = 1; };
// v = 0 is the inner side of the rim, v = H its outer edge. well: colour of the middle; wave: how scalloped the edge is.
const STYLES = {
  plum: { well: '#ece6da', rim: '#431431', wave: 0.045, n: 12, line: 10, paint(x) { vine(x, 12, 46, '#a98443'); for (let i = 0; i < 12; i++) { const a = (i / 12) * W; for (const [dx, dy, t, L] of [[96, -34, 0.6, 62], [130, 30, -0.5, 56], [232, 44, 2.5, 60], [262, -30, -2.6, 54]]) leaf(x, a + dx, H / 2 + dy, t, L, 17, '#6f7a3a', '#a7a55c'); flower(x, a + 170, H / 2 + 4, i % 3 ? 48 : 64, i); flower(x, a + 330, H / 2 - 40, 27, i * 2); } } },
  teal: { well: '#ece8dc', rim: '#0d4a4d', wave: 0, line: 9, paint(x) { for (let i = 0; i < 26; i++) { const a = ((i + 0.5) / 26) * W, up = i % 2 ? 1 : -1; x.strokeStyle = GOLD; x.lineWidth = 3; x.beginPath(); x.moveTo(a - 66, H / 2 + up * 62); x.quadraticCurveTo(a, H / 2 + up * 34, a + 60, H / 2 - up * 62); x.stroke(); for (let k = 0; k < 6; k++) { const t = k / 5, px = a - 56 + t * 104, py = H / 2 + up * (54 - 104 * t ** 1.5), d = -up * (0.35 + t * 0.6); leaf(x, px, py, d + 0.75, 40 - t * 10, 9, GOLD); leaf(x, px, py, d - 0.75, 40 - t * 10, 9, '#a87e3a'); } } } },
  terra: { well: '#5a2414', rim: '#4b1c10', wave: 0, line: 4, edge: '#6b3018', rough: 0.62, paint(x, r) { grain(x, 5000, ['#7a3520', '#94492e', '#421708'], r); for (let i = 0; i < 42; i++) { const a = ((i + 0.5) / 42) * W; leaf(x, a - 26, H / 2 + 30, -0.75, 64, 11, '#ead9b8'); leaf(x, a - 26, H / 2 - 30, 0.75, 64, 11, '#ead9b8'); } } },
  clay: { well: '#c9b79c', rim: '#46211a', wave: 0, line: 7, edge: '#6b3a20', rough: 0.5, paint(x, r) { grain(x, 5000, ['#5e2412', '#b86a42', '#2f140a'], r); for (let i = 0; i < 44; i++) { const a = ((i + 0.5) / 44) * W; leaf(x, a - 30, H / 2 + 34, -0.75, 74, 13, '#e2d3b8'); leaf(x, a - 30, H / 2 - 34, 0.75, 74, 13, '#e2d3b8'); } } },
  stone: { well: '#4a555c', rim: '#434e56', wave: 0, line: 0, rough: 0.42, paint(x, r) { grain(x, 9000, ['#1f272c', '#7d8a90', '#8f7f66'], r); } },
  slate: { well: '#66727c', rim: '#5f6b75', wave: 0, line: 0, edge: '#b08d57', rough: 0.42, paint(x, r) { grain(x, 9000, ['#323c43', '#8d9aa1', '#8f7f66'], r); } },
  celadon: { well: '#b4c0a4', rim: '#a6b596', wave: 0.02, n: 4, line: 6, paint(x, r) { for (let i = 0; i < 22; i++) { const a = ((i + r() * 0.5) / 22) * W, y = H * (0.35 + r() * 0.35), t = r() * TAU; for (const [d, L] of [[0, 92], [0.8, 66], [-0.8, 66]]) leaf(x, a, y, t + d, L, 17, i % 2 ? '#4f6b45' : '#6b855a', '#8fa27c'); } } },
  cream: { well: '#e9e2d2', rim: '#e4dccb', wave: 0, line: 6, paint(x) { x.fillStyle = '#2f4668'; for (let i = 0; i < 64; i++) { const a = ((i + 0.5) / 64) * W; leaf(x, a - 22, H / 2, 0, 44, 13, '#2f4668'); x.fillStyle = GOLD; x.beginPath(); x.arc(a + 32, H / 2, 5, 0, TAU); x.fill(); } x.fillRect(0, H / 2 - 40, W, 3); x.fillRect(0, H / 2 + 38, W, 3); } },
  platter: { oval: 0.795, turn: 0.541 }, // cream's colours on an oval that lies slanted
  onyx: { well: '#141312', rim: '#161514', wave: 0, line: 6, edge: '#1b1a18', rough: 0.3, oval: 0.847, paint() {} },
  ivory: { well: '#f4f0e6', rim: '#efeae0', wave: 0, line: 0, edge: '#dfd8ca', paint(x) { for (let i = 0; i < 60; i++) { const a = (i / 60) * W, w = W / 60, g = x.createLinearGradient(a, 0, a + w, 0); g.addColorStop(0, 'rgba(168,158,140,0.16)'); g.addColorStop(0.5, 'rgba(255,255,255,0.22)'); g.addColorStop(1, 'rgba(168,158,140,0.16)'); x.fillStyle = g; x.fillRect(a, 14, w, H - 28); } } },
};
STYLES.platter = { ...STYLES.cream, ...STYLES.platter };
const rimMap = (id) => {
  const s = STYLES[id], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W; c.height = H; x.fillStyle = s.rim; x.fillRect(0, 0, W, H); s.paint(x, rng('china' + id));
  if (s.line) { x.fillStyle = GOLD; x.fillRect(0, H - 26, W, s.line); x.fillRect(0, 8, W, s.line); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = THREE.RepeatWrapping; return t;
};
// A surface of revolution whose outer part may be wavy.
const SEG = 144, wavy = (s) => (r, a) => r * (1 + (s.wave ?? 0) * THREE.MathUtils.smoothstep(r, 1.35, R) * (Math.abs(Math.sin((a * (s.n ?? 1)) / 2)) ** 0.75 - 0.6));
function turned(pts, f) {
  const P = [], U = [], X = [], n = pts.length;
  for (let i = 0; i < n; i++) for (let j = 0; j <= SEG; j++) { const a = (j / SEG) * TAU, r = f(pts[i][0], a); P.push(Math.cos(a) * r, pts[i][1], Math.sin(a) * r); U.push(j / SEG, 1 - i / (n - 1)); if (i && j) { const o = i * (SEG + 1) + j, q = o - SEG - 1; X.push(q - 1, q, o - 1, q, o, o - 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(X); g.computeVertexNormals(); return g;
}
const WELL = [[0.001, 0.09], [0.7, 0.09], [1.36, 0.09], [1.46, 0.098], [1.54, 0.122], [1.62, 0.165]], RIM = Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [1.62 + (R - 1.62) * t, 0.165 + 0.05 * t + 0.09 * t * t]; });
/** Height of the plate's upper surface at a distance from its middle. */
export function plateAt(d) { const r = d / FIT, p = [...WELL, ...RIM.slice(1)], i = p.findIndex(([q]) => q >= r); if (i < 0) return p.at(-1)[1]; if (!i) return p[0][1]; const [a, y] = p[i - 1], [b, z] = p[i]; return y + (z - y) * (r - a) / (b - a); }
const add = (g, e, m) => { const o = new THREE.Mesh(e, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
export function chinaPlate(...a) { return tagged(chinaPlateOf(...a), 'tool:plate'); }
function chinaPlateOf(id) {
  const s = STYLES[id] ?? STYLES.cream, g = new THREE.Group(), f = wavy(s), rough = s.rough ?? 0.24;
  const e = once('g' + id, () => {
    const edge = new THREE.CatmullRomCurve3(Array.from({ length: 180 }, (_, i) => { const a = (i / 180) * TAU, r = f(R, a); return new THREE.Vector3(Math.cos(a) * r, 0.3, Math.sin(a) * r); }), true);
    return { well: turned(WELL, f), rim: turned(RIM, f), under: turned([[R, 0.29], [1.95, 0.17], [1.6, 0.07], [1.45, 0.05], [1.4, 0], [1.32, 0], [1.28, 0.04], [0.001, 0.04]], f), edge: new THREE.TubeGeometry(edge, 360, 0.026, 8, true) };
  });
  const m = once('m' + id, () => { const rustic = !!s.rough, o = { roughness: rough, clearcoat: rustic ? 0.16 : 0.72, clearcoatRoughness: rustic ? 0.44 : 0.14, side: THREE.DoubleSide, envMapIntensity: rustic ? 0.85 : 1.05 }; return { well: new THREE.MeshPhysicalMaterial({ ...o, color: s.well }), rim: new THREE.MeshPhysicalMaterial({ ...o, map: rimMap(id) }), edge: s.edge ? new THREE.MeshStandardMaterial({ color: s.edge, roughness: 0.5 }) : new THREE.MeshStandardMaterial({ color: '#d9a64e', metalness: 0.9, roughness: 0.26 }) }; });
  add(g, e.well, m.well); add(g, e.rim, m.rim); add(g, e.under, m.well); add(g, e.edge, m.edge); for (const o of g.children) { o.scale.set(FIT, 1, FIT * (s.oval ?? 1)); o.rotation.y = s.turn ?? 0; } g.userData.oval = s.oval ?? 1; return g;
}
// A square of banana leaf laid in the middle.
export const leafSquare = () => once('leafsq', () => { const e = new THREE.PlaneGeometry(2.62, 2.62, 30, 30), p = e.attributes.position;
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getY(i); const k = Math.max(Math.abs(x), Math.abs(z)) / 1.31, d = Math.hypot(x, z) || 1, lim = 1 - 0.13 * k * Math.max(0, d / 1.31 - 1); x *= lim; z *= lim; const r = Math.hypot(x, z), e2 = THREE.MathUtils.smoothstep(k, 0.7, 1); p.setXYZ(i, x, 0.1 + Math.max(0, r - 1.36) * 0.38 + e2 * (0.02 + 0.018 * Math.sin(x * 5 + z * 3)), -z); }
  e.computeVertexNormals(); return e; });
