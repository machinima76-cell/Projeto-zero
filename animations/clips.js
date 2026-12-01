/**
 * PROJETO ZERO — animations/clips.js
 * Clipes de acao "one-shot" (soco, chute, esquiva, salto, reacao, alcance, mira...).
 *
 * Cada clipe e uma lista de poses-chave com easing. A pose final e a interpolacao
 * entre chaves, sempre preservando comprimentos de osso (a pose so muda angulos).
 */

import { neutralPose, blendPose, addPose } from '../core/rig.js';
import { clamp01, ease, lerp } from '../core/math.js';
import { idle, walk, run, sneak, hover } from './locomotion.js';

/** Cria pose a partir da neutra + sobrescritas (deep merge de 2 niveis). */
export function P(over = {}) {
  const p = neutralPose();
  for (const [k, v] of Object.entries(over)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      p[k] = { ...p[k], ...v };
    } else {
      p[k] = v;
    }
  }
  return p;
}

/** Compila chaves [{ t, pose, ease }] em funcao de tempo. */
function compile(keys, duration) {
  const ks = [...keys].sort((a, b) => a.t - b.t);
  const fn = (t) => {
    const time = Math.max(0, Math.min(t, duration));
    if (time <= ks[0].t) return ks[0].pose;
    if (time >= ks[ks.length - 1].t) return ks[ks.length - 1].pose;
    for (let i = 0; i < ks.length - 1; i++) {
      const a = ks[i];
      const b = ks[i + 1];
      if (time >= a.t && time <= b.t) {
        const span = b.t - a.t || 1;
        const p = clamp01((time - a.t) / span);
        return blendPose(a.pose, b.pose, ease(b.ease || 'inOutQuad', p));
      }
    }
    return ks[ks.length - 1].pose;
  };
  fn.duration = duration;
  fn.keys = ks;
  return fn;
}

const IDLE0 = idle(0);
const GUARD = P({
  spine: 8,
  chest: 4,
  neck: -6,
  head: -4,
  headTurn: 0.5,
  armR: { shoulder: 48, elbow: 96, wrist: -18 },
  armL: { shoulder: 34, elbow: 104, wrist: 16 },
  legR: { hip: 14, knee: 26, foot: -6 },
  legL: { hip: -16, knee: 20, foot: 4 },
  rootY: -14,
});

// ------------------------------------------------------------------- clipes

const punch = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.09,
      pose: P({
        spine: -4,
        chest: -8,
        armR: { shoulder: -40, elbow: 96, wrist: 0 },
        armL: { shoulder: 26, elbow: 84 },
        legR: { hip: -12, knee: 12 },
        legL: { hip: 14, knee: 16 },
        rootY: -2,
      }),
      ease: 'outQuad',
    },
    {
      t: 0.19,
      pose: P({
        spine: 15,
        chest: 12,
        neck: 4,
        head: 2,
        armR: { shoulder: 92, elbow: 4, wrist: 0 },
        armL: { shoulder: -34, elbow: 52 },
        legR: { hip: 26, knee: 16, foot: -8 },
        legL: { hip: -20, knee: 8 },
        rootY: -6,
      }),
      ease: 'outQuint',
    },
    {
      t: 0.3,
      pose: P({
        spine: 8,
        chest: 4,
        armR: { shoulder: 60, elbow: 42, wrist: 0 },
        armL: { shoulder: -18, elbow: 44 },
        legR: { hip: 18, knee: 14 },
        legL: { hip: -14, knee: 10 },
        rootY: -6,
      }),
      ease: 'outQuad',
    },
    { t: 0.52, pose: IDLE0, ease: 'inOutQuad' },
  ],
  0.52
);

