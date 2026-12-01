/**
 * PROJETO ZERO — audio/sfx.js
 * Biblioteca de efeitos sonoros sintetizados. 100% originais (gerados por codigo).
 * Cada som e uma funcao que devolve um AudioBuffer estereo pronto para mixar.
 */

import {
  buffer, tone, noise, filter, filterSweep, reverb, delay, saturate, crush,
  percEnv, adsr, tremolo, normalize, fade, SR,
} from './dsp.js';

// Aplica reverb a um buffer (ou cria um buffer de silencio com a duracao dada).
const R = (src, opts = {}) =>
  reverb(typeof src === 'number' ? buffer(src) : src, { mix: 0.28, decay: 0.55, size: 0.6, ...opts });
const pad = (b, g) => b;

/** Adiciona um som ao buffer em `at`. */
function add(dst, src, at, gain = 1, pan = 0) {
  const start = Math.round(at * dst.sr);
  const L = dst.data[0];
  const Rc = dst.data[1];
  const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4);
  const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4);
  for (let i = 0; i < src.length; i++) {
    const j = start + i;
    if (j < 0 || j >= dst.length) continue;
    L[j] += src.data[0][i] * gl;
    Rc[j] += src.data[1][i] * gr;
  }
  return dst;
}

const library = {
  // ---------------------------------------------------------------- ambientes
  cityWind: () => {
    const b = buffer(8);
    add(b, fade(filter(noise({ dur: 8, seed: 3, color: 'pink' }), { type: 'lowpass', freq: 620, q: 0.6 }), { in: 1.5, out: 1.5 }), 0, 0.5);
    // assobio de vento entre predios
    const w = filter(tone({ freq: 420, freqEnd: 300, dur: 8, type: 'sine' }), { type: 'bandpass', freq: 380, q: 6 });
    return tremolo(add(b, w, 0, 0.07), { rate: 0.13, depth: 0.8 });
  },
  undergroundHum: () => {
    const b = buffer(8);
    add(b, tone({ freq: 55, dur: 8, type: 'sine' }), 0, 0.35);
    add(b, tone({ freq: 82.5, dur: 8, type: 'sine' }), 0, 0.12);
    add(b, tone({ freq: 110, dur: 8, type: 'tri' }), 0, 0.05, -0.4);
    add(b, filter(noise({ dur: 8, seed: 9, color: 'pink' }), { type: 'lowpass', freq: 340 }), 0, 0.09);
    return fade(tremolo(b, { rate: 0.08, depth: 0.25 }), { in: 1, out: 2 });
  },
  orderHum: () => {
    const b = buffer(6);
    add(b, tone({ freq: 100, dur: 6, type: 'saw' }), 0, 0.09);
    add(b, tone({ freq: 200, dur: 6, type: 'sine' }), 0, 0.05);
    add(b, filter(noise({ dur: 6, seed: 15 }), { type: 'bandpass', freq: 2400, q: 8 }), 0, 0.03);
    add(b, tone({ freq: 1200, dur: 6, type: 'sine' }), 0, 0.012);
    return fade(b, { in: 0.6, out: 1.2 });
  },
  artifactRoom: () => {
    const b = buffer(6);
    add(b, tone({ freq: 73, dur: 6, type: 'sine' }), 0, 0.2);
    add(b, filter(noise({ dur: 6, seed: 21, color: 'pink' }), { type: 'lowpass', freq: 260 }), 0, 0.12);
    const shimmer = tone({ freq: 880, dur: 6, type: 'sine' });
    return fade(add(b, tremolo(shimmer, { rate: 3.2, depth: 0.85 }), 0, 0.02), { in: 1, out: 1.5 });
  },

  // ---------------------------------------------------------------- cena 1
  distantSiren: () => {
    const b = buffer(6);
    const s = tone({ freq: 620, freqEnd: 900, dur: 1.4, type: 'triangle' });
    for (let i = 0; i < 4; i++) {
      add(b, filter(s, { type: 'lowpass', freq: 900 }), i * 1.4, 0.16, -0.5 + i * 0.1);
    }
    return fade(R(normalize(b, 0.5)), { in: 0.6, out: 1.6 });
  },
  clothStop: () => {
    const b = buffer(0.5);
    add(b, filter(noise({ dur: 0.5, seed: 33, color: 'pink' }), { type: 'bandpass', freq: 1600, q: 1.4 }), 0, 0.18);
    return percEnv(b, 0.008, 0.35, 2);
  },
  metalCreak: () => {
    const b = buffer(1.1);
    add(b, tone({ freq: 240, freqEnd: 150, dur: 1.0, type: 'saw' }), 0, 0.05);
    add(b, filter(noise({ dur: 1.0, seed: 44 }), { type: 'bandpass', freq: 2400, q: 12 }), 0, 0.12);
    add(b, tone({ freq: 1720, freqEnd: 1540, dur: 0.9, type: 'sine' }), 0, 0.03);
    return fade(percEnv(b, 0.05, 0.9, 2), { out: 0.2 });
  },
  footstepsStone: () => {
    const b = buffer(4);
    for (let i = 0; i < 7; i++) {
      const step = buffer(0.16);
      add(step, filter(noise({ dur: 0.16, seed: 50 + i }), { type: 'bandpass', freq: 900 + (i % 2) * 200, q: 1.1 }), 0, 0.5);
      add(step, tone({ freq: 120, freqEnd: 70, dur: 0.12, type: 'sine' }), 0, 0.25);
      percEnv(step, 0.002, 0.13, 3);
      add(b, step, 0.05 + i * 0.52, 0.5, i % 2 ? 0.2 : -0.2);
    }
    return b;
  },
  heartbeat: () => {
    const b = buffer(2.2);
    for (let i = 0; i < 2; i++) {
      const t = i * 0.34;
      const th = buffer(0.4);
      add(th, tone({ freq: 62, freqEnd: 38, dur: 0.3, type: 'sine' }), 0, 0.9);
      add(th, filter(noise({ dur: 0.3, seed: 60 + i }), { type: 'lowpass', freq: 160 }), 0, 0.15);
      percEnv(th, 0.01, 0.3, 2.5);
      add(b, th, t, i ? 0.55 : 0.85);
    }
    return b;
  },
  discovery: () => null, // tratado em score.js

  // ---------------------------------------------------------------- energia
  artifactHum: () => {
    const b = buffer(3.4);
    add(b, tone({ freq: 220, dur: 3.4, type: 'sine' }), 0, 0.16);
    add(b, tone({ freq: 331, dur: 3.4, type: 'sine' }), 0, 0.1);
    add(b, tone({ freq: 442, dur: 3.4, type: 'sine' }), 0, 0.05);
    const shimmer = tone({ freq: 1760, dur: 3.4, type: 'sine' });
    add(b, tremolo(shimmer, { rate: 6.5, depth: 0.9 }), 0, 0.02);
    return fade(b, { in: 0.8, out: 1.2 });
  },
  energyBurst: () => {
    const b = buffer(2.6);
    // impacto metalico + sub
    const hit = buffer(1.6);
    add(hit, tone({ freq: 180, freqEnd: 42, dur: 1.2, type: 'sine' }), 0, 0.9);
    add(hit, filter(noise({ dur: 1.2, seed: 71 }), { type: 'bandpass', freq: 1800, q: 0.8 }), 0, 0.4);
    add(hit, tone({ freq: 2480, freqEnd: 900, dur: 0.5, type: 'sine' }), 0, 0.12);
    percEnv(hit, 0.004, 1.1, 2.2);
    add(b, hit, 0, 1.0);
    // cauda brilhante
    const tail = buffer(2.4);
    for (let i = 0; i < 9; i++) {
      add(tail, tone({ freq: 660 + i * 240, freqEnd: 300 + i * 120, dur: 1.6, type: 'sine' }), i * 0.02, 0.05);
    }
    add(b, R(fade(tail, { in: 0.02, out: 1.6 }), { mix: 0.45 }), 0.05, 0.5);
    add(b, filterSweep(noise({ dur: 1.8, seed: 72, color: 'pink' }), { f0: 400, f1: 9000, q: 0.9 }), 0, 0.25);
    return b;
  },
  shockwave: () => {
    const b = buffer(2.2);
    add(b, filterSweep(noise({ dur: 2.0, seed: 81, color: 'pink' }), { f0: 90, f1: 2600, q: 0.8 }), 0, 0.5);
    add(b, tone({ freq: 90, freqEnd: 34, dur: 1.8, type: 'sine' }), 0, 0.5);
    return fade(percEnv(b, 0.02, 1.8, 2), { out: 0.3 });
  },
  impactLow: () => {
    const b = buffer(1.4);
    add(b, tone({ freq: 110, freqEnd: 32, dur: 1.0, type: 'sine' }), 0, 0.95);
    add(b, filter(noise({ dur: 0.9, seed: 91 }), { type: 'lowpass', freq: 420 }), 0, 0.35);
    return percEnv(b, 0.002, 1.0, 2.6);
  },
  riser: () => {
    const b = buffer(3.0);
    add(b, filterSweep(noise({ dur: 3.0, seed: 101, color: 'pink' }), { f0: 200, f1: 8000, q: 1.4 }), 0, 0.35);
    const t = tone({ freq: 110, freqEnd: 660, dur: 3.0, type: 'saw' });
    add(b, filter(t, { type: 'lowpass', freq: 2400 }), 0, 0.1);
    const env = buffer(3.0);
    for (let i = 0; i < 3.0 * SR; i++) env.data[0][i] = Math.pow(i / (3.0 * SR), 2.2);
    env.data[1].set(env.data[0]);
    const out = buffer(3.0);
    add(out, env, 0, 1);
    for (let i = 0; i < out.length; i++) {
      out.data[0][i] = b.data[0][i] * env.data[0][i];
      out.data[1][i] = b.data[1][i] * env.data[0][i];
    }
    return out;
  },
  frozenDrone: () => {
    const b = buffer(6);
    for (const [f, g] of [[55, 0.3], [82.5, 0.18], [110, 0.12], [164.8, 0.07], [233, 0.04]]) {
      add(b, tone({ freq: f, dur: 6, type: 'sine' }), 0, g);
    }
    add(b, filter(noise({ dur: 6, seed: 111, color: 'pink' }), { type: 'lowpass', freq: 500 }), 0, 0.07);
    return fade(tremolo(b, { rate: 0.12, depth: 0.35 }), { in: 1.8, out: 2.2 });
  },
  watcher: () => {
    const b = buffer(2.6);
    add(b, tone({ freq: 61.7, dur: 2.4, type: 'sine' }), 0, 0.35);
    add(b, tone({ freq: 65.4, dur: 2.4, type: 'sine' }), 0, 0.3);
    add(b, filter(noise({ dur: 2.4, seed: 121 }), { type: 'bandpass', freq: 3000, q: 2 }), 0, 0.05);
    const whisper = filter(noise({ dur: 2.4, seed: 122, color: 'pink' }), { type: 'bandpass', freq: 1100, q: 3 });
    add(b, tremolo(whisper, { rate: 7, depth: 0.9 }), 0, 0.09);
    return fade(R(b, { mix: 0.45, size: 0.9 }), { in: 0.5, out: 1.0 });
  },
  glitch: () => {
    const b = buffer(0.5);
    add(b, crush(noise({ dur: 0.4, seed: 131 }), { bits: 3, hold: 14 }), 0, 0.3);
    add(b, tone({ freq: 1200, freqEnd: 300, dur: 0.3, type: 'square' }), 0.05, 0.08);
    for (let i = 0; i < 5; i++) add(b, noise({ dur: 0.04, seed: 140 + i }), i * 0.08, 0.2);
    return percEnv(b, 0.002, 0.4, 2);
  },

  // ---------------------------------------------------------------- visao
  visionWhoosh: () => {
    const b = buffer(1.6);
    add(b, filterSweep(noise({ dur: 1.4, seed: 151, color: 'pink' }), { f0: 8000, f1: 300, q: 1.2 }), 0, 0.35);
    add(b, tone({ freq: 900, freqEnd: 180, dur: 1.3, type: 'sine' }), 0, 0.12);
    add(b, reverb(buffer(0.01), { mix: 0 }), 0, 0);
    return fade(percEnv(b, 0.05, 1.3, 1.8), { out: 0.2 });
  },
  timeSnap: () => {
    const b = buffer(1.0);
    add(b, tone({ freq: 1600, freqEnd: 200, dur: 0.25, type: 'square' }), 0, 0.12);
    add(b, filter(noise({ dur: 0.3, seed: 161 }), { type: 'highpass', freq: 2000 }), 0, 0.3);
    add(b, tone({ freq: 70, freqEnd: 40, dur: 0.5, type: 'sine' }), 0, 0.5);
    return R(percEnv(b, 0.001, 0.6, 2), { mix: 0.35 });
  },
  whooshFast: () => {
    const b = buffer(0.7);
    add(b, filterSweep(noise({ dur: 0.6, seed: 171, color: 'pink' }), { f0: 600, f1: 7000, q: 1.6 }), 0, 0.4);
    return percEnv(b, 0.03, 0.55, 2);
  },
  gunshot: () => {
    const b = buffer(1.6);
    const crack = buffer(0.35);
    add(crack, noise({ dur: 0.3, seed: 181 }), 0, 0.9);
    add(crack, tone({ freq: 220, freqEnd: 60, dur: 0.3, type: 'sine' }), 0, 0.7);
    percEnv(crack, 0.001, 0.22, 2.2);
    add(b, saturate(crack, 2.2), 0, 1.0);
    add(b, R(filter(noise({ dur: 1.4, seed: 182 }), { type: 'lowpass', freq: 1200 }), { mix: 0.5, size: 1.2 }), 0.01, 0.35);
    return b;
  },
  gunshotDistant: () => {
    const b = buffer(2.0);
    add(b, saturate(percEnv(filter(noise({ dur: 0.4, seed: 191 }), { type: 'lowpass', freq: 900 }), 0.001, 0.3, 2), 1.4), 0, 0.5);
    add(b, tone({ freq: 130, freqEnd: 50, dur: 0.6, type: 'sine' }), 0, 0.3);
    return R(b, { mix: 0.55, size: 1.3 });
  },
  bodyHit: () => {
    const b = buffer(0.7);
    add(b, tone({ freq: 90, freqEnd: 40, dur: 0.4, type: 'sine' }), 0, 0.7);
    add(b, filter(noise({ dur: 0.3, seed: 201 }), { type: 'bandpass', freq: 700, q: 1.2 }), 0, 0.3);
    return percEnv(b, 0.002, 0.4, 2.4);
  },
  wallHit: () => {
    const b = buffer(1.4);
    add(b, tone({ freq: 140, freqEnd: 45, dur: 0.5, type: 'sine' }), 0, 0.6);
    add(b, filter(noise({ dur: 0.5, seed: 211 }), { type: 'bandpass', freq: 1500, q: 0.9 }), 0, 0.4);
    for (let i = 0; i < 7; i++) {
      const d = buffer(0.2);
      add(d, filter(noise({ dur: 0.2, seed: 220 + i }), { type: 'bandpass', freq: 2200 + i * 300, q: 3 }), 0, 0.3);
      percEnv(d, 0.001, 0.15, 3);
      add(b, d, 0.08 + i * 0.06, 0.18, i % 2 ? 0.4 : -0.4);
    }
    return R(percEnv(b, 0.002, 0.9, 2), { mix: 0.4 });
  },

  // ---------------------------------------------------------------- ORDEM
  consoleBeep: () => {
    const b = buffer(0.4);
    for (let i = 0; i < 3; i++) add(b, tone({ freq: 1400 + i * 220, dur: 0.07, type: 'square' }), i * 0.09, 0.06);
    return percEnv(b, 0.002, 0.35, 2);
  },
  hologramOn: () => {
    const b = buffer(1.2);
    add(b, filterSweep(noise({ dur: 0.7, seed: 231 }), { f0: 300, f1: 6000, q: 2 }), 0, 0.18);
    for (let i = 0; i < 5; i++) add(b, tone({ freq: 660 * Math.pow(1.5, i), dur: 0.1, type: 'sine' }), i * 0.06, 0.05);
    return R(fade(percEnv(b, 0.01, 1.0, 2), { out: 0.2 }), { mix: 0.35 });
  },
  alarm: () => {
    const b = buffer(2.4);
    for (let i = 0; i < 4; i++) {
      add(b, tone({ freq: i % 2 ? 720 : 540, dur: 0.3, type: 'square' }), i * 0.32, 0.07);
    }
    return filter(percEnv(b, 0.01, 2.0, 1.4), { type: 'lowpass', freq: 3000 });
  },
  techScan: () => {
    const b = buffer(0.8);
    add(b, filterSweep(tone({ freq: 300, freqEnd: 2200, dur: 0.7, type: 'sine' }), { f0: 300, f1: 3000, q: 2 }), 0, 0.1);
    add(b, filter(noise({ dur: 0.7, seed: 241 }), { type: 'highpass', freq: 3000 }), 0, 0.06);
    return fade(percEnv(b, 0.05, 0.65, 2), { out: 0.2 });
  },
  artifactPulse: () => {
    const b = buffer(1.6);
    add(b, tone({ freq: 440, freqEnd: 880, dur: 0.5, type: 'sine' }), 0, 0.12);
    add(b, tone({ freq: 880, freqEnd: 1320, dur: 0.4, type: 'sine' }), 0.1, 0.06);
    add(b, tone({ freq: 60, freqEnd: 40, dur: 0.8, type: 'sine' }), 0, 0.3);
    return R(fade(b, { out: 0.6 }), { mix: 0.4 });
  },
  continueHit: () => {
    const b = buffer(2.4);
    add(b, tone({ freq: 60, freqEnd: 28, dur: 1.6, type: 'sine' }), 0, 0.8);
    add(b, filter(noise({ dur: 1.2, seed: 251 }), { type: 'lowpass', freq: 800 }), 0, 0.2);
    add(b, tone({ freq: 220, dur: 1.4, type: 'sine' }), 0.05, 0.1);
    return R(percEnv(b, 0.005, 1.8, 2), { mix: 0.5, size: 1.1 });
  },
};

export const SFX_NAMES = Object.keys(library);

/** Renderiza um efeito por nome. */
export function renderSfx(name, opts = {}) {
  const fn = library[name];
  if (!fn) return null;
  const out = fn(opts);
  if (!out) return null;
  return opts.gain != null ? scale(out, opts.gain) : out;
}

export function scale(buf, g) {
  for (const ch of buf.data) for (let i = 0; i < ch.length; i++) ch[i] *= g;
  return buf;
}

export { library as SFX, add as mixSound };
