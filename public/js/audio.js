// ASMR procedural kitchen audio: warm stereo synthesis with zero audio files.
// The AudioContext is unlocked on first user gesture (required by iOS/Safari).
let ctx, master, comp, warmEq, silkEq, pinkBuf, crackleBuf;
let sizzleL, sizzleWarm, crackleGain, burnerGain, burnerF, jetGain, loud = 0.62;
let hotPan = false, curHeat = null;

function makeStereoBuffers(c) {
  const sr = c.sampleRate, len = sr * 3;
  // Stereo decorrelated pink-tinted noise (velvety, never harsh TV static).
  pinkBuf = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const out = pinkBuf.getChannelData(ch);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.075;
      b6 = w * 0.115926;
    }
  }
  // Stereo ASMR oil crackle & wet micro-pop buffer (spatialized gently L/R across the wok).
  crackleBuf = c.createBuffer(2, len, sr);
  const cL = crackleBuf.getChannelData(0), cR = crackleBuf.getChannelData(1);
  for (let i = 0; i < len; i++) {
    const p = Math.random();
    if (p < 0.0028) {
      const pan = Math.random(), gL = Math.cos(pan * Math.PI * 0.5), gR = Math.sin(pan * Math.PI * 0.5);
      const amp = (0.3 + Math.random() * 0.7) * (Math.random() < 0.5 ? 1 : -1);
      const decay = 4 + Math.random() * 11; // mix of crisp snaps & softer wet bubbles
      const dur = Math.min(48, len - i);
      for (let k = 0; k < dur; k++) {
        const v = amp * Math.exp(-k / decay) * (0.55 + Math.random() * 0.45);
        cL[i + k] += v * gL;
        cR[i + k] += v * gR;
      }
    }
  }
}

export function unlock() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      makeStereoBuffers(ctx);

      // Warm ASMR master bus: gentle low warmth + silky top rolloff + soft glue compressor.
      master = ctx.createGain(); master.gain.value = loud;
      warmEq = ctx.createBiquadFilter(); warmEq.type = 'lowshelf'; warmEq.frequency.value = 190; warmEq.gain.value = 2.6;
      silkEq = ctx.createBiquadFilter(); silkEq.type = 'highshelf'; silkEq.frequency.value = 9200; silkEq.gain.value = -3.2;
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 3.2; comp.attack.value = 0.006; comp.release.value = 0.14;
      master.connect(warmEq).connect(silkEq).connect(comp).connect(ctx.destination);

      // Continuous ASMR Layer 1: airy stereo oil shimmer + subtle warm frying bed.
      const sSrc = ctx.createBufferSource(), sHp = ctx.createBiquadFilter();
      sSrc.buffer = pinkBuf; sSrc.loop = true;
      sHp.type = 'highpass'; sHp.frequency.value = 3200;
      sizzleL = ctx.createGain(); sizzleL.gain.value = 0;
      sSrc.connect(sHp).connect(sizzleL).connect(master); sSrc.start();

      const wSrc = ctx.createBufferSource(), wBp = ctx.createBiquadFilter();
      wSrc.buffer = pinkBuf; wSrc.loop = true;
      wBp.type = 'bandpass'; wBp.frequency.value = 1550; wBp.Q.value = 0.7;
      sizzleWarm = ctx.createGain(); sizzleWarm.gain.value = 0;
      wSrc.connect(wBp).connect(sizzleWarm).connect(master); wSrc.start(0, 0.7);

      // Slow organic shimmer LFO so continuous sizzle breathes naturally.
      const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
      lfo.frequency.value = 0.42; lfoG.gain.value = 360;
      lfo.connect(lfoG).connect(sHp.frequency); lfo.start();

      // Continuous ASMR Layer 2: spatialized hot-oil crackles & micro-bubbles.
      const cSrc = ctx.createBufferSource(), cBp = ctx.createBiquadFilter();
      cSrc.buffer = crackleBuf; cSrc.loop = true;
      cBp.type = 'bandpass'; cBp.frequency.value = 4600; cBp.Q.value = 0.85;
      crackleGain = ctx.createGain(); crackleGain.gain.value = 0;
      cSrc.connect(cBp).connect(crackleGain).connect(master); cSrc.start();

      // Continuous ASMR Layer 3: warm gas burner low purr + delicate blue-jet whisper.
      const bSrc = ctx.createBufferSource();
      bSrc.buffer = pinkBuf; bSrc.loop = true;
      burnerF = ctx.createBiquadFilter(); burnerF.type = 'lowpass'; burnerF.frequency.value = 220;
      burnerGain = ctx.createGain(); burnerGain.gain.value = 0;
      bSrc.connect(burnerF).connect(burnerGain).connect(master); bSrc.start(0, 1.3);

      const jSrc = ctx.createBufferSource(), jBp = ctx.createBiquadFilter();
      jSrc.buffer = pinkBuf; jSrc.loop = true;
      jBp.type = 'bandpass'; jBp.frequency.value = 1750; jBp.Q.value = 1.6;
      jetGain = ctx.createGain(); jetGain.gain.value = 0;
      jSrc.connect(jBp).connect(jetGain).connect(master); jSrc.start(0, 2.1);
    }
    if (ctx.state !== 'running') ctx.resume()?.catch?.(() => {});
  } catch { ctx = null; }
}
/** From 0 to 1. Squared, because ears hear the middle of the slider as half as loud that way. */
export function setVolume(v) { loud = 0.62 * v * v; if (ctx) master.gain.setTargetAtTime(loud, ctx.currentTime, 0.025); }
export const audioState = () => ctx?.state;
export function pause() { if (ctx?.state === 'running') ctx.suspend().catch(() => {}); }
/** How loudly the pan sizzles (0..1) and optional burner heat level (0, 1, 2 or null). */
export function sizzling(v, heat = null) {
  hotPan = v > 0.05 || heat !== null;
  curHeat = heat;
  if (!ctx) return;
  const now = ctx.currentTime;
  sizzleL.gain.setTargetAtTime(v * 0.24, now, 0.14);
  sizzleWarm.gain.setTargetAtTime(v * 0.11, now, 0.16);
  crackleGain.gain.setTargetAtTime(v * (heat === 2 ? 0.44 : 0.28), now, 0.14);
  const bg = heat === null ? 0 : [0.1, 0.19, 0.32][heat] ?? 0;
  const jg = heat === null ? 0 : [0.014, 0.028, 0.052][heat] ?? 0;
  burnerGain.gain.setTargetAtTime(bg, now, 0.12);
  jetGain.gain.setTargetAtTime(jg, now, 0.12);
  if (heat !== null) burnerF.frequency.setTargetAtTime([185, 290, 440][heat] ?? 220, now, 0.12);
}

