// Dedicated 3D elements for Pad Krapao: crispy-edged Thai fried egg, prik nam pla dipping cup, fresh basil crown, and Thai fork & spoon.
import * as THREE from 'three';
import { partsOf, pieceOf, loadShapes, loadModels } from './assets.js';
import { place } from './plating.js';
import { tagged } from './tone.js';

const TAU = Math.PI * 2;
const store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Procedural 512x512 color, bump, and roughness maps for a crispy-edged Thai street-food fried egg white. */
const crispyEggMaps = () => kept('thai_egg_maps', () => {
  const S = 512, H = S / 2;
  const col = document.createElement('canvas'), bmp = document.createElement('canvas'), rgh = document.createElement('canvas');
  col.width = col.height = bmp.width = bmp.height = rgh.width = rgh.height = S;
  const cx = col.getContext('2d'), bx = bmp.getContext('2d'), rx = rgh.getContext('2d');

  // Base creamy ivory egg white transitioning to caramelized golden-brown crispy ruffled edge
  const g = cx.createRadialGradient(H, H, H * 0.14, H, H, H * 0.99);
  g.addColorStop(0.0, '#fffef9');
  g.addColorStop(0.48, '#fbf4e4');
  g.addColorStop(0.64, '#f0d49a');
  g.addColorStop(0.76, '#d48a2c');
  g.addColorStop(0.88, '#9c4c12');
  g.addColorStop(1.0, '#5e2406');
  cx.fillStyle = g; cx.fillRect(0, 0, S, S);

  // Roughness: tender glossy white inside, crisper drier lacy edge outside
  const rg = rx.createRadialGradient(H, H, H * 0.18, H, H, H);
  rg.addColorStop(0.0, '#323232');
  rg.addColorStop(0.58, '#464646');
  rg.addColorStop(0.8, '#888888');
  rg.addColorStop(1.0, '#a8a8a8');
  rx.fillStyle = rg; rx.fillRect(0, 0, S, S);

  // Neutral grey height base
  bx.fillStyle = '#808080'; bx.fillRect(0, 0, S, S);

  // Oil-fried puffy blisters and crispy golden bubbles along the outer ring
  for (let i = 0; i < 240; i++) {
    const a = hash(i, 1.3, 4.1) * TAU;
    const rho = 0.3 + Math.pow(hash(i, 2.7, 8.9), 0.58) * 0.68;
    const x = H + Math.cos(a) * rho * H, y = H + Math.sin(a) * rho * H;
    const rad = (rho > 0.66 ? 6 + hash(i, 5.1, 2.2) * 16 : 4 + hash(i, 6.4, 3.3) * 12);
    const crisp = clamp((rho - 0.56) / 0.34, 0, 1);

    // Puffy blister highlight + browned ring
    const bg = cx.createRadialGradient(x - rad * 0.2, y - rad * 0.2, rad * 0.08, x, y, rad);
    if (crisp > 0.2) {
      bg.addColorStop(0, `rgba(250, 214, 134, ${0.52 * crisp})`);
      bg.addColorStop(0.58, `rgba(182, 98, 22, ${0.68 * crisp})`);
      bg.addColorStop(1, `rgba(92, 38, 8, ${0.62 * crisp})`);
    } else {
      bg.addColorStop(0, 'rgba(255, 255, 252, 0.6)');
      bg.addColorStop(0.7, 'rgba(232, 218, 190, 0.32)');
      bg.addColorStop(1, 'rgba(210, 190, 155, 0)');
    }
    cx.fillStyle = bg; cx.beginPath(); cx.arc(x, y, rad, 0, TAU); cx.fill();

    // Bump dome for oil blister
    const hb = bx.createRadialGradient(x, y, 0, x, y, rad);
    hb.addColorStop(0, `rgba(250, 250, 250, ${0.55 + 0.38 * crisp})`);
    hb.addColorStop(0.68, `rgba(165, 165, 165, ${0.28 + 0.22 * crisp})`);
    hb.addColorStop(1, 'rgba(75, 75, 75, 0)');
    bx.fillStyle = hb; bx.beginPath(); bx.arc(x, y, rad, 0, TAU); bx.fill();
  }

  // Fine lacy brown fried edge speckles
  for (let i = 0; i < 180; i++) {
    const a = hash(i, 9.1, 3.7) * TAU, rho = 0.7 + hash(i, 4.4, 7.2) * 0.28;
    const x = H + Math.cos(a) * rho * H, y = H + Math.sin(a) * rho * H;
    const sz = 2.5 + hash(i, 3.2, 6.8) * 7;
    cx.fillStyle = i % 3 ? 'rgba(136, 56, 10, 0.62)' : 'rgba(78, 30, 6, 0.56)';
    cx.beginPath(); cx.ellipse(x, y, sz * 1.45, sz * 0.72, a, 0, TAU); cx.fill();
  }

  const map = new THREE.CanvasTexture(col), bump = new THREE.CanvasTexture(bmp), rough = new THREE.CanvasTexture(rgh);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = bump.anisotropy = rough.anisotropy = 8;
  return [map, bump, rough];
});

