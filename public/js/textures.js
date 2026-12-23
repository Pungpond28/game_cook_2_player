// Surface textures, painted once on small canvases and shared by every material that asks for them.
import * as THREE from 'three';

const TAU = Math.PI * 2;
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}

// Tiling value noise in 0..1, several octaves.
function noise(size, cells, octaves, seed) {
  const out = new Float32Array(size * size), r = rng(seed);
  let amp = 1, sum = 0;
  for (let o = 0; o < octaves; o++, cells *= 2, amp *= 0.5) {
    const g = Float32Array.from({ length: cells * cells }, () => r());
    sum += amp;
    for (let y = 0; y < size; y++) {
      const fy = (y / size) * cells, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), a = (y0 % cells) * cells, b = ((y0 + 1) % cells) * cells;
      for (let x = 0; x < size; x++) {
        const fx = (x / size) * cells, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), c = x0 % cells, d = (x0 + 1) % cells;
        const p = g[a + c] + (g[a + d] - g[a + c]) * sx, q = g[b + c] + (g[b + d] - g[b + c]) * sx;
        out[y * size + x] += (p + (q - p) * sy) * amp;
      }
    }
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

const mix = (a, b, t) => a + (b - a) * t;
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  return c;
}
// `pixel(i, x, y)` returns [r, g, b] in 0..255.
function paint(size, pixel) {
  return canvas(size, size, (g) => {
    const img = g.createImageData(size, size);
    for (let i = 0; i < size * size; i++) {
      const [r, gg, b] = pixel(i, i % size, (i / size) | 0);
      img.data[i * 4] = r; img.data[i * 4 + 1] = gg; img.data[i * 4 + 2] = b; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  });
}
function texture(c, { color = false, repeat = [1, 1] } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.anisotropy = 4;
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grey = (v) => { const c = Math.max(0, Math.min(255, v * 255)); return [c, c, c]; };

const make = {
  // Seasoned wok: near-black steel, rust-brown patina, hammered dents.
  iron() {
    const S = 256, a = noise(S, 5, 5, 'iron'), b = noise(S, 11, 3, 'rust'), fine = noise(S, 64, 2, 'fine');
    const dents = canvas(S, S, (g) => {
      g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
      const N = 12, r = rng('dent');
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const cx = ((x + (y % 2) * 0.5 + r() * 0.25) / N) * S, cy = ((y + 0.5 + r() * 0.2) / N) * S, R = S / N * 0.62;
        for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) {
          const q = g.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, R);
          q.addColorStop(0, 'rgba(40,40,40,.75)'); q.addColorStop(1, 'rgba(128,128,128,0)');
          g.fillStyle = q; g.fillRect(cx + ox - R, cy + oy - R, R * 2, R * 2);
        }
      }
    });
    return {
      map: texture(paint(S, (i) => {
        const t = step(0.5, 0.8, a[i]) * step(0.35, 0.7, b[i]) * 0.4, k = 0.86 + a[i] * 0.2 + (fine[i] - 0.5) * 0.1;
        return [mix(74, 128, t) * k, mix(72, 88, t) * k, mix(76, 62, t) * k];
      }), { color: true, repeat: [3, 1] }),
      bumpMap: texture(dents, { repeat: [4, 1.4] }), bumpScale: 1.1,
      roughnessMap: texture(paint(S, (i) => grey(0.55 + a[i] * 0.5)), { repeat: [3, 1] }),
    };
  },
  wood() {
    const S = 256, a = noise(S, 4, 4, 'wood'), f = noise(S, 32, 3, 'woodf');
    const at = (n, x, y) => n[(y & (S - 1)) * S + (x & (S - 1))];
    const v = (x, y) => { const w = at(a, x, y >> 3) * 5, s = Math.sin((x / S) * TAU * 9 + w * 3); return 0.78 + s * 0.09 + (at(f, x, y >> 4) - 0.5) * 0.35; };
    return {
      map: texture(paint(S, (i, x, y) => { const k = v(x, y); return [255 * k, 250 * k, 240 * k]; }), { color: true }),
      bumpMap: texture(paint(S, (i, x, y) => grey(v(x, y) - 0.2))), bumpScale: 0.6,
    };
  },
  clay() {
    const S = 256, a = noise(S, 8, 4, 'clay'), f = noise(S, 64, 2, 'clayf');
    return {
      map: texture(paint(S, (i) => { const k = 0.7 + a[i] * 0.45 + (f[i] - 0.5) * 0.2; return [255 * k, 250 * k, 244 * k]; }), { color: true, repeat: [3, 2] }),
      bumpMap: texture(paint(S, (i) => grey(f[i] * 0.6 + a[i] * 0.4)), { repeat: [3, 2] }), bumpScale: 1.2,
    };
  },
  // Fruit and vegetable skin: soft mottling with pale flecks.
  skin() {
    const S = 128, a = noise(S, 4, 4, 'skin'), f = noise(S, 32, 2, 'skinf');
    return {
      map: texture(paint(S, (i) => { const k = 0.8 + a[i] * 0.32 + (f[i] > 0.78 ? 0.12 : 0); return [Math.min(255, 255 * k), Math.min(255, 254 * k), Math.min(255, 248 * k)]; }), { color: true }),
      bumpMap: texture(paint(S, (i) => grey(a[i] * 0.5 + f[i] * 0.5))), bumpScale: 0.35,
    };
  },
  // Meat: long fibres and paler fat threads.
  meat() {
    const S = 128, a = noise(S, 4, 4, 'meat'), f = noise(S, 32, 2, 'meatf');
    const fib = (x, y) => f[((y * 2) & (S - 1)) * S + (x >> 3)];
    return {
      map: texture(paint(S, (i, x, y) => {
        const v = Math.abs(a[i] - 0.5), fat = 1 - step(0.0, 0.035, v), k = 0.78 + fib(x, y) * 0.32;
        return [Math.min(255, 255 * k + fat * 28), Math.min(255, 246 * k + fat * 50), Math.min(255, 240 * k + fat * 48)];
      }), { color: true }),
      bumpMap: texture(paint(S, (i, x, y) => grey(fib(x, y) * 0.7 + a[i] * 0.3))), bumpScale: 0.8,
    };
  },
  bread() {
    const S = 128, a = noise(S, 6, 4, 'bread'), f = noise(S, 32, 2, 'breadf');
    return {
      map: texture(paint(S, (i) => { const k = 0.74 + a[i] * 0.4, d = step(0.55, 0.8, a[i]) * 0.2; return [255 * k, 250 * (k - d * 0.4), 238 * (k - d * 0.7)]; }), { color: true, repeat: [2, 2] }),
      bumpMap: texture(paint(S, (i) => grey(f[i])), { repeat: [2, 2] }), bumpScale: 0.7,
    };
  },
  // Crumbly, chopped or toasted food.
  crumb() {
    const S = 128, a = noise(S, 10, 4, 'crumb');
    return {
      map: texture(paint(S, (i) => { const k = 0.62 + a[i] * 0.62; return [255 * Math.min(1, k), 250 * Math.min(1, k), 242 * Math.min(1, k)]; }), { color: true }),
      bumpMap: texture(paint(S, (i) => grey(a[i]))), bumpScale: 1.6,
    };
  },
};

