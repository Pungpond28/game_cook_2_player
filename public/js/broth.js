// The tom yum in the photographed pot: the soup is three pictures of that very pot (pale stock, red, red with milk), taken by the same camera, so they lie on the
// pot picture dot by dot. What the players put in decides how much of each is seen. The river prawns are cut-outs of a picture, raw and cooked, half sunk in it.
import * as THREE from 'three';
import { picture, POT } from './potscene.js';

const BOX = [520, 180, 1000, 540], MID = [1016, 484], ROUND = [438, 214]; // of the pot picture: what the soup pictures show; the middle and half the width and height of the water in them
const TILT = 0.66, TALL = 856 / 1280, LINE = 0.4, WIDE = 1.62; // a prawn leans back this much; its height for a width of 1; how much of it is under water; its width in the pot
export const WATER = 0.98;
let wait, ready = null;
/** Fetches the pictures once. Without them the soup is drawn as before. */
export function loadBroth() { return wait ??= Promise.all(['broth_pale', 'broth_red', 'broth_cream', 'prawn_raw', 'prawn_done', 'herbs'].map((n) => picture(`./scene/${n}.webp`))).then((p) => (ready = p)).catch(() => { wait = null; return null; }); }
export const brothPicture = () => ready;

const GLSL = `uniform sampler2D pale, red, cream; uniform vec4 frame; uniform vec2 size; uniform vec4 now; uniform vec2 move; varying vec4 vClip;
  vec3 mixed(vec2 q) { vec2 v = vec2((q.x - ${BOX[0]}.) / ${BOX[2]}., 1. - (q.y - ${BOX[1]}.) / ${BOX[3]}.); vec3 a = texture2D(pale, v).rgb, b = texture2D(red, v).rgb, c = texture2D(cream, v).rgb; float l = dot(a, vec3(.3, .59, .11)), m = dot(c, vec3(.4, .5, .1)), in_ = 1. - smoothstep(.93, 1., length((q - vec2(MIDDLE)) / vec2(ROUNDED)));
    return mix(mix(mix(mix(vec3(l), a, .3) * vec3(.8, .83, .84), a, now.x), b, now.y), mix(mix(a, vec3(.8, .62, .38) * (.5 + 1.2 * m), in_), c, now.y), now.z); }
  vec2 dotAt() { vec2 n = vClip.xy / vClip.w; return (vec2(n.x + 1., 1. - n.y) * .5 * size - frame.xy) / frame.z; }
  vec3 soup(vec2 q) { vec2 e = (q - vec2(${MID}.)) / vec2(${ROUND}.); float r = length(e), k = 1. - smoothstep(.5, .95, r), t = move.x; vec2 w = vec2(sin(e.y * 9. + t * 2.1) + sin(e.x * 14. - t * 2.9), sin(e.x * 11. - t * 2.4) + sin(e.y * 17. + t * 3.3)) * .009 * k * move.y;
    float p = fract(t * .22), o = fract(t * .22 + .5), f = abs(p * 2. - 1.); vec2 A = vec2((p - .5) * move.y * .75 * k, (o - .5) * move.y * .75 * k);
    #define TURN(a) (vec2(e.x * cos(a) - e.y * sin(a), e.x * sin(a) + e.y * cos(a)) + w) * vec2(${ROUND}.) + vec2(${MID}.)
    return mix(mixed(TURN(A.x)), mixed(TURN(A.y)), f); }`.replace('MIDDLE', `${MID[0]}., ${MID[1]}.`).replace('ROUNDED', `${ROUND[0]}., ${ROUND[1]}.`).replaceAll(`${MID}.`, `${MID[0]}., ${MID[1]}.`).replaceAll(`${ROUND}.`, `${ROUND[0]}., ${ROUND[1]}.`);
const END = '\n#include <colorspace_fragment>\n';

