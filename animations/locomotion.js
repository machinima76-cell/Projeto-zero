/**
 * PROJETO ZERO — animations/locomotion.js
 * Ciclos de locomocao (parado, caminhada, corrida, furtivo, flutuar).
 *
 * Todos os clipes sao PROCEDURAIS e parametricos pela FASE (0..1 por ciclo),
 * nao pelo tempo. Isso garante que o pe nao patine: a cena calcula a fase a
 * partir da distancia percorrida dividida pelo comprimento de passada.
 *
 * Retornam uma POSE completa (graus), sempre relativa ao chao em y=0.
 */

import { cyclic, cyclicSmooth } from '../core/curve.js';
import { neutralPose } from '../core/rig.js';
import { lerp, clamp01, TAU } from '../core/math.js';

// ---------------------------------------------------------------- curvas base
// Fase 0 = toque de calcanhar da perna DIREITA (perna da frente).

const WALK = {
  hip: cyclic([
    [0.0, 26], [0.12, 19], [0.3, 3], [0.44, -16], [0.52, -23],
    [0.62, -15], [0.72, 1], [0.86, 18], [1.0, 26],
  ]),
  knee: cyclic([
    [0.0, 7], [0.1, 15], [0.3, 7], [0.45, 9], [0.55, 40],
    [0.68, 62], [0.8, 36], [0.92, 12], [1.0, 7],
  ]),
  foot: cyclic([
    [0.0, -14], [0.08, -2], [0.35, 4], [0.5, 28],
    [0.6, 14], [0.75, -8], [0.9, -16], [1.0, -14],
  ]),
  bob: cyclicSmooth([[0.0, -0.9], [0.25, 1], [0.5, -0.9], [0.75, 1], [1.0, -0.9]]),
  sway: cyclicSmooth([[0.0, 0], [0.25, 1], [0.5, 0], [0.75, -1], [1.0, 0]]),
};

const RUN = {
  hip: cyclic([
    [0.0, 34], [0.1, 24], [0.24, 2], [0.34, -24], [0.42, -38],
    [0.52, -30], [0.66, -2], [0.82, 26], [1.0, 34],
  ]),
  knee: cyclic([
    [0.0, 16], [0.08, 40], [0.22, 22], [0.36, 34], [0.45, 86],
    [0.55, 112], [0.68, 92], [0.82, 46], [0.93, 18], [1.0, 16],
  ]),
  foot: cyclic([
    [0.0, -10], [0.06, 2], [0.3, 14], [0.42, 34],
    [0.55, 6], [0.72, -18], [0.9, -12], [1.0, -10],
  ]),
  bob: cyclicSmooth([[0.0, -1], [0.18, 0.55], [0.34, 0.9], [0.5, -1], [0.68, 0.55], [0.84, 0.9], [1.0, -1]]),
  sway: cyclicSmooth([[0.0, 0], [0.25, 0.6], [0.5, 0], [0.75, -0.6], [1.0, 0]]),
};

const SNEAK = {
  hip: cyclic([[0.0, 16], [0.3, 2], [0.5, -14], [0.75, 2], [1.0, 16]]),
  knee: cyclic([[0.0, 26], [0.25, 40], [0.5, 22], [0.72, 58], [0.9, 34], [1.0, 26]]),
  foot: cyclic([[0.0, -6], [0.35, 4], [0.55, 16], [0.8, -10], [1.0, -6]]),
  bob: cyclicSmooth([[0.0, -0.35], [0.25, 0.15], [0.5, -0.35], [0.75, 0.35], [1.0, -0.35]]),
  sway: cyclicSmooth([[0.0, 0], [0.25, 1], [0.5, 0], [0.75, -1], [1.0, 0]]),
};

/** Pose base para todas as locomocoes. */
function basePose() {
  const p = neutralPose();
  p.armL.elbow = 12;
  p.armR.elbow = 12;
  return p;
}

