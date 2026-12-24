// Small synthesiser: no sound files. The context is created on the first touch, as iOS requires.
let ctx, out, noise, crackleBuf, sizzle, crackle, burner, burnerF, on = true;
let hotPan = false, curHeat = null;

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = on ? 0.52 : 0; out.connect(ctx.destination);
      const len = ctx.sampleRate * 2;
      noise = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // Sparse micro-impulses baked once for authentic hot-oil crackle on the audio thread.
      crackleBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const cd = crackleBuf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        if (Math.random() < 0.0022) {
          const amp = (0.35 + Math.random() * 0.65) * (Math.random() < 0.5 ? 1 : -1);
          for (let k = 0; k < 28 && i + k < len; k++) cd[i + k] += amp * Math.exp(-k / 7) * (Math.random() * 0.6 + 0.4);
        }
      }
      const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter();
      sizzle = ctx.createGain(); sizzle.gain.value = 0;
      src.buffer = noise; src.loop = true; hp.type = 'highpass'; hp.frequency.value = 3800;
      src.connect(hp).connect(sizzle).connect(out); src.start();

      const cSrc = ctx.createBufferSource(), cBp = ctx.createBiquadFilter();
      crackle = ctx.createGain(); crackle.gain.value = 0;
      cSrc.buffer = crackleBuf; cSrc.loop = true; cBp.type = 'bandpass'; cBp.frequency.value = 5400; cBp.Q.value = 1.2;
      cSrc.connect(cBp).connect(crackle).connect(out); cSrc.start();

      const bSrc = ctx.createBufferSource();
      burnerF = ctx.createBiquadFilter(); burnerF.type = 'lowpass'; burnerF.frequency.value = 260;
      burner = ctx.createGain(); burner.gain.value = 0;
      bSrc.buffer = noise; bSrc.loop = true;
      bSrc.connect(burnerF).connect(burner).connect(out); bSrc.start();
    }
    if (ctx.state !== 'running') ctx.resume()?.catch?.(() => {});
  } catch { ctx = null; }
}
export function setSound(v) { on = v; if (ctx) out.gain.setTargetAtTime(v ? 0.52 : 0, ctx.currentTime, 0.02); }
export const audioState = () => ctx?.state;
export function pause() { if (ctx?.state === 'running') ctx.suspend().catch(() => {}); }
/** How loudly the pan sizzles (0..1) and optional burner heat level (0, 1, 2 or null). */
export function sizzling(v, heat = null) {
  hotPan = v > 0.05 || heat !== null;
  curHeat = heat;
  if (!ctx) return;
  const now = ctx.currentTime;
  sizzle.gain.setTargetAtTime(v * 0.072, now, 0.12);
  crackle.gain.setTargetAtTime(v * (heat === 2 ? 0.34 : 0.22), now, 0.14);
  const g = heat === null ? 0 : [0.028, 0.055, 0.095][heat] ?? 0;
  burner.gain.setTargetAtTime(g, now, 0.1);
  if (heat !== null) burnerF.frequency.setTargetAtTime([210, 340, 520][heat] ?? 260, now, 0.1);
}

const jit = (span = 0.16) => 1 - span / 2 + Math.random() * span;
function note(freq, at, len, { type = 'triangle', vol = 0.2, to, attack = 0.008 } = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function hiss(at, len, vol, freq, type = 'bandpass', { q = 1, to, buf } = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf ?? noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.015, len * 0.2)); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02);
}

