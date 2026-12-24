// Every food that can be chopped, cut by quick taps: the blade must come down exactly on the new cut, nothing may sink, float or lie off the board.
// Usage: node test/cuts.mjs [item,ids or ''] [part/parts]
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage(), errs = []; p.on('pageerror', (e) => errs.push(e.message));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook);
const [, , ask = '', part = '1/1'] = process.argv, [nth, of] = part.split('/').map(Number), all = ask ? ask.split(',') : await p.evaluate(async () => { const { DISHES } = await import('/js/dishes.js'), out = new Set(); for (const d of Object.values(DISHES)) for (const s of d.steps ?? []) if (s[0] === 'chop') { const ref = s[1]; if (ref?.[0] === '@') d.slots[ref.slice(1)].slice(1).forEach((x) => out.add(x)); else out.add(ref); } return [...out]; });
const list = all.filter((_, i) => i % of === nth - 1);
await p.evaluate(() => { const K = cook.kitchen; K.real = K.show; });
let bad = 0;
for (const id of list) {
  const r = await p.evaluate(async (id) => {
    const K = cook.kitchen, wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); K.show = K.real; K.live = false; K.show({ kind: 'chop', item: id, cuts: [] }); K.show = () => {}; const { loadModels } = await import('/js/assets.js'); await Promise.race([loadModels([id, 'board']), wait(4000)]); await wait(150);
    const cuts = [0.62, 0.3, 0.8, 0.48, 0.18, 0.71, 0.39, 0.55, 0.1, 0.9, 0.24], d = K.desc; let off = 0, low = 0, high = 0, out = -9;
    const V = K.hero.position.clone(), B = { x: 0, z: 0 }; K.board.updateMatrixWorld(true); K.board.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); B.x = Math.max(B.x, Math.abs(V.x)); B.z = Math.max(B.z, Math.abs(V.z)); } });
    for (const [n, at] of cuts.entries()) {
      d.cuts.push(at); d.cuts.sort((a, b) => a - b); K.play({ k: 'cut', at }); if (n > 4) { await wait(40); continue; } // the last ones come faster than the knife
      const want = K.over(at); let k = 0; while (K.toCut && k++ < 60) { await new Promise(requestAnimationFrame); if (K.toCut) off = Math.max(off, Math.abs(K.knife.position.x - want)); } await wait(420);
    }
    await wait(700); const f = K.food; f.updateMatrixWorld(true); const pieces = f.children.length;
    for (const c of f.children) { let lo = 9; c.traverse((o) => { if (!o.isMesh) return; const P = o.geometry.attributes.position; for (let i = 0; i < P.count; i++) { V.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); lo = Math.min(lo, V.y - 0.42); out = Math.max(out, Math.abs(V.x) - B.x, Math.abs(V.z) - B.z); } }); low = Math.min(low, lo); high = Math.max(high, lo); }
    let crumb = -9; K.cutting.traverse((o) => { if (o.geometry && o.geometry === K.flecks) { o.getWorldPosition(V); crumb = Math.max(crumb, Math.abs(V.x) - B.x, Math.abs(V.z) - B.z); } });
    return { pieces, off, low, high, out, crumb, B: [B.x, B.z] };
  }, id);
  const wrong = [r.pieces !== 12 && 'pieces ' + r.pieces, r.off > 0.01 && 'blade off by', r.low < -0.03 && 'sinks', r.high > 0.03 && 'floats', r.out > 0 && 'off the board', r.crumb > 0 && 'crumbs off the board'].filter(Boolean); if (wrong.length) bad++;
  console.log(id.padEnd(16), Object.values(r).flat().map((v) => +v.toFixed(3)).join(' '), wrong.join(', '));
}
console.log(await p.evaluate(() => `geometries ${cook.kitchen.stage?.renderer?.info.memory.geometries ?? cook.kitchen.renderer?.info.memory.geometries}, textures ${cook.kitchen.renderer?.info.memory.textures}, heap ${Math.round(performance.memory.usedJSHeapSize / 1e6)} MB`));
console.log(errs.length ? errs.join('\n') : 'no errors', bad ? bad + ' wrong' : 'all right'); await b.close();