/**
 * Caminhada.
 * opts: { stride: 0..1.4 amplitude, lean: graus extra, weight: 0..1, handStyle }
 */
export function walk(phase, opts = {}) {
  const p = basePose();
  const amp = opts.stride ?? 1;
  const lean = opts.lean ?? 0;
  const t = phase;

  p.legR.hip = WALK.hip(t) * amp;
  p.legR.knee = WALK.knee(t) * amp;
  p.legR.foot = WALK.foot(t) * amp;

  p.legL.hip = WALK.hip(t + 0.5) * amp;
  p.legL.knee = WALK.knee(t + 0.5) * amp;
  p.legL.foot = WALK.foot(t + 0.5) * amp;

  p.rootY = WALK.bob(t) * 11 * amp;
  p.spine = 4 + lean;
  p.chest = WALK.sway(t) * 2.2 * amp;
  p.neck = -WALK.sway(t) * 1.2;
  p.head = 1.5 + WALK.sway(t) * 1.4;
  p.headTurn = 0.15;

  // bracos opostos as pernas: derivados da propria curva do quadril
  const armAmp = 0.62 * amp;
  p.armR.shoulder = -WALK.hip(t) * armAmp - 2;
  p.armL.shoulder = -WALK.hip(t + 0.5) * armAmp - 2;
  p.armR.elbow = 14 + Math.max(0, WALK.hip(t)) * 0.45;
  p.armL.elbow = 14 + Math.max(0, WALK.hip(t + 0.5)) * 0.45;
  p.armR.wrist = -6;
  p.armL.wrist = -6;
  p.rootX = WALK.sway(t) * 5 * amp;
  return p;
}

/** Corrida. */
export function run(phase, opts = {}) {
  const p = basePose();
  const amp = opts.stride ?? 1;
  const lean = opts.lean ?? 0;
  const t = phase;

  p.legR.hip = RUN.hip(t) * amp;
  p.legR.knee = RUN.knee(t) * amp;
  p.legR.foot = RUN.foot(t) * amp;
  p.legL.hip = RUN.hip(t + 0.5) * amp;
  p.legL.knee = RUN.knee(t + 0.5) * amp;
  p.legL.foot = RUN.foot(t + 0.5) * amp;

  p.rootY = 8 + RUN.bob(t) * 26 * amp;
  p.spine = 17 + lean;
  p.chest = RUN.sway(t) * 3.6;
  p.neck = -6;
  p.head = -6 + RUN.sway(t) * 2;
  p.headTurn = 0.2;
  p.rootX = RUN.sway(t) * 4;

  const armAmp = 0.95;
  p.armR.shoulder = -RUN.hip(t) * armAmp - 6;
  p.armL.shoulder = -RUN.hip(t + 0.5) * armAmp - 6;
  p.armR.elbow = 72 + Math.max(0, RUN.hip(t)) * 0.8;
  p.armL.elbow = 72 + Math.max(0, RUN.hip(t + 0.5)) * 0.8;
  p.armR.wrist = -14;
  p.armL.wrist = -14;
  p.flags.airborne = Math.abs(RUN.bob(t)) > 0.8;
  return p;
}

/** Caminhada furtiva (usada na cidade abandonada). */
export function sneak(phase, opts = {}) {
  const p = basePose();
  const amp = opts.stride ?? 1;
  const t = phase;
  p.legR.hip = SNEAK.hip(t) * amp;
  p.legR.knee = SNEAK.knee(t) * amp;
  p.legR.foot = SNEAK.foot(t) * amp;
  p.legL.hip = SNEAK.hip(t + 0.5) * amp;
  p.legL.knee = SNEAK.knee(t + 0.5) * amp;
  p.legL.foot = SNEAK.foot(t + 0.5) * amp;
  p.rootY = -18 + SNEAK.bob(t) * 6 * amp;
  p.spine = 15;
  p.neck = -4;
  p.head = -8;
  p.headTurn = 0.3;
  p.rootX = SNEAK.sway(t) * 4;
  p.armR.shoulder = -SNEAK.hip(t) * 0.4 - 8;
  p.armL.shoulder = -SNEAK.hip(t + 0.5) * 0.4 - 8;
  p.armR.elbow = 34 + Math.max(0, SNEAK.hip(t)) * 0.3;
  p.armL.elbow = 30 + Math.max(0, SNEAK.hip(t + 0.5)) * 0.3;
  return p;
}

