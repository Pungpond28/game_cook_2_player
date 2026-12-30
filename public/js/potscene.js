// The owner's pictures of a pot and of a wok on the hob. Only what is in them is drawn in 3D: the picture's own camera was measured from its rim, its waterline and
// its foot, and every screen shows a cut-out of that one camera's view, so the drawn soup always lies inside the photographed one.
import * as THREE from 'three';

const round = (r, y, pts) => { for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; pts.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return pts; };
/** One picture: W wide, H0 high with TOP added above and FOOT below; its lens (F, CX, CY) and where that stood: `pitch`, and `d` from `at`, the middle of the rim. What stands in it is at `lift`.
 *  SEEN is what ought to show, MOUTH the opening with room for steam. */
export const POT = { W: 2000, H0: 1242, TOP: 240, FOOT: 1400, F: 2379.67, CX: 1016.07, CY: 467.69, lift: 0.72, pitch: 0.5726, d: 7.836, at: 1.72, r: 1.5, deep: 1,
  SEEN: { x0: 418, x1: 1612, y0: 118, y1: 1000 }, MOUTH: { x0: 527, x1: 1500, y0: 40, y1: 716 }, FIRE: { x: 560, y: 760, w: 912, h: 320 }, src: ['./scene/pot.webp', './scene/pot_fire.webp'] };
/** The wok: `deep` is how much deeper the photographed one is than ours, measured from its floor. */
const DEEP = 1.75;
export const WOK = { W: 2688, H0: 1512, TOP: 330, FOOT: 480, F: 1817.4, CX: 1341.5, CY: 713.3, lift: 0.72, pitch: 0.6596, d: 8.9881, at: 0.72 + 0.12 + 0.51 * DEEP, r: 1.94, deep: DEEP,
  SEEN: { x0: 868, x1: 1815, y0: 470, y1: 1110 }, MOUTH: { x0: 900, x1: 1783, y0: 470, y1: 1060 }, FIRE: { x: 1021, y: 920, w: 640, h: 300 }, src: ['./scene/wok.webp', './scene/wok_fire.webp', './scene/wok_food.webp', './scene/turner.webp'] };

/** The cutting board with a bowl on either side behind it, measured from its edges and the rims of the bowls. Its top is where ours is (0.42), so the counter lies at `table`.
 *  `bowl` is where the photographed bowls stand (`h` their rim over the counter), `sun` where the light comes from: the window on the left, and lamps above; `room` how far the food may reach on the board: left of it is the hole for the hand. */
export const BOARD = { W: 2688, H0: 1512, TOP: 330, FOOT: 480, F: 2055.3, CX: 1344, CY: 756, pitch: 0.4511, d: 9.993, at: 2.351, r: 3.6, table: 0.2127,
  bowl: { x: 1.4326, z: -2.984, y: 0.3, h: 0.8646 }, room: { x0: -2, x1: 2.4, z: 1.75 }, SEEN: { x0: 850, x1: 1880, y0: 640, y1: 1385 }, MOUTH: { x0: 690, x1: 2000, y0: 640, y1: 1400 }, sun: [-3.4, 10, -1.6], src: ['./scene/board.webp'] };

const wait = new Map(), ready = new Map();
export const picture = (src) => { const i = new Image(); i.src = src; return i.decode().then(() => { const t = new THREE.Texture(i); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t; }); };
/** Fetches a picture once. Until it is here (or if it never comes) the pot or wok stands in the kitchen as built. */
export function loadScene(S) { if (!wait.has(S)) wait.set(S, Promise.all(S.src.map(picture)).then(([back, fire, food, turner]) => { back.generateMipmaps = false; back.minFilter = THREE.LinearFilter; ready.set(S, { back, fire, food, turner }); return ready.get(S); }).catch(() => { wait.delete(S); return null; })); return wait.get(S); }
export const sceneOf = (vessel) => ({ pot: POT, wok: WOK, board: BOARD })[vessel];
export const pictureOf = (S) => ready.get(S);