/** The soup of one pot. `now`: stock, paste, milk 0-1 and how much of the picture is there at all; `move`: the time and how hard it boils. */
export function makeBroth() {
  const [pale, red, cream, raw, done, herbs] = ready, u = { pale: { value: pale }, red: { value: red }, cream: { value: cream }, frame: { value: new THREE.Vector4(0, 0, 1, 1) }, size: { value: new THREE.Vector2(1, 1) }, now: { value: new THREE.Vector4(0, 0, 0, 1) }, move: { value: new THREE.Vector2() } };
  const shader = (o, vertex, fragment, more = {}) => new THREE.ShaderMaterial({ uniforms: { ...u, ...more }, toneMapped: false, vertexShader: vertex, fragmentShader: GLSL + fragment, ...o });
  // the whole mouth of the pot, with the red light on its wall: painted on the background before any food
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shader({ depthTest: false, depthWrite: false, blending: THREE.CustomBlending }, `uniform vec4 frame; uniform vec2 size; varying vec4 vClip; varying vec2 v; void main(){ v = uv; vec2 q = (vec2(${BOX[0]}., ${BOX[1]}.) + vec2(uv.x, 1. - uv.y) * vec2(${BOX[2]}., ${BOX[3]}.)) * frame.z + frame.xy; vClip = gl_Position = vec4(q.x / size.x * 2. - 1., 1. - q.y / size.y * 2., 0., 1.); }`,
    `varying vec2 v; void main(){ gl_FragColor = vec4(soup(dotAt()), texture2D(pale, v).a * now.w); ${END} }`));
  face.frustumCulled = false; face.renderOrder = -3;
  // the water over what has sunk: the same picture again, so it is only seen where something is under it
  const over = shader({ transparent: true, depthWrite: false }, 'varying vec4 vClip; void main(){ vClip = gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', `void main(){ gl_FragColor = vec4(soup(dotAt()), .55 + .35 * max(now.y, now.z)); ${END} }`);
  const cutout = (raw, done, cells) => { const burn = { value: 0 }, m = shader({ transparent: true, side: THREE.DoubleSide }, `${cells ? 'attribute vec2 cell; ' : ''}varying vec4 vClip; varying vec2 v; varying vec3 vBit; varying float vUp; void main(){ v = ${cells ? '(uv + cell) / vec2(3., 2.)' : 'uv'}; vBit = instanceColor; vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); vUp = p.y - ${(POT.lift + WATER).toFixed(3)}; vClip = gl_Position = projectionMatrix * viewMatrix * p; }`,
    `uniform sampler2D raw, done; uniform float burn; varying vec2 v; varying vec3 vBit; varying float vUp;
     void main(){ vec4 a = texture2D(raw, v), b = texture2D(done, v); float k = clamp(vBit.g, 0., 1.); vec4 c = mix(a, b, k); if (c.a < .03) discard; vec2 d = dotAt(); vec3 s = soup(d);
       // the water does not cut straight: it laps, and climbs round the sides of a small piece
       float up = vUp + (sin(d.x * .19 + move.x * 1.7) + sin(d.x * .083 - move.x * 1.1 + d.y * .05)) * ${cells ? '.011' : '.008'}${cells ? ' - .3 * pow(abs(fract(v.x * 3.) - .5), 2.)' : ''};
       float wet = 1. - smoothstep(0., .16, up); vec3 q = c.rgb * mix(vec3(1.), s * 2.2 + .25, .22 * now.y + .3 * wet); q = mix(q, s, .75 * (1. - smoothstep(-.03, .045, up))); c.a *= smoothstep(-.01, ${cells ? '.06' : '.045'}, up) * .96 + .04; q *= 1. - .75 * burn;
       gl_FragColor = vec4(q, c.a); ${END} }`, { raw: { value: raw }, done: { value: done }, burn }); m.userData = { burn, oil: { value: 0 } }; return m; };
  return { u, face, over, prawn: () => cutout(raw, done), herb: () => cutout(herbs, herbs, true) };
}
const sheet = () => { const g = new THREE.PlaneGeometry(1, TALL); g.translate(0, TALL * (0.5 - LINE), 0); g.rotateX(-(Math.PI / 2 - TILT)); return g; };
const Z = new THREE.Vector3(0, Math.cos(TILT), Math.sin(TILT)); // out of the leaning picture
/** Where the n-th prawn lies: the one behind looks left, the one in front right. */
export function prawnAt(p, i, n) {
  const j = (a) => (Math.random() - 0.5) * a, k = i % 2, one = n < 2;
  p.tx = (one ? 0.05 : k ? 0.4 : -0.36) + j(0.12); p.tz = (one ? 0.1 : k ? 0.5 : -0.38) + j(0.1); p.ty = WATER; p.big = 1; p.long = k ? -1 : 1; p.q = new THREE.Quaternion().setFromAxisAngle(Z, (k ? -0.1 : 0.08) + j(0.14));
}
export const prawnMesh = (broth, n) => { const im = new THREE.InstancedMesh(sheet(), broth.prawn(), n); im.renderOrder = -0.8; im.frustumCulled = false; return im; };
export const PRAWN = [WIDE, WIDE, WIDE];