/**
 * Parado com respiracao, micro-transferencia de peso e olhar.
 * `t` em segundos (nao ciclico por fase).
 */
export function idle(t, opts = {}) {
  const p = basePose();
  const breathe = Math.sin(t * 1.15 * TAU * 0.5) * 0.5 + 0.5; // ~1 respiracao a cada 3.5s
  const shift = Math.sin(t * 0.42 * TAU) * 0.5 + 0.5;
  const micro = Math.sin(t * TAU * 0.19);

  p.spine = 4 + breathe * 1.4;
  p.chest = (shift - 0.5) * 2.2;
  p.rootY = -1.5 + breathe * 3.2;
  p.rootX = (shift - 0.5) * 4;
  p.neck = -breathe * 1.2;
  p.head = 2 + micro * 1.6;
  p.headTurn = 0.35 + Math.sin(t * 0.31) * 0.18;

  p.legR.hip = 2.5 - (shift - 0.5) * 2;
  p.legR.knee = 5 + (1 - breathe) * 2.5;
  p.legL.hip = -2.5 - (shift - 0.5) * 2;
  p.legL.knee = 4 + breathe * 2.5;

  p.armR.shoulder = -4 + micro * 2.2;
  p.armL.shoulder = 5 - micro * 2;
  p.armR.elbow = 11 + breathe * 3;
  p.armL.elbow = 9 + (1 - breathe) * 3;
  p.armR.wrist = -3;
  p.armL.wrist = 3;
  if (opts.lookUp) {
    p.head -= 7 * opts.lookUp;
    p.neck -= 4 * opts.lookUp;
  }
  return p;
}

/** Flutuacao (NEX e o artefato). */
export function hover(t, opts = {}) {
  const p = basePose();
  const s = Math.sin(t * 1.6);
  p.spine = 1.5;
  p.rootY = 12 + s * 7;
  p.neck = 1;
  p.head = -3 + s * 2.5;
  p.headTurn = 0.3;
  p.legR.hip = 6 + s * 3;
  p.legR.knee = 24 + s * 5;
  p.legR.foot = 16;
  p.legL.hip = -4 - s * 3;
  p.legL.knee = 18 - s * 5;
  p.legL.foot = 12;
  p.armR.shoulder = 16 + s * 4;
  p.armR.elbow = 26;
  p.armL.shoulder = -14 - s * 4;
  p.armL.elbow = 22;
  return p;
}

/** Mistura suave entre duas funcoes de pose (usada para transicoes de clipe). */
export function mixPoseFn(a, b, w) {
  return () => {
    const pa = a();
    const pb = b();
    const out = { ...pa };
    for (const k of ['spine', 'chest', 'neck', 'head', 'headTurn', 'rootY', 'rootX']) {
      out[k] = lerp(pa[k], pb[k], w);
    }
    for (const limb of ['armL', 'armR', 'legL', 'legR']) {
      out[limb] = {};
      for (const j of Object.keys(pa[limb])) out[limb][j] = lerp(pa[limb][j], pb[limb][j], w);
    }
    return out;
  };
}

export const LOCOMOTION = { walk, run, sneak, idle, hover };

/** Comprimento de passada (unidades de mundo por ciclo) por clipe. */
export const CYCLE_LENGTH = {
  walk: 300,
  run: 520,
  sneak: 240,
};
