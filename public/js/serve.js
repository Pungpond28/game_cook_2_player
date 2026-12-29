// Serving: the wok tips the food onto the plate, and the garnish is sprinkled over it piece by piece.
// Everything lands exactly where makePlate() laid it; only the way there is made here.
import * as THREE from 'three';
const M = new THREE.Matrix4(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), T = new THREE.Quaternion(), A = new THREE.Vector3(), B = new THREE.Vector3(), O = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
const noise = (i, k) => { const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
const still = (im) => { im.frustumCulled = false; return im.instanceMatrix.array.slice(); }; // where every piece ends up
const rest = (im, end) => { im.instanceMatrix.array.set(end); im.instanceMatrix.needsUpdate = true; };

const YAW = 1.12, TILT = 1.16, FWD = new THREE.Vector3(Math.sin(YAW), 0, Math.cos(YAW)), TIP = new THREE.Quaternion(), TURN = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), YAW);

/** The vessel comes in from the left, seen from the side, tips towards the right, and the food slides over its lip, helped by the spatula.
 *  Returns { time, at(0..1), end(), near(0..1): how much of the close, low camera, pts: what that camera must show }. */
export function tipOut(plate, vessel, hero) {
  const K = vessel?.tool ? 0.84 : 0.92, [R, H] = vessel?.rim ?? [1.84, 0.93], F = vessel?.floor ?? 0.2, W = Math.min(R * 0.5, (vessel?.r ?? 1.1) * 0.72), g = vessel?.group, time = 3.4, last = 2.55, runs = [], solids = [];
  const tool = g && vessel.tool?.children[0]; if (tool) { hero.add(tool); tool.scale.setScalar(K); tool.rotation.set(0, 0, 0); }
  if (g) { for (const x of [vessel.tool, vessel.pestle, vessel.spoon]) if (x) x.visible = false; g.scale.setScalar(K); hero.add(g); }
  plate.updateMatrixWorld(true); const home = plate.matrixWorld.clone().invert();
  const apart = plate.children.some((c) => c.userData.put === 'krapao'); // rice of its own: it is on the plate already, only the stir-fry comes out of the wok
  plate.children.slice(1).forEach((c) => c.name !== 'leaf' && !(apart && c.userData.put !== 'krapao') && c.traverse((o) => {
    if (o.isInstancedMesh) runs.push({ im: o, end: still(o), rel: home.clone().multiply(o.matrixWorld), back: home.clone().multiply(o.matrixWorld).invert() });
    else if (o.isMesh) solids.push({ o, s: o.scale.clone() });
  }));
  let top = 0.1; for (const r of runs) { r.y = []; for (let i = 0; i < r.im.count; i++) { P.fromArray(r.end, i * 16 + 12).applyMatrix4(r.rel); r.y.push(P.y); top = Math.max(top, P.y); } }
  for (const r of runs) if (r.im.userData.clump) { // sticky rice: grains that end up side by side travel as one ball
    const cells = new Map(), n = r.im.count; r.ball = []; for (let i = 0; i < n; i++) { P.fromArray(r.end, i * 16 + 12); const key = [P.x, P.y, P.z].map((v) => Math.round(v / 0.34)).join(); if (!cells.has(key)) cells.set(key, []); cells.get(key).push(i); }
    let id = 0; for (const c of cells.values()) { const size = 0.075 + 0.0075 * Math.sqrt(c.length); c.forEach((i, j) => { const y = 1 - 2 * (j + 0.5) / c.length, a = j * 2.39996, s = Math.sqrt(1 - y * y); r.ball[i] = { id, size, dir: new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s) }; }); id++; }
  }
  // the heap grows as a whole, always covered: a piece that has landed rides up with it to its final place
  const C = new THREE.Vector3(0, Math.min(0.1, ...runs.flatMap((r) => r.y)), 0); if (solids[0]) C.setFromMatrixPosition(solids[0].o.matrixWorld).applyMatrix4(home);
  const wok = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1).multiplyScalar(K), X = new THREE.Vector3(1, 0, 0);
  const hy = new THREE.Vector3(0.36, 0.93, -0.08).normalize(), hx = new THREE.Vector3().crossVectors(hy, FWD).normalize(), hold = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, hy, new THREE.Vector3().crossVectors(hx, hy)));
  const high = 0.5 - (H * Math.cos(TILT) - R * Math.sin(TILT)) * K, back = 0.3 + (H * Math.sin(TILT) + R * Math.cos(TILT)) * K; // when tipped, the lip is just above the plate, a little left of its middle
  const place = (s) => { // the vessel at s seconds
    const come = ease(s / 0.35), go = ease((s - 1.6) / 0.5), tilt = ease((s - 0.2) / 0.55) * TILT - go * 0.5, shake = s > 0.8 && s < 1.5 ? Math.sin(s * 34) * 0.035 : 0;
    const far = back + (1 - come) * 2.6 + go * 3.4; O.set(-FWD.x * far + (apart ? C.x + 0.25 : 0), high + (apart ? 0.3 : 0) + (1 - come) * 0.5 + go * 1.3 + shake, -FWD.z * far + (apart ? C.z : 0)); TIP.setFromAxisAngle(X, tilt).premultiply(TURN); wok.compose(O, TIP, ONE); if (g) { g.position.copy(O); g.quaternion.copy(TIP); }
  };
  const push = (s) => { // the spatula follows the food down to the lip, in short strokes
    const u = ease((s - 0.55) / 1.05), z = R * (-0.35 + 0.95 * u + 0.09 * Math.sin(Math.max(0, s - 0.6) * 13)); B.set(0, F + 0.3 + (H - F) * 0.8 * (z / R) ** 2, z).applyMatrix4(wok); tool.position.copy(B).addScaledVector(hy, 0.12); tool.position.y += (1 - ease((s - 0.3) / 0.35)) * 1.6; tool.quaternion.copy(hold);
  };
  const pts = [...Array(24)].map((_, i) => { const a = i / 24 * Math.PI * 2; return [Math.cos(a) * 2.5, 0.1, Math.sin(a) * 2.5]; }); if (g) { place(1.2); for (const a of [-0.6, 0, 0.6]) pts.push(B.set(Math.sin(a) * R, H, -Math.cos(a) * R).applyMatrix4(wok).toArray()); }
  return { time, pts, near: (k) => 1 - ease((k * last - 1.95) / 0.6), at(k) {
    const s = k * last, full = runs.length ? clamp((s - 1.02) / 0.78) : ease((s - 0.7) / 0.7), wide = Math.max(0.12, full ** 0.42), high = Math.max(0.02, full ** 0.6);
    for (const { im, end, y, rel, back, ball } of runs) {
      for (let i = 0; i < im.count; i++) {
        const b = ball?.[i], w = b ? b.id : i, e = noise(w, 1), f = noise(w, 2), h = noise(w, 3), off = 0.5 + 0.75 * clamp(0.2 * (b ? 0.5 : y[i] / top) + 0.8 * e), slide = (s - off) / 0.22, fall = (s - off - 0.22) / 0.3;
        M.fromArray(end, i * 16); if (full >= 1) { im.setMatrixAt(i, M); continue; }
        M.decompose(P, Q, S); A.copy(P).applyMatrix4(rel); A.set(C.x + (A.x - C.x) * wide, C.y + (A.y - C.y) * high, C.z + (A.z - C.z) * wide);
        if (fall >= 1) { im.setMatrixAt(i, M.compose(A.applyMatrix4(back), Q, S)); continue; }
        const a = f * Math.PI * 2, q = Math.sqrt(h) * W, lipX = Math.cos(a) * q * 0.6; B.set(Math.cos(a) * q, F + 0.06 + (H - F) * (q / R) ** 2 + e * 0.3, Math.sin(a) * q);
        if (slide > 0) { const u = ease(slide); B.lerp(P.set(lipX, H + 0.05, R * 0.93), u); B.y = Math.max(F, F + (H - F) * (B.x * B.x + B.z * B.z) / (R * R)) + 0.06 + e * 0.3 * (1 - u * 0.6); } // along the bowl and over the lip
        place(fall > 0 ? off + 0.22 : s); B.applyMatrix4(wok); // it left the lip where the lip was then
        if (b) B.addScaledVector(b.dir, b.size);
        if (fall > 0) { B.x += (A.x - B.x) * fall; B.z += (A.z - B.z) * fall; B.y += (A.y - B.y) * fall * fall; }
        if (b) Q.slerp(T.setFromUnitVectors(UP, b.dir), 1 - clamp(fall)); else { T.setFromAxisAngle(P.set(e - 0.5, f - 0.5, h - 0.5).normalize(), (1 - clamp(fall)) * 5 * e); Q.multiply(T); } B.applyMatrix4(back); im.setMatrixAt(i, M.compose(B, Q, S));
      }
      im.instanceMatrix.needsUpdate = true;
    }
    for (const { o, s: z } of solids) { const w = runs.length ? wide * ease((full - 0.06) / 0.2) + 1e-4 : full > 0 ? wide : 1e-4; o.scale.set(z.x * w * 0.96, z.y * high * 0.94, z.z * w * 0.96); }
    place(s); if (tool) push(s); if (g) { g.visible = s < 2.15; if (tool) tool.visible = g.visible; } return full;
  }, end() { for (const { im, end } of runs) rest(im, end); for (const { o, s } of solids) o.scale.copy(s); g?.removeFromParent(); tool?.removeFromParent(); } };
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
