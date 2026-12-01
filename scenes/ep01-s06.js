/**
 * PROJETO ZERO — scenes/ep01-s06.js
 * CENA 06 (01:02 — 01:15) — Madson observa a cidade, o simbolo pisca,
 * a voz desconhecida e o corte para CONTINUA.
 */

import { createActor } from '../animations/actor.js';
import { getEnvironmentInstance } from '../environments/index.js';
import { cameraAt, withShake, ramp, blinks } from './kit.js';
import { clamp01, ease } from '../core/math.js';

const GROUND = 1450;
const MADSON_X = 190;

export function createSceneS06() {
  const env = getEnvironmentInstance('city');
  const madson = createActor({
    id: 'madson',
    char: 'madson',
    beats: [
      { t0: 0, t1: 4.0, clip: 'idle', from: { x: MADSON_X, y: GROUND }, to: { x: MADSON_X + 6, y: GROUND }, facing: 1, blend: 0, pose: { headTurn: 0.4, head: -10 }, lookUp: 1 },
      { t0: 4.0, t1: 8.0, clip: 'idle', from: { x: MADSON_X + 6, y: GROUND }, to: { x: MADSON_X + 10, y: GROUND }, facing: 1, blend: 0.5, pose: { headTurn: 0.75, head: 8 } },
      { t0: 8.0, t1: 10.4, clip: 'vision', from: { x: MADSON_X + 10, y: GROUND }, to: { x: MADSON_X + 12, y: GROUND }, facing: 1, blend: 0.6 },
      { t0: 10.4, t1: 13.0, clip: 'idle', from: { x: MADSON_X + 12, y: GROUND }, to: { x: MADSON_X + 16, y: GROUND }, facing: 1, blend: 0.6, pose: { headTurn: 0.85, head: 0 }, energy: 0.6 },
    ],
  });

  const shots = [
    { id: 'A', t0: 0, t1: 2.6, from: { x: 205, y: 1240, zoom: 2.05 }, to: { x: 200, y: 1150, zoom: 1.72 }, ease: 'inOutQuad' },
    { id: 'B', t0: 2.6, t1: 5.8, from: { x: 150, y: 1080, zoom: 1.22 }, to: { x: 120, y: 1000, zoom: 1.14 }, ease: 'inOutQuad' },
    { id: 'C', t0: 5.8, t1: 8.6, from: { x: 200, y: 1120, zoom: 2.4 }, to: { x: 200, y: 1128, zoom: 2.9 }, ease: 'inOutQuad' },
    { id: 'D', t0: 8.6, t1: 11.6, from: { x: 180, y: 1080, zoom: 1.6 }, to: { x: 160, y: 1010, zoom: 1.06 }, ease: 'inOutQuad' },
    { id: 'E', t0: 11.6, t1: 13.0, from: { x: 160, y: 1000, zoom: 1.04 }, to: { x: 160, y: 980, zoom: 1.0 }, ease: 'inOutQuad' },
  ];

  const shakeEvents = [{ t: 8.2, amount: 7, decay: 4, freq: 22 }];

  return {
    id: 's06',
    name: 'A cidade e o sinal',
    start: 62,
    end: 75,
    env,
    envId: 'city',
    actors: [madson],
    sample(localT) {
      const states = [madson.sample(localT, {})];
      let cam = cameraAt(shots, localT, states);
      cam = withShake(cam, shakeEvents, localT);

      // o simbolo do peito comeca a piscar
      const symbolBlink = blinks(localT, 7.4, 2.6, 0.5);
      const energy = 0.9 + symbolBlink * 1.5;

      // pulso de energia no peito
      const chest = states[0].J.chest;
      const fx = [
        { type: 'energyBurst', t0: 7.4, dur: 1.2, x: chest.x, y: chest.y, r: 150, rings: 2, sparks: 10, color: '#22e0ff', power: 0.35 + symbolBlink * 0.3 },
        { type: 'temporalDistortion', t0: 8.2, dur: 2.2, x: chest.x, y: chest.y, r: 700, strength: 0.5 },
        { type: 'visionFrame', t0: 8.4, dur: 2.6, alpha: 0.65 },
        { type: 'glitchSlices', t0: 10.4, dur: 0.4, seed: 31 },
      ];

      const fadeToBlack = Math.max(0, Math.min(1, ramp(localT, 10.95, 11.85)));
      const propsBack = [{ type: 'backlight', x: 190, y: 1230, r: 460, alpha: 0.2, color: '#227a99', t0: 0, dur: 1e6 }];
      return {
        env, cam, actors: states.map((s) => ({ ...s, opts: { ...s.opts, energy } })), effects: fx, propsBack, propsFront: [],
        post: {
          letterbox: 0.052,
          vignette: 0.84,
          grainAlpha: 0.05,
          tint: 'rgba(10,30,44,0.12)',
          desaturate: symbolBlink * 0.15,
          fadeToBlack,
        },
      };
    },
  };
}
