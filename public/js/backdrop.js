// The night market behind the counter: out-of-focus lights painted once, and a dark room of warm lamps for reflections.
import * as THREE from 'three';
import { rng } from './textures.js';

const W = 1024, H = 640;

export function marketTexture() {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d'), r = rng('market');
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#2b2526'); sky.addColorStop(0.3, '#44291f'); sky.addColorStop(0.62, '#4a2718'); sky.addColorStop(1, '#24140d');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'lighter';
  const glow = (x, y, R, rgb, a) => {
    const q = g.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2);
  };
  // A bokeh disc is flat with a slightly brighter edge and a soft border.
  const disc = (x, y, R, rgb, a) => {
    const q = g.createRadialGradient(x, y, 0, x, y, R);
    q.addColorStop(0, `rgba(${rgb},${a * 0.72})`); q.addColorStop(0.78, `rgba(${rgb},${a * 0.85})`); q.addColorStop(0.9, `rgba(${rgb},${a})`); q.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = q; g.fillRect(x - R, y - R, R * 2, R * 2);
  };
  const warm = ['255,150,62', '255,124,44', '255,190,92', '236,170,70'], odd = ['206,196,96', '150,110,190', '110,130,200'];
  for (const [x, y, R, rgb, a] of [[180, 260, 360, '190,84,40', 0.34], [520, 40, 300, '84,96,140', 0.2], [860, 280, 360, '190,90,44', 0.34]]) glow(x, y, R, rgb, a);
  // Few, large and soft: the street is far behind the plate.
  for (let i = 0; i < 130; i++) { const big = r() ** 1.6, R = 9 + big * 27; disc(r() * W, 6 + r() * 340, R, r() < 0.86 ? warm[(r() * 4) | 0] : odd[(r() * 3) | 0], (0.2 + r() * 0.42) * (1 - big * 0.4)); }
  g.globalCompositeOperation = 'source-over';
  const low = g.createLinearGradient(0, H * 0.55, 0, H);
  low.addColorStop(0, 'rgba(20,10,8,0)'); low.addColorStop(1, 'rgba(20,10,8,.6)');
  g.fillStyle = low; g.fillRect(0, 0, W, H);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.userData = { aspect: W / H };
  return t;
}

// Fill the view without stretching, keeping the lights at the top.
export function coverFit(t, aspect) {
  const a = t.userData.aspect;
  if (aspect > a) { t.repeat.set(1, a / aspect); t.offset.set(0, 1 - a / aspect); }
  else { t.repeat.set(aspect / a, 1); t.offset.set((1 - aspect / a) / 2, 0); }
}

// What the knife's blade mirrors: a dim room with tall narrow lights all round, so that wherever it turns a streak runs along the steel.
export function bladeRoom() {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1), room = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ side: THREE.BackSide })); room.material.color.setRGB(0.15, 0.155, 0.17); room.scale.set(24, 24, 24); s.add(room);
  for (const [turn, w, light] of [[0.25, 1.5, 5], [0.95, 0.7, 3], [1.75, 2.2, 1.6], [2.5, 1.2, 5], [2.95, 0.6, 3], [3.7, 1.6, 5], [4.4, 0.8, 2.4], [5.2, 2, 2], [5.8, 0.7, 4]]) {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial()); m.material.color.setRGB(light, light * 0.97, light * 0.9); m.position.set(Math.sin(turn) * 9, 0, Math.cos(turn) * 9); m.rotation.y = turn; m.rotation.z = 0.12; m.scale.set(w, 19, 0.2); s.add(m);
  }
  return s;
}

// Bright panels in a dark room: what shiny steel, sauce and enamel reflect.
export function lampRoom() {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const room = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ side: THREE.BackSide }));
  room.material.color.setRGB(0.2, 0.135, 0.1);
  room.scale.set(20, 12, 20);
  s.add(room);
  const lamp = (x, y, z, w, h, d, r, g, b) => {
    const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial());
    m.material.color.setRGB(r, g, b); m.position.set(x, y, z); m.scale.set(w, h, d); s.add(m);
  };
  lamp(-4, 5.6, 2, 5, 0.2, 3, 15, 11.5, 7.5);
  lamp(5, 5.6, -3, 3, 0.2, 2.4, 11, 7, 3.6);
  lamp(0, 2.6, -9.6, 14, 1, 0.2, 5, 2.4, 0.9);
  lamp(-9.6, 2.4, -2, 0.2, 3, 5, 3.4, 1.5, 0.7);
  lamp(9.6, 2.6, 2, 0.2, 3, 6, 0.8, 1.3, 2.6);
  lamp(0, 4.4, 9.6, 8, 2, 0.2, 1.5, 1.5, 1.7);
  return s;
}
