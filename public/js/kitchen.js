// The 3D counter. It draws whatever station it is told to and reports taps; it knows no rules.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { onArrival, loadWood, WOODS } from './assets.js';
import { viewOf } from './plating.js';
import { mortarHeap, PASTY } from './mash.js';
import { lengthOf, mat, mesh, makeItem, bitsOf, mortarBits, blocksOf, blockShape, manyOf, poolOf, stirSpoon, cutBody, dishOf, makeBottle, spoutOf, makeKnife, knifeSteel, makeBoard, makeVessel, makeStove, makePlate, makeSetting, makeTray, makeCounterProps, TRAY, LIE, doneTint, charTone, ripple, spin as yaw } from './models.js';
import { groundOf, cleared, levelled, drop, lightAt, heightAt, topAt, raise } from './settle.js';
import { flow, lights } from './flow.js';
import { fine, sprinkle, gather, carry, paint } from './grains.js';
import { join, knead, depth, freeze } from './bed.js';
import { brew, BEATEN } from './beaten.js';
import { omeletGeo, omeletMat } from './omelet.js';
import { fryingEgg } from './krapao.js';
import { riverBits } from './river.js';
import { panSauce, paddle, broth } from './models.js';
import { Sauce } from './sauce.js';
const BLEND = '#7a3f18', BLENDED = new THREE.Color(BLEND); // oyster, soy and fish sauce run together in a wok
const PAN_SAUCE = '#5e3c1a'; // reads as the plate's sauce cup does, under the hob's warmer light
import { BOWL, bin } from './cutting.js';
import { RAW, lumpSize, nugget } from './ground.js';
import { chops, chopScale, cutSpot, FINEST, SAWN } from './rules.js';
import { living, draped, soak, flakes, eggSheet, yolkAt, SHEET } from './live.js';
import { counterMaps } from './textures.js';
import { flameMap, makeSteam } from './air.js';
import { Oil } from './oil.js';
import { tipOut, sprinkle as dropOn } from './serve.js';
import { dress, place } from './dress.js';
import { marketTexture, coverFit, lampRoom, bladeRoom } from './backdrop.js';
import { DISHES, ITEMS, SAUCES, STEAK_SAUCES, steakSauceOf } from './dishes.js';
import { wholeCut, half, halfMat } from './steak.js';
import { tagged, withTones } from './tone.js';
import { dishOfLook } from './plating.js';
import { makeTongs } from './tongs.js';
import { loadBroth, brothPicture, makeBroth, prawnAt, prawnMesh, PRAWN, isHerb, herbCount, herbMesh, herbSize, herbAt } from './broth.js';
import { loadScene, sceneOf, pictureOf, framePot, potView, cutPot, potWall, wokShade, potFire, wokFire, wokCut, soupSkin, boardShade, WOK, BOARD } from './potscene.js';
import { noodleGeo, hasFine } from './food.js';
import { hasCard, cardsOf, turnerOf, TURNER } from './wokfood.js';
import { loadRice, ricePicture, bedOf, layBed, drawBed } from './ricebed.js';
import { loadPlates, platesReady, plateOf, makeTable, SIDES, sideReady, loadSide, sideOf } from './garnishscene.js';
import { PHOTOS, photoOf, photoPlane, photoLight, photoCard } from './photo.js';

import { PLATE_R } from './china.js';
import { TOMYUM_BROTH } from './tomyum.js';

const TAU = Math.PI * 2, SPOT = 1.12;
// The lamp hangs over the food: the table sinks into the dark away from it, soonest towards the viewer.
const dimAway = (m, old = 0) => { m.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAway;').replace('#include <project_vertex>', '#include <project_vertex>\nvAway = (modelMatrix * vec4(transformed, 1.)).xyz;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAway;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb *= mix(1., ' + (old ? '.62' : '.3') + ', smoothstep(2., 8., length(vec2(vAway.x, vAway.z > 0. ? vAway.z * 1.5 : vAway.z))));' + (old ? '\n{ float l = dot(gl_FragColor.rgb, vec3(.35, .5, .15)); gl_FragColor.rgb = mix(gl_FragColor.rgb, l * vec3(1.07, 1., .94), .62); }' : ''));
}; m.customProgramCacheKey = () => 'away' + old; };
// How steeply each station is seen: low over the fire so the market shows, high over the cutting board.
const OWN = { ...BOWL };
const SLANT = 0.78, DROP = 0.045, LIFT = 0.15, SAW = 0.36, STROKES = 1.5, DRAW = 0.42; // cut food lies across the board, so its cut faces turn to the viewer; seconds the knife takes down through the food and up again
/** What the food on the board was last drawn from. */
const CRUMBS = 160, asCut = (d) => [d.cuts, d.prep, d.cross, d.fine?.map((n) => Math.min(n, FINEST))].map((l) => (l ?? []).join()).join('|');
const PITCH = { chop: 0.8, egg: 0.72, season: 0.7, plate: 0.78, dish: 0.56, pick: 0.78 }, LOW = { tray: 0.7, wok: 0.76, pan: 0.68, pot: 0.64, fryer: 0.64, mortar: 0.7, oven: 0.6 };
// What has to be on screen while cooking: half width, bottom, top and half depth of each vessel.
const FRAME = { wok: [1.93, 0.5, 1.34, 1.93], pan: [1.75, 0.6, 1.2, 1.75], pot: [1.85, 0.5, 2.1, 1.6], fryer: [1.85, 0.5, 2.1, 1.6], grill: [1.7, 0, 0.8, 1.2], mortar: [1.5, 0, 2.7, 1.4], bowl: [1.8, 0, 1.6, 1.8], mat: [1.6, 0, 0.4, 1.5], tray: [1.85, 0, 0.9, 1.5], oven: [2.1, 0, 2.1, 1.5] };
const DEEP = new THREE.Color();
const SLICED = 1 / 15, COLD = ['mortar', 'bowl', 'mat', 'tray'], SLAB = ['sear', 'baste', 'rest'], BROWN = (s) => 1 - Math.exp(-s / 3), WARM = new THREE.Color('#ff9a50'), WHITE = new THREE.Color('#ffffff'), SMOKE = new THREE.Color('#37322f'), DAMP = new THREE.Color('#e3b9ae'), SOOT = new THREE.Color(), AMBER = new THREE.Color('#b5672a');
/** A flat puddle with an uneven edge, the way oil lies in a hot wok. */
const raggedDisc = (R, n = 96, rough = 1) => { const g = new THREE.CircleGeometry(R, n), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = ((i - 1) / n) * Math.PI * 2, k = 1 + rough * (0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 7 + 2.4) + 0.025 * Math.sin(a * 17)); p.setXY(i, Math.cos(a) * R * k, Math.sin(a) * R * k); } return g; };
/** Hot oil: clear and golden, thin at its edge, with the light caught along the rim and in ripples. */
let filmTex; const oilFilm = () => {
  if (filmTex) return filmTex; const c = document.createElement('canvas'), x = c.getContext('2d'), S = 512, H = S / 2; c.width = c.height = S;
  const g = x.createRadialGradient(H, H, 0, H, H, H); for (const [at, col] of [[0, 'rgba(226,112,14,.4)'], [0.55, 'rgba(208,96,10,.36)'], [0.9, 'rgba(160,68,6,.32)'], [0.97, 'rgba(236,140,36,.5)'], [1, 'rgba(255,170,60,.05)']]) g.addColorStop(at, col); x.fillStyle = g; x.fillRect(0, 0, S, S); x.lineCap = 'round';
  const arc = (r, a, len, w, al) => { for (const k of [3.2, 1.8, 1]) { x.lineWidth = w * k; x.strokeStyle = `rgba(255,${k > 1.5 ? 168 : 214},${k > 1.5 ? 60 : 140},${al / k})`; x.beginPath(); x.arc(H, H, r * H, a, a + len); x.stroke(); } };
  arc(0.97, 3.5, 1.7, 1.7, 0.7); arc(0.97, 0.4, 0.8, 1.5, 0.45); arc(0.97, 5.6, 0.35, 1.5, 0.45); // the rim
  for (let i = 0; i < 26; i++) { const t = (i * 0.618) % 1, r = 0.34 + 0.52 * ((i * 0.37) % 1); arc(r, t * TAU, 0.12 + 0.3 * ((i * 0.73) % 1), 1.4 + (i % 3) * 0.9, 0.14 + 0.3 * ((i * 0.29) % 1)); } // ripples
  for (let i = 0; i < 46; i++) { const a = i * 2.4, r = H * 0.9 * Math.sqrt(((i * 0.754) % 1)), px = H + Math.cos(a) * r, py = H + Math.sin(a) * r, s = 1.5 + (i % 5); x.lineWidth = 1; x.strokeStyle = 'rgba(255,214,130,.5)'; x.beginPath(); x.arc(px, py, s, 0, TAU); x.stroke(); } // tiny bubbles
  filmTex = new THREE.CanvasTexture(c); filmTex.colorSpace = THREE.SRGBColorSpace; filmTex.anisotropy = 4; return filmTex;
};
/** The same oil in the photographed wok: it only darkens and warms the metal under it, and thins out to nothing at its edge. */
let clearTex; const clearFilm = () => {
  if (clearTex) return clearTex; const c = document.createElement('canvas'), x = c.getContext('2d'), S = 512, H = S / 2; c.width = c.height = S;
  const g = x.createRadialGradient(H, H, 0, H, H, H); for (const [at, col] of [[0, 'rgba(122,78,12,.6)'], [0.6, 'rgba(108,68,10,.54)'], [0.88, 'rgba(84,54,10,.42)'], [0.96, 'rgba(150,106,34,.3)'], [1, 'rgba(120,84,24,0)']]) g.addColorStop(at, col); x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < 60; i++) { const a = i * 2.4, r = H * (0.5 + 0.4 * ((i * 0.754) % 1)), s = 0.9 + (i % 4) * 0.7; x.lineWidth = 0.8; x.strokeStyle = 'rgba(255,220,150,.34)'; x.beginPath(); x.arc(H + Math.cos(a) * r, H + Math.sin(a) * r, s, 0, TAU); x.stroke(); }
  clearTex = new THREE.CanvasTexture(c); clearTex.colorSpace = THREE.SRGBColorSpace; clearTex.anisotropy = 4; return clearTex;
};
/** Height of the hot oil and of the metal around it, under an omelette 1.12 wide. */
const wokFloor = (d) => { const r = d * 1.12, w = r < 0.95 ? 0.125 + 0.05 * (r / 0.95) ** 2 : 0.175 + (r - 0.95) * 0.3; return Math.max(0.185, w + 0.015); };
const deep = (y) => 0.12 + (y - 0.12) * WOK.deep, OILY = 1.22, OILTOP = deep(0.175 + (OILY - 0.95) * 0.3) + 0.012, deepFloor = (d) => Math.max(deep(wokFloor(d)), OILTOP + 0.012); // the wok of the owner's picture is deeper than ours: the oil fills it 1.22 wide, and what fries floats on it
/** How far a long piece sticks out from its middle; nothing for crumbs. */
/** Moves a turning piece out of the wall of the vessel: none of its corners may lie below the metal or outside the rim. */
const corner = new THREE.Vector3();
function keepIn(o, g, G, R, cz) {
  const b = g.boundingBox; let up = 0, ax = 0, az = 0;
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).multiplyScalar(0.78).multiply(o.scale).applyQuaternion(o.quaternion);
    const x = o.position.x + corner.x, z = o.position.z + corner.z - cz, d = Math.hypot(x, z);
    if (d > R) { const k = (d - R) / d; if (Math.abs(x * k) > Math.abs(ax)) ax = x * k; if (Math.abs(z * k) > Math.abs(az)) az = z * k; }
  }
  o.position.x -= ax; o.position.z -= az;
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).multiplyScalar(0.78).multiply(o.scale).applyQuaternion(o.quaternion).add(o.position);
    up = Math.max(up, heightAt(G, corner.x, corner.z) + 0.012 - corner.y);
  }
  o.position.y += Math.min(up, 0.6);
}
const reachOf = (g, S) => { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, l = Math.max((b.max.x - b.min.x) * S[0], (b.max.y - b.min.y) * S[1], (b.max.z - b.min.z) * S[2]); return l > 0.35 ? l * 0.4 : 0; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t);
const brewed = new THREE.Color(), browned = new THREE.Color(PAN_SAUCE);
const PADDLE = [[-0.38, -0.31, 0], [0.38, -0.31, 0], [-0.33, 0.2, 0], [0.33, 0.2, 0]]; // the edges of the wooden spatula
const CORNERS = [[-0.38, -0.36, 0.17], [0.38, -0.36, 0.17], [-0.25, 0.34, -0.16], [0.25, 0.34, -0.16]]; // of the blade
const HAND = [3.4, 1.45, 0.35], REST = [0.98, -0.45], LEAN = 0.25, hx = new THREE.Vector3(), hy = new THREE.Vector3(), hz = new THREE.Vector3(), hm = new THREE.Matrix4(); // where the hand is that holds the spatula, and where the blade rests
/** How high the hand is for a turner whose blade is at p, so that the shaft goes over the lip of the wok and not through its wall. */
const overLip = (v, p) => { const [r, y] = v.rim, u = (r + 0.04 - p.x) / (HAND[0] - p.x); return v.card && u > 0.05 ? clamp(p.y + (y + 0.12 - p.y) / u, HAND[1], 3.6) : HAND[1]; };
const UP = new THREE.Vector3(0, 1, 0), tint = new THREE.Color(), tmp = new THREE.Object3D(), v3 = new THREE.Vector3(), tq = new THREE.Vector3(), tq4 = new THREE.Quaternion(), at3 = new THREE.Vector3(), ALONG = new THREE.Vector3(1, 0, 0);
/** How big a piece is to its neighbours: half its middle measure. */
const fall = (u) => u * (2 - u); // the last bit down: at once, then softly
const girth = (g, s) => { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, S = Array.isArray(s) ? s : [s, s, s], d = [(b.max.x - b.min.x) * S[0], (b.max.y - b.min.y) * S[1], (b.max.z - b.min.z) * S[2]].sort((x, y) => x - y); return Math.min(0.15, Math.max(0.035, d[1] * 0.4)); };

