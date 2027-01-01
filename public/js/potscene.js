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
  SEEN: { x0: 868, x1: 1815, y0: 470, y1: 1110 }, MOUTH: { x0: 900, x1: 1783, y0: 470, y1: 1060 }, FIRE: { x: 1000, y: 850, w: 680, h: 300 }, CUT: { x: 937, y: 284, w: 809, h: 761 }, src: ['./scene/wok_hob.webp', './scene/wok_cut.webp', './scene/wok_food.webp', './scene/turner.webp'] }; // the hob with nothing on it, and the wok by itself, so that it can be picked up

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
/** The gas ring under the pot: blue jets seen in the gap between the pot's foot and the grate. The foot hides what is behind it: a low heat shows small cones, a middle one tongues that go in under the steel, and only a high one licks a little way up outside. `at(f, w, h, k, level, t)`: level 0 low, 1 medium, 2 high. */
export function potFire(FIRE) {
  const u = { box: { value: new THREE.Vector4() }, size: { value: new THREE.Vector2(FIRE.w, FIRE.h) }, k: { value: 0 }, level: { value: 0 }, t: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'uniform vec4 box; uniform vec2 size; varying vec2 v; void main(){ v = vec2(uv.x, 1. - uv.y) * size - vec2(450., 128.); gl_Position = vec4(box.xy + uv * box.zw, 0., 1.); }',
    fragmentShader: `uniform float k, level, t; varying vec2 v;
float foot(float x) { return 97. - 240. * (1. - sqrt(max(0., 1. - x * x / 176400.))); } // the lower edge of the steel
void main() { // v: dots of the picture from the middle of the burner, y down
  float mid = clamp(level, 0., 1.), hot = clamp(level - 1., 0., 1.), high = mix(mix(17., 46., mid), 84., hot), up = foot(v.x) - v.y, under = smoothstep(1.5, -1.5, up); vec3 c = vec3(0.);
  for (int i = 0; i < 30; i++) {
    float f = float(i), a = .1 + (f + .5) / 30. * 2.94, ca = cos(a), sa = sin(a), wob = .92 + .07 * sin(t * 13. + f * 2.4) + .06 * sin(t * 23. + f * 5.1), len = high * wob * (.72 + .28 * sa), wide = mix(5.6, 8.4, mid);
    float seen = mix(hot * (.15 + .85 * fract(f * .618)) * smoothstep(40., 2., up), 1., under); vec2 d = v - vec2(ca * 305., -42. + sa * 174.), dir = normalize(vec2(ca * mix(.35, .62, hot), -1.)); float y = dot(d, dir), x = dot(d, vec2(-dir.y, dir.x)), s = y / len; x += sin(y * .07 - t * 9. + f * 1.7) * max(0., s) * 3. * mid;
    if (s > -.3 && s < 1.) { float w = wide * (s < 0. ? sqrt(max(0., 1. - s * s * 11.)) : pow(1. - s, .62) * (1. + .5 * s)) + .2, q = x / w;
      c += seen * mix(vec3(.10, .34, 1.), mix(vec3(.03, .17, .95), vec3(.34, .16, .7), hot * .7), smoothstep(.1, .9, s)) * (exp(-q * q * 2.2) * .55 + exp(-pow(abs(q) - .8, 2.) * 9.) * .5) * (1. - s * s * .7);
      if (hot > 0.) c += seen * hot * vec3(1., .42, .1) * exp(-q * q * 1.6) * smoothstep(.45, .8, s) * (1. - s) * step(.45, fract(f * .37)) * 1.1; }
    float cone = high * mix(.6, .36, mid) + 4., sc = y / cone; if (sc > -.3 && sc < 1.) { float w = wide * .6 * pow(1. - max(0., sc), .7) + .2, q = x / w; c += seen * vec3(.42, .78, 1.) * exp(-q * q * 2.) * (1.1 - .6 * max(0., sc)) * smoothstep(-.3, 0., sc); }
  }
  vec2 g = (v - vec2(0., 118.)) * vec2(.0042, .021); c += mix(.3, 1., under) * mix(mix(vec3(.01, .05, .16), vec3(.02, .09, .32), mid), vec3(.1, .11, .38), hot) * exp(-dot(g, g)); // light on the steel and the glass
  c *= 1. - smoothstep(17., 13., abs(v.x - 3.)) * smoothstep(96., 104., v.y); // the grate stands in front of them
  vec2 q = smoothstep(vec2(448., 190.), vec2(360., 140.), abs(v)); c = 1. - exp(-c * 1.5 * k); gl_FragColor = vec4(c * q.x * q.y * smoothstep(-126., -70., v.y), 1.);
  #include <colorspace_fragment>
}` }));
  m.frustumCulled = false; m.renderOrder = -3; m.castShadow = false;
  m.userData.at = (f, w, h, k, level, t) => { m.visible = k > 0.01; u.k.value = k; u.level.value = level; u.t.value = t % 628.318; u.box.value.set((f.x + FIRE.x * f.s) / w * 2 - 1, 1 - (f.y + (FIRE.y + FIRE.h) * f.s) / h * 2, FIRE.w * f.s / w * 2, FIRE.h * f.s / h * 2); }; return m;
}