/** Procedural rich orange-gold gradient for a runny Thai fried-egg yolk. */
const yolkTex = () => kept('thai_yolk_tex', () => {
  const S = 256, H = S / 2, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = S;
  const g = x.createRadialGradient(H * 0.88, H * 0.86, 8, H, H, H);
  g.addColorStop(0.0, '#ffbd2e');
  g.addColorStop(0.42, '#ff980e');
  g.addColorStop(0.78, '#f07105');
  g.addColorStop(1.0, '#cf5203');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});

/** Sculpted crispy-edged Thai street-food fried egg (ไข่ดาวขอบกรอบ ไข่แดงเยิ้ม), sized for draping onto the rice dome. */
export function thaiFriedEgg() {
  const g = new THREE.Group();
  const whiteGeo = kept('thai_egg_white_geo2', () => {
    const rings = 24, segs = 76, pos = [0, 0.095, 0], uv = [0.5, 0.5], idx = [];
    for (let r = 1; r <= rings; r++) {
      const rho = r / rings;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * TAU;
        // Organic scalloped fried-egg silhouette with lively crispy ruffled edge that hugs the rice dome cleanly
        const lobe = 1 + 0.072 * Math.sin(a * 3 + 0.7) + 0.052 * Math.sin(a * 5 - 1.1) + 0.038 * Math.cos(a * 8 + 2.3) + 0.026 * Math.sin(a * 13 + 0.4);
        const R = 0.7 * rho * lobe;
        const x = Math.cos(a) * R, z = Math.sin(a) * R;
        // Thick pillow near yolk, puffed oil-fried blisters, and crisply upturned golden ruffled edge
        const pillow = 0.088 * Math.exp(-rho * rho * 2.9);
        const blister = Math.sin(rho * 16 + a * 3) * Math.cos(a * 7 - rho * 11) * 0.019 * Math.sin(rho * Math.PI);
        const crispCurl = rho > 0.72 ? ((rho - 0.72) / 0.28) ** 2 * (0.06 + 0.028 * Math.sin(a * 11 + 1.2)) : 0;
        const y = 0.038 + pillow + blister + crispCurl;
        pos.push(x, y, z);
        // Map UVs tightly by normalized radial rho so the crispy golden-brown edge hugs every lobe evenly!
        uv.push(0.5 + Math.cos(a) * rho * 0.495, 0.5 + Math.sin(a) * rho * 0.495);
      }
    }
    for (let s = 0; s < segs; s++) idx.push(0, 1 + (s + 1) % segs, 1 + s);
    for (let r = 0; r < rings - 1; r++) for (let s = 0; s < segs; s++) {
      const a = 1 + r * segs + s, b = 1 + r * segs + (s + 1) % segs, c = a + segs, d = b + segs;
      idx.push(a, b, c, b, d, c);
    }
    const e = new THREE.BufferGeometry();
    e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    e.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    e.setIndex(idx); e.computeVertexNormals(); return e;
  });

  const [map, bumpMap, roughnessMap] = crispyEggMaps();
  const whiteMat = kept('thai_egg_white_mat2', () => new THREE.MeshPhysicalMaterial({
    map, bumpMap, bumpScale: 0.065, roughnessMap, roughness: 0.76,
    clearcoat: 0.58, clearcoatRoughness: 0.18, envMapIntensity: 1.15, side: THREE.DoubleSide,
  }));
  const w = new THREE.Mesh(whiteGeo, whiteMat); w.castShadow = w.receiveShadow = true; g.add(w);

  // Plump glossy runny orange yolk dome slightly off-center like a freshly fried egg
  const yolkGeo = kept('thai_egg_yolk_geo', () => {
    const e = new THREE.SphereGeometry(0.285, 36, 20, 0, TAU, 0, Math.PI * 0.56);
    const p = e.attributes.position, u = e.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      p.setXYZ(i, x * 1.03, y * 0.58, z * 0.99);
      u.setXY(i, 0.5 + x / 0.6, 0.5 + z / 0.6);
    }
    e.computeVertexNormals(); return e;
  });
  const yolkMat = kept('thai_egg_yolk_mat', () => new THREE.MeshPhysicalMaterial({
    map: yolkTex(), roughness: 0.07, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.45,
  }));
  const yk = new THREE.Mesh(yolkGeo, yolkMat); yk.position.set(-0.04, 0.092, -0.02); yk.castShadow = yk.receiveShadow = true; g.add(yk);

  return tagged(g, 'item:fried_egg');
}