const cache = new Map();
export function tex(name) {
  if (!cache.has(name)) cache.set(name, make[name]());
  return cache.get(name);
}

// Worn counter boards running left to right. One big texture, not repeated across its depth.
export function counterMaps() {
  const W = 1024, H = 512, r = rng('counter'), f = noise(256, 8, 5, 'counter');
  const at = (x, y) => f[((y | 0) & 255) * 256 + ((x | 0) & 255)];
  const shades = Array.from({ length: 4 }, () => 0.82 + r() * 0.3), shift = Array.from({ length: 4 }, () => r() * 256);
  const img = (fn) => canvas(W, H, (g) => {
    const d = g.createImageData(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = (y / 128) | 0, e = Math.min(y % 128, 127 - (y % 128)), i = (y * W + x) * 4, [a, b, c] = fn(x, y, n, e);
      d.data[i] = a; d.data[i + 1] = b; d.data[i + 2] = c; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  });
  const grain = (x, y, n) => at(x / 8 + shift[n], y * 1.7 + shift[n]) * 0.6 + at(x / 3 + 40, y * 3 + shift[n]) * 0.4;
  const map = texture(img((x, y, n, e) => {
    const v = grain(x, y, n), gap = e < 1 ? 0.55 : e < 3 ? 0.85 : 1, stain = 0.8 + at(x / 4, y / 4) * 0.4, k = (0.35 + v * 1.0) * (0.75 + shades[n] * 0.25) * gap * stain;
    return [96 * k, 44 * k, 27 * k];
  }), { color: true });
  const bump = texture(img((x, y, n, e) => grey((e < 2 ? 0.35 : 0.55) + grain(x, y, n) * 0.4)));
  const rough = texture(img((x, y, n) => grey(0.26 + grain(x, y, n) * 0.42)));
  for (const t of [map, bump, rough]) t.wrapS = THREE.MirroredRepeatWrapping; // no seam where the planks repeat
  return { map, bumpMap: bump, roughnessMap: rough };
}

const mats = new Map();
// Shared material. `tex` names one of the surfaces above.
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  if (!mats.has(key)) {
    const { tex: name, ...rest } = o;
    mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...(name ? tex(name) : {}), ...rest }));
  }
  return mats.get(key);
}
