// Small synthesiser: no sound files. The context is created on the first touch, as iOS requires.
let ctx, out, noise, sizzle, burner, burnerF, on = true;

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      out = ctx.createGain(); out.gain.value = on ? 0.5 : 0; out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(), hp = ctx.createBiquadFilter();
      sizzle = ctx.createGain(); sizzle.gain.value = 0;
      src.buffer = noise; src.loop = true; hp.type = 'highpass'; hp.frequency.value = 3800;
      src.connect(hp).connect(sizzle).connect(out); src.start();
      const bSrc = ctx.createBufferSource();
      burnerF = ctx.createBiquadFilter(); burnerF.type = 'lowpass'; burnerF.frequency.value = 260;
      burner = ctx.createGain(); burner.gain.value = 0;
      bSrc.buffer = noise; bSrc.loop = true;
      bSrc.connect(burnerF).connect(burner).connect(out); bSrc.start();
    }
    if (ctx.state !== 'running') ctx.resume()?.catch?.(() => {});
  } catch { ctx = null; }
}
export function setSound(v) { on = v; if (ctx) out.gain.setTargetAtTime(v ? 0.5 : 0, ctx.currentTime, 0.02); }
export const audioState = () => ctx?.state;
export function pause() { if (ctx?.state === 'running') ctx.suspend().catch(() => {}); }
/** How loudly the pan sizzles (0..1) and optional burner heat level (0, 1, 2 or null). */
export function sizzling(v, heat = null) {
  if (!ctx) return;
  const now = ctx.currentTime;
  sizzle.gain.setTargetAtTime(v * 0.075, now, 0.12);
  const g = heat === null ? 0 : [0.028, 0.055, 0.095][heat] ?? 0;
  burner.gain.setTargetAtTime(g, now, 0.1);
  if (heat !== null) burnerF.frequency.setTargetAtTime([210, 340, 520][heat] ?? 260, now, 0.1);
}

function note(freq, at, len, { type = 'triangle', vol = 0.2, to } = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
}
function hiss(at, len, vol, freq, type = 'bandpass') {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + 0.02);
}

export const sfx = {
  tap: () => note(620, 0, 0.06, { vol: 0.14 }),
  pick: () => { note(520, 0, 0.07); note(780, 0.05, 0.1); },
  cut: () => { hiss(0, 0.05, 0.5, 2600); note(150, 0.02, 0.09, { vol: 0.5, to: 80 }); },
  egg: () => { hiss(0, 0.07, 0.6, 3200); note(300, 0.14, 0.18, { type: 'sine', to: 130, vol: 0.4 }); },
  add: () => { note(240, 0, 0.12, { type: 'sine', to: 130, vol: 0.35 }); hiss(0.05, 0.3, 0.18, 5000, 'highpass'); },
  toss: (high = false) => {
    const j = 0.92 + Math.random() * 0.16;
    hiss(0, 0.32, high ? 0.46 : 0.36, 4200, 'highpass');
    note(1480 * j, 0.01, 0.085, { type: 'triangle', vol: 0.085, to: 1220 * j });
    note(2260 * j, 0.01, 0.07, { type: 'sine', vol: 0.045, to: 1900 * j });
    if (high) hiss(0.03, 0.42, 0.38, 460, 'bandpass');
  },
  scrape: () => {
    const j = 0.9 + Math.random() * 0.2;
    note(1520 * j, 0, 0.06, { type: 'triangle', vol: 0.055, to: 1280 * j });
  },
  pound: () => { note(170, 0, 0.12, { type: 'sine', to: 60, vol: 0.7 }); hiss(0, 0.05, 0.3, 900); },
  pour: () => { note(500, 0, 0.09, { type: 'sine', to: 760, vol: 0.2 }); note(620, 0.1, 0.09, { type: 'sine', to: 880, vol: 0.2 }); },
  fire: () => hiss(0, 0.35, 0.35, 700),
  done: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.07, 0.16)),
  tick: () => note(1100, 0, 0.04, { type: 'square', vol: 0.05 }),
  begin: () => [392, 392, 587].forEach((f, i) => note(f, i * 0.14, 0.18)),
  end: (stars) => [[330, 294, 262], [392, 440, 523], [523, 659, 784, 1047], [523, 659, 784, 1047, 1319, 1568]][stars].forEach((f, i) => { note(f, i * 0.12, 0.26); note(f / 2, i * 0.12, 0.26, { type: 'sine', vol: 0.2 }); }),
};
