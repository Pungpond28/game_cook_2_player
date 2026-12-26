// Dedicated 3D elements for Pad Krapao: crispy-edged Thai fried egg, prik nam pla dipping cup, fresh basil crown, and Thai fork & spoon.
import * as THREE from 'three';
import { partsOf, pieceOf, loadShapes, loadModels } from './assets.js';
import { place } from './plating.js';
import { tagged } from './tone.js';

const TAU = Math.PI * 2;
const store = new Map(), kept = (k, fn) => { if (!store.has(k)) store.set(k, fn()); return store.get(k); };
const hash = (a, b, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/** Procedural 512x512 color, bump, and roughness maps for an authentic Thai crispy-edged fried egg (bright puffy white + thin golden lacy rim). */
const crispyEggMaps = () => kept('thai_egg_maps_v3', () => {
  const S = 512, H = S / 2;
  const col = document.createElement('canvas'), bmp = document.createElement('canvas'), rgh = document.createElement('canvas');
  col.width = col.height = bmp.width = bmp.height = rgh.width = rgh.height = S;
  const cx = col.getContext('2d'), bx = bmp.getContext('2d'), rx = rgh.getContext('2d');

  // 85% clean creamy-white puffy egg white, transitioning ONLY at the thin outer 15% rim into golden-toasted lacy edge
  const g = cx.createRadialGradient(H, H, H * 0.12, H, H, H * 0.99);
  g.addColorStop(0.0, '#ffffff');
  g.addColorStop(0.62, '#fdfaf2');
  g.addColorStop(0.76, '#f6ebd4');
  g.addColorStop(0.85, '#e5ad52');
  g.addColorStop(0.93, '#bc6d1e');
  g.addColorStop(1.0, '#7d390b');
  cx.fillStyle = g; cx.fillRect(0, 0, S, S);

  // Roughness: silky glossy cooked white inside, crisp drier lacy edge outside
  const rg = rx.createRadialGradient(H, H, H * 0.18, H, H, H);
  rg.addColorStop(0.0, '#2c2c2c');
  rg.addColorStop(0.72, '#3e3e3e');
  rg.addColorStop(0.88, '#7a7a7a');
  rg.addColorStop(1.0, '#a0a0a0');
  rx.fillStyle = rg; rx.fillRect(0, 0, S, S);

  // Neutral grey height base
  bx.fillStyle = '#808080'; bx.fillRect(0, 0, S, S);

  // Soft white puffy oil bubbles across the white + delicate golden fried blisters ONLY along the thin outer edge
  for (let i = 0; i < 240; i++) {
    const a = hash(i, 1.3, 4.1) * TAU;
    const rho = 0.28 + Math.pow(hash(i, 2.7, 8.9), 0.65) * 0.7;
    const x = H + Math.cos(a) * rho * H, y = H + Math.sin(a) * rho * H;
    const rad = rho > 0.78 ? 5 + hash(i, 5.1, 2.2) * 12 : 5 + hash(i, 6.4, 3.3) * 14;
    const crisp = clamp((rho - 0.77) / 0.2, 0, 1);

    const bg = cx.createRadialGradient(x - rad * 0.2, y - rad * 0.2, rad * 0.08, x, y, rad);
    if (crisp > 0.15) {
      bg.addColorStop(0, `rgba(252, 224, 152, ${0.55 * crisp})`);
      bg.addColorStop(0.6, `rgba(196, 114, 30, ${0.62 * crisp})`);
      bg.addColorStop(1, `rgba(116, 52, 12, ${0.52 * crisp})`);
    } else {
      bg.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
      bg.addColorStop(0.65, 'rgba(244, 236, 220, 0.35)');
      bg.addColorStop(1, 'rgba(226, 212, 188, 0)');
    }
    cx.fillStyle = bg; cx.beginPath(); cx.arc(x, y, rad, 0, TAU); cx.fill();

    const hb = bx.createRadialGradient(x, y, 0, x, y, rad);
    hb.addColorStop(0, `rgba(245, 245, 245, ${0.42 + 0.35 * crisp})`);
    hb.addColorStop(0.68, `rgba(160, 160, 160, ${0.24 + 0.2 * crisp})`);
    hb.addColorStop(1, 'rgba(85, 85, 85, 0)');
    bx.fillStyle = hb; bx.beginPath(); bx.arc(x, y, rad, 0, TAU); bx.fill();
  }

  // Fine crispy golden speckles tightly around the outermost 12% border
  for (let i = 0; i < 160; i++) {
    const a = hash(i, 9.1, 3.7) * TAU, rho = 0.85 + hash(i, 4.4, 7.2) * 0.14;
    const x = H + Math.cos(a) * rho * H, y = H + Math.sin(a) * rho * H;
    const sz = 2 + hash(i, 3.2, 6.8) * 5.5;
    cx.fillStyle = i % 3 ? 'rgba(154, 74, 16, 0.52)' : 'rgba(98, 42, 8, 0.48)';
    cx.beginPath(); cx.ellipse(x, y, sz * 1.4, sz * 0.7, a, 0, TAU); cx.fill();
  }

  const map = new THREE.CanvasTexture(col), bump = new THREE.CanvasTexture(bmp), rough = new THREE.CanvasTexture(rgh);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = bump.anisotropy = rough.anisotropy = 8;
  return [map, bump, rough];
});

/** Procedural rich orange-gold gradient for a runny Thai fried-egg yolk with a soft milky-white base blend. */
const yolkTex = () => kept('thai_yolk_tex_v2', () => {
  const S = 256, H = S / 2, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = S;
  const g = x.createRadialGradient(H * 0.88, H * 0.86, 10, H, H, H);
  g.addColorStop(0.0, '#ffc430');
  g.addColorStop(0.45, '#ff9c10');
  g.addColorStop(0.76, '#f47b08');
  g.addColorStop(0.91, '#f7b964');
  g.addColorStop(1.0, '#fdf5e4');
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
});

/** Sculpted crispy-edged Thai street-food fried egg (ไข่ดาวขอบกรอบ ไข่แดงเยิ้ม) as a true thick puffy 3D pillow volume (never paper-thin!). */
export function thaiFriedEgg() {
  const g = new THREE.Group();
  const whiteGeo = kept('thai_egg_white_geo_v4', () => {
    const rings = 24, segs = 76, pos = [], uv = [], idx = [];
    const lobeOf = (a) => 1 + 0.052 * Math.sin(a * 3 + 0.7) + 0.038 * Math.sin(a * 5 - 1.1) + 0.028 * Math.cos(a * 8 + 2.3) + 0.02 * Math.sin(a * 13 + 0.4);
    // Top puffy surface: thick plump white dome (0.175 high!) with blister puffs and rolled crispy golden rim
    pos.push(0, 0.175, 0); uv.push(0.5, 0.5);
    for (let r = 1; r <= rings; r++) {
      const rho = r / rings;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * TAU, R = 0.65 * rho * lobeOf(a);
        const x = Math.cos(a) * R, z = Math.sin(a) * R;
        // Thick fluffy pillow body (stays plump out to rho=0.82, then rounds smoothly down to a crispy thick fried rim)
        const body = 0.145 * Math.pow(Math.max(0, 1 - Math.pow(rho, 3.2)), 0.48);
        const collar = 0.032 * Math.exp(-(((rho - 0.44) / 0.18) ** 2));
        const blister = Math.sin(rho * 15 + a * 3) * Math.cos(a * 7 - rho * 10) * 0.016 * Math.sin(rho * Math.PI);
        const crispEdge = rho > 0.8 ? ((rho - 0.8) / 0.2) ** 2 * (0.036 + 0.018 * Math.sin(a * 11 + 1.2)) : 0;
        const y = 0.045 + body + collar + blister + crispEdge;
        pos.push(x, y, z);
        uv.push(0.5 + Math.cos(a) * rho * 0.495, 0.5 + Math.sin(a) * rho * 0.495);
      }
    }
    for (let s = 0; s < segs; s++) idx.push(0, 1 + (s + 1) % segs, 1 + s);
    for (let r = 0; r < rings - 1; r++) for (let s = 0; s < segs; s++) {
      const a = 1 + r * segs + s, b = 1 + r * segs + (s + 1) % segs, c = a + segs, d = b + segs;
      idx.push(a, b, c, b, d, c);
    }
    // Rounded thick outer skirt wall (gives the fried egg real 3D puffed thickness from every side angle!)
    const rimStart = pos.length / 3, topRim = 1 + (rings - 1) * segs;
    for (let s = 0; s < segs; s++) {
      const a = (s / segs) * TAU, R = 0.635 * lobeOf(a);
      const x = Math.cos(a) * R, z = Math.sin(a) * R;
      pos.push(x, 0.012, z);
      uv.push(0.5 + Math.cos(a) * 0.495, 0.5 + Math.sin(a) * 0.495);
    }
    for (let s = 0; s < segs; s++) {
      const a = topRim + s, b = topRim + (s + 1) % segs, c = rimStart + s, d = rimStart + (s + 1) % segs;
      idx.push(a, b, c, b, d, c);
    }
    const e = new THREE.BufferGeometry();
    e.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    e.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    e.setIndex(idx); e.computeVertexNormals(); return e;
  });

  const [map, bumpMap, roughnessMap] = crispyEggMaps();
  const whiteMat = kept('thai_egg_white_mat_v4', () => new THREE.MeshPhysicalMaterial({
    map, bumpMap, bumpScale: 0.052, roughnessMap, roughness: 0.68,
    clearcoat: 0.52, clearcoatRoughness: 0.22, envMapIntensity: 1.05, side: THREE.DoubleSide,
  }));
  const w = new THREE.Mesh(whiteGeo, whiteMat); w.castShadow = w.receiveShadow = true; g.add(w);

  // Plump glossy runny orange yolk smoothly nestled into the thick puffy white pillow
  const yolkGeo = kept('thai_egg_yolk_geo_v3', () => {
    const e = new THREE.SphereGeometry(0.275, 36, 20, 0, TAU, 0, Math.PI * 0.52);
    const p = e.attributes.position, u = e.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      p.setXYZ(i, x * 1.04, y * 0.52, z * 0.98);
      u.setXY(i, 0.5 + x / 0.58, 0.5 + z / 0.58);
    }
    e.computeVertexNormals(); return e;
  });
  const yolkMat = kept('thai_egg_yolk_mat_v2', () => new THREE.MeshPhysicalMaterial({
    map: yolkTex(), roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 1.35,
  }));
  const yk = new THREE.Mesh(yolkGeo, yolkMat); yk.position.set(-0.03, 0.165, -0.02); yk.castShadow = yk.receiveShadow = true; g.add(yk);

  // Delicate silky semi-translucent egg-white veil blending the base of the yolk into the fluffy white
  const veilGeo = kept('thai_egg_veil_geo_v2', () => {
    const e = new THREE.RingGeometry(0.18, 0.34, 36).rotateX(-Math.PI / 2);
    const p = e.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z);
      p.setY(i, r < 0.23 ? 0.048 : 0.008);
    }
    e.computeVertexNormals(); return e;
  });
  const veilMat = kept('thai_egg_veil_mat', () => new THREE.MeshPhysicalMaterial({
    color: '#fffdf7', roughness: 0.22, clearcoat: 0.7, transparent: true, opacity: 0.42, depthWrite: false,
  }));
  const vl = new THREE.Mesh(veilGeo, veilMat); vl.position.set(-0.03, 0.18, -0.02); g.add(vl);

  return tagged(g, 'item:fried_egg');
}