const punchHeavy = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.14,
      pose: P({
        spine: -12,
        chest: -16,
        head: -6,
        armR: { shoulder: -62, elbow: 110 },
        armL: { shoulder: 40, elbow: 96 },
        legR: { hip: -20, knee: 10 },
        legL: { hip: 22, knee: 22 },
        rootY: -6,
      }),
      ease: 'outQuad',
    },
    {
      t: 0.26,
      pose: P({
        spine: 26,
        chest: 18,
        neck: 6,
        head: 6,
        armR: { shoulder: 104, elbow: 2, wrist: -4 },
        armL: { shoulder: -48, elbow: 40 },
        legR: { hip: 36, knee: 20, foot: -10 },
        legL: { hip: -28, knee: 6 },
        rootY: -10,
      }),
      ease: 'outQuint',
    },
    {
      t: 0.46,
      pose: P({
        spine: 12,
        chest: 6,
        armR: { shoulder: 64, elbow: 50 },
        armL: { shoulder: -22, elbow: 40 },
        legR: { hip: 22, knee: 18 },
        legL: { hip: -18, knee: 8 },
        rootY: -8,
      }),
      ease: 'outQuad',
    },
    { t: 0.78, pose: IDLE0, ease: 'inOutQuad' },
  ],
  0.78
);

const kick = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.13,
      pose: P({
        spine: -8,
        chest: -10,
        armL: { shoulder: -44, elbow: 40 },
        armR: { shoulder: -20, elbow: 60 },
        legR: { hip: 62, knee: 88, foot: 12 },
        legL: { hip: -8, knee: 10 },
        rootY: 4,
      }),
      ease: 'outQuad',
    },
    {
      t: 0.24,
      pose: P({
        spine: -22,
        chest: -14,
        neck: 8,
        head: 10,
        armL: { shoulder: -70, elbow: 22 },
        armR: { shoulder: 24, elbow: 74 },
        legR: { hip: 104, knee: 6, foot: 22 },
        legL: { hip: -14, knee: 6 },
        rootY: 10,
        rootRot: -6,
      }),
      ease: 'outQuint',
    },
    {
      t: 0.4,
      pose: P({
        spine: -6,
        chest: -2,
        armL: { shoulder: -40, elbow: 40 },
        armR: { shoulder: 8, elbow: 60 },
        legR: { hip: 56, knee: 46, foot: 8 },
        legL: { hip: -10, knee: 12 },
        rootY: -2,
      }),
      ease: 'outQuad',
    },
    { t: 0.66, pose: IDLE0, ease: 'inOutQuad' },
  ],
  0.66
);

const dodge = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.1,
      pose: P({
        spine: 26,
        chest: 10,
        neck: -12,
        head: -10,
        armR: { shoulder: 30, elbow: 88 },
        armL: { shoulder: 22, elbow: 92 },
        legR: { hip: 44, knee: 62, foot: -6 },
        legL: { hip: -24, knee: 42, foot: 12 },
        rootY: -64,
        rootRot: -8,
      }),
      ease: 'outQuad',
    },
    {
      t: 0.26,
      pose: P({
        spine: -14,
        chest: -12,
        neck: 6,
        head: 8,
        armR: { shoulder: -34, elbow: 40 },
        armL: { shoulder: 60, elbow: 72 },
        legR: { hip: 34, knee: 44 },
        legL: { hip: -34, knee: 26, foot: 10 },
        rootY: -22,
        rootRot: -18,
      }),
      ease: 'outQuint',
    },
    {
      t: 0.46,
      pose: P({
        spine: 8,
        chest: 2,
        armR: { shoulder: 10, elbow: 40 },
        armL: { shoulder: 14, elbow: 46 },
        legR: { hip: 18, knee: 26 },
        legL: { hip: -18, knee: 18 },
        rootY: -26,
        rootRot: -6,
      }),
      ease: 'outQuad',
    },
    { t: 0.7, pose: IDLE0, ease: 'inOutQuad' },
  ],
  0.7
);

const jumpTakeoff = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.1,
      pose: P({
        spine: 22, chest: 6, neck: -6, head: -4,
        armR: { shoulder: -34, elbow: 30 }, armL: { shoulder: -30, elbow: 34 },
        legR: { hip: 30, knee: 66, foot: -12 }, legL: { hip: 20, knee: 70, foot: -12 },
        rootY: -74,
      }),
      ease: 'outQuad',
    },
    {
      t: 0.24,
      pose: P({
        spine: 6, chest: 2, neck: 2, head: 4,
        armR: { shoulder: 120, elbow: 8 }, armL: { shoulder: 108, elbow: 12 },
        legR: { hip: 6, knee: 8, foot: 24 }, legL: { hip: -10, knee: 12, foot: 26 },
        rootY: 78,
      }),
      ease: 'outQuint',
    },
    {
      t: 0.4,
      pose: P({
        spine: 4, armR: { shoulder: 92, elbow: 26 }, armL: { shoulder: 82, elbow: 30 },
        legR: { hip: 18, knee: 44, foot: 12 }, legL: { hip: -6, knee: 30, foot: 14 },
        rootY: 30,
      }),
    },
  ],
  0.4
);