export const sfx = {
  tap: () => note(620, 0, 0.055, { vol: 0.13 }),
  pick: () => { note(520, 0, 0.065, { vol: 0.17 }); note(780, 0.05, 0.095, { vol: 0.17 }); },
  cut: () => {
    const j = jit(0.14);
    hiss(0, 0.045, 0.42, 3400 * j, 'highpass');
    hiss(0.018, 0.04, 0.28, 720 * j, 'bandpass', { q: 2.6 });
    note(165 * j, 0.016, 0.085, { vol: 0.48, to: 74 * j, attack: 0.004 });
  },
  egg: () => {
    const j = jit(0.12);
    hiss(0, 0.032, 0.45, 3900 * j, 'bandpass', { q: 2.2 });
    hiss(0.045, 0.045, 0.52, 4600 * j, 'bandpass', { q: 1.8 });
    note(310 * j, 0.13, 0.16, { type: 'sine', to: 118 * j, vol: 0.36 });
    if (hotPan) hiss(0.16, 0.34, 0.22, 4600, 'highpass');
  },
  add: () => {
    const j = jit(0.14);
    note(225 * j, 0, 0.11, { type: 'sine', to: 112 * j, vol: 0.32 });
    if (hotPan) {
      const boost = curHeat === 2 ? 1.3 : 1;
      hiss(0.03, 0.42, 0.32 * boost, 5200 * j, 'highpass', { to: 3200 });
      hiss(0.04, 0.46, 0.35 * boost, 5200, 'bandpass', { q: 1.1, buf: crackleBuf });
    } else {
      hiss(0.03, 0.14, 0.12, 2400 * j, 'bandpass');
    }
  },
  toss: (high = false) => {
    const j = jit(0.16);
    hiss(0, 0.34, high ? 0.48 : 0.36, 4000 * j, 'highpass', { to: 2600 });
    hiss(0.02, 0.26, high ? 0.34 : 0.22, 5400, 'bandpass', { buf: crackleBuf });
    note(1480 * j, 0.01, 0.085, { type: 'triangle', vol: 0.085, to: 1220 * j, attack: 0.003 });
    note(2260 * j, 0.01, 0.07, { type: 'sine', vol: 0.048, to: 1900 * j, attack: 0.003 });
    note(3320 * j, 0.015, 0.045, { type: 'sine', vol: 0.022, to: 2900 * j, attack: 0.003 });
    if (high) hiss(0.025, 0.46, 0.42, 340, 'bandpass', { q: 0.9, to: 620 });
  },
  scrape: () => {
    const j = jit(0.18);
    hiss(0, 0.085, 0.12, 2400 * j, 'bandpass', { q: 2.8, to: 1850 * j });
    note(1520 * j, 0, 0.06, { type: 'triangle', vol: 0.05, to: 1240 * j, attack: 0.004 });
  },
  pound: () => {
    const j = jit(0.14);
    note(195 * j, 0, 0.13, { type: 'sine', to: 68 * j, vol: 0.68, attack: 0.004 });
    note(320 * j, 0.004, 0.075, { type: 'triangle', to: 145 * j, vol: 0.2, attack: 0.004 });
    hiss(0.006, 0.075, 0.32, 1180 * j, 'bandpass', { q: 1.5 });
  },
  pour: () => {
    const j = jit(0.1);
    note(460 * j, 0, 0.085, { type: 'sine', to: 720 * j, vol: 0.18 });
    note(590 * j, 0.095, 0.09, { type: 'sine', to: 860 * j, vol: 0.18 });
    hiss(0.02, 0.18, 0.09, 2200 * j, 'bandpass', { q: 1.8 });
    if (hotPan) hiss(0.1, 0.38, curHeat === 2 ? 0.32 : 0.22, 4600, 'highpass', { to: 3000 });
  },
  fire: () => {
    hiss(0, 0.022, 0.34, 5200, 'bandpass', { q: 3.5 }); // piezo spark click
    hiss(0.02, 0.38, 0.38, 340, 'bandpass', { q: 0.9, to: 760 }); // blue flame ignition whoosh
  },
  done: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.07, 0.16)),
  tick: () => note(1100, 0, 0.04, { type: 'square', vol: 0.05 }),
  begin: () => [392, 392, 587].forEach((f, i) => note(f, i * 0.14, 0.18)),
  end: (stars) => [[330, 294, 262], [392, 440, 523], [523, 659, 784, 1047], [523, 659, 784, 1047, 1319, 1568]][stars].forEach((f, i) => { note(f, i * 0.12, 0.26); note(f / 2, i * 0.12, 0.26, { type: 'sine', vol: 0.2 }); }),
};
