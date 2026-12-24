// The steam alone, against black: four plumes across, six moments down the row.
// Usage: node test/steam.mjs <out.png> [dense] [wide] [tall]
import { chromium } from 'playwright-core';
const [out, dense = 1, wide = 1.2, tall = 2.2] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), errs = [];
const p = await (await browser.newContext({ viewport: { width: 1500, height: 900 } })).newPage(); p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text().slice(0, 600)));
await p.route('**/blank', (r) => r.fulfill({ contentType: 'text/html', body: '<script type="importmap">{"imports":{"three":"./vendor/three.module.min.js"}}</script>' })); await p.goto('http://127.0.0.1:8160/blank'); await p.evaluate(async ([dense, wide, tall]) => {
  const THREE = await import('three'), { makeSteam } = await import(new URL('js/air.js', location.href)); document.body.innerHTML = '';
  const r = new THREE.WebGLRenderer({ antialias: true }); r.setSize(1500, 900); r.domElement.style.cssText = 'position:fixed;inset:0;z-index:9'; document.body.append(r.domElement);
  const s = new THREE.Scene(), c = new THREE.OrthographicCamera(-7.5, 7.5, 9, 0, -9, 9); s.background = new THREE.Color('#0d0d0e');
  for (let k = 0; k < 6; k++) makeSteam(4).forEach((m, i) => { const u = m.material.uniforms; u.time.value = k * 0.55 + i * 3.1; u.dense.value = dense; u.wide.value = wide; u.tall.value = tall; m.visible = true; m.position.set(-6.25 + k * 2.5, i * 2.25 + 0.05, 0); s.add(m); });
  r.render(s, c);
}, [+dense, +wide, +tall]);
await p.waitForTimeout(400); await p.screenshot({ path: out }); console.log(errs.length ? errs.join('\n') : 'no errors'); await browser.close();