/** Fine crinkly ground-meat micro-grain bump texture so stir-fried minced pork reads as real meat fibers, never smooth beans. */
const meatGrainTex = () => kept('krapao_meat_grain_tex', () => {
  const S = 128, c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = c.height = S;
  x.fillStyle = '#808080'; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 1600; i++) {
    const px = hash(i, 1.7, 3.1) * S, py = hash(i, 4.3, 8.2) * S, sz = 1 + hash(i, 6.1, 2.4) * 3.5;
    const v = Math.round(70 + hash(i, 9.2, 5.5) * 130);
    x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(px, py, sz, sz * 0.8);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t;
});

/** Organic crinkly sculpted minced-meat crumb geometry (irregular ground-pork bite, never smooth beans). */
const morselGeo = () => kept('krapao_morsel_geo_v3', () => {
  const g = new THREE.IcosahedronGeometry(0.048, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + 0.3 * Math.sin(x * 65 + z * 49) * Math.cos(y * 57 - x * 41) + 0.16 * Math.sin(z * 83 + y * 37);
    p.setXYZ(i, x * k * 1.18, y * k * 0.86, z * k * 0.95);
  }
  g.computeVertexNormals(); return g;
});

/** Multi-lobed hand-minced meat clump (3 crinkly pieces fused together like real stir-fried หมูสับ!). */
const clumpGeo = () => kept('krapao_clump_geo_v2', () => {
  const base = morselGeo(), parts = [
    base.clone().scale(1.12, 0.96, 1.04),
    base.clone().scale(0.84, 0.9, 0.8).rotateY(1.2).translate(0.04, 0.012, 0.018),
    base.clone().scale(0.72, 0.78, 0.74).rotateX(0.9).translate(-0.034, 0.016, -0.022),
  ];
  const pos = [], norm = [], uv = [], idx = [];
  let off = 0;
  for (const g of parts) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, ix = g.index;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      norm.push(n.getX(i), n.getY(i), n.getZ(i));
      uv.push(u ? u.getX(i) : p.getX(i) * 8 + 0.5, u ? u.getY(i) : p.getZ(i) * 8 + 0.5);
    }
    if (ix) for (let i = 0; i < ix.count; i++) idx.push(off + ix.getX(i));
    else for (let i = 0; i < p.count; i++) idx.push(off + i);
    off += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.setIndex(idx); out.computeVertexNormals(); return out;
});

