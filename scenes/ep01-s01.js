/**
 * PROJETO ZERO — scenes/ep01-s01.js
 * CENA 01 (00:00 — 00:10) — Cidade abandonada. Madson caminha sozinho.
 */

import { createActor } from '../animations/actor.js';
import { getEnvironmentInstance } from '../environments/index.js';
import { cameraAt, withShake, actorX, ramp } from './kit.js';

const GROUND = 1450;

export function createSceneS01() {
  const env = getEnvironmentInstance('city');
  const madson = createActor({
    id: 'madson',
    char: 'madson',
    beats: [
      // caminhada longa entrando pela esquerda
      { t0: 0, t1: 5.0, clip: 'walk', from: { x: -660, y: GROUND }, to: { x: 700, y: GROUND }, facing: 1, ease: 'linear' },
      // para de andar, olha a cidade
      { t0: 5.0, t1: 7.4, clip: 'idle', from: { x: 700, y: GROUND }, to: { x: 700, y: GROUND }, facing: 1, blend: 0.5, pose: { headTurn: 0.3, head: -3 } },
      // percebe algo no chao
      { t0: 7.4, t1: 8.5, clip: 'turnCheck', from: { x: 700, y: GROUND }, to: { x: 706, y: GROUND }, facing: 1, blend: 0.3 },
      // se agacha para olhar o alcapao
      { t0: 8.5, t1: 9.3, clip: 'crouch', from: { x: 706, y: GROUND }, to: { x: 708, y: GROUND }, facing: 1, blend: 0.25 },
      { t0: 9.3, t1: 10.0, clip: 'crouch', clipT: 0.32, from: { x: 708, y: GROUND }, to: { x: 708, y: GROUND }, facing: 1, blend: 0.1 },
    ],
  });

  const shots = [
    { id: 'A', t0: 0, t1: 3.0, from: { x: -430, y: 1030, zoom: 1.02 }, to: { x: -120, y: 1010, zoom: 1.14 }, ease: 'inOutQuad' },
    {
      id: 'B', t0: 3.0, t1: 5.4, ease: 'linear',
      from: (s) => ({ x: actorX(s, 'madson') + 210, y: 1090, zoom: 1.3 }),
      to: (s) => ({ x: actorX(s, 'madson') + 190, y: 1090, zoom: 1.32 }),
    },
    {
      id: 'C', t0: 5.4, t1: 7.6, ease: 'inOutQuad',
      from: (s) => ({ x: actorX(s, 'madson') + 150, y: 1120, zoom: 1.42 }),
      to: (s) => ({ x: actorX(s, 'madson') + 60, y: 1140, zoom: 1.62 }),
    },
    { id: 'D', t0: 7.6, t1: 10.0, from: { x: 742, y: 1230, zoom: 1.6 }, to: { x: 736, y: 1290, zoom: 1.95 }, ease: 'inOutQuad' },
  ];

  const shakeEvents = [];

  return {
    id: 's01',
    name: 'Cidade abandonada',
    start: 0,
    end: 10,
    env,
    envId: 'city',
    actors: [madson],
    sample(localT) {
      const states = [madson.sample(localT, {})];
      let cam = cameraAt(shots, localT, states);
      cam = withShake(cam, shakeEvents, localT);
      const fx = [
        // pressagio: pulso ciano sob o alcapao
        { type: 'energyBurst', t0: 8.6, dur: 2.4, x: 806, y: GROUND - 6, r: 150, rings: 2, sparks: 8, color: '#22e0ff', power: 0.35 },
        { type: 'dustPuff', t0: 5.02, dur: 1.1, x: 700, y: GROUND, count: 10, spread: 70, color: '#2a3138' },
        { type: 'dustPuff', t0: 8.9, dur: 0.9, x: 708, y: GROUND, count: 8, spread: 50, color: '#2a3138' },
      ];
      const propsBack = [{ type: 'hatch', x: 812, y: GROUND, w: 300, t0: 0, dur: 1e6 }];
      return {
        env, cam, actors: states, effects: fx, propsBack, propsFront: [],
        post: {
          letterbox: 0.052,
          vignette: 0.82,
          grainAlpha: 0.05,
          tint: 'rgba(10,30,44,0.12)',
          fadeToBlack: Math.max(0, 1 - ramp(localT, 0, 0.9)) * 0.0,
        },
      };
    },
  };
}
