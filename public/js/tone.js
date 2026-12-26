// Recolours what is drawn without touching the game's own materials: just before a picture is drawn, every mesh whose ingredient, tool or piece has a
// tone in looks.js gets a stand-in material (same textures, same shader, plus one colour matrix), and right after it gets its own back.
import * as THREE from 'three';
import { LOOKS } from './looks.js';

const L = [0.2126, 0.7152, 0.0722], I = [1, 0, 0, 0, 1, 0, 0, 0, 1], picked = new THREE.Color();
const times = (a, b) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]); return o; };
const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), GREY = [...L, ...L, ...L];
/** A tone as rows of a 3x3 matrix, what is added to each channel, and the gloss as roughness * g[0] + g[1]. Linear light. */
export function toned(t = {}) {
  let m = I;
  if (t.pick && (t.mix ?? 1) > 0) { picked.set(t.pick); const s = 1 / (t.mean ?? 0.3), c = [picked.r, picked.g, picked.b]; m = blend(I, c.flatMap((v) => L.map((l) => l * v * s)), t.mix ?? 1); }
  if (t.hue) { const a = t.hue * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), k = (1 - c) / 3, q = s / Math.sqrt(3); m = times([c + k, k - q, k + q, k + q, c + k, k - q, k - q, k + q, c + k], m); }
  if ((t.sat ?? 1) !== 1) m = times(blend(GREY, I, t.sat), m);
  const c = t.contrast ?? 1, k = c * (t.light ?? 1), g = t.gloss ?? 0; if (k !== 1) m = m.map((v) => v * k);
  return { m, add: 0.18 * (1 - c), g: g > 0 ? [1 - 0.85 * g, 0] : [1 + g, -g] };
}
export const isPlain = (t) => { if (!t) return true; const { m, add, g } = toned(t); return !add && !g[1] && g[0] === 1 && m.every((v, i) => Math.abs(v - I[i]) < 1e-4); };

let stamp = 0, any = new Map();
/** Call after changing LOOKS. */
export const touch = () => { stamp++; any = new Map(); };
/** The tone a name stands for: 'item:beef', 'tool:knife', or '<dish>/table' and '<dish>/tones/<piece>'. */
function find(name) {
  if (name.startsWith('item:')) return LOOKS.all?.items?.[name.slice(5)]; if (name.startsWith('tool:')) return LOOKS.all?.tools?.[name.slice(5)];
  const [dish, kind, piece] = name.split('/'); return piece ? LOOKS[dish]?.[kind]?.[piece] : LOOKS[dish]?.[kind];
}
const uses = (name) => { if (!any.has(name)) any.set(name, !isPlain(find(name))); return any.get(name); };
const wanted = () => { if (!any.has('')) any.set('', Object.entries(LOOKS).some(([k, v]) => (k === 'all' ? [v.items, v.tools] : [v.tones, { t: v.table }]).some((s) => Object.values(s ?? {}).some((t) => !isPlain(t))))); return any.get(''); };