/** Where the picture lies on a screen of w x h so that the pot fills `free`: s screen dots per dot of the picture, x and y of the owner's top left corner. */
export function framePot(S, w, h, free, land) {
  const { W, H0, TOP, FOOT, SEEN: b, MOUTH } = S, fit = (q) => Math.min(free.w / (q.x1 - q.x0), free.h / (q.y1 - q.y0));
  const whole = fit(b), q = land ? MOUTH : b, s = Math.max(w / W, h / (TOP + H0 + FOOT), land ? fit(q) : whole), box = (q.y1 - q.y0) * s > free.h || land ? MOUTH : b; // on a wide screen the opening counts, the pot's foot may go under the buttons
  const mid = (a, e) => (a + e) / 2 * s, keep = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  return { s, x: keep(free.x + free.w / 2 - mid(box.x0, box.x1), w - W * s, 0), y: keep(free.y + free.h / 2 - mid(box.y0, box.y1), h - (H0 + FOOT) * s, TOP * s) };
}
/** The camera for that: what kitchen.aim() wants to know. The middle of the lens is the picture's (CX, CY). */
export function potView({ W, H0, F, CX, CY, d, at, r }, w, h, f) {
  return { d, t: new THREE.Vector3(0, at, 0), pts: round(r, at, []), fov: 2 * Math.atan(H0 / 2 / F) * 180 / Math.PI, full: [W * f.s, H0 * f.s], ox: (W / 2 - CX) * f.s - f.x, oy: (H0 / 2 - CY) * f.s - f.y };
}
/** Cuts the background to the same frame. */
export function cutPot({ W, H0, TOP, FOOT }, t, w, h, f) { const H = TOP + H0 + FOOT; t.repeat.set(w / f.s / W, h / f.s / H); t.offset.set(-f.x / f.s / W, 1 - (TOP - f.y / f.s + h / f.s) / H); }

const hide = () => new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide, userData: { tone: 'none' } });
/** The photographed pot as a shape that is not seen but hides what lies behind its near wall, and throws its shade on the soup. */
export function potWall() {
  const g = new THREE.LatheGeometry([[1.44, 0.1], [1.5, 0.2], [1.5, 1.23], [1.515, 1.25], [1.55, 1.25], [1.55, 0.05]].map(([r, y]) => new THREE.Vector2(r, y)), 96), m = new THREE.Mesh(g, hide());
  m.position.y = POT.lift; m.renderOrder = -2; m.castShadow = true; return m;
}
/** The photographed wok: not seen either, but the shade of the food falls on it. It takes the shape of our own wok, which has been made as deep. */
export function wokShade(shell) {
  shell.material = hide(); shell.renderOrder = -2; shell.castShadow = false;
  const m = new THREE.Mesh(shell.geometry, new THREE.ShadowMaterial({ opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -8, userData: { tone: 'none' } })); m.position.copy(shell.position); m.scale.copy(shell.scale); m.receiveShadow = true; m.renderOrder = -1; return m;
}
/** The photographed board and bowls: not seen, but the food and the knife throw their shade on them, and what lies in a bowl is behind its near wall. */
export function boardShade({ bowl: b, table }) {
  const g = new THREE.Group(), lit = (geo, y, k) => { const m = new THREE.Mesh(geo, new THREE.ShadowMaterial({ opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4, side: THREE.DoubleSide, userData: { tone: 'none' } })); m.position.y = y; m.receiveShadow = true; m.renderOrder = -1; g.add(m); return m; };
  const top = new THREE.PlaneGeometry(5.7, 3.8); top.rotateX(-Math.PI / 2); lit(top, 0.42, 0.5); const flat = top.clone(); { const w = new THREE.Mesh(flat, hide()); w.position.y = 0.415; w.renderOrder = -2; g.add(w); }
  const wall = new THREE.LatheGeometry([[0.02, 0.1], [0.55, 0.1], [0.86, 0.26], [1.06, 0.48], [1.17, 0.7], [1.2, b.h]].map(([r, y]) => new THREE.Vector2(r, y)), 72);
  for (const k of [-1, 1]) { const m = new THREE.Mesh(wall, hide()); m.position.set(k * b.x, table, b.z); m.renderOrder = -2; g.add(m); const s = lit(wall, table, 0.42); s.position.x = k * b.x; s.position.z = b.z; }
  return g;
}
/** The burner alight, laid over the picture as light. `at(f, w, h, k)` puts it in the frame, k how bright. */
export function potFire(map, FIRE) {
  const u = { map: { value: map }, box: { value: new THREE.Vector4() }, k: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'uniform vec4 box; varying vec2 v; void main(){ v = uv; gl_Position = vec4(box.xy + uv * box.zw, 0., 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform float k; varying vec2 v; void main(){ gl_FragColor = vec4(texture2D(map, v).rgb * k, 1.); \n#include <colorspace_fragment>\n }' }));
  m.frustumCulled = false; m.renderOrder = -3; m.castShadow = false;
  m.userData.at = (f, w, h, k) => { m.visible = k > 0.01; u.k.value = k; u.box.value.set((f.x + FIRE.x * f.s) / w * 2 - 1, 1 - (f.y + (FIRE.y + FIRE.h) * f.s) / h * 2, FIRE.w * f.s / w * 2, FIRE.h * f.s / h * 2); }; return m;
}

