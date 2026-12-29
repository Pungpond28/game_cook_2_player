// The finished plate as a photograph. Only the pouring is modelled; what is admired at the end is a picture taken from straight above,
// lying on the modelled plate and turning with it. A new menu needs a cut-out (node test/plate.mjs <picture> <dish>) and one line here.
import * as THREE from 'three';
import { PLATE_R } from './china.js';
import { charTone } from './models.js';
export const PHOTOS = { somtam: './plate/somtam.webp', mango_rice: './plate/mango_rice.webp', tomyum: './plate/tomyum.webp', kai_jiao: './plate/kai_jiao.webp', padthai: './plate/padthai.webp', padthai_river: './plate/padthai_river.webp', krapao: './plate/krapao.webp', khao_pad: './plate/khao_pad.webp' };
export const ROOM = { tomyum: 1.4 }; // how far a cut-out reaches, 1 = the plate's rim: feelers may hang far over it ("room" in test/cuts)
const SIDE = PLATE_R * 2, HIGH = 0.332; // a cut-out leaves at least 4% around the rim for leaves that hang over it; it lies just above the rim
const shots = new Map(); let flat, light;
/** The picture of a dish's plate: { tex, ready }. Asking for it starts the loading; without a file, or when it cannot be fetched, the modelled plate stays. */
export function photoOf(id) {
  if (!Object.hasOwn(PHOTOS, id)) return null; if (shots.has(id)) return shots.get(id);
  const s = { tex: null, ready: false, room: ROOM[id] ?? 1.04 }; shots.set(id, s);
  s.wait = new THREE.TextureLoader().loadAsync(PHOTOS[id]).then(async (t) => { await t.image.decode?.().catch(() => {}); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; s.tex = t; s.ready = true; }).catch(() => { shots.delete(id); });
  return s;
}
/** The picture lying on the plate. Its colours are the photograph's own: neither the lamps nor the tone curve touch them. `burn` darkens it. */
export function photoPlane(s, burn = 0) {
  const m = new THREE.Mesh(flat ??= new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: s.tex, transparent: true, toneMapped: false, depthWrite: false }));
  if (burn > 0) charTone(burn, m.material.color);
  m.rotation.x = -Math.PI / 2; m.position.y = HIGH; m.scale.setScalar(SIDE * s.room); m.renderOrder = 5; m.name = 'photo'; m.userData.tone = 'none'; return m;
}
/** A faint window light over the plate (`shape`: how short an oval plate is, so that the light never leaves it). It stays where it is while the plate turns, so the food looks wet and not printed. */
export function photoLight(shape = 1) {
  if (!light) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(46, 36, 0, 46, 36, 46); g.addColorStop(0, 'rgba(255,246,228,1)'); g.addColorStop(0.45, 'rgba(255,246,228,.42)'); g.addColorStop(1, 'rgba(255,246,228,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); light = new THREE.CanvasTexture(c); light.colorSpace = THREE.SRGBColorSpace; }
  const m = new THREE.Mesh(flat ??= new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: light, transparent: true, toneMapped: false, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
  m.rotation.x = -Math.PI / 2; m.position.y = HIGH + 0.004; m.scale.setScalar(PLATE_R * 1.9 * shape); m.renderOrder = 6; m.userData.tone = 'none'; return m;
}
/** The menu picture: the same photograph, small, and no wider than this many plates, whatever reaches past the rim. */
const CARD = 1.12;
export function photoCard(s, size = 384) { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const i = s.tex.image, d = i.width * Math.min(1, CARD / s.room), a = (i.width - d) / 2; x.drawImage(i, a, a, d, d, 0, 0, size, size); return c.toDataURL('image/png'); }