/** Procedural amber fish-sauce map with floating red/green chili specks and garlic flecks for พริกน้ำปลา. */
const prikNamPlaMap = () => kept('prik_nam_pla_map', () => {
  const S = 512, H = S / 2, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = S;
  const g = x.createRadialGradient(H * 0.9, H * 0.9, 14, H, H, H);
  g.addColorStop(0.0, '#b86c22');
  g.addColorStop(0.55, '#8c4712');
  g.addColorStop(0.86, '#652d0a');
  g.addColorStop(1.0, '#441b05');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  // Subtle submerged chopped chili, green chili, garlic, and pale seeds
  for (let i = 0; i < 90; i++) {
    const a = hash(i, 2.3, 6.1) * TAU, rad = Math.sqrt(hash(i, 7.1, 1.9)) * H * 0.88;
    const px = H + Math.cos(a) * rad, py = H + Math.sin(a) * rad;
    const kind = i % 5;
    x.save(); x.translate(px, py); x.rotate(hash(i, 4.2, 8.7) * TAU);
    if (kind < 2) { x.fillStyle = 'rgba(204, 26, 16, 0.72)'; x.beginPath(); x.ellipse(0, 0, 10, 6.5, 0, 0, TAU); x.fill(); }
    else if (kind === 2) { x.fillStyle = 'rgba(66, 146, 38, 0.72)'; x.beginPath(); x.ellipse(0, 0, 9.5, 6, 0, 0, TAU); x.fill(); }
    else if (kind === 3) { x.fillStyle = 'rgba(246, 234, 200, 0.76)'; x.beginPath(); x.ellipse(0, 0, 11, 5.5, 0, 0, TAU); x.fill(); }
    else { x.fillStyle = 'rgba(250, 232, 166, 0.85)'; x.beginPath(); x.arc(0, 0, 3.2, 0, TAU); x.fill(); }
    x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});

/** Floating 3D sliced red/green chilies and ivory garlic slivers inside the prik nam pla cup. */
const prikBitsGeo = () => kept('prik_bits_geo', () => {
  const ring = new THREE.CylinderGeometry(1, 0.94, 0.42, 10), rp = ring.attributes.position, ri = ring.index;
  const pos = [], col = [], idx = [];
  const C = (hex) => new THREE.Color(hex), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3();
  const red = C('#d41c12'), redIn = C('#f47c48'), grn = C('#3a9628'), grnIn = C('#9ed468'), gar = C('#f6edd4');
  // 22 small chili rings + garlic slivers scattered unevenly inside radius 0.36
  for (let k = 0; k < 22; k++) {
    const a = k * 2.39996 + hash(k, 1.4, 3.2) * 0.55;
    const rad = Math.sqrt((k + 0.5) / 22) * 0.32;
    const sx = Math.cos(a) * rad, sz = Math.sin(a) * rad;
    const kind = k % 5; // 0,1 = red chili, 2 = green chili, 3 = garlic, 4 = red chili
    const isGarlic = kind === 3, isGreen = kind === 2;
    const baseR = isGarlic ? 0.044 : 0.036 + hash(k, 5.2, 1.8) * 0.014;
    const h = isGarlic ? 0.016 : 0.026;
    q.setFromEuler(e.set((hash(k, 2.9, 7.1) - 0.5) * 0.55, hash(k, 6.3, 4.5) * TAU, (hash(k, 8.1, 2.2) - 0.5) * 0.55));
    const start = pos.length / 3, y0 = 0.004 + hash(k, 3.7, 9.2) * 0.012;
    for (let i = 0; i < rp.count; i++) {
      v.fromBufferAttribute(rp, i);
      const top = Math.abs(v.y) > 0.16 && Math.hypot(v.x, v.z) < 0.72;
      v.set(v.x * baseR * (isGarlic ? 1.25 : 1), v.y * h, v.z * baseR * (isGarlic ? 0.78 : 0.92)).applyQuaternion(q);
      pos.push(sx + v.x, y0 + v.y, sz + v.z);
      const c = isGarlic ? gar : isGreen ? (top ? grnIn : grn) : (top ? redIn : red);
      col.push(c.r, c.g, c.b);
    }
    if (ri) for (let i = 0; i < ri.count; i++) idx.push(start + ri.getX(i));
    else for (let i = 0; i < rp.count; i++) idx.push(start + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
});

/** Small glossy white ceramic dipping cup of พริกน้ำปลา (fish sauce with sliced red/green chilies & garlic). */
export function prikNamPla(w = 0.82) {
  const g = new THREE.Group();
  const porcelain = kept('white_ceramic_cup', () => new THREE.MeshPhysicalMaterial({
    color: '#f3eee4', roughness: 0.18, clearcoat: 0.82, clearcoatRoughness: 0.12, envMapIntensity: 1.15,
  }));
  const bowl = pieceOf('ramekin');
  if (bowl) {
    const h = bowl[0].boundingBox ?? (bowl[0].computeBoundingBox(), bowl[0].boundingBox);
    const o = new THREE.Mesh(bowl[0], porcelain);
    o.scale.setScalar(w); o.position.y = -h.min.y * w; o.castShadow = o.receiveShadow = true;
    g.add(tagged(o, 'tool:ramekin'));
  } else {
    // Clean lathe porcelain dipping cup fallback until ramekin.glb arrives
    const pts = [[0.001, 0], [0.34, 0], [0.42, 0.14], [0.48, 0.34], [0.5, 0.42], [0.45, 0.42], [0.41, 0.3], [0.34, 0.1], [0.001, 0.08]].map(([x, y]) => new THREE.Vector2(x, y));
    const o = new THREE.Mesh(kept('pnp_cup_fb', () => new THREE.LatheGeometry(pts, 40)), porcelain);
    o.scale.setScalar(w); o.castShadow = o.receiveShadow = true;
    g.add(tagged(o, 'tool:ramekin'));
  }
  const poolGeo = kept('pnp_pool_geo', () => new THREE.CircleGeometry(0.41, 36).rotateX(-Math.PI / 2));
  const poolMat = kept('pnp_pool_mat', () => new THREE.MeshPhysicalMaterial({
    map: prikNamPlaMap(), roughness: 0.14, clearcoat: 0.72, clearcoatRoughness: 0.09, envMapIntensity: 0.65,
  }));
  const pool = new THREE.Mesh(poolGeo, poolMat); pool.scale.setScalar(w); pool.position.y = w * 0.31; pool.receiveShadow = true; g.add(pool);

  const bitsMat = kept('pnp_bits_mat', () => new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.18, clearcoat: 0.9, clearcoatRoughness: 0.08, envMapIntensity: 1.3,
  }));
  const bits = new THREE.Mesh(prikBitsGeo(), bitsMat); bits.scale.setScalar(w); bits.position.y = w * 0.312; bits.receiveShadow = true; g.add(bits);
  return tagged(g, 'item:chili');
}

/** A delicate bright-green fresh holy basil sprig perched on top of the krapao mound. */
export function freshBasilSprig() {
  const g = new THREE.Group();
  const leafGeo = kept('krapao_leaf_geo', () => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.bezierCurveTo(0.24, 0.12, 0.34, 0.42, 0.22, 0.72);
    sh.bezierCurveTo(0.13, 0.88, 0.05, 0.96, 0, 1.0);
    sh.bezierCurveTo(-0.05, 0.96, -0.13, 0.88, -0.22, 0.72);
    sh.bezierCurveTo(-0.34, 0.42, -0.24, 0.12, 0, 0);
    const e = new THREE.ShapeGeometry(sh, 10), p = e.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const cup = Math.abs(x) * 0.22 - y * y * 0.18 + Math.sin(y * 12) * 0.015;
      p.setXYZ(i, x, cup, y);
    }
    e.computeVertexNormals(); return e;
  });
  const m = kept('krapao_fresh_basil_mat', () => new THREE.MeshPhysicalMaterial({
    color: '#348822', roughness: 0.34, clearcoat: 0.36, clearcoatRoughness: 0.26, side: THREE.DoubleSide,
  }));
  for (const [ry, rx, s, dy] of [[0.2, 0.22, 0.24, 0], [2.3, 0.25, 0.22, 0.008], [-1.9, 0.22, 0.21, 0.012], [1.1, -0.08, 0.16, 0.024], [-0.9, -0.1, 0.15, 0.028]]) {
    const o = new THREE.Mesh(leafGeo, m); o.scale.setScalar(s); o.rotation.set(rx, ry, 0, 'YXZ'); o.position.y = dy; o.castShadow = o.receiveShadow = true; g.add(o);
  }
  return tagged(g, 'item:basil');
}

