/**
 * PROJETO ZERO — animations/actor.js
 * Sistema de atuacao: um ator e uma sequencia de "beats".
 *
 * BEAT = um trecho de tempo com: clipe, trajeto, direcao, opcoes de pose.
 * O sampler interpola posicao e fase de locomocao a partir da DISTANCIA
 * percorrida (nao do tempo), o que elimina o deslizamento dos pes.
 *
 * Suporta:
 *  - deslocamento linear/suavizado entre dois pontos
 *  - arco aereo (salto/queda) com para-bola
 *  - crossfade entre clipes (sem "pop" de pose)
 *  - trava de contato com o chao
 *  - camadas aditivas (respiracao, recuo, tremor)
 */

import { solvePlanted, measureStride, blendPose, addPose, neutralPose } from '../core/rig.js';
import { metricsFor } from '../core/rig.js';
import { ease, lerp, clamp01, smoothstep } from '../core/math.js';
import { CLIPS } from './clips.js';
import { walk, run, sneak, idle, hover } from './locomotion.js';

const LOCOMOTION = { walk, run, sneak };
const strideCache = new Map();

export function strideFor(charId, clip) {
  const key = `${charId}:${clip}`;
  if (!strideCache.has(key)) {
    const metric = metricsFor(charId);
    const fn = LOCOMOTION[clip];
    strideCache.set(key, fn ? measureStride((p) => fn(p), metric) : 300);
  }
  return strideCache.get(key);
}

function evalClip(clip, clipT, opts) {
  if (LOCOMOTION[clip]) return LOCOMOTION[clip](clipT, opts);
  if (clip === 'idle') return idle(clipT, opts);
  if (clip === 'hover') return hover(clipT, opts);
  const c = CLIPS[clip];
  return c ? c.fn(clipT, opts) : idle(clipT, opts);
}

export class Actor {
  constructor(def) {
    this.def = def;
    this.id = def.id || def.char;
    this.char = def.char;
    this.metric = metricsFor(this.char);
    this.beats = (def.beats || []).map((b, i) => ({
      blend: 0.22,
      plant: true,
      facing: 1,
      ...b,
      _i: i,
    }));
    this.extraLayers = def.layers || [];
    this._last = null;
  }

  /** Estado bruto de um beat (sem crossfade). */
  _sampleBeat(beat, t) {
    const t0 = beat.t0 ?? 0;
    const t1 = beat.t1 ?? t0 + 1;
    const span = Math.max(1e-4, t1 - t0);
    const p = clamp01((t - t0) / span);
    const e = ease(beat.ease || 'linear', p);
    const from = beat.from || { x: 0, y: beat.ground ?? 0 };
    const to = beat.to || from;
    let x = lerp(from.x, to.x, e);
    let ground = lerp(from.y ?? beat.ground ?? 0, to.y ?? beat.ground ?? 0, e);

    // arco aereo (salto / queda)
    let airY = 0;
    if (beat.arc) {
      const a = beat.arc;
      const start = (a.start ?? 0) / span;
      const end = (a.end ?? 1);
      const k = clamp01((p - start) / Math.max(1e-4, end - start));
      airY = -4 * (a.height ?? 260) * k * (1 - k);
      if (a.fall) airY = -(a.height ?? 260) * (1 - Math.pow(k, 2));
    }

    // direcao
    let facing = beat.facing;
    if (facing === 'auto') facing = (to.x ?? 0) >= (from.x ?? 0) ? 1 : -1;

    // clipe e fase
    const clip = beat.clip || 'idle';
    let clipT;
    if (LOCOMOTION[clip]) {
      const stride = strideFor(this.char, clip) * (beat.strideScale ?? 1);
      const dist = Math.abs(x - from.x);
      const phase0 = beat.phase0 ?? 0;
      clipT = phase0 + dist / stride;
      // respeita duracao minima de ciclo se o ator estiver parado
      if (span < 0.2 || Math.abs(to.x - from.x) < 2) clipT = phase0 + (t - t0) / 0.9;
    } else {
      clipT = beat.clipT !== undefined ? beat.clipT : t - t0;
      if (beat.pingPong) clipT = t - t0;
    }

    const pose = evalClip(clip, clipT, { stride: beat.stride ?? 1, lean: beat.lean ?? 0, lookUp: beat.lookUp });
    pose.facing = facing;
    if (beat.pose) Object.assign(pose, beat.pose);

    return {
      pose,
      x,
      ground: ground + airY,
      facing,
      clip,
      clipT,
      p,
      beat,
      plant: (beat.plant ?? true) && !beat.arc,
      airborne: !!beat.arc,
    };
  }

  _beatIndex(t) {
    const b = this.beats;
    if (!b.length) return 0;
    for (let i = 0; i < b.length; i++) if (t >= b[i].t0 && t < b[i].t1) return i;
    return t < b[0].t0 ? 0 : b.length - 1;
  }

  /** Amostra completa: pose + esqueleto resolvido. */
  sample(t, sceneState) {
    const idx = this._beatIndex(t);
    const beat = this.beats[idx];
    let cur = this._sampleBeat(beat, Math.min(Math.max(t, beat.t0), beat.t1));
    const blend = beat.blend ?? 0.22;

    // crossfade de entrada com o beat anterior
    if (idx > 0 && blend > 0 && t < beat.t0 + blend) {
      const prevBeat = this.beats[idx - 1];
      const prev = this._sampleBeat(prevBeat, Math.min(t, prevBeat.t1));
      const w = smoothstep((t - beat.t0) / blend);
      const pose = blendPose(prev.pose, cur.pose, w);
      cur = { ...cur, pose, x: lerp(prev.x, cur.x, lerp(0.5, 1, w)) };
    }
    // crossfade de saida para o proximo beat
    if (idx < this.beats.length - 1 && blend > 0 && t > beat.t1 - blend) {
      const nextBeat = this.beats[idx + 1];
      const w = smoothstep((beat.t1 - t) / blend) * 0.5;
      const next = nextBeat ? this._sampleBeat(nextBeat, Math.max(t, nextBeat.t0)) : null;
      if (next) cur = { ...cur, pose: blendPose(cur.pose, next.pose, 1 - w) };
    }

    // camadas aditivas (respiracao, recuo, tremor)
    let pose = cur.pose;
    for (const layer of this.extraLayers) {
      const w = layer.weight ? layer.weight(t, sceneState) : 1;
      if (w > 0 && layer.pose) pose = addPose(pose, layer.pose(t, sceneState), w);
    }

    const plant = cur.plant;
    const { J, adjusted } = solvePlanted(pose, this.metric, cur.ground, cur.x, { plant });
    return {
      actor: this,
      id: this.id,
      char: this.char,
      pose,
      J,
      x: cur.x + (pose.rootX || 0),
      ground: cur.ground,
      facing: cur.facing,
      clip: cur.clip,
      clipT: cur.clipT,
      adjusted,
      airborne: cur.airborne,
      opts: {
        time: t,
        energy: beat.energy ?? 1,
        alpha: beat.alpha ?? 1,
        ghost: beat.ghost || false,
        ghostColor: beat.ghostColor,
        silhouette: beat.silhouette || false,
      },
    };
  }
}

export const createActor = (def) => new Actor(def);
export const createActors = (defs) => defs.map((d) => new Actor(d));
