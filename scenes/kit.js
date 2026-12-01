/**
 * PROJETO ZERO — scenes/kit.js
 * Utilitarios para montar cenas: camera por chaves com follow, tremor, helpers.
 */

import { VIDEO } from '../core/config.js';
import { clamp, ease, lerp, smoothstep } from '../core/math.js';
import { shakeOffsets } from '../core/camera.js';

export const W = VIDEO.width;
export const H = VIDEO.height;

/**
 * Escolhe o "shot" ativo e interpola.
 * shots: [{ t0, t1, from:{x,y,zoom,roll}, to:{...}, ease }]
 * `resolve(state)` permite valores dinamicos (ex.: seguir ator).
 */
export function cameraAt(shots, t, state = {}) {
  let shot = shots[0];
  for (const s of shots) if (t >= s.t0) shot = s;
  const p = clamp((t - shot.t0) / Math.max(1e-4, shot.t1 - shot.t0), 0, 1);
  const e = ease(shot.ease || 'inOutQuad', p);
  const from = typeof shot.from === 'function' ? shot.from(state) : shot.from;
  const to = typeof shot.to === 'function' ? shot.to(state) : shot.to;
  return {
    x: lerp(from.x, to.x, e),
    y: lerp(from.y, to.y, e),
    zoom: lerp(from.zoom ?? 1, to.zoom ?? 1, e),
    roll: lerp(from.roll ?? 0, to.roll ?? 0, e),
    shot: shot.id,
  };
}

/** Aplica tremor de impactos (deterministico). */
export function withShake(cam, events, t) {
  const s = shakeOffsets(events, t);
  return { ...cam, shakeX: s.x, shakeY: s.y, shakeRot: s.rot };
}

/** Posicao X de um ator amostrado. */
export const actorX = (states, id) => {
  const a = states.find((s) => s.id === id);
  return a ? a.x : 0;
};

/** Posicao do peito de um ator (para enquadramentos de close). */
export function actorChest(states, id) {
  const a = states.find((s) => s.id === id);
  return a ? a.J.chest : { x: 0, y: 0 };
}

/** Posicao da cabeca de um ator. */
export function actorHead(states, id) {
  const a = states.find((s) => s.id === id);
  return a ? a.J.head : { x: 0, y: 0 };
}

/** Curva de fade util para pos-processamento. */
export function ramp(t, a, b) {
  return clamp((t - a) / Math.max(1e-4, b - a), 0, 1);
}

/** Pulso periodico suave 0..1. */
export function pulse(t, hz = 1) {
  return Math.sin(t * hz * Math.PI * 2) * 0.5 + 0.5;
}

/** Sequencia de flashes de simbolo (usado no final do EP01). */
export function blinks(t, from, freq = 3, duty = 0.45) {
  if (t < from) return 0;
  const phase = ((t - from) * freq) % 1;
  return phase < duty ? 1 : 0.15;
}
