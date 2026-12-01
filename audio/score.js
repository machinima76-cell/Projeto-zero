/**
 * PROJETO ZERO — audio/score.js
 * Trilha sonora original (sintetizada). Tons menores, drones e ostinatos.
 * Nenhum material de terceiros: tudo gerado por osciladores e ruido filtrado.
 */

import { buffer, tone, noise, filter, filterSweep, reverb, delay, tremolo, fade, adsr, SR } from './dsp.js';

/** Acorde em pad (varias vozes com leve detune). */
function pad(freqs, dur, { gain = 0.1, attack = 1.2, release = 2.0, cutoff = 1600, detune = 3 } = {}) {
  const b = buffer(dur);
  freqs.forEach((f, i) => {
    const v = tone({ freq: f, dur, type: 'saw' });
    const vd = tone({ freq: f, dur, type: 'saw', detune: (detune * Math.PI) / 180 });
    filter(v, { type: 'lowpass', freq: cutoff, q: 0.6 });
    filter(vd, { type: 'lowpass', freq: cutoff * 0.9, q: 0.6 });
    const g = gain / Math.sqrt(freqs.length);
    for (let k = 0; k < b.length; k++) {
      b.data[0][k] += (v.data[0][k] + vd.data[0][k]) * g * (i % 2 ? 0.9 : 1);
      b.data[1][k] += (v.data[1][k] + vd.data[1][k]) * g * (i % 2 ? 1 : 0.9);
    }
  });
  adsr(b, { a: attack, d: 0.4, s: 0.75, r: release });
  return b;
}

/** Nota curta (sino/marimba) com decaimento exponencial. */
function bell(freq, dur = 1.6, gain = 0.2) {
  const b = buffer(dur);
  const partials = [1, 2.01, 3.02, 4.07];
  partials.forEach((p, i) => {
    const v = tone({ freq: freq * p, dur, type: 'sine' });
    const g = gain / (i + 1.6);
    for (let k = 0; k < b.length; k++) {
      b.data[0][k] += v.data[0][k] * g;
      b.data[1][k] += v.data[1][k] * g;
    }
  });
  for (let k = 0; k < b.length; k++) {
    const env = Math.pow(1 - k / b.length, 2.4) * Math.min(1, k / (0.01 * SR));
    b.data[0][k] *= env;
    b.data[1][k] *= env;
  }
  return b;
}

/** Pulso grave (kick sintetico usado como base ritmica). */
function thump(freq = 52, dur = 0.5, gain = 0.5) {
  const b = buffer(dur);
  const v = tone({ freq, freqEnd: freq * 0.6, dur: 0.4, type: 'sine' });
  for (let k = 0; k < Math.min(b.length, v.length); k++) {
    const env = Math.pow(1 - k / b.length, 3);
    b.data[0][k] += v.data[0][k] * env * gain;
    b.data[1][k] += v.data[1][k] * env * gain;
  }
  return b;
}

function mixIntoBuf(dst, src, at, gain = 1, pan = 0) {
  const start = Math.round(at * dst.sr);
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < src.length; i++) {
    const j = start + i;
    if (j < 0 || j >= dst.length) continue;
    dst.data[0][j] += src.data[0][i] * gl;
    dst.data[1][j] += src.data[1][i] * gr;
  }
}

// Notas (Hz)
const N = {
  D1: 36.71, F1: 43.65, A1: 55.0, C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0,
  Bb2: 116.54, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, Bb3: 233.08,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.0, A4: 440.0, Bb4: 466.16, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, A5: 880.0,
};