/** Places the prik nam pla dipping cup and Thai stainless fork & spoon cleanly beside the Pad Krapao plate. */
export function krapaoSides(g) {
  // 1. Prik nam pla dipping cup (top-right beside the plate, matching reference photo 1)
  const pnp = place('prik_nam_pla', { x: 2.26, z: -1.16, size: 0.84 });
  if (!pnp.off) {
    const cup = prikNamPla(pnp.size);
    cup.position.set(pnp.x, 0, pnp.z);
    cup.name = 'side'; cup.userData.put = 'prik_nam_pla';
    g.add(cup);
  }
  // 2. Stainless steel fork & spoon side by side on the right (handles facing the diner, matching reference photo 1)
  const layCutlery = () => {
    const p = partsOf('cutlery'); if (!p) return;
    if (g.children.some((c) => c.userData.put === 'fork' || c.userData.put === 'spoon')) return;
    const steel = kept('krapao_steel', () => new THREE.MeshStandardMaterial({ color: '#d8dde2', metalness: 1, roughness: 0.18, envMapIntensity: 1.3 }));
    for (const [k, x, z, turn, size] of [['fork', 2.22, 0.66, -0.26, 4.4], ['spoon', 2.58, 0.82, -0.26, 4.4]]) {
      const part = p[k]; if (!part) continue;
      const at = place(k, { x, z, turn, size }); if (at.off) continue;
      const geo = kept('kp_c_' + k, () => { const e = part.clone(); e.computeBoundingBox(); const c = e.boundingBox.getCenter(new THREE.Vector3()); e.translate(-c.x, -e.boundingBox.min.y, -c.z); e.computeBoundingBox(); return e; });
      const o = new THREE.Mesh(geo, steel);
      o.scale.setScalar(at.size); o.rotation.y = at.turn; o.position.set(at.x, 0.002, at.z);
      o.castShadow = o.receiveShadow = true; o.name = 'side'; o.userData.put = k; o.userData.piece = k; o.userData.tone = 'tool:' + k;
      g.add(o);
    }
  };
  layCutlery();
  if (!partsOf('cutlery')) loadShapes(['cutlery']).then(layCutlery);
  if (!pieceOf('ramekin')) loadModels(['ramekin']);
}