const jumpAir = compile(
  [
    { t: 0.0, pose: P({
      spine: 6, chest: 2, neck: 0, head: 2,
      armR: { shoulder: 70, elbow: 34 }, armL: { shoulder: 52, elbow: 40 },
      legR: { hip: 26, knee: 52, foot: 16 }, legL: { hip: -14, knee: 30, foot: 18 },
    }) },
    { t: 0.5, pose: P({
      spine: 10, chest: 4, neck: -2, head: 0,
      armR: { shoulder: 40, elbow: 56 }, armL: { shoulder: 64, elbow: 40 },
      legR: { hip: 6, knee: 74, foot: 8 }, legL: { hip: -24, knee: 46, foot: 14 },
    }) },
    { t: 1.0, pose: P({
      spine: 6, chest: 2, neck: 0, head: 2,
      armR: { shoulder: 70, elbow: 34 }, armL: { shoulder: 52, elbow: 40 },
      legR: { hip: 26, knee: 52, foot: 16 }, legL: { hip: -14, knee: 30, foot: 18 },
    }) },
  ],
  1.0
);

const land = compile(
  [
    { t: 0.0, pose: P({
      spine: 8, armR: { shoulder: 30, elbow: 30 }, armL: { shoulder: 26, elbow: 34 },
      legR: { hip: 20, knee: 30, foot: 18 }, legL: { hip: -12, knee: 24, foot: 16 },
      rootY: 20,
    }) },
    {
      t: 0.09,
      pose: P({
        spine: 30, chest: 10, neck: -14, head: -10,
        armR: { shoulder: 44, elbow: 70 }, armL: { shoulder: -44, elbow: 50 },
        legR: { hip: 46, knee: 92, foot: -18 }, legL: { hip: 10, knee: 84, foot: -10 },
        rootY: -96, squash: 0.97,
      }),
      ease: 'outQuad',
    },
    {
      t: 0.24,
      pose: P({
        spine: 18, chest: 6, neck: -8, head: -6,
        armR: { shoulder: 20, elbow: 50 }, armL: { shoulder: -20, elbow: 44 },
        legR: { hip: 26, knee: 52, foot: -6 }, legL: { hip: -2, knee: 44, foot: -4 },
        rootY: -46,
      }),
      ease: 'outQuad',
    },
    { t: 0.5, pose: IDLE0, ease: 'outBack' },
  ],
  0.5
);

const reactHit = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.08,
      pose: P({
        spine: -22, chest: -14, neck: 12, head: 16,
        armR: { shoulder: -50, elbow: 24 }, armL: { shoulder: -40, elbow: 20 },
        legR: { hip: -18, knee: 26 }, legL: { hip: 22, knee: 34 },
        rootY: -18, rootRot: -8,
      }),
      ease: 'outQuint',
    },
    {
      t: 0.24,
      pose: P({
        spine: -8, chest: -4, neck: 4, head: 6,
        armR: { shoulder: -18, elbow: 30 }, armL: { shoulder: -12, elbow: 26 },
        legR: { hip: -8, knee: 18 }, legL: { hip: 12, knee: 22 },
        rootY: -10, rootRot: -3,
      }),
      ease: 'outQuad',
    },
    { t: 0.48, pose: IDLE0, ease: 'inOutQuad' },
  ],
  0.48
);