const skins = {};
/** The face of a simmering soup: clouds, fat in drops and small bubbles along the wall. It only shades, the colour stays the dish's own. `cream` is for coconut milk: paler, and it goes on without an edge. */
export function soupSkin(m, cream = false) {
  const skin = skins[cream] ??= (() => {
    const N = 1024, C = N / 2, make = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d'); }, g = make(), b = make(); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
    g.fillStyle = cream ? 'rgb(232,226,214)' : 'rgb(206,200,178)'; g.fillRect(0, 0, N, N); b.fillStyle = '#808080'; b.fillRect(0, 0, N, N);
    const spot = (c, x, y, w, rgb, a) => { const q = c.createRadialGradient(x, y, 0, x, y, w); q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = q; c.fillRect(x - w, y - w, w * 2, w * 2); };
    const blob = (c, x, y, w, rgb, a) => { for (const i of cream ? [-N, 0, N] : [0]) for (const j of cream ? [-N, 0, N] : [0]) if (x + i > -w && x + i < N + w && y + j > -w && y + j < N + w) spot(c, x + i, y + j, w, rgb, a); };
    for (let i = 0; i < 300; i++) { const w = 24 + r() * 90, x = r() * N, y = r() * N; blob(g, x, y, w, r() < 0.6 ? (cream ? '176,160,134' : '84,48,34') : (cream ? '255,255,250' : '255,255,214'), 0.14 + r() * 0.2); blob(b, x, y, w * 0.7, r() < 0.5 ? '0,0,0' : '255,255,255', 0.12); }
    const dot = (x, y, w, light) => { g.beginPath(); g.arc(x, y, w, 0, 7); g.fillStyle = `rgba(${cream ? '255,253,244' : '255,238,176'},${light})`; g.fill(); g.lineWidth = Math.max(1, w * 0.16); g.strokeStyle = cream ? 'rgba(150,132,104,.4)' : 'rgba(80,30,14,.45)'; g.stroke(); g.beginPath(); g.arc(x, y, w * 0.72, 3.5, 4.9); g.strokeStyle = 'rgba(255,255,244,.85)'; g.stroke(); blob(b, x, y, w, '255,255,255', 0.75); };
    if (cream) for (let i = 0; i < 26; i++) { const x = 40 + r() * (N - 80), y = 40 + r() * (N - 80); for (let k = 0; k < 9; k++) dot(x + (r() - 0.5) * 60, y + (r() - 0.5) * 60, 2 + r() * r() * 9, 0.4); }
    else {
      for (let i = 0; i < 520; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * C * 0.97; dot(C + Math.cos(a) * q, C + Math.sin(a) * q, 1.6 + r() * r() * r() * 17, 0.2 + r() * 0.35); }
      for (let i = 0; i < 300; i++) { const a = r() * 6.283 + Math.sin(i) * 0.2, q = C * (0.99 - r() * r() * 0.09); dot(C + Math.cos(a) * q, C + Math.sin(a) * q, 2 + r() * r() * 11, 0.4); }
      const e = g.createRadialGradient(C, C, C * 0.8, C, C, C); e.addColorStop(0, 'rgba(60,30,18,0)'); e.addColorStop(1, 'rgba(60,30,18,.5)'); g.fillStyle = e; g.fillRect(0, 0, N, N);
    }
    const map = new THREE.CanvasTexture(g.canvas), bump = new THREE.CanvasTexture(b.canvas); map.colorSpace = THREE.SRGBColorSpace; for (const t of [map, bump]) { t.anisotropy = 4; if (cream) t.wrapS = t.wrapT = THREE.RepeatWrapping; } return { map, bump };
  })();
  m.map = skin.map; m.bumpMap = skin.bump; m.bumpScale = 1.6; m.roughness = 0.14; m.needsUpdate = true;
}
