// A thing that lies on the table (and casts a shadow there) is given back and is then the first one drawn as a small picture: the picture must not be empty.
// Usage: node test/firstpic.mjs   (needs the game on URL_, default http://127.0.0.1:8160/)
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForFunction(() => window.cook?.kitchen);
const rows = await p.evaluate(async () => {
  const { loadModels } = await import('./js/assets.js'), { makeItem } = await import('./js/models.js'), k = cook.kitchen, ids = ['chili', 'garlic', 'papaya', 'tomato', 'cucumber', 'lime']; await loadModels(ids); await new Promise((f) => setTimeout(f, 1500));
  return ids.map((id) => { const g = makeItem(id); g.traverse((o) => { o.castShadow = true; }); k.scene.add(g); k.renderer.shadowMap.needsUpdate = true; k.renderer.render(k.scene, k.cam); g.removeFromParent(); g.traverse((o) => o.geometry?.dispose()); k.thumbs.delete('i' + id); return [id, k.itemPic(id).length]; });
});
await b.close(); for (const [id, n] of rows) console.log(n > 2500 ? 'ok   ' : 'EMPTY', id, n); process.exit(rows.every(([, n]) => n > 2500) ? 0 : 1);