const knockdown = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.1,
      pose: P({
        spine: -30, chest: -18, neck: 16, head: 20,
        armR: { shoulder: -70, elbow: 20 }, armL: { shoulder: -60, elbow: 16 },
        legR: { hip: 28, knee: 20 }, legL: { hip: -24, knee: 12 },
        rootY: -30, rootRot: -16,
      }),
      ease: 'outQuint',
    },
    {
      t: 0.42,
      pose: P({
        spine: -18, chest: -10, neck: 10, head: 12,
        armR: { shoulder: -96, elbow: 10 }, armL: { shoulder: -84, elbow: 8 },
        legR: { hip: 46, knee: 30 }, legL: { hip: 26, knee: 18 },
        rootY: -250, rootRot: -72,
      }),
      ease: 'inQuad',
    },
    {
      t: 0.62,
      pose: P({
        spine: -6, chest: -4, neck: 4, head: 6,
        armR: { shoulder: -70, elbow: 30 }, armL: { shoulder: -60, elbow: 24 },
        legR: { hip: 40, knee: 60 }, legL: { hip: 20, knee: 44 },
        rootY: -258, rootRot: -84,
      }),
      ease: 'outBounce',
    },
    {
      t: 1.1,
      pose: P({
        spine: -2, chest: -2, neck: 2, head: 4,
        armR: { shoulder: -50, elbow: 40 }, armL: { shoulder: -44, elbow: 34 },
        legR: { hip: 34, knee: 66 }, legL: { hip: 14, knee: 48 },
        rootY: -262, rootRot: -88,
      }),
    },
  ],
  1.4
);

const reach = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.35,
      pose: P({
        spine: 6, chest: 2, neck: -2, head: -6,
        armR: { shoulder: 78, elbow: 18, wrist: -6 }, armL: { shoulder: 6, elbow: 14 },
        legR: { hip: 8, knee: 8 }, legL: { hip: -8, knee: 6 },
        rootY: -4,
      }),
      ease: 'inOutCubic',
    },
    {
      t: 0.62,
      pose: P({
        spine: 10, chest: 2, neck: -4, head: -10,
        armR: { shoulder: 88, elbow: 6, wrist: -10 }, armL: { shoulder: 10, elbow: 16 },
        legR: { hip: 10, knee: 10 }, legL: { hip: -10, knee: 8 },
        rootY: -6,
      }),
      ease: 'outQuad',
    },
    { t: 1.0, pose: IDLE0, ease: 'inOutQuad' },
  ],
  1.0
);

const vision = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.22,
      pose: P({
        spine: 16, chest: 6, neck: -18, head: -22,
        armR: { shoulder: -34, elbow: 62 }, armL: { shoulder: 30, elbow: 58 },
        legR: { hip: 18, knee: 34 }, legL: { hip: -16, knee: 26 },
        rootY: -22,
      }),
      ease: 'outQuad',
    },
    {
      t: 0.55,
      pose: P({
        spine: -4, chest: -6, neck: -22, head: -30,
        armR: { shoulder: -20, elbow: 40, wrist: -20 },
        armL: { shoulder: -44, elbow: 34, wrist: 20 },
        legR: { hip: 6, knee: 14 }, legL: { hip: -12, knee: 10 },
        rootY: -4, headTurn: 0.9,
      }),
      ease: 'inOutCubic',
    },
    {
      t: 0.82,
      pose: P({
        spine: 2, chest: 0, neck: -6, head: -14,
        armR: { shoulder: -12, elbow: 26 }, armL: { shoulder: 12, elbow: 30 },
        headTurn: 0.7,
      }),
      ease: 'outQuad',
    },
    { t: 1.05, pose: IDLE0, ease: 'inOutQuad' },
  ],
  1.05
);

const aim = compile(
  [
    { t: 0.0, pose: GUARD },
    {
      t: 0.22,
      pose: P({
        spine: 2, chest: -2, neck: 0, head: -2, headTurn: 0.6,
        armR: { shoulder: 96, elbow: 0, wrist: 0 },
        armL: { shoulder: 88, elbow: 40, wrist: 10 },
        legR: { hip: 12, knee: 22, foot: -4 },
        legL: { hip: -14, knee: 18, foot: 4 },
        rootY: -12,
      }),
      ease: 'outQuad',
    },
    {
      t: 0.32,
      pose: P({
        spine: -4, chest: -4, neck: 2, head: 2, headTurn: 0.6,
        armR: { shoulder: 88, elbow: 6, wrist: 0 },
        armL: { shoulder: 80, elbow: 44, wrist: 10 },
        legR: { hip: 8, knee: 26, foot: -4 },
        legL: { hip: -18, knee: 20, foot: 4 },
        rootY: -10,
      }),
      ease: 'outQuint',
    },
    { t: 0.5, pose: GUARD, ease: 'outQuad' },
  ],
  0.5
);

