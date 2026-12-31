// The owner's pictures of food in his wok: one cut-out per piece, always turned to the camera. How a piece lies, slides and flies is still that of its solid shape, which also throws the shadow.
import * as THREE from 'three';
import { picture } from './potscene.js';

// cell of the raw and of the cooked picture (column, row from the bottom), how big beside the solid piece, how freely it turns, how much sauce it shows. Sticky rice has two shapes, one above the other, and its second picture is not cooked but moistened with coconut milk
const CARDS = { tofu: [[0, 1], [0, 1], 1, 0.35, 0.5], dried_shrimp: [[1, 1], [1, 1], 1.1, 0, 0.45], sticky_rice: [[0, 0], [1, 0], 1.9, 0.3, 0] };
export const hasCard = (id) => id in CARDS;
let rice = null, coming = null;
export const ricePicture = () => rice;
/** Fetches the sticky rice once; until it is here (or if it never comes) the modelled lumps are used. */
export function loadRice() { return coming ??= picture('./scene/sticky_rice.webp').then((t) => (rice = t)).catch(() => { coming = null; return null; }); }
const quad = new THREE.PlaneGeometry(2, 2), hidden = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

/** Pictures in the place of `solid`, an InstancedMesh of `id`; both share where each piece is. */
export function cardsOf(id, map, solid, sauce) {
  const [raw, done, big, sway, wet] = CARDS[id], g = solid.geometry; if (!g.boundingSphere) g.computeBoundingSphere();
  const burn = { value: 0 }, m = new THREE.ShaderMaterial({
    transparent: true, toneMapped: false,
    uniforms: { map: { value: map }, uRaw: { value: new THREE.Vector2(...raw) }, uDone: { value: new THREE.Vector2(...done) }, mid: { value: g.boundingSphere.center }, R: { value: g.boundingSphere.radius * big }, sway: { value: sway }, wet: { value: wet }, sauce: { value: sauce }, burn, pale: { value: id === 'tofu' ? 1 : 0 }, grain: { value: id === 'sticky_rice' ? 1 : 0 } },
    vertexShader: `uniform vec3 mid; uniform float R, sway, grain; varying vec2 v; varying vec3 vBit; varying float vRow;
void main() {
  vBit = instanceColor; float side = fract(float(gl_InstanceID) * .618034 + .2) < .5 ? -1. : 1.; v = vec2(position.x * side, position.y) * .5 + .5;
  vRow = grain * step(.4, fract(float(gl_InstanceID) * .381966 + .1)); // which of the two shapes
  mat4 M = viewMatrix * modelMatrix * instanceMatrix; vec4 c = M * vec4(mid, 1.); float s = length(M[1].xyz) * R; vec2 x = normalize(M[0].xy + vec2(1e-4, 0.));
  if (sway > 0.) { float a = sway * x.y; x = vec2(cos(a), sin(a)); } // a cube only rocks: its picture has a top
  c.xy += (x * position.x + vec2(-x.y, x.x) * position.y) * s; gl_Position = projectionMatrix * c;
  c.xyz *= 1. - s * .75 / length(c.xyz); vec4 n = projectionMatrix * c; gl_Position.z = n.z / n.w * gl_Position.w; // as near as the front of the solid piece
}`,
    fragmentShader: `uniform sampler2D map; uniform vec2 uRaw, uDone; uniform vec3 sauce; uniform float wet, burn, pale, grain; varying vec2 v; varying vec3 vBit; varying float vRow;
void main() {
  vec2 row = vec2(0., vRow); vec4 a = texture2D(map, (v + uRaw + row) * .5), b = texture2D(map, (v + uDone + row) * .5); float k = clamp(grain > .5 ? vBit.b * 2.2 : vBit.g, 0., 1.);
  if (pale > .5) a.rgb = mix(vec3(dot(a.rgb, vec3(.35, .5, .15))), a.rgb, .45) * vec3(1.25, 1.2, 1.1); // not fried yet
  vec4 q = mix(a, b, k); if (q.a < .4) discard;
  float lit = grain > .5 ? mix(1., vBit.r, .5) * mix(.8, 1.04, smoothstep(.05, .6, v.y)) : vBit.r; // a lump of rice is shaded at its foot, where it lies on the next one
  float l = dot(q.rgb, vec3(.35, .45, .2)); q.rgb = mix(q.rgb, sauce * (.3 + 1.5 * l), min(1., vBit.b) * wet) * min(1.12, lit * 1.05);
  q.rgb *= mix(vec3(1.), vec3(.5, .28, .13), smoothstep(0., .55, burn)); q.rgb = mix(q.rgb, vec3(.012, .01, .009) + q.rgb * .06, smoothstep(.4, 1., burn));
  gl_FragColor = vec4(q.rgb, smoothstep(.4, .75, q.a));
  #include <colorspace_fragment>
}` });
  m.userData = { burn, oil: { value: 0 } };
  const im = new THREE.InstancedMesh(quad, m, solid.count); im.frustumCulled = false; im.renderOrder = -0.2;
  const cast = new THREE.InstancedMesh(g, hidden, solid.count); cast.instanceMatrix = im.instanceMatrix; cast.castShadow = true; cast.frustumCulled = false; im.add(cast); return im;
}

const EDGE = 0.36, WIDE = 0.86;
/** The owner's turner: a picture that stands on the edge of its blade and reaches to the hand. */
export function turnerOf(map) { const h = WIDE * map.image.height / map.image.width, g = new THREE.PlaneGeometry(WIDE, h); g.translate(0, h / 2 - EDGE, 0); const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.4, toneMapped: false, side: THREE.DoubleSide })); return o; }
export const TURNER = [[-0.36, -EDGE, 0], [0.3, -EDGE, 0]];
