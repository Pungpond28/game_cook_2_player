// Contact sheet of GLB files. Usage: node test/glbsheet.mjs <dir> <out.png> [cols] [name,name…]
import { chromium } from 'playwright-core'; import fs from 'node:fs'; import path from 'node:path';
const [dir, out, cols = '9', only] = process.argv.slice(2), W = +(process.env.W ?? 190);
const names = only ? only.split(',') : fs.readdirSync(dir).filter((f) => f.endsWith('.glb')).map((f) => f.slice(0, -4));
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), rows = Math.ceil(names.length / cols), p = await b.newPage({ viewport: { width: W * cols, height: (W + 16) * rows } });

await p.route('**/glb/*', (r) => r.fulfill({ body: fs.readFileSync(path.join(dir, decodeURIComponent(r.request().url().split('/').pop()))), contentType: 'model/gltf-binary' }));
await p.goto('' + (process.env.URL_ ?? 'http://127.0.0.1:8160/') + ''); 
const info = await p.evaluate(async ({ names, W, cols }) => {
  const T = await import('three'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'), { RoomEnvironment } = await import('./vendor/addons/environments/RoomEnvironment.js').catch(() => ({}));
  document.body.innerHTML = `<div id=s style="position:fixed;inset:0;z-index:99;background:#333;display:grid;grid-template-columns:repeat(${cols},${W}px);color:#fff;font:11px sans-serif;text-align:center"></div>`;
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, W); r.toneMapping = T.ACESFilmicToneMapping; const L = new GLTFLoader(), res = [];
  for (const n of names) {
    let t = n; const c = document.createElement('div'); try {
      const { scene } = await L.loadAsync('/glb/' + n + '.glb'); const s = new T.Scene(); s.background = new T.Color('#6b6259'); s.add(scene, new T.HemisphereLight('#fff', '#a98', 2.2)); const d = new T.DirectionalLight('#fff', 2.6); d.position.set(2, 4, 3); s.add(d);
      const B = new T.Box3().setFromObject(scene), z = B.getSize(new T.Vector3()), m = B.getCenter(new T.Vector3()), R = z.length() / 2, cam = new T.PerspectiveCamera(30, 1, R / 50, R * 50); cam.position.copy(m).add(new T.Vector3(0.5, 0.75, 1).normalize().multiplyScalar(R * 3.9)); cam.lookAt(m); r.render(s, cam);
      let f = 0, k = 0; scene.traverse((o) => { if (o.isMesh) { k++; f += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } }); const q = R && [z.x, z.y, z.z].map((v) => +(v / Math.max(z.x, z.y, z.z)).toFixed(2)); res.push([n, k, f, q.join('x')].join(' ')); t = `${n} ${k}m`;
      c.innerHTML = `<img src="${r.domElement.toDataURL('image/jpeg', 0.9)}" style="display:block;width:${W}px">`; scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); });
    } catch (e) { res.push(n + ' FAIL ' + e.message); } c.append(t); s.append(c);
  } return res; }, { names, W, cols: +cols });
console.log(info.join('\n')); await p.waitForTimeout(300); await p.screenshot({ path: out }); await b.close();