// The small things: one sheet of cut-outs, 3 by 2. Per kind: its cells (column, row from the bottom), how many, how wide, how far it leans up from the water, how far it may turn, how high its middle lies
const HERBS = {
  galangal: [[[0, 1]], 4, 0.44, 0.24, 0.7, 0.085], lemongrass: [[[1, 1]], 4, 0.44, 0.34, 3.1, 0.095], kaffir: [[[2, 1]], 4, 0.5, 0.26, 3.1, 0.095],
  mushroom: [[[0, 0], [1, 0]], 6, 0.42, 0.72, 0.5, 0.075], chili: [[[2, 0]], 4, 0.42, 0.3, 3.1, 0.095],
};
export const isHerb = (id) => id in HERBS;
export const herbCount = (id, many = 1) => Math.max(3, Math.min(8, Math.round(HERBS[id][1] * many)));
export function herbMesh(broth, id, n) {
  const g = new THREE.PlaneGeometry(1, 1), cells = HERBS[id][0], im = new THREE.InstancedMesh(g, broth.herb(), n);
  g.setAttribute('cell', new THREE.InstancedBufferAttribute(new Float32Array([...Array(n)].flatMap((_, i) => cells[i % cells.length])), 2)); im.renderOrder = -0.9; im.frustumCulled = false; return im;
}
export const herbSize = (id) => HERBS[id][2];
const X = new THREE.Vector3(1, 0, 0), FACE = new THREE.Vector3(0, 0, 1), turn = new THREE.Quaternion(), PRAWNS = [[-0.36, -0.42], [0.4, 0.46]];
/** Where a small piece floats: the emptiest of some places, clear of the other pieces, of the prawns and of the wall. `others`: [x, z, width] of what lies there; `at`: where the spoon left it. */
export function herbAt(p, id, size, others, at) {
  const [, , , lean, spin, high] = HERBS[id], half = size / 2; let best = null;
  for (let t = 0; t < 60; t++) {
    const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * (1.36 - half), x = Math.sin(a) * d, z = Math.max(size * 0.95 - 1.36, Math.min(Math.cos(a) * d, 1.12 - half)); let bad = at ? 0.08 * Math.hypot(x - at.x, z - at.z) : Math.random() * 0.03;
    for (const [X, Z, w] of others) bad += Math.max(0, (w + size) * 0.46 - Math.hypot(x - X, z - Z));
    for (const [X, Z] of PRAWNS) bad += 0.9 * Math.max(0, 1 - Math.hypot((x - X) / 0.95, (z - Z) / 0.42));
    if (!best || bad < best.bad) best = { bad, x, z };
  }
  p.tx = best.x; p.tz = best.z; p.ty = WATER + high; p.big = 0.9 + Math.random() * 0.2; p.long = Math.random() < 0.5 ? -1 : 1;
  p.q = new THREE.Quaternion().setFromAxisAngle(X, lean - Math.PI / 2).multiply(turn.setFromAxisAngle(FACE, (Math.random() - 0.5) * 2 * spin));
}