const point = compile(
  [
    { t: 0.0, pose: IDLE0 },
    {
      t: 0.24,
      pose: P({
        spine: 4, neck: -4, head: -6, headTurn: 0.8,
        armR: { shoulder: 88, elbow: 4, wrist: -4 }, armL: { shoulder: 6, elbow: 12 },
        legR: { hip: 8, knee: 8 }, legL: { hip: -8, knee: 6 },
      }),
      ease: 'outCubic',
    },
    { t: 0.9, pose: P({
      spine: 4, neck: -4, head: -6, headTurn: 0.8,
      armR: { shoulder: 86, elbow: 6, wrist: -4 }, armL: { shoulder: 6, elbow: 12 },
    }) },
  ],
  1.2
);

const crouch = compile(
  [
    { t: 0, pose: IDLE0 },
    {
      t: 0.28,
      pose: P({
        spine: 26, chest: 8, neck: -16, head: -14,
        armR: { shoulder: 28, elbow: 62 }, armL: { shoulder: -22, elbow: 50 },
        legR: { hip: 62, knee: 104, foot: -28 }, legL: { hip: 38, knee: 96, foot: -24 },
        rootY: -128,
      }),
      ease: 'outCubic',
    },
  ],
  0.32
);

const turnCheck = compile(
  [
    { t: 0, pose: IDLE0 },
    {
      t: 0.2,
      pose: P({
        spine: 6, chest: -14, neck: 8, head: 12, headTurn: 0.2,
        armR: { shoulder: -12, elbow: 34 }, armL: { shoulder: 18, elbow: 40 },
        rootX: -8,
      }),
      ease: 'outQuad',
    },
    { t: 0.75, pose: P({ spine: 4, chest: 8, headTurn: 0.75, head: -2 }), ease: 'inOutQuad' },
    { t: 1.0, pose: IDLE0, ease: 'inOutQuad' },
  ],
  1.0
);

/** Salto completo com fisica de cena: usa takeoff/air/land conforme a fase. */
function jumpCycle(t, opts = {}) {
  const takeoff = jumpTakeoff(0.4);
  if (t < 0.4) return jumpTakeoff(t);
  return jumpAir((t - 0.4) % 1.0);
}

export const CLIPS = {
  idle: { loop: true, dur: 6, fn: (t) => idle(t) },
  walk: { loop: true, dur: 1, fn: (t, o) => walk(t, o) },
  run: { loop: true, dur: 0.7, fn: (t, o) => run(t, o) },
  sneak: { loop: true, dur: 1.4, fn: (t, o) => sneak(t, o) },
  hover: { loop: true, dur: 3, fn: (t) => hover(t) },
  punch: { loop: false, dur: 0.52, fn: punch },
  punchHeavy: { loop: false, dur: 0.78, fn: punchHeavy },
  kick: { loop: false, dur: 0.66, fn: kick },
  dodge: { loop: false, dur: 0.7, fn: dodge },
  jumpTakeoff: { loop: false, dur: 0.4, fn: jumpTakeoff },
  jumpAir: { loop: true, dur: 1.0, fn: jumpAir },
  jump: { loop: false, dur: 1.4, fn: jumpCycle },
  land: { loop: false, dur: 0.5, fn: land },
  reactHit: { loop: false, dur: 0.48, fn: reactHit },
  knockdown: { loop: false, dur: 1.4, fn: knockdown },
  reach: { loop: false, dur: 1.0, fn: reach },
  vision: { loop: false, dur: 1.05, fn: vision },
  aim: { loop: false, dur: 0.5, fn: aim },
  point: { loop: false, dur: 1.2, fn: point },
  crouch: { loop: false, dur: 0.32, fn: crouch },
  turnCheck: { loop: false, dur: 1.0, fn: turnCheck },
  guard: { loop: true, dur: 2, fn: (t) => addPose(GUARD, idle(t), 0.25) },
};

export const CLIP_NAMES = Object.keys(CLIPS);

/** Avalia um clipe pelo nome. Clipes com loop usam fase normalizada quando dur=1. */
export function evaluateClip(name, t, opts = {}) {
  const clip = CLIPS[name] || CLIPS.idle;
  if (clip.loop && clip.dur <= 1.5 && (name === 'walk' || name === 'run' || name === 'sneak')) {
    return clip.fn(t, opts);
  }
  return clip.fn(t, opts);
}
