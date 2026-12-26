// The room around a dish as the owner set it in the studio: light, the lights far behind, what stands on the counter and what was laid beside it.
import * as THREE from 'three';
import { LOOKS } from './looks.js';
import { marketTexture } from './backdrop.js';
import { onArrival } from './assets.js';
import { modelOf } from './extras.js';
import { PLATE_R } from './china.js';

export const LIGHT = { sun: 1, tint: '#ffe3bd', side: 0, high: 1, fill: 1, rim: 1, shade: 1, expo: 1, contrast: 1, sat: 1 };
export const BACK = { sky: null, lamp: null, dark: 1, glow: 1, many: 1, big: 1, x: 0, y: 0, zoom: 1 };
const PAINT = ['sky', 'lamp', 'dark', 'glow', 'many', 'big'];
/** What the sharpness and colour strength of the whole picture come to, as a CSS filter ('' when untouched). */
export function filterOf(dish) { const l = { ...LIGHT, ...LOOKS[dish]?.light }; return [l.contrast !== 1 && `contrast(${l.contrast})`, l.sat !== 1 && `saturate(${l.sat})`].filter(Boolean).join(' '); }

function things(k) {
  const list = LOOKS[k.dish]?.things ?? [], at = ['dish', 'plate'].includes(k.desc?.kind) ? 'plate' : 'cook'; k.decor.clear();
  if (k.desc?.kind === 'pick') return;
  list.forEach((e, i) => {
    if (e.at !== at || e.off) return; const p = modelOf(e.model); if (!p) return; // it comes when its file is here
    const o = new THREE.Mesh(p[0], p[1]); o.rotation.set(e.tip ?? 0, e.turn ?? 0, e.roll ?? 0, 'YXZ'); o.scale.setScalar(e.size ?? 1); o.updateMatrixWorld(true);
    o.position.set(e.x ?? 0, -new THREE.Box3().setFromObject(o, true).min.y, e.z ?? 0); o.castShadow = o.receiveShadow = true; o.userData.put = `thing${i}`; o.userData.tone = 'item:' + e.model; k.decor.add(o);
  });
}
/** Moves what always stands on the table to where the owner put it. */
export function place(root, dish) {
  const own = LOOKS[dish]?.props;
  root?.traverse((o) => { const n = o.userData.prop; if (!n) return; const p = own?.[n] ?? {}, [x, z] = o.userData.home, s = p.size ?? 1; o.position.set(p.x ?? x, 0, p.z ?? z); o.rotation.y = p.turn ?? 0; o.scale.setScalar(s); o.visible = !p.off; o.userData.put = 'prop_' + n; if (o.userData.rim) o.position.y = lift(o, s) - o.userData.rim * s; });
}
/** Chopsticks lie across the rim of the plate; beside it, on the table. */
function lift(o, s) { const a = o.rotation.y + 1.42, c = Math.cos(a), n = -Math.sin(a), { x, z } = o.position, t = Math.max(-1.4 * s, Math.min(1.4 * s, -(x * c + z * n))); return Math.hypot(x + c * t, z + n * t) < PLATE_R ? o.userData.rim : 0.05 * s; }
/** Puts the settings of the dish on show into the kitchen; without any it is the kitchen as built. */
export function dress(k) {
  const own = LOOKS[k.dish] ?? {}, l = { ...LIGHT, ...own.light }, b = { ...BACK, ...own.back };
  k.sun.intensity = 3.6 * l.sun; k.sun.color.set(l.tint); k.sun.shadow.intensity = l.shade; k.sky.intensity = 0.24 * l.fill; k.scene.environmentIntensity = 0.5 * l.fill; k.rim.intensity = 0.55 * l.rim; k.renderer.toneMappingExposure = l.expo;
  const a = l.side * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); k.sunAt = [3.2 * c - 2.6 * s, 10.5 * l.high, -2.6 * c - 3.2 * s];
  const f = filterOf(k.dish); if (k.canvas.style.filter !== f) k.canvas.style.filter = f;
  const paint = PAINT.every((n) => b[n] === BACK[n]) ? '' : JSON.stringify(PAINT.map((n) => b[n]));
  if ((k.painted ?? '') !== paint) { const old = k.market; k.plain ??= old; k.market = k.scene.background = paint ? marketTexture(b) : k.plain; k.painted = paint; if (old !== k.plain) old.dispose(); }
  k.market.userData.at = [b.x, b.y, b.zoom];
  place(k.props, k.dish); place(k.hero, k.dish);
  if (!k.decor) { k.scene.add(k.decor = new THREE.Group()); onArrival(() => { if (LOOKS[k.dish]?.things?.length) { things(k); k.stale = true; } }); }
  things(k);
}
