// Nothing on the steak plate may hang in the air or sit inside something else: rays go down from the underside of every piece.
// Usage: node test/float.mjs [meat:sec,…]
import { chromium } from 'playwright-core';
const list = process.argv[2] ?? 'beef:2,beef:10,pork:8,chicken:10,salmon:6,tuna:2';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await browser.newPage(), bad = [];
p.on('pageerror', (e) => bad.push(e.stack));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook?.kitchen?.plate, null, { timeout: 60000 });
for (const one of list.split(',')) {
  const rows = await p.evaluate(async ([meat, sec]) => {
    const THREE = await import('three'), { loadShapes } = await import('/js/assets.js'), { makePlate } = await import('/js/models.js'), { DISHES } = await import('/js/dishes.js');
    if (!window.ready) { await loadShapes(['rosemary', 'garlic', 'slate', 'ramekin', 'pepper_sauce', 'cherry', 'broccoli3', 'spears', 'mushroom', 'carrot', 'ribeye', 'cutlery']); await new Promise((r) => setTimeout(r, 2500)); window.ready = true; }
    const g = makePlate(DISHES.find((x) => x.id === 'steak').look, [meat], 'rosemary', { sear: Number(sec) }); await new Promise((r) => setTimeout(r, 200)); g.updateMatrixWorld(true);
    const all = [], own = new Map(), pieces = []; g.traverse((o) => { if (o.userData.piece) pieces.push(o); });
    g.traverse((m) => { if (!m.isMesh || m.name === 'jus' || !m.visible || m.material.depthWrite === false) return; const o = pieces.find((q) => { let u = m; while (u) { if (u === q) return true; u = u.parent; } }); for (const q of [m.material].flat()) q.side = THREE.DoubleSide; m.updateMatrixWorld(); all.push(m); own.set(m, o); });
    const ray = new THREE.Raycaster(), v = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), out = [], ways = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0.7, 0.7, 0], [-0.7, 0.7, 0]].map((d) => new THREE.Vector3(...d).normalize());
    for (const o of pieces) {
      const mine = all.filter((m) => own.get(m) === o), rest = all.filter((m) => own.get(m) !== o), low = new Map(), box = new THREE.Box3().setFromObject(o);
      for (const m of mine) { const P = m.geometry.attributes.position, s = Math.max(1, Math.floor(P.count / 6000)); for (let i = 0; i < P.count; i += s) { v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld); const k = Math.round((v.x - box.min.x) / (box.max.x - box.min.x) * 7) + ',' + Math.round((v.z - box.min.z) / (box.max.z - box.min.z) * 7); if (!low.has(k) || low.get(k).y > v.y) low.set(k, v.clone()); } }
      const near = rest.filter((m) => new THREE.Box3().setFromObject(m).expandByScalar(0.3).intersectsBox(box)), cx = (box.min.x + box.max.x) / 2, touch = [], air = []; let deep = 0;
      for (const q of low.values()) {
        ray.set(q.clone().addScaledVector(up, 1e-4), down); const hits = ray.intersectObjects(near, false); if (!hits.length) continue; const face = (e) => n.copy(e.face.normal).transformDirection(e.object.matrixWorld).y;
        const met = new Set(), h = hits.find((e) => { if (met.has(e.object)) return false; met.add(e.object); if (face(e) >= 0) return false; ray.set(q, up); return ray.intersectObjects(near.filter((m) => own.get(m) === own.get(e.object)), false).length > 0; }) ?? hits[0]; face(h); // its underside below and more of it above: the point is inside that one, whatever else is hit first
        if (n.y < 0) { ray.set(q, up); const e = ray.intersectObjects(near.filter((m) => own.get(m) === own.get(h.object)), false)[0]; if (e) { deep = Math.max(deep, Math.min(e.distance, ...ways.map((d) => { ray.set(q, d); return ray.intersectObject(h.object, false)[0]?.distance ?? 9; }))); touch.push(q.x); } } // it is inside that one: how far to the nearest way out
        else if (h.distance < 0.016) touch.push(q.x); else air.push(h.distance);
      }
      out.push([o.userData.piece, touch.some((x) => x < cx) && touch.some((x) => x >= cx - 0.02), touch.length, deep, air.sort((a, b) => a - b)[air.length >> 1] ?? 0]);
    }
    return out;
  }, one.split(':'));
  const wrong = rows.map((r, i) => [i, ...r]).filter(([, , both, , deep]) => !both || deep > 0.045); if (wrong.length || !rows.length) bad.push(one);
  console.log(one, rows.length, 'pieces', wrong.length ? 'WRONG ' + wrong.slice(0, 20).map(([i, n, both, t, deep, air]) => `${n}${i}${both ? '' : ' hangs'} touch ${t} deep ${deep.toFixed(3)} air ${air.toFixed(3)}`).join(' | ') : 'ok');
}
console.log(bad.length ? 'FAIL ' + bad.slice(0, 3).join('\n') : 'ok'); await browser.close(); process.exit(bad.length ? 1 : 0);
