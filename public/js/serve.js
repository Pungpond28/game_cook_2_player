// Serving: the wok tips the food onto the plate, and the garnish is sprinkled over it piece by piece.
// Everything lands exactly where makePlate() laid it; only the way there is made here.
import * as THREE from 'three';
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3();
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const noise = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const still = (im) => { im.frustumCulled = false; return im.instanceMatrix.array.slice(); }; // where every piece ends up
const rest = (im, end) => { im.instanceMatrix.array.set(end); im.instanceMatrix.needsUpdate = true; };

/** The vessel comes in over the back of the plate, tips, and the food slides over its lip. Returns { time, at(0..1), end() }. */
export function tipOut(plate, vessel, hero) {
  const K = 0.62, [R, H] = vessel?.rim ?? [1.84, 0.93], F = vessel?.floor ?? 0.2, W = Math.min(R * 0.5, (vessel?.r ?? 1.1) * 0.72), g = vessel?.group, time = 2.1, runs = [], solids = [];
  if (g) { for (const x of [vessel.tool, vessel.pestle, vessel.spoon]) if (x) x.visible = false; g.scale.setScalar(K); hero.add(g); }
  plate.updateMatrixWorld(true); const home = plate.matrixWorld.clone().invert();
  plate.children.slice(1).forEach((c) => c.name !== 'leaf' && c.traverse((o) => {
    if (o.isInstancedMesh) runs.push({ im: o, end: still(o), rel: home.clone().multiply(o.matrixWorld), back: home.clone().multiply(o.matrixWorld).invert() });
    else if (o.isMesh) solids.push({ o, s: o.scale.clone() });
  }));
  let top = 0.1; for (const r of runs) { r.y = []; for (let i = 0; i < r.im.count; i++) { P.fromArray(r.end, i * 16 + 12).applyMatrix4(r.rel); r.y.push(P.y); top = Math.max(top, P.y); } }
  // the heap grows as a whole, always covered: a piece that has landed rides up with it to its final place
  const C = new THREE.Vector3(0, Math.min(0.1, ...runs.flatMap((r) => r.y)), 0); if (solids[0]) C.setFromMatrixPosition(solids[0].o.matrixWorld).applyMatrix4(home);
  const wok = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1).multiplyScalar(K), X = new THREE.Vector3(1, 0, 0);
  const place = (s) => { // the vessel at s seconds
    const come = ease(s / 0.35), go = ease((s - 1.6) / 0.5), tilt = ease((s - 0.25) / 0.55) * 1.5 - go * 0.7, shake = s > 0.8 && s < 1.5 ? Math.sin(s * 34) * 0.035 : 0;
    A.set(0, 1.55 + (1 - come) * 0.9 + go * 1.5 + shake, -1.75 - (1 - come) * 1.3 - go * 1.6); Q.setFromAxisAngle(X, tilt); wok.compose(A, Q, ONE); if (g) { g.position.copy(A); g.quaternion.copy(Q); }
  };
  return { time, at(k) {
    const s = k * time, full = runs.length ? clamp((s - 1.02) / 0.78) : ease((s - 0.7) / 0.7), wide = Math.max(0.12, full ** 0.42), high = Math.max(0.02, full ** 0.6);
    for (const { im, end, y, rel, back } of runs) {
      for (let i = 0; i < im.count; i++) {
        const e = noise(i, 1), f = noise(i, 2), h = noise(i, 3), off = 0.5 + 0.75 * clamp(0.2 * y[i] / top + 0.8 * e), slide = (s - off) / 0.22, fall = (s - off - 0.22) / 0.3;
        M.fromArray(end, i * 16); if (full >= 1) { im.setMatrixAt(i, M); continue; }
        M.decompose(P, Q, S); A.copy(P).applyMatrix4(rel); A.set(C.x + (A.x - C.x) * wide, C.y + (A.y - C.y) * high, C.z + (A.z - C.z) * wide);
        if (fall >= 1) { im.setMatrixAt(i, M.compose(A.applyMatrix4(back), Q, S)); continue; }
        const a = f * Math.PI * 2, q = Math.sqrt(h) * W, lipX = Math.cos(a) * q * 0.6; B.set(Math.cos(a) * q, F + 0.06 + 0.2 * q * q + e * 0.3, Math.sin(a) * q);
        if (slide > 0) B.lerp(P.set(lipX, H + 0.05, R * 0.93), ease(slide)); // over the lip
        place(fall > 0 ? off + 0.22 : s); B.applyMatrix4(wok); // it left the lip where the lip was then
        if (fall > 0) { B.x += (A.x - B.x) * fall; B.z += (A.z - B.z) * fall; B.y += (A.y - B.y) * fall * fall; }
        T.setFromAxisAngle(P.set(e - 0.5, f - 0.5, h - 0.5).normalize(), (1 - clamp(fall)) * 5 * e); Q.multiply(T); B.applyMatrix4(back); im.setMatrixAt(i, M.compose(B, Q, S));
      }
      im.instanceMatrix.needsUpdate = true;
    }
    for (const { o, s: z } of solids) { const w = full > 0 ? wide : 1e-4; o.scale.set(z.x * w * 0.96, z.y * high * 0.94, z.z * w * 0.96); }
    place(s); if (g) g.visible = k < 1; return full;
  }, end() { for (const { im, end } of runs) rest(im, end); for (const { o, s } of solids) o.scale.copy(s); g?.removeFromParent(); } };
}

/** Drops the given parts of the plate from above: small pieces one after another, a whole thing in one go with a soft bounce. */
export function sprinkle(parts) {
  const list = parts.map((o) => (o.isInstancedMesh ? { im: o, end: still(o) } : { o, y: o.position.y }));
  return { time: 1.15, at(k) {
    const s = k * 1.15;
    for (const p of list) {
      if (p.o) { const u = s / 0.38; p.o.position.y = p.y + (u < 1 ? (1 - u * u) * 1.7 : u < 1.7 ? 0.07 * Math.sin((u - 1) / 0.7 * Math.PI) : 0); continue; }
      const c = p.im.count; for (let i = 0; i < c; i++) {
        const e = noise(i, 4), f = noise(i, 5), u = clamp((s - 0.62 * (i + e) / c) / 0.42); M.fromArray(p.end, i * 16);
        if (u < 1) { M.decompose(P, Q, S); P.y += (1 - u * u) * (1.7 + e * 0.4); P.x += (1 - u) * (e - 0.5) * 0.3; P.z += (1 - u) * (f - 0.5) * 0.3; Q.multiply(T.setFromAxisAngle(A.set(e - 0.5, 0.4, f - 0.5).normalize(), (1 - u) * 6)); if (u <= 0) S.setScalar(1e-4); M.compose(P, Q, S); }
        p.im.setMatrixAt(i, M);
      }
      p.im.instanceMatrix.needsUpdate = true;
    }
  }, end() { for (const p of list) if (p.o) p.o.position.y = p.y; else rest(p.im, p.end); } };
}