const score = {
  /** Abertura: drone grave, espaco, misterio. */
  introDrone: () => {
    const dur = 14;
    const b = pad([N.D2, N.A2, N.F3], dur, { gain: 0.13, attack: 3.5, release: 4, cutoff: 700 });
    mixIntoBuf(b, bell(N.D4, 4, 0.05), 1.5, 0.5, -0.3);
    mixIntoBuf(b, bell(N.A4, 3.5, 0.035), 6.0, 0.5, 0.4);
    mixIntoBuf(b, filter(noise({ dur: 12, seed: 301, color: 'pink' }), { type: 'lowpass', freq: 900 }), 0.5, 0.03);
    return reverb(b, { mix: 0.35, decay: 0.65, size: 0.9 });
  },

  /** Pulso constante: tensao de caminhada. */
  pulseBed: () => {
    const dur = 9;
    const b = buffer(dur);
    for (let i = 0; i < 18; i++) {
      mixIntoBuf(b, thump(48, 0.4, 0.35), i * 0.5, 0.9);
    }
    mixIntoBuf(b, pad([N.D1, N.A1], dur, { gain: 0.07, attack: 2, release: 2, cutoff: 400 }), 0, 1);
    return fade(b, { in: 1.5, out: 2.5 });
  },

  /** Descoberta: acorde suspenso e sinos. */
  discovery: () => {
    const dur = 8;
    const b = pad([N.A2, N.C3, N.E3, N.A3], dur, { gain: 0.1, attack: 1.6, release: 2.4, cutoff: 1400 });
    mixIntoBuf(b, bell(N.E4, 2.2, 0.06), 0.4, 0.8, -0.2);
    mixIntoBuf(b, bell(N.A4, 2.0, 0.05), 1.3, 0.8, 0.25);
    mixIntoBuf(b, bell(N.C5, 2.6, 0.045), 2.4, 0.8, -0.1);
    mixIntoBuf(b, bell(N.E5, 3.0, 0.03), 3.8, 0.8, 0.3);
    return reverb(b, { mix: 0.4, decay: 0.6, size: 0.85 });
  },

  /** Tensao da visao: pulso rapido, dissonancia. */
  visionTension: () => {
    const dur = 13;
    const b = buffer(dur);
    // pulso de 8ths
    for (let i = 0; i < 52; i++) {
      mixIntoBuf(b, filter(noise({ dur: 0.12, seed: 310 + i }), { type: 'highpass', freq: 4000 }), i * 0.25, 0.05);
    }
    for (let i = 0; i < 26; i++) {
      mixIntoBuf(b, thump(44 + (i % 4) * 2, 0.3, 0.22), i * 0.5, 0.8);
    }
    const p = pad([N.D2, N.Eb2 ?? 77.78, N.A2], dur, { gain: 0.09, attack: 1.2, release: 2.5, cutoff: 1100 });
    mixIntoBuf(b, p, 0, 1);
    const high = tone({ freq: 1318.5, dur, type: 'sine' });
    mixIntoBuf(b, tremolo(high, { rate: 9, depth: 0.95 }), 0, 0.02);
    return fade(b, { in: 0.5, out: 2.0 });
  },

  /** Depois da esquiva: alivio tenso. */
  aftermath: () => {
    const dur = 3.5;
    const b = pad([N.D3, N.F3, N.A3], dur, { gain: 0.07, attack: 0.4, release: 2.6, cutoff: 900 });
    return reverb(b, { mix: 0.4 });
  },

  /** Tema da ORDEM: ostinato grave e sinistro. */
  orderTheme: () => {
    const dur = 13;
    const b = buffer(dur);
    const pattern = [N.D2, N.D2, N.Eb2 ?? 77.78, N.D2, N.G2, N.F2];
    for (let i = 0; i < 52; i++) {
      const f = pattern[i % pattern.length];
      const v = tone({ freq: f, dur: 0.42, type: 'saw' });
      filter(v, { type: 'lowpass', freq: 700, q: 1.2 });
      const env = Math.pow(1 - (i % 1), 1);
      mixIntoBuf(b, v, i * 0.25, 0.35);
    }
    const p = pad([N.D2, N.A2, N.F3], dur, { gain: 0.08, attack: 2, release: 3, cutoff: 800 });
    mixIntoBuf(b, p, 0, 1);
    // metais
    for (let i = 0; i < 6; i++) {
      mixIntoBuf(b, bell(N.D5 * (i % 2 ? 1.5 : 1), 1.6, 0.02), 1 + i * 2, 0.6, i % 2 ? -0.5 : 0.5);
    }
    return fade(reverb(b, { mix: 0.3, size: 0.8 }), { in: 0.8, out: 2.2 });
  },

  /** Tema final: emocao e solidao. */
  finalTheme: () => {
    const dur = 12;
    const b = buffer(dur);
    const chords = [
      { t: 0, f: [N.A2, N.C3, N.E3, N.A3] },
      { t: 3, f: [N.F2, N.A2, N.C3, N.F3] },
      { t: 6, f: [N.C3, N.E3, N.G3, N.C4] },
      { t: 9, f: [N.G2, N.Bb2 ?? 116.54, N.D3, N.G3] },
    ];
    for (const c of chords) {
      mixIntoBuf(b, pad(c.f, 3.6, { gain: 0.1, attack: 0.9, release: 1.4, cutoff: 1500 }), c.t, 0.9);
    }
    const mel = [
      [0.6, N.E5, 2.2], [3.4, N.D5, 1.8], [5.2, N.C5, 2.4], [7.8, N.A4, 1.6],
      [9.6, N.C5, 1.8], [11.0, N.D5, 2.2],
    ];
    for (const [t, f, d] of mel) mixIntoBuf(b, bell(f, d, 0.05), t, 0.7);
    return reverb(fade(b, { in: 1.0, out: 2.2 }), { mix: 0.42, decay: 0.62, size: 0.9 });
  },

  /** Fechamento para o corte seco. */
  outro: () => {
    const dur = 3.0;
    const b = pad([N.D1, N.D2, N.A2], dur, { gain: 0.12, attack: 0.2, release: 2.0, cutoff: 500 });
    mixIntoBuf(b, thump(40, 0.8, 0.4), 0, 1);
    return reverb(fade(b, { out: 2.2 }), { mix: 0.35 });
  },
};

export const SCORE_NAMES = Object.keys(score);
export function renderScore(name) {
  const fn = score[name];
  if (!fn) return null;
  return fn();
}
export { score as SCORE };