const jit = (span = 0.14) => 1 - span / 2 + Math.random() * span;
function tone(freq, at, len, { type = 'sine', vol = 0.2, to, attack = 0.006 } = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.03);
}
function tex(at, len, vol, freq, type = 'bandpass', { q = 1, to, buf, attack } = {}) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf ?? pinkBuf; f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + len);
  const a = attack ?? Math.min(0.018, len * 0.22);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(master);
  s.start(t, Math.random() * 1.6); s.stop(t + len + 0.03);
}
// Warm marimba-like wooden chime for pleasant, cozy UI feedback.
const chime = (f, at, len = 0.16, vol = 0.15) => {
  tone(f, at, len, { type: 'sine', vol, attack: 0.005 });
  tone(f * 2, at, len * 0.55, { type: 'sine', vol: vol * 0.22, attack: 0.004 });
};

export const sfx = {
  tap: () => chime(640, 0, 0.065, 0.11),
  pick: () => { chime(523, 0, 0.085, 0.14); chime(784, 0.055, 0.11, 0.14); },
  // ASMR crisp vegetable slice + resonant tamarind wood board knock
  cut: () => {
    const j = jit(0.14);
    tex(0, 0.032, 0.34, 3100 * j, 'bandpass', { q: 1.6, attack: 0.003 }); // crisp veg tear
    tex(0.012, 0.055, 0.42, 560 * j, 'bandpass', { q: 4.2, attack: 0.003 }); // woody board formant
    tone(185 * j, 0.014, 0.075, { type: 'sine', vol: 0.46, to: 82 * j, attack: 0.003 }); // warm wood thock
    tone(390 * j, 0.014, 0.032, { type: 'triangle', vol: 0.12, to: 180 * j, attack: 0.002 });
  },
  // One draw of the blade through meat: soft and wet, `up` is the way back
  saw: (up = false, at = 0) => { const j = jit(0.12) * (up ? 1.14 : 1); tex(at, 0.1, 0.2, 1250 * j, 'bandpass', { q: 1.5, to: 820 * j, attack: 0.02 }); tex(at + 0.01, 0.08, 0.07, 3300 * j, 'bandpass', { q: 2.2, attack: 0.02 }); },
  // The blade reaches the board
  through: (at = 0) => { const j = jit(0.12); tone(150 * j, at, 0.07, { type: 'sine', vol: 0.32, to: 74 * j, attack: 0.004 }); tex(at, 0.05, 0.2, 520 * j, 'bandpass', { q: 3.4, attack: 0.004 }); },
  slice: () => { sfx.saw(false); sfx.saw(true, 0.12); sfx.saw(false, 0.24); sfx.through(0.34); },
  // ASMR delicate rim tap -> triple micro-shell crack -> soft yolk plop -> lacy oil hiss
  egg: () => {
    const j = jit(0.1);
    tone(2200 * j, 0, 0.022, { type: 'sine', vol: 0.08, to: 1700 * j, attack: 0.002 });
    tex(0.004, 0.024, 0.36, 4100 * j, 'bandpass', { q: 2.6, attack: 0.002 });
    tex(0.026, 0.028, 0.44, 4800 * j, 'bandpass', { q: 2.2, attack: 0.002 });
    tex(0.052, 0.036, 0.32, 3500 * j, 'bandpass', { q: 1.8, attack: 0.003 });
    tone(290 * j, 0.12, 0.14, { type: 'sine', vol: 0.28, to: 112 * j, attack: 0.008 }); // soft yolk plop
    if (hotPan) {
      tex(0.14, 0.5, 0.38, 4200, 'highpass', { to: 2900, attack: 0.03 });
      tex(0.16, 0.52, 0.32, 4800, 'bandpass', { q: 1, buf: crackleBuf, attack: 0.03 });
    }
  },
  // ASMR plush ingredient drop + wide cascading hot-oil sizzle & crackle tail
  add: () => {
    const j = jit(0.14);
    tone(205 * j, 0, 0.1, { type: 'sine', vol: 0.26, to: 98 * j, attack: 0.005 });
    if (hotPan) {
      const boost = curHeat === 2 ? 1.32 : curHeat === 1 ? 1.08 : 0.85;
      tex(0.02, 0.68, 0.56 * boost, 5800 * j, 'highpass', { to: 2600, attack: 0.025 });
      tex(0.03, 0.72, 0.48 * boost, 4800, 'bandpass', { q: 0.9, buf: crackleBuf, attack: 0.02 });
      tex(0.025, 0.42, 0.26 * boost, 1500 * j, 'bandpass', { q: 0.8, to: 980, attack: 0.02 });
    } else {
      tex(0.02, 0.13, 0.18, 1900 * j, 'bandpass', { q: 1.4 });
    }
  },
  // ASMR seasoned carbon-steel wok toss: silky metal shimmer + tumbling crackle + plush Wok Hei flare
  toss: (high = false) => {
    const j = jit(0.16);
    tex(0, 0.46, high ? 0.62 : 0.44, 3800 * j, 'highpass', { to: 2200, attack: 0.02 });
    tex(0.02, 0.48, high ? 0.48 : 0.32, 5000, 'bandpass', { q: 0.9, buf: crackleBuf, attack: 0.015 });
    tone(1420 * j, 0.012, 0.09, { type: 'sine', vol: 0.055, to: 1180 * j, attack: 0.003 });
    tone(2180 * j, 0.014, 0.07, { type: 'sine', vol: 0.032, to: 1860 * j, attack: 0.003 });
    tone(3240 * j, 0.018, 0.045, { type: 'sine', vol: 0.016, to: 2800 * j, attack: 0.003 });
    if (high) {
      tex(0.02, 0.56, 0.64, 240, 'bandpass', { q: 0.85, to: 540, attack: 0.04 }); // velvety Wok Hei whoosh
      tex(0.16, 0.38, 0.26, 540, 'bandpass', { q: 0.9, to: 220, attack: 0.04 });
    }
  },
  // ASMR spatula gliding across seasoned carbon steel
  scrape: () => {
    const j = jit(0.18);
    tex(0, 0.11, 0.22, 2200 * j, 'bandpass', { q: 3.4, to: 1550 * j, attack: 0.012 });
    tone(1440 * j, 0.006, 0.065, { type: 'sine', vol: 0.032, to: 1180 * j, attack: 0.006 });
    if (hotPan) tex(0.01, 0.14, 0.14, 4200, 'highpass', { attack: 0.02 });
  },
  // ASMR clay mortar + wooden pestle + juicy wet vegetable crush
  pound: () => {
    const j = jit(0.14);
    tone(168 * j, 0, 0.135, { type: 'sine', vol: 0.58, to: 64 * j, attack: 0.004 }); // hollow clay thump
    tone(335 * j, 0.004, 0.065, { type: 'triangle', vol: 0.16, to: 148 * j, attack: 0.004 }); // wooden pestle resonance
    tex(0.008, 0.085, 0.38, 1320 * j, 'bandpass', { q: 1.5, to: 820 * j, attack: 0.004 }); // juicy crush
    tone(520 * j, 0.034, 0.042, { type: 'sine', vol: 0.09, to: 780 * j, attack: 0.004 }); // wet mortar pop
  },
  // ASMR glossy liquid glug-glug + hot wok-rim sauce steam hiss
  pour: () => {
    const j = jit(0.1);
    tone(390 * j, 0, 0.075, { type: 'sine', vol: 0.16, to: 640 * j, attack: 0.006 });
    tone(485 * j, 0.078, 0.08, { type: 'sine', vol: 0.18, to: 770 * j, attack: 0.006 });
    tone(570 * j, 0.16, 0.075, { type: 'sine', vol: 0.14, to: 890 * j, attack: 0.006 });
    tex(0.01, 0.24, 0.18, 2100 * j, 'bandpass', { q: 1.9, to: 1600 * j, attack: 0.02 });
    if (hotPan) {
      const boost = curHeat === 2 ? 1.25 : 1;
      tex(0.11, 0.52, 0.44 * boost, 4500, 'highpass', { to: 2800, attack: 0.035 }); // wok-rim caramelization steam
      tex(0.12, 0.46, 0.28 * boost, 4900, 'bandpass', { q: 1, buf: crackleBuf, attack: 0.03 });
    }
  },
  // ASMR stove knob click -> double piezo spark -> plush blue-flame bloom
  fire: () => {
    tex(0, 0.016, 0.26, 4800, 'bandpass', { q: 3.8, attack: 0.002 });
    tex(0.028, 0.018, 0.3, 5300, 'bandpass', { q: 3.6, attack: 0.002 });
    tex(0.04, 0.48, 0.62, 190, 'bandpass', { q: 0.85, to: 620, attack: 0.035 });
    tex(0.18, 0.36, 0.28, 620, 'bandpass', { q: 0.9, to: 240, attack: 0.04 });
  },
  // ASMR crisp shrimp shell peel & clean dorsal vein pluck
  peel: () => {
    const j = jit(0.12);
    tex(0, 0.15, 0.34, 1150 * j, 'bandpass', { q: 2.2, to: 2900 * j, attack: 0.015 });
    tex(0.03, 0.08, 0.16, 4400 * j, 'highpass', { attack: 0.008 });
  },
  // dry papery skin: garlic cloves coming apart, then skin rubbed and pulled off
  crack: () => { const j = jit(0.12); for (let i = 0; i < 4; i++) tex(i * 0.055 + Math.random() * 0.02, 0.05, 0.3 - i * 0.04, (1500 + i * 420) * j, 'bandpass', { q: 1.8, attack: 0.002 }); tone(210 * j, 0, 0.07, { type: 'triangle', vol: 0.12, to: 120 }); },
  skin: () => { const j = jit(0.14); tex(0, 0.34, 0.16, 3600 * j, 'highpass', { attack: 0.05 }); for (let i = 0; i < 6; i++) tex(0.02 + i * 0.055 + Math.random() * 0.03, 0.028, 0.2 + Math.random() * 0.1, (2600 + Math.random() * 2600) * j, 'bandpass', { q: 1.6, attack: 0.002 }); },
  vein: () => {
    const j = jit(0.1);
    tex(0.22, 0.8, 0.2, 1500 * j, 'bandpass', { q: 1.4, to: 3100 * j, attack: 0.12 }); // the knife along the back, then the vein comes out
    tone(460 * j, 1.22, 0.09, { type: 'sine', vol: 0.15, to: 980 * j, attack: 0.006 });
    tex(1.23, 0.07, 0.14, 2400 * j, 'bandpass', { q: 3, attack: 0.005 });
  },
  done: () => [523, 659, 784].forEach((f, i) => chime(f, i * 0.075, 0.2, 0.15)),
  tick: () => chime(980, 0, 0.04, 0.06),
  begin: () => [392, 440, 587].forEach((f, i) => chime(f, i * 0.13, 0.2, 0.14)),
  end: (stars) => [[330, 294, 262], [392, 440, 523], [523, 659, 784, 1047], [523, 659, 784, 1047, 1319, 1568]][stars].forEach((f, i) => {
    chime(f, i * 0.12, 0.32, 0.16);
    tone(f / 2, i * 0.12, 0.34, { type: 'sine', vol: 0.13, attack: 0.01 });
  }),
};