/** The gas ring under the wok: jets from the burner, short and blue on a low heat, long and out along the wok's belly on a high one. It is drawn before the wok, so the wok hides what is behind it.
 *  `at(f, w, h, k, level, t)`: level 0 low, 1 medium, 2 high. */
export function wokFire({ FIRE }) {
  const u = { box: { value: new THREE.Vector4() }, size: { value: new THREE.Vector2(FIRE.w, FIRE.h) }, k: { value: 0 }, level: { value: 0 }, t: { value: 0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: false, blending: THREE.AdditiveBlending, toneMapped: false,
    vertexShader: 'uniform vec4 box; uniform vec2 size; varying vec2 v; void main(){ v = vec2((uv.x - .5) * size.x, (1. - uv.y) * size.y - 168.); gl_Position = vec4(box.xy + uv * box.zw, 0., 1.); }',
    fragmentShader: `uniform float k, level, t; varying vec2 v;
void main() { // v: dots of the picture from the middle of the burner, y down
  float mid = clamp(level, 0., 1.), hot = clamp(level - 1., 0., 1.), high = mix(mix(24., 66., mid), 96., hot); vec3 c = vec3(0.); // low: short pale cones. middle: tall clear blue tongues. high: bright cones with violet and orange licking up round the wok
  for (int i = 0; i < 36; i++) {
    float f = float(i), a = (f + .5) * .174533, ca = cos(a), sa = sin(a), wob = .92 + .06 * sin(t * 13. + f * 2.4) + .05 * sin(t * 23. + f * 5.1), near_ = sa > 0. ? 1. : .55;
    vec2 from = vec2(ca * 136., sa * 42.), dir = normalize(vec2(ca * mix(.42, .8, hot), -1. + .55 * max(0., sa) * mid)); float len = high * wob, wide = mix(6.2, 8.6, mid);
    vec2 d = v - from; float y = dot(d, dir), x = dot(d, vec2(-dir.y, dir.x)), s = y / len; x += sin(y * .06 - t * 9. + f * 1.7) * max(0., s) * 3.2 * mid;
    if (s > -.3 && s < 1.) { float w = wide * (s < 0. ? sqrt(max(0., 1. - s * s * 11.)) : pow(1. - s, .62) * (1. + .55 * s)) + .2, q = x / w, body = exp(-q * q * 2.2), skin = exp(-pow(abs(q) - .8, 2.) * 9.);
      c += near_ * (mix(vec3(.10, .34, 1.), vec3(.03, .17, .95), smoothstep(.1, .9, s)) * (body * .55 + skin * .5) * (1. - s * s * .7)); }
    float cone = high * mix(.62, .36, mid) + 4., sc = y / cone; if (sc > -.3 && sc < 1.) { float w = wide * .62 * pow(1. - max(0., sc), .7) + .2, q = x / w; c += near_ * vec3(.42, .78, 1.) * exp(-q * q * 2.) * (1.15 - .6 * max(0., sc)) * smoothstep(-.3, 0., sc) * mix(.95, 1.25, hot); }
    if (hot > 0.) { vec2 up = normalize(vec2(ca * 1.25, -.62 + .2 * max(0., sa))); float yl = dot(d, up), ll = (150. + 46. * sin(t * 7. + f * 3.3) * sin(t * 4.1 + f)) * (.55 + .45 * abs(ca)), sl = yl / ll; // the long soft part that only a big flame has
      if (sl > 0. && sl < 1.) { float xl = dot(d, vec2(-up.y, up.x)) + sin(yl * .035 - t * 8. + f * 2.1) * 9. * sl, wl = 9. + 15. * sl; c += hot * near_ * mix(vec3(.24, .2, .85), mix(vec3(.62, .2, .5), vec3(1., .4, .08), step(.5, fract(f * .37))), smoothstep(.12, .8, sl)) * exp(-xl * xl / (wl * wl)) * pow(1. - sl, 1.3) * smoothstep(0., .15, sl) * .42; } }
  }
  float g = exp(-dot(v * vec2(.0075, .017), v * vec2(.0075, .017))); c += mix(mix(vec3(.01, .04, .15), vec3(.02, .08, .3), mid), vec3(.11, .09, .3), hot) * g;
  vec2 q = smoothstep(vec2(340., 168.), vec2(250., 110.), abs(v)); c = 1. - exp(-c * 1.5 * k); gl_FragColor = vec4(c * q.x * smoothstep(132., 90., v.y) * smoothstep(-168., -120., v.y), 1.);
  #include <colorspace_fragment>
}` }));
  m.frustumCulled = false; m.renderOrder = -5; m.castShadow = false;
  m.userData.at = (f, w, h, k, level, t) => { m.visible = k > 0.01; u.k.value = k; u.level.value = level; u.t.value = t % 628.318; u.box.value.set((f.x + FIRE.x * f.s) / w * 2 - 1, 1 - (f.y + (FIRE.y + FIRE.h) * f.s) / h * 2, FIRE.w * f.s / w * 2, FIRE.h * f.s / h * 2); }; return m;
}
/** The photographed wok by itself, laid over the hob where it was. `at(f, w, h, to)`: `to` has the move on the screen in dots (x, y) and how much bigger it looks (s) when it is picked up. */
export function wokCut(map, { CUT, CX, at: rim, lift }) {
  map.generateMipmaps = true; map.minFilter = THREE.LinearMipmapLinearFilter; const u = { map: { value: map }, box: { value: new THREE.Vector4() } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, toneMapped: false, // among the solid things, or it would come over the food
    vertexShader: 'uniform vec4 box; varying vec2 v; void main(){ v = uv; gl_Position = vec4(box.xy + uv * box.zw, 0., 1.); }',
    fragmentShader: 'uniform sampler2D map; varying vec2 v; void main(){ gl_FragColor = texture2D(map, v); \n#include <colorspace_fragment>\n }' }));
  m.frustumCulled = false; m.renderOrder = -4; m.castShadow = false;
  m.userData.at = (f, w, h, to) => { const s = f.s * to.s, x = to.x + (f.x + CUT.x * f.s - to.ox) * to.s + to.ox, y = to.y + (f.y + CUT.y * f.s - to.oy) * to.s + to.oy; u.box.value.set(x / w * 2 - 1, 1 - (y + CUT.h * s) / h * 2, CUT.w * s / w * 2, CUT.h * s / h * 2); }; return m;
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