function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
const DRY = ['salt', 'sugar', 'pepper', 'chili_flake', 'curry_powder', 'parmesan', 'oregano', 'cocoa'], BALL = new THREE.SphereGeometry(1, 20, 14), CHIP = new THREE.TetrahedronGeometry(0.06), PUDDLE = raggedDisc(0.62), SHELL = new THREE.SphereGeometry(0.42, 24, 10, 0, TAU, 0, Math.PI / 2);
const shellMat = () => (shellMat.m ??= new THREE.MeshStandardMaterial({ color: '#e6b48c', roughness: 0.6, side: THREE.DoubleSide }));
// How much of the noodles of a full pan lies in the picture of the wok: what else is in it must show.
const SPARE = 0.17, FLAT = 0.16;
const strands = (b) => ITEMS[b.id]?.[1] === 'noodle' && b.id !== 'sprout';
const POUR = 1.4; // how far above the rim a bottle is tipped
export const CAM_VIEWS = [
  { name: 'หน้าเตา', yaw: 0, pitch: 0, dist: 1 },
  { name: 'ใกล้',    yaw: 0, pitch: 0.1, dist: 0.8 },
  { name: 'บน',      yaw: 0, pitch: 0.56, dist: 1.02 },
  { name: 'ซ้าย',    yaw: -0.58, pitch: -0.04, dist: 1.04 },
  { name: 'ขวา',     yaw: 0.58, pitch: -0.04, dist: 1.04 },
];
const FIRE_COL = [new THREE.Color('#5cb4ff'), new THREE.Color('#ffad5c'), new THREE.Color('#ff842e')];
const MOST = 3e6; // pixels on the canvas: a phone showing the desktop site asks for twice as many, and may then drop the graphics altogether
/** The 3D context: the good one, or the plain one where memory is short. */
function context(canvas) {
  let why = ''; canvas.addEventListener('webglcontextcreationerror', (e) => { why = e.statusMessage || why; });
  for (const o of [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power' }]) { const gl = canvas.getContext('webgl2', { alpha: true, ...o }); if (gl) return gl; }
  throw new Error('no WebGL 2' + (why && `: ${why}`));
}
/** The shapes and pictures that a group is drawn with. */
let fetching = false; { const m = THREE.DefaultLoadingManager; m.onStart = () => { fetching = true; }; m.onLoad = () => { fetching = false; }; } // is any model or picture still on its way?
function drawnWith(root, out = new Set(), skip = null) {
  if (root === skip) return out;
  if (root.geometry) out.add(root.geometry);
  for (const m of [root.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture && !v.isRenderTargetTexture) out.add(v); for (const u of Object.values(m.uniforms ?? {})) if (u?.value?.isTexture && !u.value.isRenderTargetTexture) out.add(u.value); }
  for (const c of root.children) drawnWith(c, out, skip); return out;
}
/** Dishes that have something cooked in a pot. */
const potDish = (id) => !!DISHES.find((d) => d.id === id)?.steps.some((s) => s[0] === 'cook' && s[1] === 'pot');
// how broken a thing is after so many strokes: what goes into a paste is ground fine, tomato and dried shrimp are only bruised, peanuts break
const crushed = (id, n) => (['tomato', 'dried_shrimp', 'long_bean'].includes(id) ? 0 : n >= 5 && id !== 'peanut' ? 2 : n >= 3 ? 1 : 0);
export class Kitchen {
  constructor(canvas, layer, onTap) {
    this.warmed = new Map(); this.used = new Set(); // what lies on the graphics card since the last forget()
    this.soy = new THREE.Color('#4a2210');
    Object.assign(this, { canvas, layer, onTap, spots: [], tweens: [], bits: [], time: 0, desc: null, rect: { x: 0, y: 0, w: 1, h: 1 }, thumbs: new Map(), quality: 1, running: false, knife: null, live: false, camView: 0, camYaw: 0, targetYaw: 0, viewPitch: 0, targetPitch: 0, viewDist: 1, targetDist: 1, plateHold: 0 });
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, context: context(canvas), antialias: true, alpha: true });
    { const draw = r.render.bind(r); r.render = (...a) => { r.info.render.frame++; draw(...a); }; } // three.js hands a shape over once per frame number, and a shape that cast a shadow already holds the next number: given back and then drawn first, it stayed invisible for good (test/firstpic.mjs)
    this.lost = false; // the phone may take the graphics away while the page is in the background, and give them back later
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; }); canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.lamps(); });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setClearColor(0, 0);
    this.scene = new THREE.Scene(); this.market = this.scene.background = marketTexture();
    this.scene.environmentIntensity = 0.5;
    const sun = this.sun = new THREE.DirectionalLight('#ffe3bd', 3.6); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.0002; sun.shadow.normalBias = 0.012;
    this.scene.add(sun, sun.target, (this.sky = new THREE.HemisphereLight('#e2d2c4', '#3a2014', 0.24)));
    const rim = this.rim = new THREE.DirectionalLight('#ffd9b0', 0.55); rim.position.set(-4, 7, 7); this.scene.add(rim);
    this.fire = new THREE.SpotLight('#ff9a52', 0, 2.6, 1.45, 1, 2); this.fire.position.set(0, 0.42, 0); this.scene.add(this.fire, this.fire.target); // glow of the burner: a light goes through metal, so on the stove it only shines down
    // The table: a thick top with a raised rail along the far side. `bench` stands at the far edge; aim() says where that is.
    const bench = this.bench = new THREE.Group(); this.scene.add(bench); const wood = new THREE.MeshStandardMaterial({ ...counterMaps(), bumpScale: 1.2 }), planks = wood.clone(); planks.color.set('#6a5a50'); planks.roughness = 0.8; loadWood(wood); loadWood(planks, WOODS.planks); dimAway(wood); dimAway(planks, 1); wood.userData.tone = planks.userData.tone = 'table';
    const slab = new THREE.PlaneGeometry(78, 40); slab.translate(0, -20, 0); slab.attributes.uv.array.forEach((v, i, a) => (a[i] = v * 3)); { const top = mesh(slab, wood, 0, 0, 0, bench); top.rotation.x = -Math.PI / 2; top.castShadow = false; top.renderOrder = -1; this.top = top; }
    // The finished dish and its garnish are seen from above: there the same planks fill the whole picture, far past what any camera height shows, so no table edge and no market.
    { const far = new THREE.PlaneGeometry(160, 120), P = far.attributes.position, U = far.attributes.uv; far.translate(0, -60, 0); for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) * 3 / 78 + 1.5, P.getY(i) * 3 / 40); const all = mesh(far, planks, 0, 0, -84, this.scene); all.rotation.x = -Math.PI / 2; all.castShadow = false; all.renderOrder = -1; all.visible = false; this.wide = all; }
    { const w = 0.34, h = 0.3, c = 0.09, s = new THREE.Shape(); s.moveTo(0, -0.5); s.lineTo(w, -0.5); s.lineTo(w, h - c); s.quadraticCurveTo(w, h, w - c, h); s.lineTo(c, h); s.quadraticCurveTo(0, h, 0, h - c); s.lineTo(0, -0.5); // w points to the cook
      const g = new THREE.ExtrudeGeometry(s, { depth: 78, bevelEnabled: false, curveSegments: 6 }), P = g.attributes.position, U = g.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getZ(i) / 26, (P.getX(i) + P.getY(i)) / 13 + 0.37); g.translate(0, 0, -39); g.rotateY(-Math.PI / 2); // its x becomes depth
      const rail = mesh(g, wood, 0, 0, -w, bench); rail.castShadow = true; this.rail = rail; } this.woods = { wood, planks };
    { const brass = new THREE.MeshStandardMaterial({ color: '#c79a4a', metalness: 0.85, roughness: 0.34 }), line = mesh(new THREE.PlaneGeometry(78, 0.035), brass, 0, 0.004, 0.42, bench); line.rotation.x = -Math.PI / 2; line.castShadow = false; this.brass = tagged(line, 'tool:brass'); }
    this.props = makeCounterProps(dimAway); bench.add(this.props);
    onArrival((ids) => this.arrived(ids)); this.warmth = 1; this.paused = false; this.faces = [0, 0]; this.turned = 0;
    this.cam = new THREE.PerspectiveCamera(27, 1, 1, 90);
    this.stage = new THREE.Group(); this.scene.add(this.stage);
    // Pictures for menus are drawn with the same renderer.
    this.pic = new THREE.Scene(); this.lamps(); this.pic.environmentIntensity = 0.75;
    const l = new THREE.DirectionalLight('#fff4de', 2.4); l.position.set(-3, 7, 5); this.pic.add(l);
    this.picCam = new THREE.PerspectiveCamera(24, 1, 0.1, 50);
    const soft = canvasTexture(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); });
    this.steam = makeSteam(4); this.steam.forEach((s) => this.scene.add(s)); this.steamT = 0; this.steamK = 0;
    this.steamAt = null;
    { const map = flameMap();
      this.licks = [...Array(22)].map((_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.center.set(0.5, 0.06); s.visible = false; s.userData.low = i >= 11; s.userData.a = i < 11 ? Math.PI + 0.3 + i / 10 * (Math.PI - 0.6) : (i - 10.5) / 11 * Math.PI; this.scene.add(s); return s; }); } // tongues of fire: 11 round the far side of the pan, 11 under its near side
    // The dark line where a thing meets the table: sunlight's shadow alone leaves it hovering.
    this.touch = new THREE.MeshBasicMaterial({ userData: { tone: 'none' }, color: '#0a0300', polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, transparent: true, depthWrite: false, map: canvasTexture(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [t, a] of [[0, 0.8], [0.6, 0.72], [0.74, 0.4], [0.87, 0.12], [1, 0]]) g.addColorStop(t, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }) });
    this.flare = [...Array(7)].map((_, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: i % 2 ? '#ff7a1e' : '#ffc04a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; this.scene.add(s); return s; });
    this.flareT = 1;
    // A thread of sauce falling from a tipped bottle, and grains for jars and tins.
    const drop = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0, 0), new THREE.Vector3(-0.16, -0.12, 0), new THREE.Vector3(-0.2, -1, 0)), 14, 0.045, 8);
    this.streamMesh = new THREE.Mesh(drop, new THREE.MeshStandardMaterial({ roughness: 0.1, side: THREE.DoubleSide }));
    this.grainGeo = new THREE.IcosahedronGeometry(0.035, 0); this.dropGeo = new THREE.SphereGeometry(0.03, 8, 6);
  }

  // ---- Building a station ----
  show(desc) {
    this.clear(); this.desc = desc; this.dish = desc.dish ?? dishOfLook(desc.look)?.id; dress(this); if (potDish(this.dish)) loadScene(sceneOf('pot')).then((p) => { if (p && this.desc?.vessel === 'pot' && !this.inPot) { this.intoPicture(); this.stale = true; this.arrange(); } if (this.desc?.look === 'tomyum') loadBroth().then(() => this.intoBroth()); }); this.burn = this.burnTo = desc.burn ?? 0; const s = this.stage, k = desc.kind; this.wide.visible = k === 'dish'; this.top.visible = !this.wide.visible; this.rail.visible = this.brass.visible = k !== 'dish'; this.props.visible = !['dish', 'plate', 'pick'].includes(k); const pb = this.props.getObjectByName('propBottles'); if (pb) pb.visible = k !== 'season'; this.hero = new THREE.Group(); s.add(this.hero); this.box = null; this.steamAt = null; this.spinning = false;
    if (k === 'chop') {
      const pic = pictureOf(BOARD); Object.assign(BOWL, pic ? BOARD.bowl : OWN, { h: OWN.h }); if (!pic) loadScene(BOARD).then((p) => { if (p && this.desc === desc && !this.gripped && !this.toCut) this.again?.(); }); // his bowls stand elsewhere than ours: all of the step is laid out anew
      this.board = makeBoard(); this.hero.add(this.board); this.contact(this.board); this.box = [2.3, 1.5, 2.15]; this.food = null; this.cutting = tagged(new THREE.Group(), 'item:' + desc.item); this.cutting.position.y = 0.42; this.cutting.rotation.y = SLANT; this.hero.add(this.cutting);
      this.bowls = [-1, 1].map((k) => { const b = dishOf(BOWL.r, BOWL.h); b.position.set(k * BOWL.x, BOWL.y, BOWL.z); this.hero.add(b); this.contact(b); return b; }); // on the left what goes into the pan, on the right the peel
      if (pic) this.ontoBoard(pic); this.waste = tagged(new THREE.Group(), 'item:' + desc.item); this.hero.add(this.waste); this.refill(); this.setCuts(desc.item, desc.cuts, null, desc.prep);
      this.knife = makeKnife(); this.knife.scale.setScalar(1.25); this.hold = new THREE.Group(); this.hold.add(this.knife); this.cutting.add(this.hold); this.knifeQ = 0; this.knifeT = this.knifeT0 = 0; this.knifeDown = 0; this.knifeFree = 1; this.knifeX = null; this.toCut = false; this.sawn = 0; this.sway = 0; this.press = 0;
    }
    if (k === 'egg') {
      { const b = dishOf(1.75, 0.95); this.hero.add(b); this.contact(b); } this.box = [1.9, 2.5, 1.85]; this.eggs = 0; this.holdEgg(); desc.eggs.forEach((q) => this.addYolk(q, false));
    }
    if (k === 'cook') {
      const v = this.vessel = makeVessel(desc.vessel, desc.verb === 'steam'); this.hero.add(v.group);
      if (desc.verb === 'sear' && !(desc.sides > 0)) this.faces = [0, 0]; else if (SLAB.includes(desc.verb) && !this.faces?.some((x) => x > 0)) this.faces = [(desc.sear ?? 4) * 2.2, (desc.sear ?? 4) * 2.2]; if (desc.verb === 'sear') this.turned = (desc.sides ?? 0) % 2;
      if (SLAB.includes(desc.verb)) v.tool = void v.tool?.removeFromParent(); // tongs turn a steak, not a spatula
      if (this.saucy) { v.tool?.removeFromParent(); v.tool = paddle(v.group); v.corners = PADDLE; } // a pan sauce is stirred with wood
      if (v.fire) { this.stove = makeStove(); this.hero.add(this.stove); v.group.position.y = 0.72; }
      this.contact(this.stove ?? (v.body ?? v.group));
      if (desc.vessel === 'pot' || desc.vessel === 'wok') this.intoPicture(); if (desc.vessel === 'wok' && !this.inPot) loadScene(WOK).then((p) => { if (p && this.desc === desc && !this.gripped) this.again?.(); }); // a picture that comes later: the step is laid out anew, as the food lies in the shape of our own wok
      if (desc.vessel === 'pot' && desc.verb === 'stir') this.dipSpoon(v);
      v.top = v.group.position.y; this.box = [desc.vessel === 'grill' ? 1.75 : 2.1, v.fire ? 2.1 : desc.vessel === 'mortar' ? 2.6 : 1.9, 1.9]; this.heat = desc.heat; this.swing = 1; this.turn = 0; this.strokes = 0; this.blending = 1; this.queue = null; this.blade = undefined; this.flowing = null; this.flareT = 1;
      this.boiling = desc.vessel === 'pot' && desc.verb !== 'steam'; this.frying = desc.vessel === 'wok' && desc.verb === 'fry'; if (this.frying || this.boiling || this.saucy) { this.fizz = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: this.boiling ? '#fff8e6' : this.saucy ? '#d4ae7a' : '#f3c56a', roughness: 0.08, transparent: true, opacity: this.saucy ? 0.42 : 0.55, depthWrite: false }), this.saucy ? 56 : 110); this.fizz.frustumCulled = false; this.fizz.visible = false; this.hero.add(this.fizz); } else this.fizz = null;
      if (['wok', 'pan'].includes(desc.vessel) && !this.frying) { const wok = desc.vessel === 'wok', o = this.pool = new Oil(this.ground().G, wok ? 0.74 : 0.8, wok ? 1.12 : 1.2, wok ? 1.72 : 1.36, !wok, !!this.inPot); v.group.add(o.group); if (desc.oil || !desc.needsOil && desc.verb !== 'sear') { o.pour(false); if (this.blended) o.soak(false); } } // drawn from the start, so that nothing has to be prepared when it is poured
      if (this.saucy) { this.broth = new Sauce(this.ground().G, 1.25, v.z ?? 0, broth()); v.group.add(this.broth.group); }
      if (this.frying) { // under an omelette
        const pic = !!this.inPot, o = this.oil = mesh(raggedDisc(pic ? OILY : 1.3, 96, pic ? 0.2 : 1), new THREE.MeshPhysicalMaterial({ ...(pic ? { map: clearFilm(), envMapIntensity: 0.55, clearcoat: 0.35 } : { map: oilFilm(), emissive: '#ffffff', emissiveMap: oilFilm(), emissiveIntensity: 0.22, envMapIntensity: 1.6, clearcoat: 1 }), roughness: 0.06, clearcoatRoughness: 0.03, bumpMap: ripple(), bumpScale: 6, transparent: true, opacity: 1, depthWrite: false }), 0, v.top + (pic ? OILTOP : 0.4), 0, this.hero); o.rotation.x = -Math.PI / 2; o.castShadow = false; o.renderOrder = -0.5; if (desc.needsOil && !desc.oil) o.scale.setScalar(1e-4);
      }
      if (['wok', 'pan'].includes(desc.vessel)) { this.drops = new THREE.InstancedMesh(this.dropGeo, new THREE.MeshStandardMaterial({ color: '#e8a63c', roughness: 0.25, envMapIntensity: 0.4 }), 22); this.drops.frustumCulled = false; this.hero.add(this.drops); }
      if (!COLD.includes(desc.vessel)) this.steamAt = [0, v.top + 1.1, 0];
      this.pourGear(); this.pourers = []; this.stain = 0; this.coat = 0; this.puddle = null; this.mash = null; this.awaited = new Set(); this.shells = []; this.eggs = desc.eggs?.length ?? 0;
      if (desc.cracks) { this.holdEgg(); this.eggInHand.visible = false; }
    }
    if (k === 'season') {
      { const b = desc.on ? makeTray() : dishOf(1.75, 0.95); if (desc.on) b.rotation.y = 0.32; this.hero.add(b); this.contact(b); } this.box = [1.9, 2.1, 1.85]; const m = new THREE.MeshStandardMaterial({ color: '#d9b98a', roughness: 0.12 }); this.sauce = mesh(new THREE.CircleGeometry(1, 48), m, 0, 0.1, 0, this.hero); this.sauce.rotation.x = -Math.PI / 2; this.sauceColor = new THREE.Color('#d9b98a'); this.spoons = 0; if (desc.on) { this.sauce.visible = false; this.layMeat(desc.on); }
      for (const [id, n] of Object.entries(desc.spoons)) for (let i = 0; i < n; i++) this.addSauce(id);
      this.sauce.material.color.copy(this.sauceColor);
      this.pourGear();
    }
    if (k === 'dish') { this.plate = makePlate(desc.look, desc.foods, desc.garnish, desc.extra); this.hero.add(this.plate); this.plateShadow = this.contact(this.plate.children[0], this.plate); this.plate.rotation.y = viewOf(desc.look).turn ?? (desc.look[0] === 'steak' ? 0.15 : 0); { const top = new THREE.Box3().setFromObject(this.plate).max.y; const w = desc.look[0] === 'soup' ? 1.85 : desc.look[0] === 'tomyum' ? 2.2 : desc.look[0] === 'krapao' ? PLATE_R + 0.56 : PLATE_R + 0.04; this.box = [w, Math.min(1.7, Math.max(0.7, top)), desc.look[0] === 'steak' ? 2.5 : desc.look[0] === 'krapao' ? PLATE_R + 0.16 : w]; } this.hero.add(makeSetting(desc.sticks, desc.leaf)); place(this.hero, this.dish); this.spinning = !desc.still; if (desc.steam) this.steamAt = [0, 0.45, 0.1]; this.layPhoto(); if (this.photo) this.box[1] = 0.7; }
    this.resetView(true);

    for (const d of desc.spots ?? []) this.addSpot(d);
    if (!desc.spots?.length || k === 'pick' || k === 'plate') this.hero.visible = k !== 'pick' && k !== 'plate' && !this.side;
    if (k === 'plate') this.ontoPlates();
    this.arrange();
    if (k === 'cook') { for (const [ref] of desc.stays ?? []) this.addBits(ref, false); for (const [id, n] of desc.before ?? []) if (n) this.seep(id, n, true); if (this.blended) this.soy.set(BLEND); for (const ref of desc.added) this.addBits(ref, false); for (const [id, n] of Object.entries(desc.spoons ?? {})) if (n) this.seep(id, n, true); }
    if (k === 'plate' || k === 'dish') this.cool(); this.mark(); this.pop(); this.trim();
  }
  /** The food goes brown, then black. What is added later starts out fresh. */
  scorch(dt) {
    this.burn = Math.min(this.burnTo, this.burn + dt * 0.12); if (!this.burn) return;
    for (const b of this.bits) {
      b.fresh ??= b.t < 1 ? Math.min(0.99, this.burn) : 0; const k = Math.max(0, (this.burn - b.fresh) / (1 - b.fresh)), m = b.im.material;
      if (b.pool) m.color.lerpColors(b.raw, b.done, ease(b.heat)).multiply(charTone(k, SOOT)); else if (m.userData.burn) m.userData.burn.value = k; else if (b.whole) m.userData.heat.uBurn.value = k;
      if (b.sheet) for (const n of ['white', 'yolk']) { const e = b.sheet.userData[n]; e.color.copy(e.userData.plain ??= e.color.clone()).multiply(charTone(k, SOOT)); }
    }
  }
  /** A spoon stands in what is warming in the pot, its head under the surface, and goes round with every stir. */
  dipSpoon(v) {
    const g = v.dip = new THREE.Group(), s = g.spoon = stirSpoon(), ring = (r, w, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 40), new THREE.MeshBasicMaterial({ color: '#fffdf4', transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; g.add(m); return m; };
    s.rotation.set(-0.3, 0, -0.42); s.position.y = -0.17; s.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.add(s); g.waves = [ring(0.2, 0.035, 0), ring(0.2, 0.03, 0)]; g.a = 0.5; g.left = 0; g.speed = 0; g.position.y = 1.02; v.group.add(g);
  }
  dipping(v, dt) {
    const g = v.dip, want = g.left > 0 ? Math.min(6.5, 1.5 + g.left * 2.2) : 0; g.speed += (want - g.speed) * Math.min(1, dt * 7); const go = g.speed * dt; g.a += go; g.left = Math.max(0, g.left - go);
    g.position.x = Math.cos(g.a) * 0.72; g.position.z = Math.sin(g.a) * 0.72; g.spoon.rotation.z = -0.42 - 0.1 * Math.cos(g.a); g.drift = (g.drift ?? 0) + (g.speed * 0.35 - (g.drift ?? 0)) * Math.min(1, dt * 1.5);
    g.waves.forEach((w, i) => { const u = (this.time * 1.1 + i * 0.5) % 1; w.scale.setScalar(0.9 + u * 1.5); w.material.opacity = 0.5 * (1 - u) * Math.min(1, g.speed / 3); });
    for (const b of this.bits) if (b.pool && b.list[0]) { tq4.setFromAxisAngle(UP, -g.drift * dt); b.list[0].q.premultiply(tq4); b.dirty = true; } // the milk runs on behind it
    if (v.liquid) v.liquid.rotation.z -= g.drift * dt;
  }
  /** A pot stands in the owner's picture: his pot, hob and counter in place of ours, which go out of sight but stay for the food to lie in. */
  intoPicture() {
    const S = sceneOf(this.desc.vessel), p = pictureOf(S), v = this.vessel; if (!p || !v || this.inPot) return; this.inPot = { scene: S, frame: null, glow: 0 }; this.scene.background = p.back;
    for (const o of v.group.children) if (o.userData.pot) o.visible = false;
    for (const o of [this.bench, this.decor, this.stove]) if (o) o.visible = false;
    if (S === WOK) { const shell = v.group.children[0]; for (const o of v.group.children) if (o !== shell && o !== v.tool) o.visible = false; shell.scale.y = S.deep; v.rim = [v.rim[0], deep(v.rim[1])]; v.floor = deep(v.floor); v.group.add(this.inPot.shade = wokShade(shell)); if (v.tool) { v.tool.removeFromParent(); const h = new THREE.Group(); h.position.set(0.72, 0.5, 0.35); h.add(turnerOf(p.turner)); v.tool = new THREE.Group().add(h); v.group.add(v.tool); v.corners = TURNER; v.card = true; } } for (const o of this.hero.children) if (o.material === this.touch) o.visible = false;
    if (v.liquid) soupSkin(v.liquid.material); for (const b of this.bits ?? []) if (b.pool && /^coco/.test(b.id)) soupSkin(b.im.material, true); this.potTone?.to.set('#cc5210'); // the picture may come after the food
    if (S === WOK) this.hero.add(this.inPot.fire = wokFire(S), this.inPot.cut = wokCut(p.fire, S)); else this.hero.add(this.inPot.wall = potWall(), this.inPot.fire = potFire(S.FIRE)); this.intoBroth();
  }
  /** Food is cut on the owner's board: his board, bowls and kitchen in place of ours. The picture cannot be walked round, so there the food goes round instead (`turnFood`). */
  ontoBoard(p) {
    this.inPot = { scene: BOARD, frame: null, back: new THREE.Matrix4(), small: 1 }; this.scene.background = p.back; for (const o of [this.bench, this.decor, ...this.hero.children]) if (o && o !== this.cutting) o.visible = false; this.hero.add(boardShade(BOARD));
  }
  get pictured() { return this.inPot?.scene === BOARD; }
  /** The food lies turned by as much as the camera would have gone round; long food is drawn smaller there, as the board is less deep than wide. What is in the bowl already stays in it. */
  turnFood() {
    const q = this.inPot, a = this.camYaw, k = 1 + (q.small - 1) * Math.abs(Math.sin(a)); this.cutting.rotation.y = SLANT - a; this.cutting.scale.setScalar(k);
    q.back.makeRotationY(a).scale(tmp.scale.setScalar(1 / k)); const e = q.back.elements; e[13] = 0.42 * (1 - 1 / k);
  }
  stayInBowl(f) {
    const q = this.inPot; f.traverse((o) => {
      if (!o.userData.off) return; for (let u = o.parent; u && u !== f; u = u.parent) if (u.userData.off) return;
      const own = () => { if (o.matrixAutoUpdate) o.updateMatrix(); o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); if (o.userData.off) o.matrixWorld.premultiply(q.back); };
      o.updateMatrixWorld = () => { own(); for (const c of o.children) c.updateMatrixWorld(true); };
      o.updateWorldMatrix = (up, down) => { if (up) o.parent.updateWorldMatrix(true, false); own(); if (down) for (const c of o.children) c.updateWorldMatrix(false, true); };
    });
  }
  /** The choices of garnish stand on the owner's table in his plates, once every picture of them is here; until then (or if one never comes) they stand as built. */
  ontoPlates() {
    const d = this.desc, ids = this.spots.map((s) => s.item); if (this.onTable || !ids.length) return;
    if (!platesReady(ids, this.w, this.h)) { loadPlates(ids, this.w, this.h).then((all) => { if (all && this.desc === d && !this.onTable) { this.ontoPlates(); if (this.onTable) this.arrange(); } }); return; }
    this.onTable = makeTable(); this.stage.add(this.onTable.mesh); this.onTable.fade(1 - this.near); this.resetView(true);
    for (const s of this.spots) { const p = s.paper = plateOf(s.item, PITCH.plate); s.g.children.forEach((o) => { if (o !== s.body) o.visible = false; }); for (const o of s.body.children) o.visible = false; s.body.userData.item = null; s.body.rotation.y = 0; s.body.add(p.group); s.g.add(p.under); }
  }
  /** What pours out of a bottle: a stream, or grains. */
  pourGear() {
    this.streamMesh.visible = false; this.hero.add(this.streamMesh); this.grains = new THREE.InstancedMesh(this.grainGeo, new THREE.MeshStandardMaterial({ roughness: 0.6 }), 26); this.grains.frustumCulled = false; this.grains.visible = false; this.hero.add(this.grains);
  }
  addSpot(d) {
      const k = this.desc.kind, s = this.stage;
      const g = new THREE.Group(), body = new THREE.Group(); g.add(body); s.add(g);
      if (k === 'cook') g.visible = false; // while cooking, ingredients wait in a row of small pictures
      else if (d.sauce) { const b = makeBottle(d.sauce); b.scale.setScalar(1.18); body.add(b); }
      else { body.add(dishOf(1.08, 0.2)); const it = makeItem(d.item); it.position.y = 0.1; it.scale.setScalar(0.94); body.add(it); body.userData.item = it; }
      if (k !== 'cook') this.contact(body.children[0], g);
      const el = document.createElement('button'); el.className = 'spot'; el.type = 'button'; el.innerHTML = '<i></i><b></b>'; el.lastChild.textContent = d.label; el.dataset.id = d.id; if (k === 'cook') { el.classList.add('tray'); if (d.sauce) el.classList.add('shelf'); el.prepend(new Image()); el.firstChild.alt = ''; }
      el.addEventListener('click', () => this.onTap?.(d.id)); this.layer.append(el);
      this.spots.push({ ...d, g, body, el, home: new THREE.Vector3(), lift: 0, used: false });
  }
  /** Shows everything a dish needs once, a speck in size and one thing a frame, so the first real use does not stall. */
  warm(ids) { const all = ['#egg', '#oil', '#soy', '#salt', '#coconut', ...ids]; this.cold = all.filter((x) => !this.warmed.has(x)); }
  warmOne() {
    if (this.speck) { this.speck.removeFromParent(); this.speck = null; } if (!this.cold?.length || this.flowing) return; const id = this.cold.shift(), g = new THREE.Group(); let list;
    if (id === '#egg') { const s = eggSheet(() => 0, 0, 0, 1); list = [s, mesh(SHELL, shellMat(), 0, 0, 0), mesh(BALL, mat('#fff3da', { transparent: true, opacity: 0.7, roughness: 0.06 })), mesh(BALL, mat('#ffa20f', { roughness: 0.12 })), mesh(PUDDLE, new THREE.MeshStandardMaterial({ roughness: 0.12, transparent: true, opacity: 0.86, depthWrite: false }))]; const [e, m] = flakes(); list.push(new THREE.InstancedMesh(e, living(m, 'egg', false, this.soy), 1), new THREE.InstancedMesh(this.grainGeo, new THREE.MeshStandardMaterial({ roughness: 0.6 }), 1), new THREE.Mesh(BALL, this.streamMesh.material)); }
    else if (id[0] === '#') list = [makeBottle(id.slice(1))];
    else { if (poolOf(id, 'wok')) return; const [geo, m] = this.bitsFor(id); list = [new THREE.InstancedMesh(geo, living(m, id, this.desc.vessel === 'pot', this.soy), 1)]; }
    for (const o of list) g.add(o); g.traverse((o) => { o.frustumCulled = false; if (o.isInstancedMesh) { o.setColorAt(0, new THREE.Color('#fff')); o.setMatrixAt(0, new THREE.Matrix4()); } if (o.isMesh) o.castShadow = o.receiveShadow = true; }); g.scale.setScalar(1e-4); this.scene.add(g); this.speck = g; this.warmed.set(id, g);
  }
  /** Other condiments stand on the shelf now (some only go in at the end). */
  restock(spots) {
    if (this.desc?.kind !== 'cook') return; const want = spots.filter((s) => s.sauce), have = this.spots.filter((s) => s.sauce); if (want.map((s) => s.id).join() === have.map((s) => s.id).join()) return;
    for (const s of have) { s.el.remove(); s.g.removeFromParent(); } this.spots = this.spots.filter((s) => !s.sauce); this.desc.spots = spots; for (const s of want) this.addSpot(s);
    this.arrange(); this.mark();
  }
  /** Soft dark patch on the table under a thing. */
  contact(obj, parent = this.hero) {
    const b = new THREE.Box3().setFromObject(obj); if (b.isEmpty()) return null;
    const w = b.max.x - b.min.x, d = b.max.z - b.min.z, m = new THREE.Mesh(this.touchGeo ??= new THREE.PlaneGeometry(1, 1), this.touch);
    m.rotation.x = -Math.PI / 2; m.position.set((b.max.x + b.min.x) / 2, 0.01, (b.max.z + b.min.z) / 2); m.scale.set(w * 1.3, d * 1.3, 1); m.renderOrder = -0.5; parent.add(m); return m;
  }
  pop() { const s = this.stage; this.tween(0.32, (t) => s.scale.setScalar(0.94 + 0.06 * (1 - (1 - t) ** 3))); }
  /** A new round begins: the graphics card lets go of everything the last one drew, before anything new goes there. What is drawn again is handed over again by itself.
   *  Phones have little of this memory, and take the whole 3D away when a page wants too much. The materials stay, and with them their programs. */
  forget() {
    this.clear(); this.cool(); this.trim();
  }
  /** What was made ready for the pans is not wanted any more (the plate needs the room). */
  cool() { if (this.speck) { this.speck.removeFromParent(); this.speck = null; } this.cold = []; for (const g of this.warmed.values()) drawnWith(g, this.used); this.warmed.clear(); }
  /** Lets go of what earlier stations drew and this one does not. */
  trim() { const keep = this.kept(); for (const o of this.used) if (!keep.has(o)) o.dispose(); this.used.clear(); }
  kept() { const keep = drawnWith(this.scene, new Set([this.touchGeo])); for (const g of this.warmed.values()) drawnWith(g, keep); return keep; }
  /** The tom yum itself is a picture too, of the same pot; the pieces already in it stay where they are. */
  intoBroth() {
    const q = this.inPot, v = this.vessel; if (!q || q.soup || !brothPicture() || this.desc?.look !== 'tomyum' || !v?.liquid) return; const s = q.soup = makeBroth(); this.hero.add(s.face); q.wall.castShadow = false;
    v.liquid.material.dispose(); v.liquid.material = s.over; v.liquid.renderOrder = -0.5; v.liquid.receiveShadow = false; v.deep.visible = false;
    for (const b of this.bits ?? []) if (b.id === 'river_prawn' || isHerb(b.id)) { this.fill(b); this.layBit(b); b.dirty = true; } this.shade();
  }
  clear() { this.bare = false; this.side = null; this.steam.forEach((s) => { s.renderOrder = 0; }); this.hero?.position.set(0, 0, 0); if (this.inPot) { this.inPot = null; this.scene.background = this.market; this.bench.visible = true; if (this.decor) this.decor.visible = true; }
    drawnWith(this.stage, this.used);
    this.stage.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
    for (const b of this.bits) b.im.material.dispose(); for (const o of [this.drops, this.grains, this.oil, this.sauce, this.fizz]) o?.material.dispose(); this.oil?.geometry.dispose(); this.pool?.dispose(); this.broth?.dispose(); this.sauce?.geometry.dispose();
    if (this.food) this.dropFood(); if (this.waste) { this.emptyWaste(); this.heap?.material.dispose(); this.waste = this.heap = this.bowls = null; }
    if (this.onTable) { this.onTable.mesh.geometry.dispose(); this.onTable.mesh.material.dispose(); this.onTable = null; }
    this.stage.clear(); this.layer.replaceChildren(); this.spots = []; this.bits = []; this.floor = null; this.tweens = []; this.serving = null; this.tipView = null; this.near = 0; document.body.classList.remove('tipping'); this.replateLater = false; this.stage.scale.setScalar(1);
    this.mash?.userData.dispose?.(); this.mash = this.brewing = this.flowing = this.queue = this.knife = this.vessel = this.stove = this.meat = this.oiled = this.eggInHand = this.sauce = this.plate = this.photo = this.oil = this.pool = this.broth = this.drops = this.grains = this.puddle = this.fizz = null; this.boiling = false; this.pourers = []; this.shells = []; this.running = false;
  }
  dropFood() { this.food.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.food.removeFromParent(); this.food = null; }

  /** Selected / used / badge on every label, from the current description. */
  mark() {
    const d = this.desc; if (!d) return;
    for (const s of this.spots) {
      const n = s.sauce ? d.spoons?.[s.id] ?? 0 : d.kind === 'cook' ? d.added.indexOf(s.id) + 1 : 0, on = d.sel === s.id || d.garnish === s.id, egg = d.cracks && s.id === 'egg';
      s.used = d.kind === 'cook' && !s.sauce && n > 0 && !(egg && !d.count); s.on = on; // eggs stay in the tray until the work starts, for one more
      s.el.classList.toggle('on', on || n > 0); s.el.classList.toggle('used', s.used); s.el.querySelector('i').textContent = n ? (s.sauce ? `${n} ช้อน` : egg ? `${this.eggs} ฟอง` : n) : ''; s.el.setAttribute('aria-pressed', on || n > 0);
      if (s.body.userData.item) s.body.userData.item.visible = !s.used;
    }
  }

  /** The light all around. It is drawn on the graphics chip and kept nowhere else, so it has to be drawn again after a loss. */
  lamps() { const make = (scene, blur) => new THREE.PMREMGenerator(this.renderer).fromScene(scene, blur).texture; this.pic.environment = make(new RoomEnvironment(), 0.04); this.scene.environment = make(lampRoom(), 0.03); knifeSteel().envMap = make(bladeRoom(), 0.012); }
  // ---- Placing things so they fill the free part of the screen ----
  layout(rect) { if (rect.w < 40 || rect.h < 40) rect = { x: 0, y: 0, w: this.w, h: this.h }; const o = this.rect; if (rect.x === o.x && rect.y === o.y && rect.w === o.w && rect.h === o.h && rect.foot === o.foot && !this.stale) return; this.rect = rect; this.stale = false; this.arrange(); }
  resize(w, h) {
    this.w = w; this.h = h; this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75, Math.sqrt(MOST / (w * h || 1))) * this.quality); this.renderer.setSize(w, h, false); this.stale = true;
  }
  arrange() {
    if (!this.desc || !this.w) return;
    const cook = this.desc.kind === 'cook'; this.cam.fov = cook ? 34 : 27; if (cook) return this.closeUp();
    if (this.pictured) { const f = this.inPot.frame = framePot(BOARD, this.w, this.h, this.rect, this.w > this.h); this.view = potView(BOARD, this.w, this.h, f); this.pitch = BOARD.pitch; this.cam.fov = this.view.fov; return this.aim(); }
    const own = this.desc.kind === 'dish' ? viewOf(this.desc.look) : {}; this.pitch = (this.side ? PITCH.plate : this.photo ? 1.38 : own.pitch) ?? PITCH[this.desc.kind] ?? LOW[this.desc.vessel] ?? 0.78;
    if (this.side) { this.view = this.fit(this.side.pts, this.dishRoom()); this.aim(); return this.layTable(); }
    const n = this.spots.length, b = this.desc.kind === 'pick' || this.desc.kind === 'plate' ? null : this.box, gapX = this.desc.kind === 'season' ? (this.h < 480 && this.w > this.h ? 2.4 : 1.75) : 2.5, gapZ = this.desc.kind === 'season' ? 2.75 : 3.1;
    let best = null;
    for (const side of b && n ? [0, 1] : [0]) for (let c = 1; c <= Math.max(1, n); c++) {
      const rows = Math.ceil(n / c), pos = [], pts = []; if (this.desc.kind === 'season' && rows > 3) continue;
      const gridW = (c - 1) * gapX, gridD = (rows - 1) * gapZ, ox = side ? b[0] + 0.45 + SPOT + gridW / 2 : 0, oz = side ? -gridD / 2 + 0.2 : b ? b[2] + 0.35 + SPOT : 0;
      for (let i = 0; i < n; i++) { const row = Math.floor(i / c), inRow = row === rows - 1 ? n - row * c : c; pos.push([ox + ((i % c) - (inRow - 1) / 2) * gapX, oz + row * gapZ]); }
      if (b && !n && this.desc.kind === 'dish') { // round, so it can fill the view; the slate is longer than it is deep
        const long = this.desc.look[0] === 'steak', r = !long ? b[0] : 2.62;
        if (long && !this.spinning) { const a = this.plate?.rotation.y ?? 0, co = Math.cos(a), si = Math.sin(a); for (const x of [-2.32, 2.32]) for (const z of [-1.52, 1.52]) { const wx = x * co + z * si, wz = -x * si + z * co; pts.push([wx, 0, wz], [wx, 0.31, wz]); } }
        for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, x = Math.cos(a), z = Math.sin(a); if (!long || this.spinning) pts.push([x * r, 0.31, z * r]); pts.push([x * 0.62, b[1], z * 0.62]); }
      }
      else if (b) for (const x of [-b[0], b[0]]) for (const y of [0, b[1]]) for (const z of [-b[2], b[2]]) pts.push([x, y, z]);
      const half = gapX / 2 - 0.1, hi = this.desc.kind === 'season' ? 1.9 : 1;
      for (const [x, z] of pos) for (const dx of [-half, half]) pts.push([x + dx, 0, z + SPOT + 0.6], [x + dx, hi, z - (hi > 1 ? 0.3 : SPOT)]);
      const f = this.desc.kind === 'dish' && !n ? this.fit(pts, this.dishRoom()) : this.fit(pts); if (!best || f.d < best.d) best = { ...f, pos };
    }
    if (!best) return;
    if (this.serving?.pts) { const p = this.pitch, T = this.rect, tall = this.h > this.w; this.pitch = 0.42; this.tipView = { ...this.fit(this.serving.pts, { x: tall ? this.w * 0.03 : T.x, w: tall ? this.w * 0.94 : T.w, y: T.y, h: tall ? this.h * 0.6 : T.h }), pitch: 0.42 }; this.pitch = p; }
    if (own.zoom) best.d /= own.zoom; best.ox -= (own.panX ?? 0) * this.w; best.oy -= (own.panY ?? 0) * this.h;
    this.view = best; best.pos.forEach(([x, z], i) => { this.spots[i].home.set(x, 0, z); this.spots[i].g.position.set(x, 0, z); });
    if (this.onTable) this.spots.map((s) => s).sort((a, b) => a.home.z - b.home.z || a.home.x - b.home.x).forEach((s, i) => s.paper?.order(i));
    if (this.onTable) this.layTable();
    this.aim();
  }
  /** The far edge of the owner's table runs a little behind the back row of plates. */
  layTable() { this.aim(); let y; if (this.side) { const t = this.screen(...this.side.top).y; y = t - (this.screen(...this.side.low).y - t) * 0.16; } else y = this.screen(0, 0, Math.min(...this.spots.map((s) => s.home.z)) - 1.75).y; this.onTable.at(this.w, this.h, Math.max(this.h * 0.08, y)); if (!platesReady([], this.w, this.h)) loadPlates([], this.w, this.h).then((ok) => { if (ok && this.onTable) this.layTable(); }); } // the phone was turned: the other picture of the table
  /** A finished dish: nearly the whole width, on a table that fills the picture. */
  dishRoom() { const R = this.rect, tall = this.h > this.w, up = R.h * 0.13; return { x: tall ? this.w * 0.04 : R.x, w: tall ? this.w * 0.92 : R.w, y: R.y + up, h: R.h - up - 6 }; }
  /** Cooking: the vessel fills the width of the free area, the ingredients sit in rows under it. */
  closeUp() {
    this.pitch = LOW[this.desc.vessel] ?? 0.78; const R = this.rect, n = this.spots.length, tall = this.h > this.w, land = !tall, small = land || R.h - (R.foot ?? 0) < 300, foot = R.foot ?? 0;
    const food = this.spots.filter((s) => !s.sauce), shelf = this.spots.filter((s) => s.sauce), min = land ? 54 : small ? 46 : 50, most = Math.max(1, Math.floor((R.w - 16) / min)), split = (l) => { const k = Math.ceil(l.length / most) || 1, c = Math.ceil(l.length / k); return [...Array(k)].map((_, i) => l.slice(i * c, i * c + c)).filter((x) => x.length); };
    let lines = [...split(food), ...split(shelf)]; const one = split([...food, ...shelf]); if ((land || small) && one.length < lines.length) lines = one; // single horizontal bottom dock in landscape and short screens
    const rows = lines.length, cols = Math.max(1, ...lines.map((l) => l.length)), big = this.w > 700 && this.h > 700;
    const w = Math.min((R.w - 16) / cols, land ? (this.h < 480 ? 80 : 92) : big ? 88 : 64);
    const h = land ? (this.h < 480 ? 54 : 64) : small ? 52 : Math.min(big ? 88 : 64, w + 14);
    const hs = lines.map((l) => !land && !small && l.every((s) => s.sauce) ? h + 8 : h), sum = hs.reduce((a, x) => a + x, 0); // a shelf is taller in portrait, so bottles stand out
    let y = R.y + R.h - sum - (land ? 4 : 5); document.body.style.setProperty('--tray', `${sum + (land ? 10 : 12)}px`); this.tray = { w, lines: lines.map((l, i) => { const o = { l, y, h: hs[i] }; y += hs[i]; return o; }) };
    const [x, y0, y1, z] = FRAME[this.desc.vessel] ?? [2, 0, 2, 2], pts = [], bleed = tall && ['wok', 'pan'].includes(this.desc.vessel) ? this.w * 0.075 : -this.w * 0.05;
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; pts.push([Math.cos(a) * x, y1, Math.sin(a) * z], [Math.cos(a) * x * 0.7, y0, Math.sin(a) * z * 0.7]); }
    const free = tall ? { x: -bleed, w: this.w + bleed * 2 } : { x: R.x, w: R.w };
    const room = { ...free, y: R.y + (land ? 0 : 4), h: Math.max(60, R.h - sum - foot - (land ? 6 : 16)) };
    if (this.inPot) { const S = this.inPot.scene, f = this.inPot.frame = framePot(S, this.w, this.h, room, land); this.view = potView(S, this.w, this.h, f); this.pitch = S.pitch; this.cam.fov = this.view.fov; this.resetView(true); }
    else this.view = this.fit(pts, room); this.aim();
  }
  setView(idx) { if (this.inPot || this.onTable) return; const v = CAM_VIEWS[idx] ?? CAM_VIEWS[0]; this.camView = idx % CAM_VIEWS.length; this.targetYaw = v.yaw; this.targetPitch = v.pitch; this.targetDist = v.dist; }
  nudgeYaw(delta) { if (this.inPot && !this.pictured || this.onTable) return; if (this.pictured) { const F = this.food?.userData; if (!F || F.hand || (F.prep && !F.prep.includes('peel'))) return; } const most = this.desc?.kind === 'chop' ? Math.PI / 2 : 1.15; this.targetYaw = clamp(this.targetYaw + delta, -most, most); }
  resetView(snap = false) { this.camView = 0; this.targetYaw = 0; this.targetPitch = 0; this.targetDist = 1; if (snap) { this.camYaw = 0; this.viewPitch = 0; this.viewDist = 1; } }
  spinPlate(delta) { if (!this.plate) return; this.plate.rotation.y += delta; this.plateHold = 2.6; }
  aimAt(t, d, yaw = 0, pitch = this.pitch) { const c = this.cam, p = clamp(pitch, 0.34, 1.38), h = Math.cos(p) * d; c.position.set(t.x + Math.sin(yaw) * h, t.y + Math.sin(p) * d, t.z + Math.cos(yaw) * h); c.lookAt(t); c.updateMatrixWorld(); }
  fit(pts, r = this.rect) {
    const c = this.cam; c.aspect = this.w / this.h; c.clearViewOffset(); c.updateProjectionMatrix();
    const box = new THREE.Box3().setFromPoints(pts.map((p) => v3.clone().set(...p))), t = box.getCenter(new THREE.Vector3());
    const bounds = () => { let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; for (const p of pts) { v3.set(...p).project(c); const x = (v3.x + 1) / 2 * this.w, y = (1 - v3.y) / 2 * this.h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, x1, y0, y1 }; };
    let lo = 3, hi = 80; for (let i = 0; i < 18; i++) { const d = (lo + hi) / 2; this.aimAt(t, d); const q = bounds(); if (q.x1 - q.x0 > r.w || q.y1 - q.y0 > r.h) lo = d; else hi = d; }
    this.aimAt(t, hi); const q = bounds();
    return { d: hi, t, ox: (q.x0 + q.x1) / 2 - (r.x + r.w / 2), oy: (q.y0 + q.y1) / 2 - (r.y + r.h / 2), pts };
  }
  aim() {
    const m = this.tipView ? this.near : 0, a = this.view, b = this.tipView, mix = (x, y) => x + (y - x) * m, { d, t, ox, oy, pts } = m ? { d: mix(a.d, b.d), t: a.t.clone().lerp(b.t, m), ox: mix(a.ox, b.ox), oy: mix(a.oy, b.oy), pts: a.pts } : a;
    this.aimAt(t, d * this.viewDist, this.pictured ? 0 : this.camYaw, (m ? mix(this.pitch, b.pitch) : this.pitch) + (this.photo ? 0 : this.viewPitch)); this.cam.setViewOffset(...(a.full ?? [this.w, this.h]), ox, oy, this.w, this.h); this.cam.updateProjectionMatrix();
    const s = this.sun, c = s.shadow.camera, R = Math.max(this.tray && this.desc.kind === 'cook' ? 2.6 : 4, ...pts.map((p) => Math.hypot(p[0] - t.x, p[2] - t.z) + 0.6)); const sun = this.pictured ? BOARD.sun : this.sunAt; s.position.set(t.x + sun[0], sun[1], t.z + sun[2]); s.target.position.copy(t); c.left = c.bottom = -R; c.right = c.top = R; c.near = 1; c.far = 30; c.updateProjectionMatrix();
    { const ray = new THREE.Raycaster(), at = (y) => { ray.setFromCamera({ x: 0, y: 1 - y / this.h * 2 }, this.cam); const o = ray.ray.origin, k = ray.ray.direction; return k.y < -0.02 ? o.z - o.y / k.y * k.z : -99; }; // the edge shows a little under the top line, but always behind what stands on the table
      const back = Math.min(this.bowls ? BOWL.z - BOWL.r : 9, ...pts.map((p) => p[2])); this.bench.position.z = Math.min(back - 0.35, Math.max(at(this.rect.y + (this.desc.kind === 'dish' ? this.rect.h * 0.3 : this.desc.kind === 'cook' && this.h > this.w ? this.rect.h * 0.2 : Math.min(46, this.rect.h * 0.09) * (1 - m) + this.h * 0.3 * m)), -14)); }
    if (this.desc.kind === 'cook') {
      const { w, lines } = this.tray, ray = new THREE.Raycaster(), floor = new THREE.Plane(UP, -0.3), R = this.rect;
      { const bar = this.bar ??= Object.assign(document.createElement('div'), { className: 'shelfbar' }), n = Math.max(0, ...lines.map((x) => x.l.length)), y = lines[0]?.y ?? 0, last = lines.at(-1), bw = Math.min(R.w, n * w + 12); bar.style.cssText = `left:${R.x + (R.w - bw) / 2}px;top:${y - 5}px;width:${bw}px;height:${last ? last.y + last.h - y + 10 : 0}px`; bar.hidden = !n; if (bar.parentNode !== this.layer) this.layer.prepend(bar); }
      for (const { l, y: y0, h } of lines) l.forEach((p, i) => {
        const x0 = R.x + (R.w - l.length * w) / 2 + i * w; p.el.style.cssText = `left:${x0 + 1}px;top:${y0 + 2}px;width:${w - 2}px;height:${h - 4}px`; // never under 44 px wide: a finger has to hit it
        ray.setFromCamera({ x: (x0 + w / 2) / this.w * 2 - 1, y: 1 - (y0 + h / 2) / this.h * 2 }, this.cam); ray.ray.intersectPlane(floor, p.home);
      });
      return;
    }
    for (const p of this.spots) { // each label button covers its tray
      const a = this.screen(p.home.x, 0, p.home.z + (p.sauce ? 0.55 : SPOT)), e = this.screen(p.home.x + 1, 0, p.home.z), m = this.screen(p.home.x, p.sauce ? 1.8 : 0.7, p.home.z - (p.sauce ? 0 : SPOT * 0.8)), u = e.x - this.screen(p.home.x, 0, p.home.z).x;
      const w = Math.max(44, u * (p.sauce ? 1.68 : 2.42)), h = Math.max(44, a.y - m.y + 16); p.el.style.cssText = `left:${a.x - w / 2}px;top:${Math.min(m.y, a.y + 16 - h)}px;width:${w}px;height:${h}px`;
    }
  }
  screen(x, y, z) { v3.set(x, y, z).project(this.cam); return { x: (v3.x + 1) / 2 * this.w, y: (1 - v3.y) / 2 * this.h }; }

  // ---- Showing one action ----
  play(a) {
    const d = this.desc; if (!d) return;
    if (a.k === 'burn') { this.burnTo = Math.max(this.burnTo, a.v); return; }
    if (a.k === 'pick') { if (d.kind === 'plate') d.garnish = a.id; else d.sel = a.id; }
    if (a.k === 'cut') { this.splitFood(); if (a.w) { d.cross = a.w.cross; d.fine = a.w.fine; } this.toCut = true; this.knifeT = a.at; this.turnKnife(a.x ? this.facing() || this.knifeQ || 1 : 0); } // the food parts when the blade is through it
    if (a.k === 'more') this.nextOne(a.w);
    if (a.k === 'prep') { this.splitFood(); this.turnKnife(a.step === 'halve' ? 1 : 0); if (this.pictured) this.resetView(); this.toCut = true; if (!['head', 'trim', 'halve'].includes(a.step)) this.splitFood(); } // the knife takes the head off, the hands do the rest
    if (a.k === 'egg') { if (d.kind === 'cook') this.crack(a.q); else this.addYolk(a.q, true); }
    if (a.k === 'heat') { this.heat = d.heat = a.v; this.flareT = 0; }
    if (a.k === 'oil') this.pourOil();
    if (a.k === 'add') this.addBits(a.ref, true);
    if (a.k === 'count') { d.count = (d.count || 0) + 1; this.stir(a.mode); }
    if (a.k === 'time') { d.count = a.s; this.running = false; }
    if (a.k === 'dry') { d.dry = true; this.pat(); }
    if (a.k === 'flip') { d.sides = (d.sides || 0) + 1; this.turnMeat(); }
    if (a.k === 'spoon') { const s = this.spots.find((x) => x.id === a.id); if (d.kind === 'cook') this.season(s, a.id); else { if (s) s.pour = 0.75; this.addSauce(a.id); } }
    this.mark();
  }
  setCuts(item, cuts, old, prep) { const { cross, fine: minced } = this.desc; this.drawnAs = asCut({ cuts, prep, cross, fine: minced }); bin.n = this.desc.past?.length ?? 0; const f = cutBody(item, cuts, old, prep, cross, minced, this.desc.cooked && this.desc); const was = this.food?.userData.now; if (this.food) this.dropFood(); this.food = f; this.cutting.add(f); if (this.pictured) this.stayInBowl(f);
    // All of it stays on the board: moved in from the edge, and drawn a little smaller if there is too much of it.
    f.updateMatrixWorld(true); const q = new THREE.Vector3(), c = Math.cos(SLANT), n = Math.sin(SLANT), b = [9, -9, 9, -9]; f.traverse((o) => { if (!o.isMesh || o.parent.userData.off) return; const P = o.geometry.attributes.position, by = Math.max(1, Math.floor(P.count / 1200)); q.set(0, 0, 0); let m = o.matrix.clone(); for (let u = o.parent; u !== this.cutting; u = u.parent) m.premultiply(u.matrix); for (let i = 0; i < P.count; i += by) { q.fromBufferAttribute(P, i).applyMatrix4(m); const X = q.x * c + q.z * n, Z = q.z * c - q.x * n; b[0] = Math.min(b[0], X); b[1] = Math.max(b[1], X); b[2] = Math.min(b[2], Z); b[3] = Math.max(b[3], Z); } });
    const { x0, x1, z: D } = this.pictured ? BOARD.room : { x0: -2.4, x1: 2.4, z: 1.8 }, k = Math.min(1, (x1 - x0) / (b[1] - b[0]), 2 * D / (b[3] - b[2])), X = clamp(0, x0 - b[0] * k, x1 - b[1] * k), Z = clamp(0, -D - b[2] * k, D - b[3] * k), to = [X * c - Z * n, X * n + Z * c, k];
    if (this.pictured) this.inPot.small = Math.min(1, D / Math.max(0.1, Math.abs(b[0] * k + X), Math.abs(b[1] * k + X)));
    const sit = (t) => { const s = f.userData.now = old && was ? to.map((v, i) => was[i] + (v - was[i]) * ease(t)) : to; f.position.set(s[0], 0, s[1]); f.scale.setScalar(s[2]); f.userData.sat?.(s); }; f.userData.sit = sit; sit(old ? 0 : 1); if (old) f.userData.settle(0);
  }
  /** The peel of a food that is done stays in its bowl, each heap on the last; of many, only the newest lies on top. */
  throwAway(f, level) {
    f.updateWorldMatrix(true, true); const home = this.hero.matrixWorld.clone().invert(), top = Math.min(level, 3);
    if (level > 3) for (const o of [...this.waste.children]) if (o.userData.level === 3) this.unwaste(o);
    f.traverse((o) => {
      if (!o.isMesh) return; let u = o; while (u && u !== f && !u.userData.off) u = u.parent; if (!u?.userData.off) return;
      const own = !!o.geometry.userData.moves, m = new THREE.Mesh(own ? o.geometry.clone() : o.geometry, o.material); m.userData = { level: top, own }; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.matrix.multiplyMatrices(home, o.matrixWorld); this.waste.add(m);
    });
  }
  unwaste(o) { if (o.userData.own) o.geometry.dispose(); o.removeFromParent(); }
  emptyWaste() { for (const o of [...this.waste.children]) this.unwaste(o); }
  /** Both bowls as they are after everything prepared so far. */
  refill() {
    const past = this.desc.past ?? [], from = past.length; this.emptyWaste();
    for (let i = 0; i < Math.min(from, 4); i++) { bin.n = i; const f = cutBody(this.desc.item, [], null, past[i].prep, null, null, this.desc.cooked && this.desc); this.cutting.add(f); this.throwAway(f, i); f.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); f.removeFromParent(); }
    this.pile();
  }
  /** What is ready for the pan, in its bowl: the same pieces the pan will get, each where the heap is lowest. */
  pile() {
    if (this.heap) { this.heap.removeFromParent(); this.heap.material.dispose(); this.heap.dispose(); this.heap = null; }
    const id = this.desc.item, past = this.desc.past ?? []; if (!past.length) return;
    const block = blockShape(id), one = ['shrimp', 'river_prawn'].includes(id), bits = (id === 'river_prawn' && riverBits()) || bitsOf(id), [, , n0, s, lie0 = LIE(id)] = bits, [geo, m] = block ?? bits, lie = block ? { rx: 0, j: 0.24 } : lie0, near = { shrimp: 1.35, garlic: 2.6, river_prawn: 0.7 }[id] ?? 1.75, S = (Array.isArray(s) ? s : [s, s, s]).map((v) => v * near), /* seen closer than in the pan */ sizes = past.flatMap((w) => { const b = blocksOf(id, w); if (b) return Array(b.n).fill(b.size); const k = one ? 1 : chopScale(chops(w)); return Array(one ? 1 : Math.max(2, Math.round(Math.min(n0, 30) * manyOf(k) * 0.8))).fill(k); });
    const im = this.heap = new THREE.InstancedMesh(geo, living(m, id, false, this.soy), sizes.length), N = 24, R = BOWL.r * 0.86, cell = 2 * R / N, H = new Float32Array(N * N), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), c = new THREE.Color();
    tagged(im, 'item:' + id); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let j = 0; j < N * N; j++) { const r = Math.hypot((j % N + 0.5) * cell - R, (Math.floor(j / N) + 0.5) * cell - R) / BOWL.r; H[j] = r < 0.6 ? 0.1 : 0.1 + (BOWL.h * 0.62 - 0.1) * Math.min(1.6, (r - 0.6) / 0.26); }
    const under = (x, z, w, set) => { let h = 0; for (let j = Math.max(0, Math.floor((z - w + R) / cell)); j <= Math.min(N - 1, Math.floor((z + w + R) / cell)); j++) for (let i = Math.max(0, Math.floor((x - w + R) / cell)); i <= Math.min(N - 1, Math.floor((x + w + R) / cell)); i++) { const o = j * N + i; if (set) H[o] = Math.max(H[o], set); else h = Math.max(h, H[o]); } return h; };
    let put = 0; sizes.forEach((k, n) => {
      const B = Array.isArray(k) ? k.map((v) => v * (0.9 + 0.2 * rnd())) : S.map((v) => v * k * (RAW[id] ? lumpSize(rnd()) : 1)), rad = block ? B[1] + 0.1 * B[0] : girth(geo, B), w = block ? Math.min(0.6, Math.hypot(B[0], B[2])) : Math.min(0.45, reachOf(geo, B) * 0.6); /* a block's corners must stay inside the bowl */ let best = 9, bx = 0, bz = 0;
      for (let t = 0; t < 9; t++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()) * Math.max(0.05, R - w - 0.1), x = Math.cos(a) * r, z = Math.sin(a) * r, h = under(x, z, w * 0.7) + r * 0.12; if (h < best) { best = h; bx = x; bz = z; } }
      best = under(bx, bz, w * 0.7); if (block && best > 0.8) return; /* the bowl is full */ best = Math.min(best, 0.95); under(bx, bz, w * (block ? 0.5 : 0.7), best + (block ? B[1] * 1.35 : rad * 1.5)); n = put++;
      q.setFromEuler(e.set(lie.rx + (rnd() - 0.5) * lie.j, 0, (rnd() - 0.5) * lie.j)).premultiply(new THREE.Quaternion().setFromAxisAngle(THREE.Object3D.DEFAULT_UP, rnd() * 6.283));
      im.setMatrixAt(n, new THREE.Matrix4().compose(p.set(bx, best + rad, bz), q, new THREE.Vector3(...B))); im.setColorAt(n, c.setRGB(0.92 + rnd() * 0.14, 0, 0));
    });
    im.count = put; im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.position.copy(this.bowls[0].position); this.hero.add(im);
  }
  /** This one is ready: it goes into the bowl for the pan, and the next one comes onto the board. */
  nextOne(w) {
    this.splitFood(); this.sawn = 0; const d = this.desc, f = this.food, level = d.past?.length ?? 0, c = Math.cos(SLANT), n = Math.sin(SLANT); f.userData.settle(1); f.userData.sit(1); this.throwAway(f, level); f.traverse((o) => { if (o.userData.off) o.visible = false; });
    const from = f.position.clone(), k = f.scale.x, [bx, bz] = [-BOWL.x, BOWL.z], to = new THREE.Vector3(bx * c - bz * n, BOWL.y + 0.35 - 0.42, bx * n + bz * c); this.food = null;
    for (const o of this.cutting.userData.bits ?? []) o.removeFromParent(); this.cutting.userData.bits = null;
    Object.assign(d, { past: w.past.map((x) => ({ ...x })), cuts: w.cuts, prep: w.prep, cross: w.cross, fine: w.fine }); this.resetView(); this.setCuts(d.item, d.cuts, null, d.prep); this.knifeX = null;
    const g = this.food; this.tween(0.34, (t) => { if (this.food === g) g.position.y = (1 - ease(t)) * 1.1; });
    this.tween(0.4, (t) => { const u = ease(t); f.position.lerpVectors(from, to, u); f.position.y += 1.5 * 4 * u * (1 - u) * 0.5; f.scale.setScalar(k * (1 - 0.6 * u)); if (t >= 1) { f.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); f.removeFromParent(); if (this.desc === d) this.pile(); } });
  }
  /** Where along the cutting line the knife is, over the food as it lies now. */
  over(t) { const f = this.food; return f.position.x + f.scale.x * f.userData.place(t); }
  /** The tip of the knife runs along the back of a shrimp, the handle towards the cook. */
  /** The same when it cuts across: how far to the side of the food it is. */
  reach(t) { const f = this.food; return f.position.z + f.scale.x * (f.userData.across?.(t) ?? 0); }
  /** Which way the camera looks over the board, in quarter turns: 0 as at first, 1 or -1 from its side. */
  /** Meat is sawn through, not chopped. */
  get saws() { const f = this.food?.userData; return this.desc?.kind === 'chop' && SAWN.has(this.desc.item) && !f?.prep && !f?.hand; }
  /** The finger draws the blade to and fro in the meat; how far it went altogether is how deep it is. True when it is through. */
  saw(dx, dy, px) {
    if (!this.saws || this.toCut || (!this.sawn && this.knifeDown > 0)) return false;
    this.hold.updateWorldMatrix(true, false); const a = this.hold.localToWorld(new THREE.Vector3(0, 0, -1)), b = this.hold.localToWorld(new THREE.Vector3(0, 0, 1)), p = this.screen(a.x, a.y, a.z), q = this.screen(b.x, b.y, b.z), l = Math.hypot(q.x - p.x, q.y - p.y) || 1;
    const along = (dx * (q.x - p.x) + dy * (q.y - p.y)) / l; this.sway = clamp(this.sway + along / l * 2, -DRAW, DRAW); this.sawn = Math.min(1, Math.max(this.sawn, 0.06) + Math.hypot(dx, dy) / px); this.knifeDown = this.sawn; return this.sawn >= 1;
  }
  /** The blade is set down on the meat and stays where it is. */
  bite() { if (this.saws && !this.toCut && !this.sawn && this.knifeDown === 0) this.sawn = this.knifeDown = 0.06; }
  /** Which way the next cut goes: a blade that is in the meat already cannot turn any more. */
  facing() { return this.sawn ? this.knifeQ : this.quarter(); }
  quarter() { return this.desc?.kind === 'chop' ? Math.round(this.targetYaw / (Math.PI / 2)) || 0 : 0; }
  /** Let go halfway round: on to the nearer side. */
  squareUp() { this.targetYaw = this.quarter() * Math.PI / 2; }
  /** The knife always points away from the cook, so it goes round with the camera. */
  turnKnife(q) { if (this.knifeQ === q) return; this.knifeQ = q; this.knifeX = null; this.hold.rotation.y = q * Math.PI / 2; }
  /** Is this point of the screen on the board? */
  onBoard(px, py) {
    const ray = new THREE.Raycaster(); ray.setFromCamera({ x: px / this.w * 2 - 1, y: 1 - py / this.h * 2 }, this.cam);
    const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.42), new THREE.Vector3()); return !!p && Math.abs(p.x) < 2.6 && Math.abs(p.z) < 2;
  }
  slit([x, y, z, off]) {
    const f = this.food, k = this.knife; k.visible = true; k.rotation.set(-0.42 - 0.2 * off, 1.15, 0); k.position.set(0, -0.1, 1.2).multiplyScalar(k.scale.x).applyEuler(k.rotation); k.position.x += f.position.x + f.scale.x * x + 0.5 * off; k.position.y += f.scale.x * y + 0.9 * off; k.position.z += f.position.z + f.scale.x * z + 0.35 * off;
  }
  /** The blade is through: the slice comes away from where it was cut and falls over. */
  splitFood() {
    if (!this.toCut) return; this.toCut = false; this.sawn = 0; const d = this.desc, same = this.drawnAs === asCut(d); if (!same) this.setCuts(d.item, d.cuts, this.food, d.prep); const f = this.food, q = this.knifeQ, x = q ? this.reach(this.knifeT) : this.over(this.knifeT); // chopped as fine as it can be drawn: the knife still falls and bits still fly
    if (!same) this.tween(f.userData.slow ?? 0.26, (t) => { if (this.food === f) { f.userData.settle(t); f.userData.sit(t); } }); if (!f.userData.prep && !this.saws) this.crumbs(q ? f.position.x : x, ITEMS[d.item][3] ?? ITEMS[d.item][2], f.userData.top, q ? x : f.position.z);
  }
  /** A few small bits jump from the blade and stay on the board. */
  crumbs(x, colour, top, z = 0) {
    const raw = RAW[this.desc.item], m = mat(raw ? raw[0] : colour, { roughness: 0.5 }), fleck = raw ? nugget(2, 1, 0.45) : (this.flecks ??= new THREE.IcosahedronGeometry(1, 0)), many = raw ? 2 : 5;
    const all = this.cutting.userData.bits ??= [], fine = clamp((all.n ?? 0) / 150); all.n = (all.n ?? 0) + many; // the more it is chopped, the more of it lies about as mince; past CRUMBS bits the oldest are used again
    for (let i = 0; i < many; i++) { const o = all.length < (raw ? 26 : CRUMBS) ? mesh(fleck, m, x, 0, 0, this.cutting) : all.shift(), s = (0.022 + Math.random() * 0.028) * (1 + 0.9 * fine); all.push(o); const z0 = z + (Math.random() - 0.5) * 0.7, c = Math.cos(SLANT), n = Math.sin(SLANT), x1 = x + (Math.random() - 0.65) * 1.6, z1 = z0 + (Math.random() - 0.3) * 2.2, X = clamp(x1 * c + z1 * n, -2.35, 2.35), Z = clamp(z1 * c - x1 * n, -1.7, 1.7), vx = X * c - Z * n - x, vz = X * n + Z * c - z0, // they stay on the board
      h = 0.3 + Math.random() * 0.5, y0 = Math.min(0.5, top * 0.5); o.scale.set(s * 1.5, s * 0.7, s); this.tween(0.38 + Math.random() * 0.14, (t) => { o.position.set(x + vx * t, y0 * (1 - t) + h * 4 * t * (1 - t) + s * 0.6, z0 + vz * t); o.rotation.set(t * 5 * vz, i, t * 4 * vx); }); }
  }
  /** Where the knife is along the food, 0 to 1. */
  knifeAt() { return clamp(this.knifeT, 0.011, 0.989); }
  holdEgg() { this.eggInHand = makeItem('egg'); this.eggInHand.children.slice(1).forEach((c) => (c.visible = false)); const e = this.eggInHand.children[0]; e.position.set(0, 0, 0); e.scale.setScalar(1.35); { const b = new THREE.Box3().setFromObject(e), h = b.max.y - b.min.y; e.position.y = -(b.max.y + b.min.y) / 2; this.eggInHand.scale.setScalar(1.24 / h); } this.eggInHand.position.set(0, 1.9, 0.2); this.hero.add(this.eggInHand); }
  addYolk(q, anim) {
    const i = this.eggs++, a = i * 2.4 + 0.6, r = i ? 0.45 : 0.1, g = new THREE.Group(), x = Math.cos(a) * r, z = Math.sin(a) * r; g.position.set(x, 0.17, z); this.hero.add(g);
    const w = mesh(new THREE.SphereGeometry(1, 24, 12), mat('#fff6e2', { transparent: true, opacity: 0.72, roughness: 0.08 }), 0, 0.02, 0, g); w.scale.set(0.62, 0.09, 0.56); const y = mesh(new THREE.SphereGeometry(1, 24, 16), mat('#ffa916', { roughness: 0.15 }), 0, 0.12, 0, g); y.scale.set(0.3, q < 0.4 ? 0.07 : 0.2, q < 0.4 ? 0.42 : 0.3);
    if (q < 0.6) for (let k = 0; k < 4; k++) mesh(new THREE.TetrahedronGeometry(0.09), mat('#e8b48a'), Math.cos(k * 2) * 0.4, 0.14, Math.sin(k * 2) * 0.38, g).scale.y = 0.4;
    if (!anim) return;
    const e = this.eggInHand; g.scale.setScalar(0.01); this.tween(0.55, (t) => { const u = clamp((t - 0.35) / 0.4); g.scale.setScalar(0.01 + 0.99 * ease(u)); g.position.y = 0.17 + (1 - ease(u)) * 0.9; e.position.set(0, 1.9 - Math.sin(clamp(t / 0.3) * Math.PI) * 0.6, 0.2); e.visible = t < 0.32 || t > 0.95; });
  }
  /** The raw piece on the board, waiting to be patted dry and rubbed. */
  layMeat(id) {
    const [geo, m, k] = wholeCut(id), o = this.meat = tagged(mesh(geo, m, 0, TRAY, 0, this.hero), 'item:' + id); o.scale.setScalar(k * 1.12); o.rotation.y = 0.5; o.castShadow = true; geo.computeBoundingBox(); this.sauce.position.y = TRAY + geo.boundingBox.max.y * k * 1.12; this.wet();
  }
  wet() { const m = this.meat?.material; if (!m || m.clearcoat === undefined) return; m.clearcoat = this.oiled ? 0.75 : this.desc.dry ? 0.12 : 0.6; m.clearcoatRoughness = this.oiled ? 0.22 : this.desc.dry ? 0.6 : 0.28; }
  /** Grains lie where they fall on the meat; oil only makes it shine. */
  rub(id) {
    const [, kind, inside] = SAUCES[id], o = this.meat; if (!o) return; if (kind === 'bottle' || kind === 'can') { this.oiled = true; this.wet(); return; }
    const n = 90, ray = new THREE.Raycaster(), down = new THREE.Vector3(0, -1, 0), from = new THREE.Vector3(), g = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), new THREE.MeshStandardMaterial({ color: inside, roughness: 0.55 }), n); tagged(g, 'item:' + id); let c = 0; this.hero.updateMatrixWorld(true);
    for (let i = 0; i < n * 3 && c < n; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 1.1; from.set(Math.cos(a) * r, 3, Math.sin(a) * r); this.hero.localToWorld(from); ray.set(from, down); const hit = ray.intersectObject(o, false)[0]; if (!hit) continue; tmp.position.copy(o.worldToLocal(hit.point)); tmp.rotation.set(a, r * 9, i); tmp.scale.setScalar(0.008 + 0.009 * Math.random()); tmp.updateMatrix(); g.setMatrixAt(c++, tmp.matrix); }
    g.count = c; g.receiveShadow = true; o.add(g);
  }
  /** Kitchen paper comes down on the meat, is pressed twice, and goes away with the water. */
  pat() {
    const geo = new THREE.PlaneGeometry(1.9, 1.5, 24, 18).rotateX(-Math.PI / 2), P = geo.attributes.position, top = this.sauce.position.y, m = new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.95, side: THREE.DoubleSide, transparent: true }), o = mesh(geo, m, 0, 0, 0, this.hero); o.rotation.y = 0.35; o.castShadow = true;
    const hang = (press) => { for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), d = Math.hypot(x / 0.98, z / 0.62); P.setY(i, 0.018 * Math.sin(x * 9 + z * 4) * (1 - press * 0.7) + 0.012 * Math.sin(z * 13 - x * 5) - Math.max(0, d - 0.85) * (0.25 + press * 0.55)); } P.needsUpdate = true; geo.computeVertexNormals(); };
    this.tween(1.7, (u) => { const inn = ease(clamp(u / 0.22)), out = ease(clamp((u - 0.78) / 0.22)), press = u > 0.22 && u < 0.78 ? Math.sin(((u - 0.22) / 0.56) * TAU) ** 2 : 0; hang(press); o.position.set(-1.6 * (1 - inn) + 1.8 * out, top + 0.05 - press * 0.03 + 1.5 * (1 - inn) + 1.7 * out, 0.1); m.opacity = Math.min(1, inn * 2) * (1 - out); m.color.set('#f4f1ea').lerp(DAMP, clamp((u - 0.3) / 0.4)); if (u > 0.55) this.wet(); if (u >= 1) { o.removeFromParent(); geo.dispose(); m.dispose(); } });
  }
  addSauce(id) { this.spoons++; if (this.desc.on) this.rub(id); const [, kind, inside, label] = SAUCES[id], c = new THREE.Color(inside); this.sauceColor.lerp(c, 1 / (this.spoons * 0.55 + 0.6)); }
  // ---- One screen: oil, eggs and condiments go straight into the pan ----
  /** A bottle comes in from the side, opens, tips, and `then` runs as the first drops land. */
  pour(p, then) { const round = (this.desc.vessel === 'wok' || this.saucy) && p.sauce !== 'oil'; p.pour = round ? Math.min(2.4, (p.pour ?? 0) + 1.5) : Math.min(1.3, (p.pour ?? 0) + 0.7); (p.then ??= []).push(then); if (!this.pourers.includes(p)) this.pourers.push(p); }
  pourOil() {
    const d = this.desc, o = this.oil; d.oil = true; const p = { sauce: 'oil', g: new THREE.Group(), side: 1 }; this.hero.add(p.g);
    const pool = this.pool; this.pour(p, () => { if (pool && this.pool === pool && !pool.sinking) pool.pour(); if (this.oil !== o || !o) return; o.visible = true; this.tween(0.9, (u) => o.scale.set(0.12 + 0.88 * ease(u), 0.12 + 0.88 * ease(u), 1)); }); p.pour = 1;
  }
  season(s, id) {
    const d = this.desc, ref = d.added.find((r) => !this.awaited.has(r) && !this.bits.some((b) => b.ref === r)); if (ref) this.awaited.add(ref);
    const go = () => { if (this.desc !== d) return; if (ref) { this.awaited.delete(ref); this.addBits(ref, true); } this.seep(id, 1); this.seasoned(); }; if (!s) return go();
    s.side ??= this.spots.filter((x) => x.sauce).indexOf(s) % 2 ? 1 : -1; s.g.visible = true; this.pour(s, go);
  }
  /** Sauces from an earlier step in this wok have long run together, whichever was poured last, and the oil went with them. */
  get blended() { const d = this.desc; return d?.kind === 'cook' && d.vessel === 'wok' && !!d.stays?.length && !!d.before?.some(([, n]) => n); }
  /** What the game puts in by itself goes in with the first spoon or stroke. */
  seasoned() { for (const [id, n] of this.desc.given?.splice(0) ?? []) this.seep(id, n); }
  /** Colour runs in where it lands; stirring carries it to the rest. */
  // the tom yum in the pot turns the colour it is served in: the chilli paste reddens it, the milk makes it thick
  redden(v, d, dt) {
    const s = this.inPot?.soup; if (s) return this.colourBroth(s, d, dt);
    const n = (id) => (d.spoons?.[id] ?? 0) + (d.before ?? []).reduce((a, [x, k]) => a + (x === id ? k : 0), 0);
    const paste = n('chili_paste'), red = (paste ? Math.min(0.92, 0.8 + 0.06 * paste) : 0) + (n('milk') ? 0.06 : 0), b = this.potTone?.v === v ? this.potTone : (this.potTone = { v, k: red, top: v.liquid.material.color.clone(), low: v.deep.material.color.clone(), to: new THREE.Color(this.inPot ? '#cc5210' : TOMYUM_BROTH), o: v.liquid.material.opacity });
    b.k += (red - b.k) * Math.min(1, dt * 1.6); v.liquid.material.color.copy(b.top).lerp(b.to, b.k); v.deep.material.color.copy(b.low).lerp(b.to, b.k); v.liquid.material.opacity = b.o + (0.86 - b.o) * b.k;
    for (const x of this.bits) if (x.pool && x.id === 'stock') { x.im.material.color.copy(x.raw).lerp(b.to, b.k); x.im.material.opacity = 0.4 * (1 - b.k * 0.7); } // the stock lies on top: a pale film of it hid the red
  }
  /** The same for the soup in the picture: it only shows what has gone in. */
  colourBroth(s, d, dt) {
    const n = (id) => (d.spoons?.[id] ?? 0) + (d.before ?? []).reduce((a, [x, k]) => a + (x === id ? k : 0), 0), now = s.u.now.value, k = s.fresh === undefined ? 1 : Math.min(1, dt * 1.6), paste = n('chili_paste'), stock = this.bits.find((b) => b.pool && b.id === 'stock'); s.fresh = false;
    now.x += ((stock ? ease(clamp(stock.t - 0.1)) : 0) - now.x) * (k === 1 ? 1 : Math.min(1, dt * 4)); now.y += ((paste ? Math.min(1, 0.8 + 0.1 * paste) : 0) - now.y) * k; now.z += ((n('milk') ? 1 : 0) - now.z) * k; if (stock) stock.im.visible = false;
    const boil = this.running ? 1 : this.heat === null ? 0 : [0.12, 0.22, 0.35][this.heat]; s.u.move.value.x += dt * (0.5 + boil); s.u.move.value.y += (boil - s.u.move.value.y) * Math.min(1, dt * 2);
  }
  seep(id, n, still) {
    const [, , inside] = SAUCES[id], dry = DRY.includes(id), amt = dry ? (['salt', 'sugar'].includes(id) ? 0 : 0.05) : 0.17, c = new THREE.Color(inside), z0 = this.vessel.z ?? 0, splash = this.bits.find((b) => b.pool && !b.firm);
    if (this.saucy) { const base = this.bits.find((b) => b.pool && b.id === 'stock'); if (base && ['pepper', 'mustard'].includes(id)) base.im.material.userData.speckled(); if (!dry) { const k = 1 - (id === 'cream' ? 0.45 : 0.86) ** n; if (still && base) { base.raw.lerp(c, k); base.done.lerp(c, k); base.im.material.color.copy(base.done); base.im.material.opacity += (0.98 - base.im.material.opacity) * k; } else this.tone(inside, k); } return; }
    if (splash && ['wok', 'pan'].includes(this.desc.vessel)) { const p = splash.list[0]; p.big = Math.min(1.12, (splash.fed ? p.big : 0.66) + 0.1 * n); splash.fed = true; splash.dirty = true; splash.im.visible = !this.bits.some(fine); return; }
    if (splash) { if (!dry) { const k = 1 - 0.86 ** n; splash.raw.lerp(c, k); splash.done.lerp(c, k); splash.im.material.color.lerp(c, k); } return; }
    if (!amt) return; this.soy.lerp(c.lerp(AMBER, 0.3), this.coat ? 0.35 : 1); this.coat = Math.min(0.85, this.coat + amt * n);
    for (const b of this.bits) if (!b.pool) for (const p of b.list) { const q = Math.hypot(p.tx, p.tz - z0); p.soak = still ? this.coat : Math.min(0.9, (p.soak ?? p.sauce) + amt * 3.2 * clamp(1.15 - q * 1.5)); if (still) p.sauce = p.soak; }
    if (still) { for (const b of this.bits) this.drawBits(b); this.shade(); return; } this.stain = 0.9;
    if (dry || !['wok', 'pan', 'bowl'].includes(this.desc.vessel)) return; const v = this.vessel;
    const pud = this.puddle ??= Object.assign(mesh(PUDDLE, new THREE.MeshStandardMaterial({ roughness: 0.12, transparent: true, opacity: 0.86, depthWrite: false }), 0, v.floor + 0.045, z0, v.group), { size: 0 }); if (!pud.size) pud.material.color.set(inside); else pud.material.color.lerp(new THREE.Color(inside), 0.4);
    pud.rotation.x = -Math.PI / 2; pud.castShadow = false; pud.visible = true; const a = pud.size, b = pud.size = Math.min(1, a + 0.35); this.tween(0.6, (u) => pud.scale.setScalar(Math.max(0.01, a + (b - a) * ease(u))));
  }
  /** The shell opens over the pan and the egg drops in. */
  crack(q) {
    const d = this.desc, v = this.vessel, y0 = v.top + 1.35, z = v.z ?? 0, n = ++this.eggs, x0 = n < 2 ? 0 : n % 2 ? -0.4 : 0.4; if (!this.eggInHand) return this.eggIn(n);
    const e = this.eggInHand.clone(); this.hero.add(e); if (!this.bits.some((b) => b.ref === 'egg')) this.awaited.add('egg'); // each egg has its own shell, so quick taps do not wait for each other
    const g = new THREE.Group(), half = [-1, 1].map((s) => { const o = mesh(SHELL, shellMat(), 0, 0, 0, g); o.rotation.z = s * -Math.PI / 2; return o; }), egg = new THREE.Group(); mesh(BALL, mat('#fff3da', { transparent: true, opacity: 0.7, roughness: 0.06 }), 0, 0, 0, egg).scale.set(0.3, 0.26, 0.3); mesh(BALL, mat('#ffa20f', { roughness: 0.12 }), 0, 0.02, 0, egg).scale.setScalar(0.19); g.position.set(x0, y0, z + 0.05); egg.visible = g.visible = false; this.hero.add(g, egg);
    let in_ = false, open = false; const to = v.top + v.floor + 0.12;
    this.tween(0.85, (t) => {
      if (this.desc !== d) return; e.visible = t < 0.2; e.position.set(x0, y0 - Math.sin(clamp(t / 0.2) * Math.PI) * 0.3, z + 0.05);
      if (t >= 0.2) { g.visible = true; const u = ease(clamp((t - 0.2) / 0.25)), out = clamp((t - 0.7) / 0.3); half.forEach((o, i) => { const s = i ? 1 : -1; o.position.set(s * (u * 0.34 + out * 1.6), u * 0.08 + out * 0.9, 0); o.rotation.z = s * (-Math.PI / 2 + u * 0.95); o.scale.setScalar(1 - out * 0.98); }); }
      if (t >= 0.3) { const u = clamp((t - 0.3) / 0.22); egg.visible = u < 1; egg.position.set(x0, y0 - (y0 - to) * u * u, z); egg.scale.set(1, 1 + u * 0.5, 1); if (u === 1 && !in_) { in_ = true; this.awaited.delete('egg'); this.eggIn(n); if (q < 0.6) this.shellBits(); } }
      if (t === 1 && !open) { open = true; e.removeFromParent(); g.removeFromParent(); egg.removeFromParent(); }
    });
  }
  shellBits() { const v = this.vessel; for (let i = 0; i < 4; i++) { const o = mesh(CHIP, shellMat(), (Math.random() - 0.5) * 0.7, v.floor + 0.2, (v.z ?? 0) + (Math.random() - 0.5) * 0.7, v.group); o.rotation.set(Math.random() * 3, Math.random() * 3, 0); this.shells.push(o); } }
  eggIn(n) {
    const old = this.bits.filter((b) => b.id === 'egg').at(-1); if (!old) return this.addBits('egg', true);
    if (old.pool) { const p = old.list[0]; if (this.brewing) { this.brewing.uEggs.value++; this.brewing.uBeat.value *= 0.6; } this.tween(0.45, (u) => { p.big = 1 + 0.05 * Math.sin(u * Math.PI * 3) * (1 - u); old.dirty = true; }); return; }
    if (old.sheet && old.heat < 0.75) { const s = old.sheet, z = this.vessel.z ?? 0; old.eggs = (old.eggs ?? 1) + 1; old.sheet = eggSheet(old.h, 0, z, old.eggs); old.sheet.userData.white.opacity = s.userData.white.opacity; this.vessel.group.add(old.sheet); s.removeFromParent(); s.traverse((o) => o.geometry?.dispose()); old.heat *= 0.7; const g = old.sheet; this.tween(0.35, (u) => g.scale.set(0.82 + 0.18 * u + 0.05 * old.eggs * u, 1, 0.82 + 0.18 * u + 0.05 * old.eggs * u)); return; }
    this.addBits('egg', true);
  }
  /** One frame of a bottle on its way in, open, tipped, and back. */
  carry(p, dt) {
    const d = this.desc, v = this.vessel; if (!p.model) { p.model = makeBottle(p.sauce); p.model.scale.setScalar(1.1); p.g.add(p.model); p.cap = p.model.userData.lid; const c = new THREE.Group(); c.scale.setScalar(1.1); p.g.add(c); c.add(p.cap); p.lid = c; p.u = p.open = p.tip = 0; p.g.traverse((o) => { if (o.isMesh && !o.material.transparent) o.castShadow = true; }); }
    const want = p.pour > 0, step = (x, on, s) => clamp(x + (on ? dt : -dt) / s); if (want) { p.u = step(p.u, true, 0.28); if (p.u > 0.8) p.open = step(p.open, true, 0.24); if (p.open > 0.7) p.tip = step(p.tip, true, 0.2); if (p.tip > 0.85) { for (const f of p.then.splice(0)) f(); p.pour -= dt; if (this.desc !== d) return; if ((d.vessel === 'wok' || this.saucy) && p.sauce !== 'oil') this.drizzle(p, dt); } }
    else { p.tip = step(p.tip, false, 0.18); if (p.tip < 0.3) p.open = step(p.open, false, 0.2); if (p.open < 0.4) p.u = step(p.u, false, 0.3); }
    const s = p.side, far = 1 - ease(p.u), k = ease(p.tip), len = p.model.userData.spout * 1.1, ang = 2, z = (v.z ?? 0) + 0.1, x = s * (Math.sin(ang * k) * len + 0.05 * k + (1 - k) * 0.95 + far * 2.6), y = v.top + POUR - Math.cos(ang * k) * len * k + (1 - k) * 0.1 + far * 0.5;
    p.g.position.set(0, 0, 0); p.ox = Math.cos(p.turn ?? 0) * (p.wide ?? 0) * k; p.oz = Math.sin(p.turn ?? 0) * (p.wide ?? 0) * k; p.model.position.set(x + p.ox, y, z + p.oz); p.model.rotation.z = s * ang * k; const o = ease(p.open); p.lid.position.set(s * (0.95 + far * 2.6) + s * 0.42 * clamp(o * 2 - 1), y * (1 - k) + (v.top + POUR + 0.1) * k + 0.34 * Math.min(1, o * 2) - 0.1 * clamp(o * 2 - 1), z + 0.1 * o); if (k < 0.01) p.lid.position.x = x + s * 0.42 * clamp(o * 2 - 1); p.lid.rotation.y = o * 5; p.g.visible = p.u > 0;
    if (!want && p.u <= 0) { this.pourers = this.pourers.filter((q) => q !== p); p.wide = 0; if (p.sauce === 'oil') p.g.removeFromParent(); }
  }
  /** Poured in a ring over the food, once round for a spoon, and it wets what it lands on. */
  drizzle(p, dt) {
    p.wide = Math.min(0.56, (p.wide ?? 0) + dt * 1.6); p.turn = (p.turn ?? (p.side > 0 ? 0 : Math.PI)) + dt * TAU / 1.4; if (DRY.includes(p.sauce)) return;
    const x = p.side * 0.05 + (p.ox ?? 0), z = (this.vessel.z ?? 0) + 0.1 + (p.oz ?? 0), f = this.flowing; let wet = false; if (this.broth) this.broth.drop(x, z, 0.095, dt * 0.75, SAUCES[p.sauce][2]);
    for (const b of this.bits) if (!b.pool && b.t >= 1) { const live = f && b.going === f; for (const g of b.list) { const d = Math.hypot((live ? g.x : g.tx) - x, (live ? g.z : g.tz) - z) / (0.15 + g.lag * 0.13); if (d < 1) { g.sauce = Math.min(1.25, g.sauce + dt * 14 * (1 - d * d)); g.soak = Math.max(g.soak ?? 0, g.sauce); wet = true; } } }
    if (wet) { this.soy.lerp(tint.set(SAUCES[p.sauce][2]).lerp(AMBER, 0.3), Math.min(1, dt * 5)); this.shade(true); }
  }
  addBits(ref, fly) {
    const spot = this.spots.find((s) => s.id === ref), id = spot?.item ?? this.desc.items?.[ref]; if (!id) return; const pic = this.inPot?.scene === WOK, floor = pic ? deepFloor : wokFloor, pool = this.frying && id === 'egg_mix' ? [omeletGeo(pic ? 'wok_deep' : 'wok', floor), omeletMat(0), 1.12, 1, 0] : (this.frying && id === 'egg' && fryingEgg((r) => floor(r / 1.12), pic ? '_deep' : '')) || poolOf(id, this.desc.vessel); if (pic && pool && !pool[1].userData.done) pool[4] = deep(pool[4]); if (pool) { this.addPool(ref, id, this.saucy && id === 'stock' ? [...panSauce('#b5792c'), ...pool.slice(2)] : pool, fly); if (this.saucy) this.thicken(fly, id === 'stock'); return; }
    const pounds = this.desc.vessel === 'mortar' ? (ref.startsWith('old:') ? 6 : fly ? 0 : (this.desc.count || 0)) : 0, stage = crushed(id, pounds);
    const b = { ref, id, pounds, stage, t: fly ? 0 : 9, hop: 9, from: spot && !(this.desc.cracks && ref === 'egg') ? spot.home.clone() : new THREE.Vector3(0, 1.8, 0.2), heat: this.desc.done?.includes(ref) || this.desc.vessel === 'tray' ? 1 : fly || COLD.includes(this.desc.vessel) ? 0 : this.frying && id === 'egg' ? Math.min(1, (this.desc.count || 0) * 0.17) : 0.6 }; this.fill(b); this.bits.push(b); if (this.desc.vessel === 'mortar') { this.mortarPaste(fly); cleared(this.ground().G); this.onPaste(this.ground().G); } if (fine(b)) this.drinkOil(fly); if (fly && this.loose && id !== 'egg') this.throwIn(b); else this.layBit(b); this.shade(!!this.flowing || !!b.tumble); this.drawBits(b);
  }
  /** The soft food in the mortar: the paste, and the papaya that is tossed in it. What is still in pieces lies on top. */
  mortarPaste(fresh) {
    if (!this.vessel || this.desc?.vessel !== 'mortar') return; const soft = this.bits.filter((b) => PASTY(b.id)), papaya = this.bits.find((b) => b.id === 'papaya'), pounds = Math.max(0, ...soft.map((b) => b.pounds ?? 0));
    if (!this.mash) { this.mash = mortarHeap(); this.vessel.group.add(this.mash); } this.mash.userData.set({ ids: [...new Set(soft.filter((b) => b.pounds).map((b) => b.id))].sort(), pounds, papaya: papaya?.pounds, fresh });
    for (const b of this.bits) if (b.im) b.im.visible = b !== papaya && !(PASTY(b.id) && (b.stage ?? 0) > 0);
  }
  /** The ground as it is with the soft food on it. */
  onPaste(G) { const m = this.mash?.userData; if (m?.there) for (let x = -0.95; x <= 0.95; x += 0.025) for (let z = -0.95; z <= 0.95; z += 0.025) if (Math.hypot(x, z) < 0.9) raise(G, x, z, m.high(x, z)); }
  /** A sauce made in the pan is one liquid: the seasoning goes into the stock, and stirring brings it to its own colour. */
  get saucy() { const d = this.desc, all = Object.values(d?.items ?? {}); return d?.kind === 'cook' && d.vessel === 'pan' && all.includes('stock') && all.includes('sauce_mix'); }
  /** The target reduced colour of a pan sauce, guessed only from what the cook poured. */
  panTone() { return STEAK_SAUCES[steakSauceOf(this.desc?.spoons)]?.pan ?? PAN_SAUCE; }
  thicken(fly, replay = false) {
    const base = this.bits.find((b) => b.pool && b.id === 'stock'), mix = this.bits.find((b) => b.pool && b.id === 'sauce_mix'); if (!base || !mix) return;
    mix.im.visible = false; base.im.material.userData.speckled?.();
    if (fly && replay && !base.merged) { base.merged = true; for (const [id, n] of Object.entries(this.desc.spoons ?? {})) if (n) this.seep(id, n, true); }
    if (!fly) this.tone(this.panTone(), 1 - 0.6 ** (this.desc.count || 0));
  }
  /** The liquid in the pan: the spatula ploughs through it, and what is poured in lies on it until it is stirred. */
  simmer(dt) {
    const o = this.broth, b = this.bits.find((x) => x.pool && x.id === 'stock'), live = !!b && b.t > 0.9; o.group.visible = live; if (!live) return; b.im.visible = false;
    const m = b.im.material, mix = this.bits.find((x) => x.pool && x.id === 'sauce_mix'); if (m.map) o.pepper(); o.mesh.material.opacity = 0.35 + 0.65 * m.opacity; if (!o.filled) o.fill(m.color);
    if (mix && !mix.fell && mix.t > 0.35) { mix.fell = true; if (mix.t < 2) for (const [x, z, r] of [[0, 0.05, 0.3], [0.22, -0.1, 0.2], [-0.24, 0.16, 0.22]]) o.drop(x, z, r, 0.06, this.panTone()); }
    o.tick(dt, this.flowing?.push ?? null, this.brew(m.color, o), mix ? 1 : clamp(0.4 + (this.desc.count || 0) * 0.12 + Object.keys(this.desc.spoons ?? {}).length * 0.08, 0.4, 0.9));
  }
  /** The colour of the whole pan when it is mixed: dark things tint a sauce much more than cream lightens it, and it browns as it is stirred. */
  brew(plain, o) {
    const all = Object.entries(this.desc.spoons ?? {}).filter(([id, n]) => n > 0 && SAUCES[id]); o.first ??= plain.clone(); if (!all.length) return plain;
    let W = 4; const L = ['r', 'g', 'b'], sum = L.map((q) => Math.log(Math.max(0.004, o.first[q])) * 4);
    for (const [id, n] of all) { const w = n * (DRY.includes(id) ? 0.3 : 1); brewed.set(SAUCES[id][2]); L.forEach((q, i) => { sum[i] += Math.log(Math.max(0.004, brewed[q])) * w; }); W += w; }
    return brewed.setRGB(...sum.map((x) => Math.exp(x / W)), THREE.LinearSRGBColorSpace).lerp(browned.set(this.panTone()), 0.4 + 0.42 * (1 - 0.6 ** (this.desc.count || 0)));
  }
  tone(color, k) { const b = this.bits.find((x) => x.pool && x.id === 'stock'); if (!b) return; const c = new THREE.Color(color), a = b.raw.clone(), z = b.done.clone(), m = b.im.material, o = m.opacity; this.tween(0.5, (u) => { m.opacity = o + (0.98 - o) * k * u; b.raw.copy(a).lerp(c, k * u); b.done.copy(z).lerp(c, k * u); b.im.material.color.lerpColors(b.raw, b.done, ease(b.heat)); }); }
  /** Rice soaks the oil up: the pool sinks away and the grains turn glossy and a little golden. */
  drinkOil(slow) {
    const o = this.pool; if (!o) return; if (!slow) return o.soak(false); this.tween(0.7, (u) => { if (u === 1 && this.pool === o) o.soak(); }); // when it has landed
  }
  /** Into a wok, pan or bowl it just falls, and settles there by itself. */
  throwIn(b) {
    const { G, room } = this.ground(); b.tumble = true; if (fine(b)) { for (const p of b.list) sprinkle(G, room, b, p); return; }
    for (const p of b.list) { const a = Math.random() * TAU, d = Math.sqrt(Math.random()) * room.r * 0.8, x = room.x + Math.cos(a) * d * (room.wide ?? 1), z = room.z + Math.sin(a) * d, y = Math.max(heightAt(G, x, z), topAt(G, x, z)) + b.rad * p.size; p.tx = x; p.ty = y; p.tz = z; p.big = p.size; p.q = new THREE.Quaternion().setFromEuler(new THREE.Euler(b.lie.rx + (Math.random() - 0.5) * b.lie.j, 0, (Math.random() - 0.5) * b.lie.j)).premultiply(tq4.setFromAxisAngle(UP, Math.random() * TAU)); raise(G, x, z, y + b.rad * 0.5); }
  }
  /** A river prawn is grilled as it lay on the board: one, open, cut side up. */
  bitsFor(id) { return (id === 'river_prawn' && this.desc.vessel === 'grill' && riverBits()) || bitsOf(id); }
  /** The pieces themselves; again when their scanned model comes in. They hang on the vessel, so they tilt with it. */
  fill(b) {
    const whole = b.whole = SLAB.includes(this.desc.verb) && ITEMS[b.id]?.[1] === 'slab', egg = b.id === 'egg', inMortar = this.desc.vessel === 'mortar', [geo, m, n0, s, lie = LIE(b.id)] = whole ? ((w) => [w[0], w[1], 1, w[2], LIE(b.id)])(wholeCut(b.id)) : egg ? flakes() : SLAB.includes(this.desc.verb) && b.id === 'garlic' ? [half(), halfMat().clone(), 6, [0.15, 0.17, 0.18]] : inMortar ? mortarBits(b.id, b.stage ?? 0, b.id in (this.desc.cutScales ?? {})) : this.bitsFor(b.id), river = m.length > 1, cs = inMortar && (b.stage ?? 0) > 0 ? 1 : (this.desc.cutScales?.[b.id] ?? 1), inWok = this.inPot?.scene === WOK, n = whole || river ? 1 : n0 < 60 ? Math.round(n0 * manyOf(cs)) : inWok && hasFine(b.id) ? Math.round(n0 * SPARE) : n0, im = new THREE.InstancedMesh(geo, whole ? m : living(m, b.id, this.desc.vessel === 'pot', this.soy), n); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; this.vessel.group.add(im);
    const rice = ITEMS[b.id]?.[1] === 'rice' && b.id !== 'sticky_rice'; if (b.im) { b.im.removeFromParent(); b.im.material.dispose(); b.im.dispose(); }
    Object.assign(b, { im, lie, S: Array.isArray(s) ? s : [s, s, s], rad: rice ? 0.024 : girth(geo, s) * (b.id === 'sticky_rice' ? 0.46 : ITEMS[b.id]?.[1] === 'noodle' && b.id !== 'sprout' ? 0.5 : 1), reach: egg ? 0 : reachOf(geo, Array.isArray(s) ? s : [s, s, s]), soak: soak(b.id) });
    if (cs !== 1 && !b.pool && !egg && !rice && !strands(b)) { b.S = b.S.map((x) => x * cs); b.rad *= cs; b.reach *= cs; }
    if (this.desc.vessel === 'wok' && !b.pool && !egg && b.reach > 0.13 && n0 < 60 && !strands(b) && !(inWok && b.id === 'shrimp')) { b.S = b.S.map((x) => x * 0.8); b.rad *= 0.8; b.reach *= 0.8; } this.flowing = null; const old = b.heat === 1, sauced = old && this.desc.done.some((r) => r === 'sauce_mix');
    const had = b.list; b.list = [...Array(n)].map(() => ({ wait: Math.random() * 0.25, ph: Math.random() * 6, size: river ? 1 : RAW[b.id] ? lumpSize(Math.random()) : 0.84 + Math.random() * 0.32, long: rice ? lengthOf(Math.random()) : 1, hue: (Math.random() - 0.5) * 0.12, light: 0.8 + Math.random() * 0.3, up: 1, s: Math.random(), lag: Math.random(), sauce: sauced ? 1 : 0, fly: 0, roll: ITEMS[b.id]?.[1] === 'noodle' ? (b.id === 'sprout' ? 0.3 : 0.06) : lie.soft ? 0.3 : 1 }));
    if (had?.length) b.list.forEach((p, i) => { const q = had[i % had.length]; p.sauce = q.sauce; p.soak = q.soak; });
    if (b.id === 'river_prawn' && this.inPot?.soup) { im.removeFromParent(); im.material.dispose(); im.dispose(); b.im = prawnMesh(this.inPot.soup, b.list.length); this.vessel.group.add(b.im); Object.assign(b, { S: PRAWN, reach: 0, photo: true }); }
    if (isHerb(b.id) && this.inPot?.soup) { im.removeFromParent(); im.material.dispose(); im.dispose(); const k = herbCount(b.id, manyOf(cs)), w = herbSize(b.id) * Math.min(1.2, Math.max(0.75, cs)), one = b.list[0]; b.list = [...Array(k)].map((_, i) => b.list[i] ?? { ...one, wait: Math.random() * 0.25, ph: Math.random() * 6 }); b.im = herbMesh(this.inPot.soup, b.id, k); this.vessel.group.add(b.im); Object.assign(b, { S: [w, w, w], reach: 0, photo: true }); }
    if (inWok && im.material.userData.near) im.material.userData.near.value = 1;
    if (inWok && hasFine(b.id)) { im.geometry = noodleGeo(b.id, true); im.material.color.set('#ffe6c0'); if (!im.material.userData.top) draped(im.material, [0, 0.5, 1, 1.5].map((d) => deep(wokFloor(d)))); b.reach = reachOf(im.geometry, b.S); b.lie = { ...lie, j: FLAT }; }
    b.solid = null; const sticky = b.id === 'sticky_rice' && ['pot', 'bowl'].includes(this.desc.vessel), card = this.inPot?.scene === WOK && hasCard(b.id) ? pictureOf(WOK).food : null; if (sticky && !ricePicture()) loadRice().then((t) => { if (t && this.vessel && this.bits.includes(b)) { this.fill(b); this.layAll(); for (const o of this.bits) this.drawBits(o); } });
    if (sticky && ricePicture()) { im.removeFromParent(); im.material.dispose(); im.dispose(); b.im = bedOf(ricePicture(), im, this.desc.vessel === 'bowl'); b.solid = geo; this.vessel.group.add(b.im); }
    if (card) { const food = cardsOf(b.id, card, im, this.soy); b.solid = geo; im.removeFromParent(); im.material.dispose(); im.dispose(); b.im = food; this.vessel.group.add(food); }
    if (egg) for (const p of b.list) { p.yolk = Math.random() < 0.62 ? 0.75 + Math.random() * 0.25 : Math.random() * 0.12; p.size *= old ? 0.66 : 1; }
  }
  /** Height map of the bare vessel, and where food may lie in it. */
  ground() {
    const v = this.vessel; if (this.floor) return this.floor; const G = groundOf(v.group, [v.tool, v.shell, v.pestle, v.spoon, v.liquid, this.mash, this.pool?.group, this.broth?.group, ...this.bits.map((b) => b.im)].filter(Boolean)), [R, Y, D] = v.rim, cz = v.z ?? 0; if (v.level) levelled(G, v.level);
    const room = { x: 0, z: cz, r: v.r, wide: v.wide, heap: this.desc.vessel === 'wok', float: v.float ? 0.98 : undefined, inside: D ? (x, z) => Math.abs(x) < R && Math.abs(z) < D : (x, z) => Math.hypot(x, z - cz) < R, lid: D ? () => Y : (x, z) => Y - 0.03 + 0.34 * (1 - Math.min(1, Math.hypot(x, z - cz) / R)) };
    return (this.floor = { G, room });
  }
  /** Loose pieces in a wok, pan or bowl move by themselves; soup, mortar, mat and grill have their own ways. */
  get loose() { const d = this.desc; return d?.kind === 'cook' && ['wok', 'pan', 'bowl'].includes(d.vessel) && ['stir', 'toss', 'mix'].includes(d.verb); }
  /** Two eggs run out over what is in the pan and set there; the bits they tear into wait underneath. */
  layEgg(b) {
    const G = this.ground().G, bare = (b.bare ??= G.base.slice()), B = { ...G, base: bare, top: G.top.slice() }, v = this.vessel, z = v.z ?? 0, h = (x, y) => { let s = 0, n = 0; for (let i = -1; i < 2; i++) for (let k = -1; k < 2; k++) { s += Math.max(heightAt(B, x + i * 0.09, y + k * 0.09), topAt(B, x + i * 0.09, y + k * 0.09)); n++; } return s / n; };
    b.h = h; b.eggs ??= b.t < 1 ? 1 : Math.max(1, this.eggs); b.sheet = eggSheet(h, 0, z, b.eggs); b.sheet.scale.setScalar(0.01); v.group.add(b.sheet);
    b.list.forEach((p, i) => { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / b.list.length) * SHEET * 0.88; p.tx = Math.cos(a) * d; p.tz = z + Math.sin(a) * d; p.ty = h(p.tx, p.tz) + 0.03; p.yolk = yolkAt(p.tx, p.tz - z); p.q = new THREE.Quaternion().setFromAxisAngle(UP, a); p.big = 0; });
    for (let x = -SHEET; x < SHEET; x += 0.04) for (let y = -SHEET; y < SHEET; y += 0.04) if (Math.hypot(x, y) < SHEET * 0.9) raise(G, x, z + y, h(x, z + y) + 0.05);
    for (let i = 0; i < bare.length; i++) if (G.top[i] > B.top[i] && G.base[i] > -5) G.base[i] = Math.max(G.base[i], G.top[i]); // what comes next lies on it, also when it slides about
  }
  tearEgg(b) { const s = b.sheet, m = s.userData; b.sheet = null; if (b.bare && this.floor) { this.floor.G.base.set(b.bare); b.bare = null; } for (const p of b.list) p.big = p.size; this.tween(0.22, (u) => { m.white.opacity = 0.96 * (1 - u); m.yolk.opacity = 1 - u; if (u === 1) s.removeFromParent(); }); }
  /** A steak lies whole on the left of the pan; what goes with it has the right side to itself. */
  layPiece(b, p, at) { if (b.photo && isHerb(b.id)) return herbAt(p, b.id, b.S[0], this.bits.concat(this.bits.includes(b) ? [] : [b]).flatMap((o) => (o.photo && isHerb(o.id) ? o.list.filter((q) => q !== p && q.tx !== undefined).map((q) => [q.tx, q.tz, o.S[0]]) : [])), at); if (b.photo) return prawnAt(p, b.list.indexOf(p), b.list.length); const { G, room: all } = this.ground(); if (b.whole) { Object.assign(p, { tx: -0.42, ty: this.vessel.floor + 0.02, tz: 0, big: 1, over: this.turned ? 1 : 0, q: new THREE.Quaternion().setFromAxisAngle(UP, 0.53) }); return; } const room = SLAB.includes(this.desc.verb) ? { ...all, x: 1.02, z: 0, r: 0.66, wide: 0.5, inside: (x, z) => x > 0.62 && Math.hypot(x, z) < 1.34 && Math.abs(z) < 0.95 } : all; if (fine(b) && room.float === undefined) return sprinkle(G, room, b, p, at); if (b.id === 'river_prawn' && this.desc.vessel === 'grill') { const n = b.list.length; at ??= { x: 0, z: n > 1 ? b.list.indexOf(p) ? 0.3 : -0.3 : 0, yaw: n > 1 ? 0.15 : 0 }; } /* side by side, not across each other */ const few = b.list.length <= 14, lie = room.float !== undefined && this.desc.look === 'tomyum' ? { ...b.lie, sink: Math.min(b.lie.sink ?? 0.7, 0.3) } : b.lie, r = drop(G, (b.solid ?? b.im.geometry), b.S, lie, room, Math.random, { one: b.list.length === 1, big: p.size, keep: few, at }); p.tx = r.x; p.ty = r.y; p.tz = r.z; p.q = r.q; p.big = r.big; }
  layBit(b) { if (b.id === 'egg' && b.heat < 1 && this.vessel && ['wok', 'pan'].includes(this.desc.vessel)) return this.layEgg(b); for (const p of b.list) this.layPiece(b, p); }
  /** Everything comes to rest anew, well mixed. */
  layAll() { this.flowing = null; for (const b of this.bits) if (b.sheet) this.tearEgg(b); cleared(this.ground().G); this.onPaste(this.ground().G); const all = this.bits.filter((b) => !b.pool).flatMap((b) => b.list.map((p) => [b, p, Math.random() + (b.list.length === 1 ? -9 : b.S[0] > 0.2 ? 0 : 0.15) + this.lift({ ...p, b })])).sort((x, y) => x[2] - y[2]); for (const [b, p] of all) this.layPiece(b, p); this.shade(); }
  /** Something runny spreads out from the middle instead of landing in pieces. */
  addPool(ref, id, [geo, m, r, h, y], fly) {
    const v = this.vessel, im = new THREE.InstancedMesh(geo, m, 1), n = this.bits.filter((b) => b.pool).length, omelet = !!m.userData.done, firm = omelet || id === 'batter' || this.desc.vessel === 'fryer'; im.receiveShadow = true; im.castShadow = firm; im.frustumCulled = false; v.group.add(im); // tilts with the pan
    const p = { q: new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * 6), wait: 0, ph: 0, big: 1, hue: 0, light: 1, up: 1, tx: 0, tz: v.z ?? 0, ty: y + n * 0.01 }, raw = m.color.clone();
    if (this.inPot && /^coco/.test(id)) soupSkin(im.material, true);
    const b = { ref, id, im, S: [r, h, r], list: [p], pool: true, firm, t: fly ? 0 : 9, hop: 9, raw, done: raw.clone().multiply(omelet || this.desc.vessel === 'pot' ? WHITE : firm ? new THREE.Color('#e0a45c') : doneTint(id)), heat: this.desc.done?.includes(ref) ? 1 : fly || COLD.includes(this.desc.vessel) ? 0 : this.frying && omelet ? Math.min(1, (this.desc.count || 0) * 0.17) : 0.6 }; // an egg found in the wok is as far as its seconds on the fire
    if (m.userData.brew) { p.q.identity(); this.brewing = m.userData.brew; v.r = BEATEN.r - 0.3; } if (omelet) { p.q.identity(); m.userData.done.value = b.heat; im.castShadow = b.heat > 0.5; } if (b.heat === 1) m.color.copy(b.done); this.bits.push(b); if (this.desc.vessel === 'bowl') { v.level = this.brewing ? y - 0.03 : y + n * 0.01 + h * 0.25; v.r = this.brewing ? v.r : Math.min(v.r, 0.84); this.floor = null; this.ground(); this.layAll(); for (const o of this.bits) if (o !== b) this.drawBits(o); } // the rest floats in it, half sunk
    this.shade(); this.drawBits(b);
  }
  /** Every piece differs a little, and the ones deep in the heap get less light. */
  shade(live) { for (const b of this.bits) { b.list.forEach((p, i) => { if (!b.pool && !live) p.up = lightAt(this.ground().G, { x: p.tx, y: p.ty, z: p.tz }); const k = p.light * (0.45 + 0.55 * p.up); b.im.setColorAt(i, b.whole ? tint.setRGB(k, k, k) : b.pool ? tint.setRGB(k * (1 + p.hue), k, k * (1 - p.hue)) : tint.setRGB(k, p.yolk ?? ease(clamp(b.heat * 1.5 - p.lag * 0.5)), p.sauce * b.soak)); }); b.im.instanceColor.needsUpdate = true; } }
  /** Every stroke works a little more of the sauce into the food, also into what went in after it. */
  absorb() { if (this.coat) for (const b of this.bits) if (!b.pool) for (const p of b.list) p.soak = Math.max(p.soak ?? p.sauce, Math.min(this.coat * (0.75 + p.lag * 0.35), (p.soak ?? p.sauce) + this.coat * (0.12 + p.lag * 0.3))); }
  stir(mode) {
    const d = this.desc, tossing = mode === true || mode === 'toss' || (mode === undefined && d.verb === 'toss' && (this.strokes + 1) % 2 === 0);
    this.swing = 0; if (d.vessel === 'wok' && this.heat === 2 && tossing) this.flareT = 0;
    if (this.loose) return this.move(undefined, mode); this.absorb(); this.stain = 0.9; if (this.vessel.dip) this.vessel.dip.left = Math.min(11, this.vessel.dip.left + TAU);
    if (d.vessel === 'mortar') {
      for (const b of this.bits) {
        if (b.pool) continue;
        b.pounds = (b.pounds ?? 0) + 1;
        const next = crushed(b.id, b.pounds);
        if (next !== (b.stage ?? 0)) {
          b.stage = next; this.fill(b);
          for (const p of b.list) { const a = Math.random() * TAU, r = Math.random() * 0.32; p.tx = Math.cos(a) * r; p.ty = this.vessel.floor + 0.08; p.tz = Math.sin(a) * r; }
        }
        b.dirty = true;
      }
      this.mortarPaste();
    }
    for (const b of this.bits) { if (b.pool && d.verb !== 'flip') continue; b.hop = 0; for (const p of b.list) { p.x0 = p.tx; p.y0 = p.ty; p.z0 = p.tz; p.h = b.pool ? 0.9 : (tossing ? 1.05 : d.verb === 'flip' ? 0.24 + 0.4 * Math.max(...b.S) : d.vessel === 'mortar' ? 0.22 : 0.25) * (0.6 + Math.random() * 0.6); if (!b.pool) p.wait = Math.random() * 0.2; } }
    this.layAll();
  }
  wake() { this.queue = null; this.blade ??= { x: 0.6, z: 0.25 + (this.vessel.z ?? 0) }; this.flowing ??= { t: 0, ps: [], left: 0, toss: -1, n: 0, x: this.blade.x, z: this.blade.z, quiet: 0 }; }
  /** Sets the food going: mode 'stir' sweeps the spatula smoothly; 'toss' flicks the wok and launches ingredients airborne. */
  move(finger, mode) {
    const v = this.vessel; this.wake(); const f = this.flowing; f.quiet = 0;
    for (const b of this.bits) { if (b.pool || b.t < 1) continue; if (b.sheet) this.tearEgg(b); }
    if (finger !== undefined) { f.to = finger; f.held = 0.12; f.left = 0; return; }
    this.strokes++; const sauce = this.bits.find((b) => b.pool && !b.firm && this.desc.vessel !== 'bowl' && b.t > 0.8), coat = this.bits.find((b) => b.pool && !b.firm); if (coat) this.soy.set(ITEMS[coat.id][2]).lerp(AMBER, coat.id === 'coco_sauce' ? 0 : 0.42);
    if (coat) for (const b of this.bits) if (!b.pool) for (const p of b.list) p.soak = Math.min(0.9, (p.soak ?? p.sauce) + 0.1 + p.lag * 0.32);
    this.seasoned();
    if ((coat || this.coat) && this.desc.vessel === 'wok' && this.desc.stays?.length) { if (this.pool && !this.pool.sinking) this.pool.soak(); this.soy.lerp(BLENDED, 0.45); }
    this.absorb();
    for (const b of this.bits) if (!b.pool) { let m = 0; for (const p of b.list) m += p.soak ?? p.sauce; m = m / b.list.length + 0.15; for (const p of b.list) { const s = p.soak ?? p.sauce; if (s > m) p.soak = m + (s - m) * 0.45; } } // what the sauce fell on shares it with the rest
    if (this.puddle?.size) { const o = this.puddle, a = o.size, b = o.size = Math.max(0, a - 0.4); this.tween(0.4, (u) => { o.scale.setScalar(Math.max(0.01, a + (b - a) * u)); if (u === 1 && !o.size) o.visible = false; }); }
    for (const o of this.shells.splice(0)) this.tween(0.5, (u) => { o.position.y += 0.02; o.scale.setScalar(1 - u * 0.99); if (u === 1) o.removeFromParent(); });
    if (this.saucy) { if (this.bits.some((b) => b.id === 'sauce_mix')) this.tone(this.panTone(), 0.4); } else if (sauce) sauce.shrink = Math.max(0, (sauce.shrink ?? 1) - 0.3);
    for (const b of this.bits) if (b.id === 'egg' && !b.pool) for (const p of b.list) p.size = Math.max(0.5 + p.lag * 0.25, p.size * 0.84);
    const tossing = this.desc.verb === 'toss' && (mode === true || mode === 'toss' || (mode === undefined && this.strokes % 2 === 0));
    if (tossing) { f.toss = 0; f.left = 0; } else if (!(f.held > 0)) { if (!(f.left > 0.1)) f.a = Math.atan2(f.z - (v.z ?? 0), f.x); const wok = this.desc.vessel === 'wok'; f.left = Math.min(f.left + (wok ? 6.3 : 5.6), wok ? 8 : 9); } // a stroke by button goes round from where the blade is
  }
  /** One frame of moving food. */
  moving(dt) {
    const f = this.flowing, v = this.vessel, { G, room } = this.ground(), cz = v.z ?? 0; room.edge = v.rim[0] - 0.1; const grainy = room.heap && this.bits.some(fine), low = room.heap, soft = low ? 0.7 : 1; room.flat = low ? 0.3 : 1; room.up = low ? 0.7 : 2.2; /* among rice the food lies close, it does not pile up like balls */ room.pull = this.desc.vessel === 'wok' ? grainy ? 44 : 26 : this.desc.vessel === 'pan' ? 3 : 0; f.t += dt;
    const flat = room.heap && !(f.toss >= 0) && !this.bits.some(strands); // stirred in a wok it stays a bed; only a toss sends it up
    if (flat !== !!f.flat) { f.flat = flat; f.ps = []; for (const b of this.bits) if (b.going === f) { b.going = null; b.clumps = null; for (const p of b.list) { p.tx = p.x; p.ty = p.y; p.tz = p.z; p.blend = 1; } } }
    if (flat) for (const b of this.bits) if (!b.pool && !b.sheet && b.t >= 1 && b.going !== f) { b.going = f; b.tumble = false; const g = fine(b); for (const p of b.list) { if (!(p.blend < 1)) { p.x = p.tx; p.y = p.ty; p.z = p.tz; } p.q = p.q.clone(); p.b = b; p.fly = 0; p.big ||= p.size; join(b, p, g); f.ps.push(p); } }
    for (const b of this.bits) if (!b.pool && !b.sheet && b.t >= 1) if (b.going !== f) { b.going = f; b.tumble = false; if (fine(b)) f.ps.push(...gather(b, G)); else for (const p of b.list) { f.ps.push(p); const live = p.blend < 1; Object.assign(p, { x: live ? p.x : p.tx, y: live ? p.y : p.ty, z: live ? p.z : p.tz, vx: 0, vy: 0, vz: 0, wx: 0, wz: 0, r: b.rad * (p.big || 1) * (b.id === 'egg' ? soft : low ? 0.88 : 1), reach: b.reach, q: p.q.clone(), b, fly: 0 }); if (p.big === 0) p.big = p.size; } }
    const ps = f.ps; for (const p of ps) { p.fly = f.toss > 0.3 && p.touch && p.vy <= 0 ? 0 : Math.max(0, p.fly - dt); if (p.b.id === 'egg') { p.big += (p.size - p.big) * Math.min(1, dt * 5); p.r = p.b.rad * p.big * soft; } }
    // where the blade is
    let tool = null, to = null; f.held = Math.max(0, (f.held ?? 0) - dt); const R = v.rim[0];
    if (f.to) to = f.to; if (f.left > 0) { f.to = null; const da = Math.min(f.left, (low ? 3.2 : 9.5) * dt), r = R * (0.36 + 0.22 * Math.sin((f.a += da) * 1.7)); f.left -= da; to = { x: Math.cos(f.a) * r, z: cz + Math.sin(f.a) * r }; }
    const near = 1 - Math.exp(-dt * (flat ? 40 : low ? 20 : 24)), x = to ? f.x + (to.x - f.x) * near : f.x, z = to ? f.z + (to.z - f.z) * near : f.z, went = Math.hypot(x - f.x, z - f.z);
    if (dt > 0 && went > 1e-3) { const s = went / dt, k = Math.min(1, (flat ? 8 : 4.2) / s) / dt; tool = { x: f.x, z: f.z, vx: (x - f.x) * k, vz: (z - f.z) * k, wide: v.spoon ? 0.3 : 0.4, free: !(f.left > 0) }; } // it goes exactly where the finger goes; only its push has a limit
    f.push = tool && { ...tool }; f.x = x; f.z = z; this.blade = { x, z }; v.at = [x, Math.max(0, heightAt(G, x, z)) + (flat ? depth(x, z - cz) * 0.4 : 0), z];
    if (f.toss >= 0) { // up the far side, then through the air and back
      const was = f.toss; f.toss += dt; if (f.toss < 0.15) for (const p of ps) p.vz -= 22 * dt; else if (was < 0.15) for (const p of ps) { p.fly = 0.7; p.vy = 4.5 + p.s * 2 - (p.z - cz) * 0.6 + this.lift(p); const air = p.vy / 13; p.vz = ((cz - (p.z - cz) * 0.35) - p.z) / air * 0.9 + (p.s - 0.5) * 0.9; p.vx = -p.x * (grainy ? 1.1 : 0.35) + (p.lag - 0.5) * 1.1; p.wx = 5 + p.s * 5; p.wz = (p.lag - 0.5) * 6; }
      if (f.toss > 1 || (f.toss > 0.62 && !ps.some((p) => p.fly > 0))) f.toss = -1;
    }
    const fast = flat ? knead(G, cz, ps, tool, dt) : 0;
    if (this.brewing) { const s = brew(this.brewing, ps, tool, v.at, dt); if (f.quiet < 3 && s > 0.12) { if (tool) f.quiet = 0; else f.quiet += dt; this.shade(true); return; } } else if (!flat) { flow(G, room, ps, tool, dt); this.ride(ps, dt); lights(ps); for (const b of this.bits) if (b.going === f && fine(b)) carry(b, G, room, dt); }
    for (const b of this.bits) if (!b.pool) for (const p of b.list) if (p.soak > p.sauce) p.sauce = Math.min(p.soak, p.sauce + dt * 0.7); else if (p.soak < p.sauce) p.sauce = Math.max(p.soak, p.sauce - dt * 0.7);
    if (tool || f.toss >= 0 || f.held > 0) f.quiet = 0; else f.quiet += dt;
    if (flat) { if (f.quiet > 0.35 && (fast < 0.06 || f.quiet > 1.4) && this.bits.every((b) => b.t >= 1)) { freeze(G, ps); this.flowing = null; for (const b of this.bits) b.going = null; this.shade(); } else if (++f.n % 3 === 0) this.shade(true); return; }
    let speed = 0; if (f.quiet > 0.06) for (const p of ps) speed += Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.vz); // as soon as it is calm; waiting longer looks as if the food hangs
    if ((f.quiet > 0.45 || (f.quiet > 0.06 && speed < ps.length * 0.6)) && this.bits.every((b) => b.t >= 1)) this.rest(ps); else if (++f.n % 3 === 0) this.shade(true);
  }
  /** Among noodles most of the meat, egg and greens come up on top; else the strands would bury them all. */
  lift(p) { return p.lag > 0.3 && !strands(p.b) && this.bits.some(strands) ? 1 : 0; }
  /** While it all moves, those pieces ride on the surface of the heap. */
  ride(ps, dt) {
    if (!this.bits.some(strands)) return; const top = (this.tops ??= new Float32Array(256)).fill(-9), at = (v) => Math.min(15, Math.max(0, Math.floor(v / 0.25) + 8)), cz = this.vessel.z ?? 0;
    for (const p of ps) if (strands(p.b)) { const y = p.y + p.r * 0.8 + (p.n ? 0.3 : 0), w = this.inPot?.scene === WOK ? 1 : 0; for (let i = at(p.x) - w; i <= at(p.x) + w; i++) for (let j = at(p.z - cz) - w; j <= at(p.z - cz) + w; j++) if (i >= 0 && j >= 0 && i < 16 && j < 16) top[i * 16 + j] = Math.max(top[i * 16 + j], y); } // thin strands curl up well above the middle of their clump
    for (const p of ps) if (!(p.fly > 0) && this.lift(p)) { const y = top[at(p.x) * 16 + at(p.z - cz)] + p.r * 0.5; if (y > p.y) { p.y += (y - p.y) * Math.min(1, dt * 9); p.vy = Math.max(0, p.vy); } }
  }
  /** Quiet again: every piece finds its place next to where it stopped. */
  rest(ps) { if (this.brewing) { this.flowing = null; for (const p of ps) { p.tx = p.x; p.ty = p.y; p.tz = p.z; p.size = p.big || p.size; p.blend = 1; } for (const b of this.bits) { b.going = null; b.dirty = true; } return this.shade(); }
    this.flowing = null; const { G } = this.ground(); cleared(G); const all = []; for (const p of ps) { if (p.n) continue; p.sx = p.tx = p.x; p.sy = p.ty = p.y; p.sz = p.tz = p.z; p.blend = 1; all.push([p.b, p, p.y + this.lift(p)]); } for (const b of this.bits) if (b.going && fine(b)) { for (const p of b.list) { p.sx = p.tx = p.x; p.sy = p.ty = p.y; p.sz = p.tz = p.z; p.sq = p.q; p.blend = 1; all.push([b, p, p.y]); } b.clumps = null; }
    if (this.desc.vessel === 'wok' && all.length > 150) { // a grain or two flung up the wall slides back to the heap
      let cx = 0, cz = 0; for (const [, p] of all) { cx += p.x / all.length; cz += p.z / all.length; } const far = all.map(([, p]) => Math.hypot(p.x - cx, p.z - cz)), most = far.slice().sort((a, b) => a - b)[Math.floor(all.length * 0.95)] * 1.12;
      all.forEach(([, p], i) => { if (far[i] > most) { const k = most * (0.86 + 0.14 * p.s) / far[i]; p.x = p.tx = cx + (p.x - cx) * k; p.z = p.tz = cz + (p.z - cz) * k; } });
    }
    for (const b of this.bits) b.going = null; this.queue = all.sort((a, b) => b[2] - a[2]); this.batch = Math.ceil(all.length / 8);
  }
  /** A few pieces at a time, so no frame has to wait for all of them. */
  tidy() {
    const end = performance.now() + 3; let least = this.batch ?? 0; this.blending = 0; // at most eight frames, also on a slow phone
    while (this.queue.length && (least-- > 0 || performance.now() < end)) { const [b, p] = this.queue.pop(); p.blend = 0; b.dirty = true; if (fine(b)) { this.layPiece(b, p, p); continue; } p.sq = p.q.clone(); const s = p.size; p.size = p.big || p.size; const e = tq.set(1, 0, 0).applyQuaternion(p.sq); this.layPiece(b, p, { x: p.x, z: p.z, yaw: Math.atan2(-e.z, e.x) }); p.size = s; }
    if (!this.queue.length) { this.queue = null; this.shade(); }
  }
  /** Follow a finger going round the pan; `a` is the change of angle in radians. */
  swirl(a, angle) {
    this.turn += a; if (this.vessel.dip) { this.vessel.dip.a += a; this.vessel.dip.speed = Math.max(this.vessel.dip.speed, 2.5); } if (this.loose) { const r = this.vessel.rim[0] * (0.36 + 0.22 * Math.sin(angle * 1.7)); return this.move({ x: Math.cos(angle) * r, z: (this.vessel.z ?? 0) + Math.sin(angle) * r }); } if (this.vessel.rim[2]) return; const z = this.vessel.z ?? 0, w = this.vessel.wide ?? 1, c = Math.cos(a * 0.6), s = Math.sin(a * 0.6);
    for (const b of this.bits) if (b.t >= 1 && b.hop >= 1) { for (const p of b.list) { const x = p.tx / w, q = p.tz - z; p.tx = (x * c - q * s) * w; p.tz = x * s + q * c + z; yaw({ quaternion: p.q }, -a * 0.6); } b.dirty = true; }
  }
  /** The blade goes to the place in the vessel that is under the finger, wherever that is. */
  follow(px, py) {
    const v = this.vessel, { G } = this.ground(), cz = v.z ?? 0, lim = v.rim[0] * 0.8, o = this.cam.position, d = v3.set(px / this.w * 2 - 1, 1 - py / this.h * 2, 0.5).unproject(this.cam).sub(o).clone(); let y = 0.3, x = 0, z = 0; if (d.y > -1e-3) return;
    for (let i = 0; i < 3; i++) { const t = (v.top + y - o.y) / d.y; x = o.x + d.x * t; z = o.z + d.z * t - cz; const r = Math.hypot(x, z), k = r > lim ? lim / r : 1; x *= k; z = z * k + cz; y = heightAt(G, x, z) + 0.1; }
    const to = { x, z: z - cz }; this.gripped = true; this.lead(to); return to;
  }
  /** The spatula is held by a hand that stays to the right of the vessel, so the handle turns with where the blade is.
   *  The blade itself always slants the same way, a little away from the cook (LEAN), in every place: its near edge is a line along the handle, its far side shows. It never rolls over. Left alone it goes to lean at the right of the food. */
  holdTool(dt) {
    const v = this.vessel, h = v.tool.children[0], f = this.flowing, cz = v.z ?? 0, { G } = this.ground(), busy = this.gripped || (f && (f.held > 0 || f.left > 0)); this.idle = busy ? 0 : (this.idle ?? 9) + dt;
    const p = this.toolAt?.of === v ? this.toolAt : (this.toolAt = { of: v, x: REST[0], z: REST[1] + cz, y: 0.2 }), away = this.idle > 0.6 || (!f && !busy), to = away ? { x: REST[0], z: REST[1] + cz } : f ?? { x: p.x, z: p.z }, k = 1 - Math.exp(-dt * (away ? 5 : 45));
    p.x += (to.x - p.x) * k; p.z += (to.z - p.z) * k; if (away) { this.blade = { x: p.x, z: p.z }; if (f) { f.to = null; f.x = p.x; f.z = p.z; } }
    const far = away ? Math.hypot(to.x - p.x, to.z - p.z) : 0, ground = !away && v.at ? v.at[1] : Math.max(0, heightAt(G, p.x, p.z)), y = ground + Math.min(0.4, far * 0.8); p.y += (y - p.y) * Math.min(1, dt * 14);
    const Y = hy.set(HAND[0] - p.x, overLip(v, p) - p.y, HAND[2] + cz - p.z).normalize(), Z = (v.card ? hz.copy(this.cam.position).sub(at3.set(p.x, p.y + v.top, p.z)) : hz.set(0, 1, 0)), X = hx; Z.addScaledVector(Y, -Z.dot(Y)).normalize(); X.crossVectors(Y, Z); if (!v.card) Z.addScaledVector(X, X.z > 0 ? -LEAN : LEAN).normalize(); X.crossVectors(Y, Z);
    h.quaternion.setFromRotationMatrix(hm.makeBasis(X, Y, Z)); let low = 0; for (const [a, b, c] of v.corners ?? CORNERS) low = Math.min(low, a * X.y + b * Y.y + c * Z.y); h.position.set(p.x, p.y - low - 0.02, p.z); if (v.corners) h.position.addScaledVector(hy.set(Y.x, 0, Y.z), 0.28); /* the end of the blade is what touches */ v.tool.position.set(0, 0, 0); v.tool.rotation.y = 0; // its near edge is down in the food
  }
  /** The pictured turner shows its face, whichever way it leans. */
  turnFace(t) {
    const h = t.children[0], v = this.vessel, at = at3.copy(h.position).add(t.position); t.rotation.y = 0; const Y = hy.set(HAND[0], overLip(v, at), HAND[2]).sub(at).normalize(), Z = hz.copy(this.cam.position).sub(at.setY(at.y + v.top)); Z.addScaledVector(Y, -Z.dot(Y)).normalize(); h.quaternion.setFromRotationMatrix(hm.makeBasis(hx.crossVectors(Y, Z), Y, Z));
  }
  /** The blade goes there, as seen from the middle of the vessel. */
  lead(to) { if (this.loose) this.move({ x: to.x, z: to.z + (this.vessel.z ?? 0) }); }
  /** Middle of the vessel on the screen. */
  middle() { return this.screen(0, (this.vessel?.top ?? 0) + 0.4, 0); }
  drawBits(b) {
    const top = b.im?.material?.userData?.top; if (top) { let h = 0; for (const p of b.list) h = Math.max(h, p.ty + 0.34 * (p.tx * p.tx + p.tz * p.tz)); top.value += (h - top.value) * 0.3; }
    const melt = b.id === 'butter' ? Math.max(0.02, 1 - ease(b.heat)) : 1, boil = this.running && !b.pool, grow = b.pool && b.t < 1 ? 0.12 + 0.88 * ease(clamp((b.t - 0.1) / 0.8)) : 1;
    if (fine(b) && b.hop >= 1 && !boil && this.vessel.float === undefined) {
      const flows = b.going && b.going === this.flowing, y1 = 0.3 - this.vessel.top, o = [0, 0, 0, null];
      return paint(b, b.t < 1 ? (p) => { const u = ease(clamp((b.t - p.wait) / 0.62)); o[0] = b.from.x + (p.tx - b.from.x) * u + (1 - u) * Math.sin(p.ph) * 0.5; o[2] = b.from.z + (p.tz - b.from.z) * u + (1 - u) * Math.cos(p.ph) * 0.5; o[1] = y1 + (p.ty - y1) * u + 4 * u * (1 - u) * 1.9; o[3] = p.q; return o; }
        : (p) => { if (flows) { o[0] = p.x; o[1] = p.y; o[2] = p.z; } else { const u = p.blend < 1 ? fall(p.blend) : 1; o[0] = p.x = p.tx; o[1] = p.y = p.blend < 1 ? p.sy + (p.ty - p.sy) * u : p.ty; o[2] = p.z = p.tz; } o[3] = p.q; return o; });
    }
    b.list.forEach((p, i) => {
      let x = p.tx, y = p.ty, z = p.tz, spin = 0, turned = p.q;
      if (b.t < 1 && !b.pool) { const u = ease(clamp((b.t - p.wait) / 0.62)); x = b.from.x + (p.tx - b.from.x) * u + (1 - u) * Math.sin(p.ph) * 0.5; z = b.from.z + (p.tz - b.from.z) * u + (1 - u) * Math.cos(p.ph) * 0.5; const y1 = 0.3 - this.vessel.top; y = y1 + (p.ty - y1) * u + 4 * u * (1 - u) * 1.9; spin = u * 5; }
      else if (b.going && b.going === this.flowing) { x = p.x; y = p.y; z = p.z; }
      else if (p.blend < 1) { const u = fall(p.blend); x = p.sx + (x - p.sx) * u; y = p.sy + (y - p.sy) * u; z = p.sz + (z - p.sz) * u; tq4.slerpQuaternions(p.sq, p.q, u); turned = tq4; p.x = x; p.y = y; p.z = z; }
      else if (b.hop < 1) { const u = clamp((b.hop - p.wait) / 0.75); x = p.x0 + (p.tx - p.x0) * u; z = p.z0 + (p.tz - p.z0) * u; y = p.y0 + (p.ty - p.y0) * u + 4 * u * (1 - u) * p.h; spin = u * TAU; if (b.whole) { p.over = p.o0 + (p.o1 - p.o0) * ease(u); spin = 0; } }
      else if (boil) { if (this.vessel.float) y += Math.sin(this.time * 6 + p.ph) * 0.03; else y += Math.max(0, Math.sin(this.time * 11 + p.ph)) * 0.012; } // bobbing in water, only trembling on metal
      if (b.photo) spin = 0; // a picture has no back
      tmp.position.set(x, y - (1 - melt) * 0.09, z); if (spin) tmp.quaternion.setFromEuler(new THREE.Euler(spin, 0, 0)).multiply(p.q); else tmp.quaternion.copy(turned); if (b.whole && p.over) { const h = b.im.userData.thick ??= new THREE.Box3().setFromBufferAttribute((b.solid ?? b.im.geometry).attributes.position).max.y * b.S[1], o = p.over * Math.PI; tmp.quaternion.multiply(tq4.setFromAxisAngle(ALONG, -o)); tmp.position.y += h / 2; tmp.position.sub(at3.set(0, h / 2, 0).applyQuaternion(tmp.quaternion)); } // half a turn about its own middle
      const mp = this.desc?.vessel === 'mortar' && !b.pool ? (b.pounds ?? 0) : 0, ms = b.stage ?? 0;
      const flatU = !mp ? 0 : ms === 0 ? clamp(mp / 3, 0, 1) * 0.36 : ms === 1 ? clamp((mp - 3) / 2, 0, 1) * 0.22 : clamp((mp - 5) / 4, 0, 1) * 0.26;
      const spread = 1 + flatU * 0.38, squash = 1 - flatU;
      tmp.scale.set(b.S[0] * (p.long ?? 1) * grow * (b.dry ?? 1) * spread, b.S[1] * squash, b.S[2] * grow * (b.dry ?? 1) * spread).multiplyScalar(p.big * melt); if (b.reach && !spin && !b.whole && b.t >= 1 && !this.vessel.rim[2]) keepIn(tmp, (b.solid ?? b.im.geometry), this.ground().G, this.vessel.rim[0] - 0.06, this.vessel.z ?? 0); tmp.updateMatrix(); b.im.setMatrixAt(i, tmp.matrix);
    });
    b.im.instanceMatrix.needsUpdate = true; if (b.im.userData.bed) this.bed(b);
  }
  /** Sticky rice is one bed; its pieces only carry how cooked and how wet it is. */
  bed(b) {
    const o = b.im.userData.bed, z = this.vessel.z ?? 0, milk = this.bits.find((x) => x.pool && x.id === 'coco_sauce'); if (!o.base || o.milk !== milk) layBed(b, this.ground().G, z, this.vessel.rim[0], milk);
    if (drawBed(b, this.flowing?.push ?? null, z, this.dt ?? 0)) b.dirty = true;
  }
  /** Plays one part of the serving: the food tipped onto the plate, or the garnish falling on it. */
  serve(run) { this.served(); this.serving = run; if (run.pts) { this.closeIn(1); this.arrange(); } this.tween(run.time, (t) => { if (this.serving !== run) return; run.at(t); if (run.pts) { const n = run.near(t); if (n !== this.near) { this.closeIn(n); this.aim(); } } if (t >= 1) this.served(); }); }
  /** While the food is tipped out the camera is close and low, and only the plate is on the table (1); then back to the choices (0). */
  closeIn(n) { this.near = n; document.body.classList.toggle('tipping', n > 0.35); for (const s of this.spots) { s.g.visible = n < 0.98; s.g.scale.setScalar(Math.max(1e-3, 1 - n)); } this.onTable?.fade(1 - n * 1.5); }
  served() { const s = this.serving; this.serving = null; s?.end(); if (this.tipView) { this.tipView = null; this.closeIn(0); if (this.view) this.aim(); } if (this.replateLater) { this.replateLater = false; this.replated(); } }
  tween(d, fn) { this.tweens.push({ t: 0, d, fn }); fn(0); }

  // ---- Every frame ----
  tick(dt) {
    this.warmOne();
    this.time += dt; this.dt = dt; const T = this.time, d = this.desc;
    this.tweens = this.tweens.filter((w) => { w.t += dt; w.fn(clamp(w.t / w.d)); return w.t < w.d; });
    if (this.photo) this.fadePhoto();
    if (this.bare || this.photo) this.plate.children.forEach((o, i) => { if (i && o !== this.plateShadow && o !== this.photo?.plane) o.visible = false; }); // a spoon or a bowl whose model comes in late must not turn up on the picture
    if (this.spinning && this.plate && !this.photo) { if (this.plateHold > 0) this.plateHold -= dt; else this.plate.rotation.y += dt * 0.35; }
    const ck = Math.min(1, dt * 8.5);
    const camMoved = Math.abs(this.targetYaw - this.camYaw) + Math.abs(this.targetPitch - this.viewPitch) + Math.abs(this.targetDist - this.viewDist) > 1e-4;
    if (camMoved) {
      this.camYaw += (this.targetYaw - this.camYaw) * ck;
      this.viewPitch += (this.targetPitch - this.viewPitch) * ck;
      this.viewDist += (this.targetDist - this.viewDist) * ck;
      if (this.view) this.aimAt(this.view.t, this.view.d * this.viewDist, this.pictured ? 0 : this.camYaw, this.pitch + (this.photo ? 0 : this.viewPitch));
    }
    if (this.pictured) this.turnFood();
    for (const s of this.spots) {
      const up = s.on ? s.paper ? 0.14 : 0.42 : 0; s.lift += (up - s.lift) * Math.min(1, dt * 12);
      if (s.sauce && d?.kind === 'cook') { /* see carry() */ }
      else if (s.sauce) { // bottles fly over the bowl and tip while pouring
        s.pour = Math.max(0, (s.pour ?? 0) - dt); s.k = (s.k ?? 0) + ((s.pour > 0 ? 1 : 0) - (s.k ?? 0)) * Math.min(1, dt * 14); const k = s.k, sx = s.home.x >= 0 ? 1 : -1;
        s.body.position.set((sx * 1.05 - s.home.x) * k, 1.75 * k, (0.1 - s.home.z) * k); s.body.rotation.z = sx * 2.0 * k;
      } else { s.body.position.y = s.lift; s.body.rotation.y = s.on && !s.paper ? Math.sin(T * 2) * 0.12 : 0; }
    }
    if (this.sauce) { const l = Math.min(1, this.spoons / 14), h = 0.115 + l * 0.47, r = this.spoons ? (1.06 + (h - 0.1) * 0.93) * Math.min(1, 0.5 + l * 3.5) : 0.01, /* a puddle first, then up the wall of the bowl */ k = Math.min(1, dt * 6); this.sauce.position.y += (h - this.sauce.position.y) * k; const s = this.sauce.scale.x + (r - this.sauce.scale.x) * k; this.sauce.scale.set(s, s, 1); this.sauce.material.color.lerp(this.sauceColor, k); }
    if (this.knife) {
      const hit = this.toCut; const saws = this.saws; if (hit) { if (saws && this.knifeDown < 1) this.sway = DRAW * Math.sin(this.knifeDown * TAU * STROKES); this.knifeDown += dt / (saws ? SAW : DROP); if (this.knifeDown >= 1) { this.knifeDown = 1; this.splitFood(); this.knifeFree = 0; } } else if (!this.sawn) { this.sway *= Math.max(0, 1 - dt * 12); this.knifeDown = Math.max(0, this.knifeDown - dt / LIFT); this.knifeFree = Math.min(1, this.knifeFree + dt * 2.5); }
      const F = this.food.userData; if (hit || this.sawn) ; else if (this.live && this.desc.cooked && !this.quarter()) this.knifeT = cutSpot(this.desc.item, this.desc, 0, 0, true) ?? SLICED; // it waits where the next thin slice comes off
      else if (this.live) { this.knifeT0 = (this.knifeT0 + dt / this.sweep) % 2; this.knifeT = this.knifeT0 < 1 ? this.knifeT0 : 2 - this.knifeT0; }
      if (this.live && !hit && this.knifeDown === 0) this.turnKnife(F.along ? 1 : F.hand || (F.prep && !F.prep.includes('peel')) ? 0 : this.quarter());
      const q = this.knifeQ, down = saws ? this.knifeDown : ease(this.knifeDown), x = q ? -q * this.reach(this.knifeT) : this.over(this.knifeT), up = 1 - down; this.knifeTop = this.knifeTop ? this.knifeTop + (F.top - this.knifeTop) * Math.min(1, dt * 6) : F.top;
      this.knifeX = this.knifeX === null || hit ? x : this.knifeX + (x - this.knifeX) * Math.min(1, dt * (14 + 60 * this.knifeFree)); // eases over to where the slices went, then keeps up exactly
      this.knife.visible = this.knifeDown > 0 || hit || !(F.hand || F.prep?.includes('head') || F.prep?.includes('split')); // peeled by hand
      this.press += ((saws && (hit || this.sawn) ? 1 : 0) - this.press) * Math.min(1, dt * 30); const open = up * (1 - 0.75 * this.press);
      this.knife.position.set(this.knifeX, up * (this.knifeTop + 0.2 * (1 - this.press)), 0.2 + 0.35 * open + this.sway); this.knife.rotation.set(-0.12 * open + (saws ? this.sway * 0.12 : 0), 0, -0.3 * open); // held a little open, so the whole blade shows; upright when it cuts
      if (F.dip) { const [at, k] = F.dip, u = 1 - k; this.knife.visible = true; this.knife.position.set(this.food.position.x + this.food.scale.x * at, u * (F.top + 0.35), 0.2 + 0.35 * u); this.knife.rotation.set(-0.12 * u, 0, -0.3 * u); }
      if (F.blade) this.slit(F.blade);
    }
    if (this.flowing) this.moving(Math.min(dt, 0.1)); else { if (this.queue) this.tidy(); if (this.blending < 1) { this.blending = 1; for (const b of this.bits) if (!b.pool) for (const p of b.list) if (p.blend < 1) { p.blend = Math.min(1, p.blend + dt / 0.2); if (p.blend < 1) this.blending = 0; b.dirty = true; } } }
    if (!this.flowing && this.bits.some((b) => b.tumble && b.t >= 1)) this.wake();
    for (const b of this.bits) {
      if (b.shrink !== undefined && b.dry !== b.shrink) { b.dry = (b.dry ?? 1) + (b.shrink - (b.dry ?? 1)) * Math.min(1, dt * 3); b.dirty = true; if (b.dry < 0.05) b.im.visible = false; }
      if (b.sheet) { const u = ease(clamp((b.t - 0.25) / 0.6)); b.sheet.scale.set(Math.max(0.01, u), 1, Math.max(0.01, u)); b.sheet.visible = b.t > 0.25; b.sheet.userData.white.opacity = 0.45 + 0.52 * clamp((b.t - 0.7) / 1.6); if (b.t < 3) b.dirty = true; }
    }
    for (const b of this.bits) if (b.t < 1 || b.hop < 1 || this.running || b.dirty || this.flowing) { b.dirty = b.t < 1 || b.hop < 1 || this.running; b.t += dt / 0.9; b.hop += dt / 0.7; this.drawBits(b); }
    if (SLAB.includes(d?.verb)) this.searing(dt);
    if (this.vessel) {
      const v = this.vessel, w = this.swing = Math.min(1, this.swing + dt / 0.45), k = Math.sin(w * Math.PI);
      if (d.verb === 'roll') { v.group.rotation.x = k * 0.55; v.group.position.y = v.top + k * 0.25; }
      if (d.verb === 'toss' && !this.inPot) { const u = this.flowing?.toss >= 0 ? clamp(this.flowing.toss / 0.6) : 1; v.group.position.z = -0.3 * Math.sin(u * TAU) * (1 - u * 0.4); v.group.rotation.x = 0.2 * Math.sin(u * Math.PI); }
      if (v.pestle) { const strike = this.swing < 1 ? Math.sin(clamp((w - 0.12) / 0.88) * Math.PI) : 0; this.mash?.userData.tick(dt, strike); v.pestle.position.y = 1.05 + (this.swing < 1 && w < 0.2 ? Math.sin(w / 0.2 * Math.PI) * 0.16 : 0) - strike * 0.58; v.pestle.rotation.z = -0.28 + strike * 0.15; }
      if (v.spoon) { const a = w * TAU, at = this.flowing && v.at; v.spoon.position.set(at ? at[0] : Math.cos(a + this.turn) * 0.6, this.brewing ? BEATEN.y - 0.12 : 0.435, at ? at[2] : Math.sin(a + this.turn) * 0.6); }
      if (v.dip) this.dipping(v, dt);
      if (v.glow) v.glow.emissiveIntensity = (0.3 + (this.heat ?? -0.6) * 0.5) * (1 + 0.1 * Math.sin(T * 13));
      if (v.liquid) v.liquid.position.y = 0.98 + (this.running ? Math.sin(T * 16) * 0.012 : 0); if (v.liquid && this.inPot && this.running) v.liquid.rotation.z += dt * 0.05; // the simmer carries the fat slowly round
      if (v.deep && d?.look === 'tomyum') this.redden(v, d, dt);
    }
    { const on = !!this.stove && ['wok', 'pan'].includes(d?.vessel) && this.heat === 2, up = this.running || this.time < (this.flareT ?? 0) ? 1 : 0.55; this.lick = (this.lick ?? 0) + ((on ? up : 0) - (this.lick ?? 0)) * Math.min(1, dt * 4);
      const v = this.vessel, R = v?.rim?.[0] ?? 1.75, edge = (v?.group.position.y ?? 0) + (v?.rim?.[1] ?? 0.9); this.licks.forEach((s, i) => { s.visible = !!this.stove && !this.inPot && this.effects && this.lick > 0.03; if (!s.visible) return; const a = s.userData.a, f = 0.62 + 0.24 * Math.sin(T * 9 + i * 2.3) + 0.14 * Math.sin(T * 17 + i * 5.1); const low = s.userData.low, r = low ? 1.08 : R + 0.26; // well clear of the wall, so that no flame cuts through the rim
        s.position.set(Math.cos(a) * r, low ? 0.5 : edge - 0.5, Math.sin(a) * r); s.scale.set(low ? 0.34 : 0.6 + 0.16 * f, low ? (0.22 + 0.34 * f) * Math.min(1, this.lick * 1.5) : (0.75 + 0.95 * f) * (0.5 + 0.5 * this.lick) * Math.min(1, this.lick * 4), 1); s.material.opacity = Math.min(1, this.lick * 1.7) * (0.4 + 0.4 * f); }); }
    if (this.stove) {
      const lit = this.heat !== null, s = [0.68, 0.98, 1.32][this.heat ?? 0];
      if (this.stove.ring) { this.stove.ring.visible = lit; if (lit) { this.stove.ring.material.opacity = ([0.34, 0.5, 0.6][this.heat ?? 0]) * (0.9 + 0.1 * Math.sin(T * 18)); this.stove.ring.scale.setScalar(0.95 + s * 0.08); } }
      this.stove.flames.forEach((f, i) => { f.visible = lit; if (!lit) return; f.scale.set(0.9 + s * 0.26, s * (0.85 + 0.25 * Math.sin(T * 22 + i * 1.9)), 0.9 + s * 0.26); });
    }
    if (this.vessel?.tool && (this.loose || (this.frying && this.inPot))) { this.holdTool(dt); // beside what fries in the photographed wok, its handle over the lip
    } else if (this.vessel?.tool) { const k = this.swing < 1 ? Math.sin(this.swing * TAU) : 0, t = this.vessel.tool; t.rotation.y = this.turn * 0.25 % 0.5 + k * 0.5; t.position.x = -Math.abs(k) * 0.35; t.position.y = d.verb === 'toss' && this.swing < 1 ? 0.5 * Math.sin(this.swing * Math.PI) : 0; if (this.vessel.card) this.turnFace(t); }
    const trays = this.spots.filter((s) => s.el.classList.contains('tray')), bare = trays.find((s) => !s.el.firstChild.getAttribute('src')) ?? trays.find((s) => 'stale' in s.el.firstChild.dataset); if (bare) delete bare.el.firstChild.dataset.stale, bare.el.firstChild.src = bare.sauce ? this.saucePic(bare.sauce) : this.itemPic(bare.item); // one a frame, before the scene is drawn
    if (d?.kind === 'cook') for (const p of [...this.pourers]) this.carry(p, dt);
    if (this.pool) { const f = this.flowing; if (this.saucy) this.pool.group.visible = !this.bits.some((b) => b.id === 'stock' && b.t > 0.9); /* under the sauce, not pushed up through it */ { const bu = this.bits.find((b) => b.id === 'butter'); this.pool.froth(bu ? ease(bu.heat) * (this.heat === null ? 0.45 : 1) : this.saucy ? 0.3 : 0, dt); } this.pool.tick(dt, f?.push ?? null, this.heat === null ? 0 : [0.4, 1, 1.5][this.heat ?? 1]); if (this.pool.soaked) for (const b of this.bits) if (fine(b)) { const u = b.im.material.userData.oil; if (u) u.value = this.pool.soaked; } }
    if (this.broth) this.simmer(dt);
    if (this.stain > 0) { this.stain -= dt; if (!this.flowing) { for (const b of this.bits) if (!b.pool) for (const p of b.list) if (p.soak > p.sauce) p.sauce = Math.min(p.soak, p.sauce + dt * 0.7); else if (p.soak < p.sauce) p.sauce = Math.max(p.soak, p.sauce - dt * 0.7); this.shade(true); } }
    this.pourStream();
    const cooking = d?.kind === 'cook' && !COLD.includes(d.vessel) && (this.heat !== null || !this.stove) && (this.bits.length > 0 || !!d.oil), power = cooking ? [0.55, 1, 1.5][this.heat ?? 1] : 0;
    let hue = false; if (power) for (const b of this.bits) if (b.t > 0.6 && b.heat < 1) { b.heat = Math.min(1, b.heat + dt * power * (b.pool && this.frying ? (this.running ? 0.17 : 0.03) : this.running ? 0.22 : 0.1)); /* an egg starts raw, and sets while you watch */ if (b.pool) { b.im.material.color.lerpColors(b.raw, b.done, ease(b.heat)); if (b.im.material.userData.done) { b.im.material.userData.done.value = b.heat; b.im.castShadow = b.heat > 0.5; } } else { hue = true; if (b.id === 'butter') b.dirty = true; } } // butter melts away in the heat
    if (hue && !this.flowing) this.shade(true); if (d?.kind === 'cook' && this.burnTo) this.scorch(dt);
    const lit = this.stove ? (this.heat === null ? 0 : [1.1, 1.6, 2.2][this.heat]) : this.vessel?.glow || 0, fl = this.flareT < 1 ? Math.sin(this.flareT * Math.PI) : 0;
    if (this.stove && this.heat !== null) this.fire.color.lerp(FIRE_COL[this.heat], Math.min(1, dt * 8));
    this.fire.target.position.y = this.stove ? -1 : 2; this.fire.intensity = lit * (0.92 + 0.08 * Math.sin(T * 17)) + fl * 1.5;
    this.flareT = Math.min(1, this.flareT + dt / 0.55);
    this.flare.forEach((s, i) => { s.visible = fl > 0 && this.effects && !this.inPot; if (!s.visible) return; const a = i * 2.4 + T * 3; s.position.set(Math.cos(a) * 0.9, 1.3 + fl * (0.35 + (i % 3) * 0.4), Math.sin(a) * 0.4 - 1.35); s.scale.set(0.8 + fl * 0.6, 0.9 + fl * 1.5, 1); s.material.opacity = fl * 0.26; });
    if (this.vessel?.deep) { const b = this.bits.findLast?.((q) => q.pool), c = this.vessel.deep.material.color; if (b) c.lerp(DEEP.copy(b.raw).multiplyScalar(0.5), 0.06); }
    if (this.boiling) { const live = this.effects && power && this.bits.some((b) => b.pool && b.t > 0.7); this.fizz.visible = !!live; if (live) { for (let i = 0; i < 110; i++) { const s = (i * 0.618) % 1, u = (T * (1 + s * 1.5) + i * 0.37) % 1, n = Math.floor(T * (1 + s * 1.5) + i * 0.37), a = (i % 5) * 1.257 + Math.sin(n * 7.3 + i) * 0.55, q = i % 3 ? 0.25 + ((n * 0.37 + s) % 1) * 0.85 : 1.38; tmp.position.set(Math.cos(i % 3 ? a : i * 0.7) * q, 0.99, Math.sin(i % 3 ? a : i * 0.7) * q); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar((0.012 + s * 0.034) * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) * (u > 0.94 ? 0.01 : 1)); tmp.updateMatrix(); this.fizz.setMatrixAt(i, tmp.matrix); } this.fizz.instanceMatrix.needsUpdate = true; } }
    else if (this.saucy && this.fizz) { const base = this.bits.find((b) => b.pool && b.id === 'stock' && b.t > 0.7), live = !!(this.effects && power && base); this.fizz.visible = live; if (live) { this.fizz.material.color.copy(base.im.material.color).lerp(WHITE, 0.28); for (let i = 0; i < 56; i++) { const s = (i * 0.618) % 1, u = (T * (0.7 + s * 0.95) * (0.7 + power * 0.35) + i * 0.43) % 1, n = Math.floor(T * (0.7 + s * 0.95) * (0.7 + power * 0.35) + i * 0.43), a = i * 2.39996 + Math.sin(n * 5.7 + i) * 0.6, q = i % 4 ? 0.18 + ((n * 0.31 + s) % 1) * 0.86 : 1.06; tmp.position.set(Math.cos(a) * q, this.vessel.top + (this.broth?.top(Math.cos(a) * q, Math.sin(a) * q) ?? 0.165), Math.sin(a) * q); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar((0.011 + s * 0.026) * Math.sin(Math.min(1, u * 1.2) * Math.PI * 0.65) * (u > 0.92 ? 0.01 : 1)); tmp.updateMatrix(); this.fizz.setMatrixAt(i, tmp.matrix); } this.fizz.instanceMatrix.needsUpdate = true; } }
    else if (this.fizz) { const live = this.effects && this.bits.some((b) => b.firm && b.t > 0.7) && power, fe = this.frying && this.bits.some((b) => b.id === 'egg'); this.fizz.visible = !!live; if (live) { for (let i = 0; i < 110; i++) { const s = (i * 0.618) % 1, u = (T * (0.9 + s * 1.3) + i * 0.37) % 1, n = Math.floor(T * (0.9 + s * 1.3) + i * 0.37), a = i / 110 * TAU + Math.sin(n * 7.3 + i) * 0.12, q = 1.1 + 0.05 * Math.sin(a * 2 + 0.6) + 0.04 * Math.sin(a * 5 + 1.9) + ((n * 0.37 + s) % 1) * 0.13, e = fe ? q * 0.68 : q; tmp.position.set(Math.cos(a) * e, this.vessel.top + (this.inPot ? 0.02 + deepFloor(e / 1.12) + (fe ? 0.05 : 0.03) : fe ? 0.13 + wokFloor(e / 1.12) : 0.335 + (q - 1.1) * 0.5), Math.sin(a) * e); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar((0.012 + s * 0.03) * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62) * (u > 0.94 ? 0.01 : 1)); tmp.updateMatrix(); this.fizz.setMatrixAt(i, tmp.matrix); } this.fizz.instanceMatrix.needsUpdate = true; } }
    if (this.drops) { // oil jumping in the pan (hidden once a pan sauce fills the skillet)
      const live = power && this.effects && this.quality > 0.7 && !(this.saucy && this.bits.some((b) => b.id === 'stock' && b.t > 0.8)); this.drops.visible = !!live;
      if (live) { const r = this.vessel.r * 0.95; for (let i = 0; i < 22; i++) { const u = (T * (1.5 + (i % 5) * 0.22) + i * 0.37) % 1, seed = Math.floor(T * (1.5 + (i % 5) * 0.22) + i * 0.37) * 12.9 + i * 78.2, a = (seed * 1.7) % TAU, q = r * (0.25 + 0.75 * Math.abs(Math.sin(seed))), on = i < 5 + power * 6 ? 1 : 0; tmp.position.set(Math.cos(a) * q * (1 + u * 0.15), this.vessel.top + this.vessel.floor + 0.15 + 4 * u * (1 - u) * (0.25 + power * 0.28), Math.sin(a) * q); tmp.rotation.set(0, 0, 0); tmp.scale.setScalar(on * (1 - u * 0.5) * (0.35 + (i % 4) * 0.12)); tmp.updateMatrix(); this.drops.setMatrixAt(i, tmp.matrix); } this.drops.instanceMatrix.needsUpdate = true; }
    }
    const served = d?.kind === 'dish' || (d?.kind === 'plate' && !this.serving), hot = !!(this.steamAt && (served || power || (d?.verb === 'sear' && this.warmth > 0.6))), foot = served ? -0.15 : -0.72, gap = Math.min(0.1, T - (this.steamWas ?? T)); this.steamWas = T;
    this.steamT += gap * (this.running ? 1.15 : 0.62); this.steamK += ((hot ? 1 : 0) - this.steamK) * Math.min(1, gap * 1.6); // it comes and goes slowly
    this.steam.forEach((s, i) => { s.visible = this.effects && this.steamK > 0.02 && !!this.steamAt && (this.quality > 0.7 || i < 2); if (!s.visible) return; const a = i * 2.4 + 0.5, r = served ? 0.45 : 0.72, u = s.material.uniforms; s.position.set(this.steamAt[0] + Math.sin(a) * r, this.steamAt[1] + foot, this.steamAt[2] + Math.cos(a) * r * 0.55);
      u.time.value = this.steamT + i * 3.1; u.near.value = d?.vessel === 'grill' || SLAB.includes(d?.verb) ? 1.6 : 0; u.tall.value = (served ? 3.3 : 2.7) * (1 - 0.13 * (i % 3)); u.wide.value = served ? 1.7 : 1.35; u.dense.value = this.steamK * (served ? 1.15 : 0.75 + power * 0.25) * [1, 0.8, 0.6, 0.5][i]; u.tint.value.lerpColors(WARM, WHITE, served ? 1 : 0.8); if (!served && this.burn) { u.dense.value *= 1 + this.burn * 1.3; u.tint.value.lerp(SMOKE, Math.min(1, this.burn * 1.1)); } });
    if (this.view) { if (this.inPot?.frame) this.potLight(dt); else coverFit(this.market, this.w / this.h); const back = this.scene.background; if (back !== this.shown) { this.shown?.dispose?.(); this.shown = back; } /* only the background on the screen stays on the graphics card */ withTones(this.scene, this.dish, () => this.renderer.render(this.scene, this.cam)); }
  }

  /** The picture cut to this screen, and the fire under it as high as the heat says. */
  potLight(dt) {
    const q = this.inPot, f = q.frame, T = this.time; cutPot(q.scene, this.scene.background, this.w, this.h, f); q.glow += ((this.heat === null ? 0 : [0.45, 0.75, 1.1][this.heat]) - q.glow) * Math.min(1, dt * 5);
    if (!q.fire) return; if (q.cut) return this.wokUp(q, f, dt); if (q.soup) { const u = q.soup.u; u.frame.value.set(f.x, f.y, f.s, 1); u.size.value.set(this.w, this.h); }
    q.level = (q.level ?? this.heat ?? 0) + ((this.heat ?? q.level ?? 0) - (q.level ?? 0)) * Math.min(1, dt * 7); q.fire.userData.at(f, this.w, this.h, Math.min(1, q.glow * 1.6), q.level, T);
  }
  /** The wok in the picture, its fire, and both hands on the handle: for a toss it comes up off the hob with all that is in it. */
  wokUp(q, f, dt) {
    const T = this.time, was = (q.up ??= 1), t = this.flowing?.toss; if (t >= 0 && t < 0.1 && was > 0.3) q.up = 0; else q.up = Math.min(1, was + dt / 0.95);
    const u = q.up, k = u < 0.24 ? ease(u / 0.24) : u < 0.58 ? 1 : 1 - ease((u - 0.58) / 0.42), push = u < 0.58 ? Math.sin(u / 0.58 * TAU) : 0, v = this.vessel, rim = v.top + v.rim[1];
    const a = this.screen(0, rim, 0), da = this.cam.position.distanceTo(v3.set(0, rim, 0)); this.hero.position.set(0, k * 0.62, -push * 0.16 + k * 0.1); const b = this.screen(0, rim + this.hero.position.y, this.hero.position.z), db = this.cam.position.distanceTo(v3.set(0, rim + this.hero.position.y, this.hero.position.z));
    q.cut.userData.at(f, this.w, this.h, { x: b.x - a.x, y: b.y - a.y, s: da / db, ox: a.x, oy: a.y });
    q.level = (q.level ?? this.heat ?? 0) + ((this.heat ?? q.level ?? 0) - (q.level ?? 0)) * Math.min(1, dt * 7); q.fire.userData.at(f, this.w, this.h, Math.min(1, q.glow * 1.6) * (0.96 + 0.04 * Math.sin(T * 17)), q.level, T);
  }
  /** The steak browns while the clock runs: turned over once, and from then on its seared side is up. */
  /** Over on its other side, once for every press. */
  turnMeat() {
    this.turned = this.turned ? 0 : 1;
    for (const b of this.bits) if (b.whole && b.list[0]) { const p = b.list[0]; b.hop = this.tongs?.visible ? Math.min(0, b.hop) : -0.5; Object.assign(p, { x0: p.tx, y0: p.ty, z0: p.tz, h: 0.55, wait: 0, o0: p.over ?? 0, o1: this.turned }); b.dirty = true; }
  }
  /** Each face browns for as long as it lies on the metal: [the face it came in on, the other]. */
  searing(dt) {
    const held = this.bits.find((b) => b.whole && b.list[0]?.o1 !== undefined);
    if (held && held.t >= 1 && (held.hop < 1.5 || this.tongs?.visible)) {
      if (!this.tongs || this.tongs.parent !== held.im.parent) held.im.parent.add(this.tongs = makeTongs());
      held.im.getMatrixAt(0, tmp.matrix); held.im.geometry.boundingBox ?? held.im.geometry.computeBoundingBox(); this.tongs.follow(held.hop, tmp.matrix, held.im.geometry.boundingBox, held.list[0].over ?? 0); if (held.hop >= 1) held.hop += dt / 0.7;
    }
    const on = this.bits.some((b) => b.whole && b.t >= 1 && b.hop >= 1), f = this.faces; if (on && !this.paused && this.stove && this.heat !== null) f[this.turned ? 1 : 0] += dt * [0.6, 1, 1.5][this.heat];
    for (const b of this.bits) if (b.whole) { const h = b.im.material.userData.heat; h.uUnder.value = Math.max(BROWN(f[0]), 0.07 * clamp(f[1])); h.uBrown.value = Math.max(BROWN(f[1]), 0.07 * clamp(f[0])); }
  }

  pourStream() {
    if (!this.grains) return; const pan = this.desc?.kind === 'cook' && this.vessel, s = pan ? this.pourers.find((x) => x.pour > 0 && x.tip > 0.85) : this.spots.find((x) => x.pour > 0 && x.k > 0.75), m = this.streamMesh, g = this.grains; m.visible = g.visible = false; if (!s) return;
    if (pan) {
      const { kind, inside } = s.model.userData, y = pan.top + POUR, fall = y - pan.top - pan.floor - 0.06, x = s.side * 0.05 + (s.ox ?? 0), z = (pan.z ?? 0) + 0.1 + (s.oz ?? 0);
      if (kind === 'bottle' || kind === 'can' || this.saucy && !DRY.includes(s.sauce)) { m.visible = true; m.position.set(x, y, z); m.scale.set(-s.side * 0.6 * (1 + 0.08 * Math.sin(this.time * 30)), fall, 0.8); m.material.color.set(inside); return; }
      g.visible = true; g.material.color.set(inside); for (let i = 0; i < 26; i++) { const u = (this.time * 2.4 + i / 26) % 1, q = i * 2.4; tmp.position.set(x - s.side * u * 0.15 + Math.cos(q) * 0.14, y - fall * u * u, z + Math.sin(q) * 0.14); tmp.rotation.set(q, q, 0); tmp.scale.setScalar(0.9); tmp.updateMatrix(); g.setMatrixAt(i, tmp.matrix); } g.instanceMatrix.needsUpdate = true; return;
    }
    const [, kind, inside] = SAUCES[s.sauce], sx = s.home.x >= 0 ? 1 : -1, len = spoutOf(s.sauce) * 1.18, x = sx * (1.05 - Math.sin(2) * len), y = 1.75 + Math.cos(2) * len, fall = y - this.sauce.position.y;
    if (kind === 'bottle' || kind === 'can') { m.visible = true; m.position.set(x, y, 0.1); m.scale.set(sx * (1 + 0.08 * Math.sin(this.time * 30)), fall, 1); m.material.color.set(inside); return; }
    g.visible = true; g.material.color.set(inside);
    for (let i = 0; i < 26; i++) { const u = (this.time * 2.4 + i / 26) % 1, q = i * 2.4; tmp.position.set(x - sx * u * 0.2 + Math.cos(q) * 0.12, y - fall * u * u, 0.1 + Math.sin(q) * 0.12); tmp.rotation.set(q, q, 0); tmp.scale.setScalar(1); tmp.updateMatrix(); g.setMatrixAt(i, tmp.matrix); }
    g.instanceMatrix.needsUpdate = true;
  }

  /** Scanned models came in: redo the pictures they appear in, and swap what is waiting on the table. */
  arrived(ids) {
    for (const id of ids) this.thumbs.delete('i' + id);
    this.news ??= { since: performance.now(), shelf: false }; if (ids[0]?.startsWith('b_')) this.news.shelf = true; this.settleSoon();
    if (ids[0] === 'b_prawn' && this.desc?.kind === 'chop' && this.desc.item === 'shrimp') { this.refill(); this.setCuts('shrimp', this.desc.cuts, null, this.desc.prep); }
    if (ids[0] === 'b_claw') { // the river prawn has its claws now
      if (this.desc?.kind === 'chop' && this.desc.item === 'river_prawn') { this.refill(); this.setCuts('river_prawn', this.desc.cuts, null, this.desc.prep); }
      const old = this.vessel && this.desc?.vessel === 'grill' ? this.bits.filter((b) => b.id === 'river_prawn') : []; for (const b of old) this.fill(b); if (old.length) { this.layAll(); for (const b of this.bits) this.drawBits(b); }
    }
    if (this.desc?.kind === 'chop' && ['garlic', 'onion'].includes(this.desc.item) && ids.includes(this.desc.item)) { this.refill(); this.setCuts(this.desc.item, this.desc.cuts, null, this.desc.prep); }
    if (ids[0] === 'b_ribeye' && this.desc?.kind === 'chop' && this.desc.cooked) this.setCuts(this.desc.item, this.desc.cuts, null, this.desc.prep);
    if (ids[0] === 'b_ribeye' && this.meat && this.desc?.kind === 'season') { const [geo, m] = wholeCut(this.desc.on); this.meat.geometry = geo; this.meat.material = m; this.wet(); }
    if (ids[0] === 'b_ribeye') { const old = this.vessel ? this.bits.filter((b) => b.whole) : []; for (const b of old) this.fill(b); if (old.length) { this.layAll(); for (const b of this.bits) this.drawBits(b); } } // the scanned steak came after it was in the pan
    if (ids[0]?.startsWith('b_')) return;
    for (const s of this.spots) if (ids.includes(s.item)) {
      const old = s.body.userData.item;
      if (old) { const it = makeItem(s.item); it.position.copy(old.position); it.scale.copy(old.scale); it.visible = old.visible; s.body.add(it); old.removeFromParent(); s.body.userData.item = it; }
      if (s.el.classList.contains('tray')) s.el.firstChild.dataset.stale = '';
    }
    if (ids.includes('krapao_egg') && this.vessel && this.frying) for (const b of this.bits.filter((b) => b.id === 'egg' && !b.pool)) { // cracked before its scan was here: the whole egg takes over, as far cooked as it was
      if (b.sheet) this.tearEgg(b); b.im.removeFromParent(); b.im.material.dispose(); b.im.dispose(); this.bits = this.bits.filter((o) => o !== b); this.addBits(b.ref, false);
      const e = this.bits.at(-1); if (e?.pool) { e.heat = b.heat; e.im.material.color.lerpColors(e.raw, e.done, b.heat); e.im.material.userData.done.value = b.heat; e.im.castShadow = b.heat > 0.5; } this.layAll(); for (const o of this.bits) this.drawBits(o);
    }
    if (this.vessel) { const old = this.bits.filter((b) => !b.pool && ids.includes(b.id)); for (const b of old) this.fill(b); this.mortarPaste(); if (old.length) { this.layAll(); for (const b of this.bits) this.drawBits(b); } }
    if (this.desc?.kind === 'chop') { // the board or the food's surface came after the station was built
      if (ids.includes('board')) { this.board.removeFromParent(); this.board = makeBoard(); this.board.visible = !this.pictured; this.hero.add(this.board); }
      if (ids.includes(this.desc.item)) { this.refill(); this.setCuts(this.desc.item, this.desc.cuts, null, this.desc.prep); }
    }
    this.onModels?.();
  }
  /** The dish on the table and the bottles are drawn again once, when nothing more is on its way; on a slow line at most every 3 seconds. Doing it for each of some forty files stopped the page for many seconds. */
  settleSoon() { clearTimeout(this.quiet); this.quiet = setTimeout(() => { if (fetching && performance.now() - this.news.since < 3000) this.settleSoon(); else this.settled(); }, 150); }
  settled() {
    const { shelf } = this.news; this.news = null;
    for (const k of [...this.thumbs.keys()]) if (shelf && k[0] === 's') this.thumbs.delete(k);
    if (shelf) for (const s of this.spots) if (s.sauce && s.el.classList.contains('tray')) s.el.firstChild.dataset.stale = '';
    if (this.plate && this.desc) { if (this.serving) this.replateLater = true; else this.replated(); }
    this.onModels?.();
  }

  /** Puts the dish together again, now that all its models are here. */
  replated() { const d = this.desc, old = this.plate; if (!old || !d?.look || !old.parent) return; const p = old.parent; this.plate = makePlate(d.look, d.foods, d.garnish, d.extra); p.add(this.plate); old.removeFromParent(); this.plateShadow?.removeFromParent(); this.plateShadow = this.contact(this.plate.children[0], this.plate); this.plate.rotation.copy(old.rotation); this.layPhoto(); }
  /** The finished dish is its photograph, from the first frame. Never while it is still being garnished (it would show the answer), nor for a round that was not finished. */
  layPhoto() {
    if (this.side) return; this.photo?.light.removeFromParent(); this.photo = null; this.bare = false; if (this.laySide()) return; const d = this.desc, s = this.photos === false ? null : photoOf(this.dish); if (!s || !['plate', 'dish'].includes(d.kind)) return;
    if (d.kind !== 'dish' || d.undone) return;
    const heap = () => this.plate.children.slice(1).filter((o) => o !== this.plateShadow), hide = (on) => { this.bare = on; for (const o of heap()) o.visible = !on; };
    // still on its way: a bare plate until it is here, never the modelled food first. That comes back only if there is no picture to be had
    if (!s.ready) { hide(true); s.wait.then(() => { if (this.desc !== d || !this.plate || this.photo) return; if (s.ready) { this.layPhoto(); this.arrange(); } else hide(false); }); return; }
    const food = heap(), plane = photoPlane(s, d.extra?.burn), light = photoLight(this.plate.children[0].userData.oval); this.plate.add(plane); this.hero.add(light);
    this.photo = { food, plane, light, tex: s.tex, done: false };
  }
  /** The dishes the owner gave a picture of stand on the marble, seen from his side of the table, instead of from above. Fetched from the garnish on; true: it is here or on its way. If it cannot be had, the picture from above comes. */
  laySide() {
    const d = this.desc, id = this.dish; if (this.photos === false || this.sideless === d || !Object.hasOwn(SIDES, id) || !['plate', 'dish'].includes(d.kind)) return false;
    if (d.kind !== 'dish') { loadSide(id, this.w, this.h); return false; } if (d.undone) return false;
    if (!sideReady(id, this.w, this.h)) {
      const bare = (on) => { this.bare = on; this.plate.children.slice(1).forEach((o) => { if (o !== this.plateShadow) o.visible = !on; }); }; bare(true);
      loadSide(id, this.w, this.h).then((ok) => { if (this.desc !== d || !this.plate || this.side) return; if (!ok) { this.sideless = d; bare(false); } this.layPhoto(); this.arrange(); }); return true;
    }
    const s = this.side = sideOf(id, PITCH.plate, PLATE_R * 2, d.extra?.burn > 0 && ((c) => charTone(d.extra.burn, c))); this.renderer.initTexture(s.tex); this.onTable = makeTable(); this.stage.add(this.onTable.mesh, s.group); this.hero.visible = false; this.resetView(true);
    if (SIDES[id].cold) this.steamAt = null; this.steam.forEach((o) => { o.renderOrder = 9; }); return true;
  }
  fadePhoto() {
    const p = this.photo; if (p.done) return; if (p.tex) { this.renderer.initTexture(p.tex); p.tex = null; } // here and not in layPhoto(): by now the card has let go of the last station
    p.done = p.plane.visible = p.plane.material.depthTest = p.light.material.depthTest = true; p.plane.material.opacity = 1; p.light.material.opacity = 0.1; p.plane.material.needsUpdate = true;
    for (const o of p.food) { drawnWith(o, this.used); o.traverse((x) => { if (x.isInstancedMesh) x.dispose(); }); o.removeFromParent(); } this.trim(); // nobody sees the modelled food again, so its room is given back
  }

  // ---- Pictures for menus and cards ----
  thumb(key, make, size = 192, { up = 0.66, back = 0.75, light = 1.12, env = 0.75, dish } = {}) {
    if (this.thumbs.has(key)) return this.thumbs.get(key);
    const r = this.renderer, pr = r.getPixelRatio(), px = Math.min(size, this.canvas.width, this.canvas.height), g = make(), box = new THREE.Box3().setFromObject(g), sp = box.getBoundingSphere(new THREE.Sphere());
    this.pic.add(g); const c = this.picCam, d = sp.radius / Math.sin(12 * Math.PI / 180) * 0.88; const low = key[0] === "s"; c.position.set(sp.center.x, sp.center.y + d * (low ? 0.24 : up), sp.center.z + d * (low ? 0.97 : back)); c.lookAt(sp.center); // a bottle is seen from the front, so it stands tall
    r.setViewport(0, 0, px / pr, px / pr); r.setScissor(0, 0, px / pr, px / pr); r.setScissorTest(true); r.clear(); const ex = r.toneMappingExposure; r.toneMappingExposure = light; this.pic.environmentIntensity = env; withTones(this.pic, dish, () => r.render(this.pic, c)); this.pic.environmentIntensity = 0.75; r.toneMappingExposure = ex;
    const out = document.createElement('canvas'); out.width = out.height = px; out.getContext('2d').drawImage(this.canvas, 0, this.canvas.height - px, px, px, 0, 0, px, px);
    r.setScissorTest(false); r.setViewport(0, 0, this.w, this.h); this.pic.remove(g); g.traverse((o) => o.isInstancedMesh && o.dispose());
    { const keep = this.kept(); for (const o of drawnWith(g)) if (!keep.has(o)) o.dispose(); } // only the small picture is wanted
    const url = out.toDataURL('image/png'); this.thumbs.set(key, url); return url;
  }
  itemPic(id) { return this.thumb('i' + id, () => makeItem(id), 128, id === 'river_prawn' ? { light: 1.7 } : {}); } // a raw river prawn is nearly black, and so was its picture
  saucePic(id) { return this.thumb('s' + id, () => makeBottle(id), 192); }
  dishPic(key, look, foods, garnish) { const s = photoOf(key); if (s?.ready) return photoCard(s); return this.thumb('d' + key, () => makePlate(look, foods, garnish), 384, Object.hasOwn(PHOTOS, key) ? { up: 0.95, back: 0.3, light: 1, env: 0.22, dish: key } : {}); } // only for test/bake.mjs; the game shows the files in public/dish
}
