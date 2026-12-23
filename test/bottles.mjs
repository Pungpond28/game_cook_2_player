// Every condiment, closed and with the lid off. Usage: node test/bottles.mjs <out.png>
import { chromium } from 'playwright-core';
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await b.newPage({ viewport: { width: 1400, height: 900 } }); p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'warning' && /shape|model/.test(m.text()) && console.log(m.text()));
await p.goto((process.env.URL_ ?? 'http://127.0.0.1:8160/') + '#debug'); await p.waitForTimeout(1500);
console.log(await p.evaluate(async () => {
  const T = await import('three'), M = await import('./js/models.js'), { SAUCES } = await import('./js/dishes.js'), { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js'); await M.loadBottles();
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(1400, 900); r.toneMapping = T.ACESFilmicToneMapping; const s = new T.Scene(); s.background = new T.Color('#7a6a5a'); s.environment = new T.PMREMGenerator(r).fromScene(new RoomEnvironment(), 0.04).texture; s.environmentIntensity = 0.7; const d = new T.DirectionalLight('#fff', 1.6); d.position.set(2, 4, 3); s.add(d);
  const ids = [...Object.keys(SAUCES), 'oil'], cam = new T.PerspectiveCamera(24, 1400 / 900, 1, 60); cam.position.set(0, 9, 24); cam.lookAt(0, 1.2, 0); let tri = 0;
  ids.forEach((id, i) => { const g = M.makeBottle(id), row = i % 4, col = Math.floor(i / 4); g.position.set((col - 4) * 1.55, (3 - row) * 2.35 - 2.4, 0); if (i % 5 === 4) { g.userData.lid.position.set(0.35, 0.25, 0); } s.add(g); g.traverse((o) => { if (o.isMesh) tri += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; }); });
  r.render(s, cam); document.body.innerHTML = ''; r.domElement.style.cssText = 'position:fixed;inset:0;z-index:99'; document.body.append(r.domElement); return ids.length + ' bottles, triangles each ' + Math.round(tri / ids.length);
})); await p.screenshot({ path: process.argv[2] }); await b.close();