/** Crumpled glossy wilted holy basil leaf blade with natural green vein highlights for stir-fried Pad Krapao. */
const wiltedBasilGeo = () => kept('krapao_wilted_basil_geo_v2', () => {
  const g = new THREE.PlaneGeometry(0.21, 0.14, 7, 5), p = g.attributes.position, c = [];
  const leafDark = new THREE.Color('#276a1e'), leafMid = new THREE.Color('#3b8d2b'), veinLight = new THREE.Color('#6db84a'), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), nx = x / 0.105, ny = y / 0.07;
    const pinch = Math.max(0.06, Math.cos(nx * Math.PI * 0.47));
    const wave = 0.016 * Math.sin(nx * 6.5 + ny * 4) + 0.028 * (nx * nx + ny * ny * 0.7);
    p.setXYZ(i, x, wave, y * pinch);
    const vein = Math.exp(-Math.abs(ny) * 5.5) * 0.55;
    tmp.copy(leafDark).lerp(leafMid, 0.4 + 0.45 * (1 - Math.abs(nx))).lerp(veinLight, vein);
    c.push(tmp.r, tmp.g, tmp.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals(); return g;
});

/** Curved glossy sliced/torn red chili strip with subtle pale inner seed edge for Pad Krapao. */
const tornChiliGeo = () => kept('krapao_torn_chili_geo_v2', () => {
  const g = new THREE.CapsuleGeometry(0.024, 0.115, 5, 10), p = g.attributes.position, c = [];
  const redOut = new THREE.Color('#d41b11'), redDeep = new THREE.Color('#9c1008'), innerSeed = new THREE.Color('#f7d098'), tmp = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    p.setXYZ(i, x * 1.25 + y * y * 0.48, y, z * 0.58);
    tmp.copy(z > 0.008 ? redOut : redDeep);
    if (z < -0.009 && Math.abs(y) < 0.045) tmp.lerp(innerSeed, 0.45);
    c.push(tmp.r, tmp.g, tmp.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.rotateZ(Math.PI / 2); g.computeVertexNormals(); return g;
});

// Cohesive warm caramelized Thai stir-fried meat tones (matching rfkhoe.jpg / r89k77.jpg / z2hid9.jpg)
const MEAT_PALETTE = {
  pork_mince: ['#9d6b43', '#ab784e', '#8c5c36', '#b6855b', '#7f502d'],
  chicken_mince: ['#b88858', '#c69868', '#a37446', '#d0a476', '#926539'],
  beef_mince: ['#6e4124', '#7e4d2d', '#5c331a', '#8c5836', '#4d2913'],
};

/** Photorealistic juicy wok-hei Pad Krapao stir-fry mound: tall piled (พูนๆ) uneven crinkly minced meat chunks & clumps, realistic glossy emerald wilted holy basil, bright crimson chili strips, and golden garlic. */
export function krapaoMound(meat = 'pork_mince', cutS = 1, soy = 2.5, size = 1) {
  const g = new THREE.Group(), pal = MEAT_PALETTE[meat] ?? MEAT_PALETTE.pork_mince;
  const darkK = clamp(soy / 4.5, 0, 1), R = 0.72 * size, H = 0.58 * size;
  const domeY = (r) => H * Math.pow(Math.max(0, 1 - (r / R) ** 2), 0.58);

  // Small hidden inner support core strictly tucked deep inside the pile so zero smooth shell ever peeks out!
  const coreGeo = kept('krapao_core_geo_v3', () => new THREE.SphereGeometry(1, 18, 12, 0, TAU, 0, Math.PI * 0.5));
  const coreCol = new THREE.Color(pal[4]).multiplyScalar(0.76 - darkK * 0.1);
  const coreMat = new THREE.MeshStandardMaterial({ color: coreCol, roughness: 0.55 });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.scale.set(R * 0.62, H * 0.52, R * 0.6); core.position.y = 0.08; core.receiveShadow = true;
  g.add(tagged(core, 'item:sauce_mix'));

  const pieceS = clamp(cutS, 0.58, 1.25) * size;
  const meatMat = kept('krapao_meat_mat_v3', () => new THREE.MeshPhysicalMaterial({
    color: '#ffffff', bumpMap: meatGrainTex(), bumpScale: 0.032, roughness: 0.44, clearcoat: 0.18, clearcoatRoughness: 0.34, envMapIntensity: 0.9,
  }));
  const o = new THREE.Object3D(), col = new THREE.Color();

  // Layer 1: 140 uneven multi-lobed hand-minced pork clumps building a tall organic heaped silhouette (พูนๆ!)
  const nClump = Math.round(140 / clamp(cutS, 0.78, 1.15));
  const ic = new THREE.InstancedMesh(clumpGeo(), meatMat, nClump);
  for (let i = 0; i < nClump; i++) {
    const a = i * 2.39996 + hash(i, 2.3, 4.7) * 0.45;
    const rad = Math.sqrt((i + 0.18) / nClump) * R * (0.88 + 0.14 * Math.sin(a * 3 + 0.5));
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.94;
    const baseH = domeY(Math.min(R * 0.98, Math.hypot(x, z)));
    const y = 0.095 + baseH * (0.68 + hash(i, 6.1, 2.8) * 0.38);
    o.position.set(x, y, z);
    o.rotation.set(hash(i, 1.4, 7.2) * TAU, hash(i, 5.5, 3.1) * TAU, hash(i, 8.9, 4.4) * TAU);
    const sc = (0.72 + Math.pow(hash(i, 3.7, 8.1), 0.9) * 0.72) * pieceS;
    o.scale.set(sc * (0.86 + hash(i, 4.2, 1.9) * 0.36), sc * (0.82 + hash(i, 7.6, 5.3) * 0.34), sc * (0.86 + hash(i, 2.8, 9.4) * 0.36));
    o.updateMatrix(); ic.setMatrixAt(i, o.matrix);
    col.set(pal[i % pal.length]).multiplyScalar(0.98 - darkK * 0.1 + (hash(i, 9.1, 3.2) - 0.5) * 0.14);
    ic.setColorAt(i, col);
  }
  ic.castShadow = ic.receiveShadow = true; ic.instanceMatrix.needsUpdate = true;
  if (ic.instanceColor) ic.instanceColor.needsUpdate = true;
  g.add(tagged(ic, 'item:' + meat));

  // Layer 2: 340 uneven medium & fine minced pork crumbles blanketing the entire mound & outer skirt down to the plate
  const nSmall = Math.round(340 / clamp(cutS, 0.72, 1.15));
  const im = new THREE.InstancedMesh(morselGeo(), meatMat, nSmall);
  for (let i = 0; i < nSmall; i++) {
    const skirt = i >= nSmall - 90;
    const a = i * 2.39996 + 0.5 + hash(i, 1.1, 3.3) * 0.4;
    const rad = skirt ? R * (0.66 + hash(i, 8.1, 2.7) * 0.4) : Math.sqrt((i + 0.25) / (nSmall - 90)) * R * (0.94 + 0.14 * Math.sin(a * 4 + 1.1));
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.94;
    const baseH = domeY(Math.min(R * 0.99, Math.hypot(x, z)));
    const y = skirt ? 0.085 + hash(i, 3.3, 7.1) * 0.14 : 0.095 + baseH * (0.72 + hash(i, 2.5, 6.1) * 0.36);
    o.position.set(x, y, z);
    o.rotation.set(hash(i, 4.1, 2.2) * TAU, hash(i, 7.3, 1.9) * TAU, hash(i, 3.8, 8.4) * TAU);
    const sc = (0.48 + Math.pow(hash(i, 5.7, 9.2), 1.15) * 0.76) * pieceS;
    o.scale.set(sc * (0.82 + hash(i, 2.1, 4.9) * 0.42), sc * (0.78 + hash(i, 6.2, 3.1) * 0.36), sc * (0.82 + hash(i, 8.4, 1.7) * 0.4));
    o.updateMatrix(); im.setMatrixAt(i, o.matrix);
    col.set(pal[(i + 2) % pal.length]).multiplyScalar(0.98 - darkK * 0.1 + (hash(i, 9.5, 2.3) - 0.5) * 0.16);
    im.setColorAt(i, col);
  }
  im.castShadow = im.receiveShadow = true; im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  g.add(tagged(im, 'item:' + meat));

  // 72 realistic glossy vibrant leaf-green wilted holy basil leaves tucked throughout the tall pork mound
  const basilMat = kept('krapao_basil_mat_v2', () => new THREE.MeshPhysicalMaterial({
    color: '#ffffff', vertexColors: true, roughness: 0.24, clearcoat: 0.58, clearcoatRoughness: 0.18, side: THREE.DoubleSide, envMapIntensity: 1.1,
  }));
  const bm = new THREE.InstancedMesh(wiltedBasilGeo(), basilMat, 72);
  for (let i = 0; i < 72; i++) {
    const a = i * 2.39996 + 0.9 + hash(i, 3.1, 5.7) * 0.4;
    const rad = Math.sqrt((i + 0.25) / 72) * R * 0.9;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.94;
    const y = 0.115 + domeY(Math.min(R * 0.96, Math.hypot(x, z))) * (0.86 + hash(i, 4.8, 2.1) * 0.22);
    o.position.set(x, y, z);
    o.rotation.set((hash(i, 1.7, 8.3) - 0.5) * 1.15, hash(i, 6.1, 3.4) * TAU, (hash(i, 9.2, 4.5) - 0.5) * 0.95);
    const sc = (0.76 + hash(i, 2.9, 7.6) * 0.62) * size;
    o.scale.set(sc, sc, sc); o.updateMatrix(); bm.setMatrixAt(i, o.matrix);
    const v = 0.88 + hash(i, 2.1, 8.4) * 0.24;
    col.setRGB(v * (0.94 + hash(i, 7.1, 1.2) * 0.1), v * 1.05, v * (0.9 + hash(i, 4.3, 2.9) * 0.1));
    bm.setColorAt(i, col);
  }
  bm.castShadow = bm.receiveShadow = true; bm.instanceMatrix.needsUpdate = true;
  if (bm.instanceColor) bm.instanceColor.needsUpdate = true;
  g.add(tagged(bm, 'item:basil'));

  // 32 glossy bright-red diagonal sliced/torn chilies tucked naturally among the meat & basil
  const chiliMat = kept('krapao_chili_mat_v2', () => new THREE.MeshPhysicalMaterial({
    color: '#ffffff', vertexColors: true, roughness: 0.16, clearcoat: 0.84, clearcoatRoughness: 0.1, envMapIntensity: 1.25,
  }));
  const cm = new THREE.InstancedMesh(tornChiliGeo(), chiliMat, 32);
  for (let i = 0; i < 32; i++) {
    const a = i * 2.39996 + 1.7 + hash(i, 5.2, 1.8) * 0.45;
    const rad = Math.sqrt((i + 0.35) / 32) * R * 0.9;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.94;
    const y = 0.12 + domeY(Math.min(R * 0.96, Math.hypot(x, z))) * (0.9 + hash(i, 3.4, 7.9) * 0.18);
    o.position.set(x, y, z);
    o.rotation.set((hash(i, 8.2, 2.6) - 0.5) * 0.95, hash(i, 2.3, 9.1) * TAU, (hash(i, 4.7, 6.3) - 0.5) * 0.85);
    const sc = (0.78 + hash(i, 6.8, 3.5) * 0.58) * size;
    o.scale.set(sc, sc, sc); o.updateMatrix(); cm.setMatrixAt(i, o.matrix);
  }
  cm.castShadow = cm.receiveShadow = true; cm.instanceMatrix.needsUpdate = true;
  g.add(tagged(cm, 'item:chili'));

  // 28 golden sautéed garlic morsels peeking through the caramelized meat
  const garMat = kept('krapao_garlic_mat', () => new THREE.MeshPhysicalMaterial({
    color: '#f2cf82', roughness: 0.24, clearcoat: 0.55, clearcoatRoughness: 0.18,
  }));
  const gm = new THREE.InstancedMesh(morselGeo(), garMat, 28);
  for (let i = 0; i < 28; i++) {
    const a = i * 2.39996 + 2.4 + hash(i, 7.7, 2.2) * 0.4;
    const rad = Math.sqrt((i + 0.35) / 28) * R * 0.86;
    const x = Math.cos(a) * rad, z = Math.sin(a) * rad * 0.94;
    const y = 0.125 + domeY(Math.min(R * 0.95, Math.hypot(x, z))) * (0.92 + hash(i, 1.4, 6.8) * 0.16);
    o.position.set(x, y, z);
    o.rotation.set(hash(i, 3.9, 5.1) * TAU, hash(i, 8.8, 2.4) * TAU, hash(i, 6.3, 7.2) * TAU);
    const sc = (0.44 + hash(i, 4.1, 8.9) * 0.34) * size;
    o.scale.set(sc * 1.18, sc * 0.62, sc * 0.92); o.updateMatrix(); gm.setMatrixAt(i, o.matrix);
  }
  gm.castShadow = gm.receiveShadow = true; gm.instanceMatrix.needsUpdate = true;
  g.add(tagged(gm, 'item:garlic'));

  return g;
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
