/**
 * PROJETO ZERO — core/timeline.js
 * Avaliacao de curvas por keyframe. Base do sistema de camera, de atuacao e de audio.
 */

import { clamp01, lerp, ease } from './math.js';

/** Interpola valores numericos, vetores {x,y} ou objetos rasos de numeros. */
export function interpValue(a, b, t) {
  if (typeof a === 'number') return lerp(a, b, t);
  if (!a || !b) return t < 0.5 ? a : b;
  if (Array.isArray(a)) return a.map((v, i) => interpValue(v, b[i], t));
  const out = {};
  for (const k of Object.keys(a)) {
    out[k] = typeof a[k] === 'number' && typeof b[k] === 'number' ? lerp(a[k], b[k], t) : t < 0.5 ? a[k] : b[k];
  }
  return out;
}

/**
 * Pista de keyframes.
 * keys: [{ t, v, ease? }]  — ease e o nome do easing aplicado ate este keyframe.
 * mode: 'smooth' | 'hold'  — 'hold' mantem o valor ate o proximo keyframe (cortes de camera).
 */
export class Track {
  constructor(keys, mode = 'smooth') {
    this.keys = [...keys].sort((a, b) => a.t - b.t);
    this.mode = mode;
  }

  at(time) {
    const k = this.keys;
    if (!k.length) return 0;
    if (time <= k[0].t) return k[0].v;
    if (time >= k[k.length - 1].t) return k[k.length - 1].v;
    for (let i = 0; i < k.length - 1; i++) {
      const a = k[i];
      const b = k[i + 1];
      if (time >= a.t && time <= b.t) {
        if (b.hold) return a.v;
        const span = b.t - a.t;
        const p = span <= 0 ? 1 : (time - a.t) / span;
        const eased = ease(b.ease || 'inOutQuad', clamp01(p));
        return interpValue(a.v, b.v, eased);
      }
    }
    return k[k.length - 1].v;
  }
}

/** Atalho: cria uma pista a partir de uma lista de [tempo, valor, ease]. */
export const track = (list, mode) => new Track(list.map(([t, v, e]) => ({ t, v, ease: e })), mode);

/** Eventos discretos (gatilhos de audio, efeitos) dentro de [from,to]. */
export function eventsBetween(events, from, to, inclusiveStart = false) {
  return events.filter((e) => (inclusiveStart ? e.t >= from : e.t > from) && e.t <= to);
}

/** Converte segundos em numero de quadro (inteiro). */
export const secToFrame = (s, fps) => Math.round(s * fps);
export const frameToSec = (f, fps) => f / fps;

/**
 * Envelope de ataque/decaimento usado por efeitos e audio.
 * Retorna 0..1 com ataque suave e decaimento exponencial.
 */
export function envelope(t, start, dur, attack = 0.08) {
  const x = t - start;
  if (x < 0 || x > dur) return 0;
  if (x < attack) return x / attack;
  return Math.pow(1 - (x - attack) / (dur - attack), 1.6);
}

/** Curva de "flash de impacto": pico instantaneo, queda rapida. */
export function impulse(t, start, dur) {
  const x = t - start;
  if (x < 0 || x > dur) return 0;
  return Math.pow(1 - x / dur, 3);
}