const mixes = new Map(); // names -> the uniforms every material with these tones shares
function mixOf(names) {
  const key = names.join('|'); let u = mixes.get(key); if (!u) mixes.set(key, u = { at: -1, key, uHueM: { value: new THREE.Matrix3() }, uHueO: { value: new THREE.Vector3() }, uHueG: { value: new THREE.Vector2(1, 0) } });
  if (u.at !== stamp) {
    u.at = stamp; let m = I, o = [0, 0, 0], g = [1, 0];
    for (const n of names) { const t = toned(find(n)); o = [0, 1, 2].map((r) => t.m[r * 3] * o[0] + t.m[r * 3 + 1] * o[1] + t.m[r * 3 + 2] * o[2] + t.add); m = times(t.m, m); g = [g[0] * t.g[0], g[1] * t.g[0] + t.g[1]]; }
    u.uHueM.value.set(...m); u.uHueO.value.set(...o); u.uHueG.value.set(...g);
  }
  return u;
}
const HEAD = 'uniform mat3 uHueM; uniform vec3 uHueO; uniform vec2 uHueG;\n', TINT = 'diffuseColor.rgb = max(uHueM * diffuseColor.rgb + uHueO, 0.0);\n';
function stand(src, u) {
  const d = Object.create(src); let extra = 0;
  Object.defineProperties(d, { id: { value: new THREE.Material().id }, _listeners: { value: {}, writable: true }, version: { get: () => src.version + extra, set(v) { extra = v - src.version; } } });
  d.customProgramCacheKey = () => src.customProgramCacheKey() + '|tone';
  d.onBeforeCompile = (s, r) => {
    src.onBeforeCompile(s, r); Object.assign(s.uniforms, { uHueM: u.uHueM, uHueO: u.uHueO, uHueG: u.uHueG }); const f = s.fragmentShader, at = '#include <lights_physical_fragment>', c = '#include <color_fragment>';
    s.fragmentShader = HEAD + (f.includes(at) ? f.replace(at, `${TINT}roughnessFactor = clamp(roughnessFactor * uHueG.x + uHueG.y, 0.0, 1.5);\n${at}`) : f.replace(c, `${c}\n${TINT}`));
  };
  return d;
}
const stands = new WeakMap();
function standIn(src, names) {
  const u = mixOf(names); let all = stands.get(src);
  if (!all) { stands.set(src, all = new Map()); src.addEventListener('dispose', () => { for (const d of all.values()) d.dispatchEvent({ type: 'dispose' }); all.clear(); }); }
  let d = all.get(u.key); if (!d) all.set(u.key, d = stand(src, u)); return d;
}
const SKIP = (m) => !m || m.isShaderMaterial || m.isSpriteMaterial || m.isPointsMaterial;
/** What a mesh is: { tag, piece, dish } from its material and the nearest marks above it. */
function namesOf(m, tag, piece, dish) {
  const t = m.userData.tone ?? tag, out = []; if (t === 'none') return out;
  if (t === 'table') { if (dish && uses(`${dish}/table`)) out.push(`${dish}/table`); } else if (t && uses(t)) out.push(t);
  if (piece && dish && uses(`${dish}/tones/${piece}`)) out.push(`${dish}/tones/${piece}`); return out;
}
/** Draws with the tones on. `dish` is the one being cooked; a plate can say its own with userData.dish. */
export function withTones(root, dish, draw) {
  if (!wanted()) return draw(); const back = [];
  const walk = (o, tag, piece, d) => {
    if (!o.visible) return; const u = o.userData; tag = u.tone ?? tag; piece = u.put ?? piece; d = u.dish ?? d;
    if (o.material && !o.isSprite) { const one = (m) => { if (SKIP(m)) return m; const n = namesOf(m, tag, piece, d); return n.length ? standIn(m, n) : m; }, was = o.material, now = Array.isArray(was) ? was.map(one) : one(was); if (Array.isArray(was) ? now.some((m, i) => m !== was[i]) : now !== was) { back.push(o, was); o.material = now; } }
    for (const c of o.children) walk(c, tag, piece, d);
  };
  walk(root, undefined, undefined, dish);
  try { return draw(); } finally { for (let i = 0; i < back.length; i += 2) back[i].material = back[i + 1]; }
}
/** The marks of one mesh (for the studio and the tests): the tag of each of its materials, its piece and its dish. */
export function marksOf(o) {
  let tag, piece, dish; for (let p = o; p; p = p.parent) { tag ??= p.userData.tone; piece ??= p.userData.put; dish ??= p.userData.dish; }
  return { tags: [o.material].flat().filter((m) => !SKIP(m)).map((m) => m.userData.tone ?? tag), piece, dish };
}
/** Says which ingredient, tool or part of the table this thing is, unless a maker further in already said so. */
export const tagged = (o, tag) => { if (o) o.userData.tone ??= tag; return o; };
