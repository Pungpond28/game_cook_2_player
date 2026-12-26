// Turns any downloaded .glb into what the game loads: one mesh, its parts in place, one picture for the colour. Nothing is thinned out.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
const bytes = (c, type, q) => new Promise((ok) => c.toBlob(async (b) => ok(new Uint8Array(await b.arrayBuffer())), type, q));
/** @returns {{glb: Uint8Array, triangles: number, materials: number}} `up`: the axis that points up in the file ('y', 'z' or 'x'). */
export async function convert(buffer, up = 'y') {
  // copied first: the file comes from the page around this one, and the loader only knows buffers of its own window
  const { scene, parser } = await new GLTFLoader().parseAsync(new Uint8Array(new Uint8Array(buffer)).buffer, '').catch((e) => { throw Error(/draco|meshopt|ktx|basis/i.test(e.message) ? 'ไฟล์นี้บีบอัดแบบที่ยังอ่านไม่ได้ ให้โหลดแบบ glb ธรรมดา' : 'อ่านไฟล์ไม่ได้: ' + e.message); });
  // older files keep their colour in an extension the loader no longer reads
  for (const [m, at] of parser.associations) {
    const old = m.isMaterial && parser.json.materials?.[at.materials]?.extensions?.KHR_materials_pbrSpecularGlossiness; if (!old) continue;
    m.metalness = 0; m.roughness = 1 - (old.glossinessFactor ?? 1); if (old.diffuseFactor) m.color.setRGB(...old.diffuseFactor.slice(0, 3), THREE.LinearSRGBColorSpace);
    if (old.diffuseTexture) await parser.assignTexture(m, 'map', old.diffuseTexture, THREE.SRGBColorSpace);
  }
  scene.rotation.set(up === 'z' ? -Math.PI / 2 : 0, 0, up === 'x' ? Math.PI / 2 : 0); scene.updateMatrixWorld(true);
  const runs = []; scene.traverse((o) => { if (!o.isMesh || !o.visible) return; const g = o.geometry, n = (g.index ?? g.attributes.position).count, l = Array.isArray(o.material) ? g.groups.map((r) => [o.material[r.materialIndex], r.start, Math.min(r.count, n - r.start)]) : [[o.material, 0, n]]; for (const [m, from, count] of l) if (m && count > 2) runs.push({ o, m, from, count }); });
  if (!runs.length) throw Error('ไม่พบรูปทรงในไฟล์นี้');
  const mats = [...new Set(runs.map((r) => r.m))], side = Math.ceil(Math.sqrt(mats.length)), biggest = Math.max(256, ...mats.map((m) => Math.max(m.map?.image?.width ?? 0, m.map?.image?.height ?? 0))), cell = Math.min(2048, side * biggest) / side | 0, pad = mats.length > 1 ? 4 : 0;
  const c = canvas(cell * side, cell * side), x = c.getContext('2d'); let clear = false;
  mats.forEach((m, i) => { // a tile that repeats is drawn as often as its uvs need
    const uv = { x0: 0, x1: 1, y0: 0, y1: 1 }; if (m.map) for (const r of runs) if (r.m === m && r.o.geometry.attributes.uv) { const a = r.o.geometry.attributes.uv, ix = r.o.geometry.index; for (let j = r.from; j < r.from + r.count; j++) { const q = ix ? ix.getX(j) : j; uv.x0 = Math.min(uv.x0, Math.floor(a.getX(q) + 1e-4)); uv.x1 = Math.max(uv.x1, Math.ceil(a.getX(q) - 1e-4)); uv.y0 = Math.min(uv.y0, Math.floor(a.getY(q) + 1e-4)); uv.y1 = Math.max(uv.y1, Math.ceil(a.getY(q) - 1e-4)); } }
    uv.x1 = Math.min(uv.x1, uv.x0 + 16); uv.y1 = Math.min(uv.y1, uv.y0 + 16);
    const cx = i % side * cell, cy = Math.floor(i / side) * cell, w = (cell - pad * 2) / (uv.x1 - uv.x0), h = (cell - pad * 2) / (uv.y1 - uv.y0); m.userData.cell = { cx, cy, uv }; x.save(); x.beginPath(); x.rect(cx, cy, cell, cell); x.clip();
    const col = '#' + m.color.getHexString(); if (m.map?.image) { for (let a = -1; a <= uv.x1 - uv.x0; a++) for (let b = -1; b <= uv.y1 - uv.y0; b++) x.drawImage(m.map.image, cx + pad + a * w, cy + pad + b * h, w, h); if (col !== '#ffffff') { x.globalCompositeOperation = 'multiply'; x.fillStyle = col; x.fillRect(cx, cy, cell, cell); } } else { x.fillStyle = col; x.fillRect(cx, cy, cell, cell); }
    x.restore(); if (m.alphaTest > 0 || m.transparent) clear = true;
  });
  const total = runs.reduce((a, r) => a + r.count, 0), pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), tex = new Float32Array(total * 2), v = new THREE.Vector3(), N = new THREE.Matrix3(); let at = 0;
  for (const { o, m, from, count } of runs) {
    const g = o.geometry; if (!g.attributes.normal) g.computeVertexNormals(); N.getNormalMatrix(o.matrixWorld); const flip = o.matrixWorld.determinant() < 0, { cx, cy, uv } = m.userData.cell;
    for (let j = 0; j < count - count % 3; j++) {
      const s = flip ? j - j % 3 + [0, 2, 1][j % 3] : j, q = g.index ? g.index.getX(from + s) : from + s;
      o.getVertexPosition(q, v).applyMatrix4(o.matrixWorld).toArray(pos, at * 3); v.fromBufferAttribute(g.attributes.normal, q).applyMatrix3(N).normalize().toArray(nor, at * 3);
      const u = g.attributes.uv ? g.attributes.uv.getX(q) : 0.5, w = g.attributes.uv ? g.attributes.uv.getY(q) : 0.5; tex[at * 2] = (cx + pad + (u - uv.x0) / (uv.x1 - uv.x0) * (cell - pad * 2)) / c.width; tex[at * 2 + 1] = (cy + pad + (w - uv.y0) / (uv.y1 - uv.y0) * (cell - pad * 2)) / c.height; at++;
    }
  }
  // points used by several triangles are kept once
  const map = new Map(), index = new Uint32Array(at), keep = []; for (let i = 0; i < at; i++) { const k = [...pos.subarray(i * 3, i * 3 + 3), ...nor.subarray(i * 3, i * 3 + 3), ...tex.subarray(i * 2, i * 2 + 2)].map((n) => Math.round(n * 1e5)).join(); let n = map.get(k); if (n === undefined) { n = keep.length; map.set(k, n); keep.push(i); } index[i] = n; }
  const box = new THREE.Box3(); for (const i of keep) box.expandByPoint(v.fromArray(pos, i * 3)); const mid = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), k = 1 / Math.max(s.x, s.y, s.z, 1e-9);
  const P = new Float32Array(keep.length * 3), Q = new Float32Array(keep.length * 3), T = new Float32Array(keep.length * 2); keep.forEach((i, n) => { for (let a = 0; a < 3; a++) { P[n * 3 + a] = (pos[i * 3 + a] - mid.getComponent(a)) * k; Q[n * 3 + a] = nor[i * 3 + a]; } T[n * 2] = tex[i * 2]; T[n * 2 + 1] = tex[i * 2 + 1]; });
  const img = await bytes(c, clear ? 'image/png' : 'image/jpeg', 0.92), half = s.multiplyScalar(k / 2), mean = (f) => mats.reduce((a, m) => a + (m[f] ?? 0), 0) / mats.length;
  return { glb: pack([P, Q, T, index, img], keep.length, index.length, half, { png: clear, rough: Math.max(0.05, mean('roughness')), metal: mean('metalness') }), triangles: at / 3, materials: mats.length };
}
function pack(parts, points, count, half, { png, rough, metal }) {
  let off = 0; const views = parts.map((p, i) => { const o = { buffer: 0, byteOffset: off, byteLength: p.byteLength, ...(i < 3 ? { target: 34962 } : i === 3 ? { target: 34963 } : {}) }; off += Math.ceil(p.byteLength / 4) * 4; return o; }), h = half.toArray().map((n) => n + 1e-4);
  const json = new TextEncoder().encode(JSON.stringify({
    asset: { version: '2.0', generator: 'cook-duo studio' }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0 }], meshes: [{ primitives: [{ attributes: { POSITION: 0, NORMAL: 1, TEXCOORD_0: 2 }, indices: 3, material: 0 }] }],
    materials: [{ doubleSided: true, ...(png ? { alphaMode: 'MASK', alphaCutoff: 0.4 } : {}), pbrMetallicRoughness: { baseColorTexture: { index: 0 }, roughnessFactor: rough, metallicFactor: metal } }], textures: [{ source: 0, sampler: 0 }], samplers: [{ magFilter: 9729, minFilter: 9987, wrapS: 33071, wrapT: 33071 }], images: [{ bufferView: 4, mimeType: png ? 'image/png' : 'image/jpeg' }],
    accessors: [{ bufferView: 0, componentType: 5126, count: points, type: 'VEC3', min: h.map((n) => -n), max: h }, { bufferView: 1, componentType: 5126, count: points, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: points, type: 'VEC2' }, { bufferView: 3, componentType: 5125, count, type: 'SCALAR' }], bufferViews: views, buffers: [{ byteLength: off }],
  })), jl = Math.ceil(json.length / 4) * 4, out = new Uint8Array(28 + jl + off), d = new DataView(out.buffer);
  [0x46546c67, 2, out.length, jl, 0x4e4f534a].forEach((n, i) => d.setUint32(i * 4, n, true)); out.fill(32, 20, 20 + jl); out.set(json, 20); d.setUint32(20 + jl, off, true); d.setUint32(24 + jl, 0x004e4942, true); parts.forEach((p, i) => out.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), 28 + jl + views[i].byteOffset)); return out;
}
