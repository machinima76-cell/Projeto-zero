/**
 * PROJETO ZERO — scenes/ep01-s02.js
 * CENA 02 (00:10 — 00:22) — Passagem subterranea e o artefato flutuante.
 */

import { createActor } from '../animations/actor.js';
import { getEnvironmentInstance } from '../environments/index.js';
import { cameraAt, withShake, actorX, ramp } from './kit.js';

const GROUND = 1450;
const ARTIFACT = { x: 545, y: 1010 };

export function createSceneS02() {
  const env = getEnvironmentInstance('underground', { artifactX: ARTIFACT.x });
  const madson = createActor({
    id: 'madson',
    char: 'madson',
    beats: [
      // desce e entra pela esquerda, passo cauteloso
      { t0: 0, t1: 3.4, clip: 'walk', from: { x: -760, y: GROUND }, to: { x: -210, y: GROUND }, facing: 1, ease: 'linear', stride: 0.86 },
      // pausa, olha o lugar
      { t0: 3.4, t1: 4.4, clip: 'idle', from: { x: -210, y: GROUND }, to: { x: -200, y: GROUND }, facing: 1, blend: 0.35, pose: { headTurn: 0.5, head: -4 } },
      // aproxima do artefato
      { t0: 4.4, t1: 7.2, clip: 'walk', from: { x: -200, y: GROUND }, to: { x: 268, y: GROUND }, facing: 1, ease: 'inOutQuad', stride: 0.92 },
      // para diante do dispositivo
      { t0: 7.2, t1: 8.6, clip: 'idle', from: { x: 268, y: GROUND }, to: { x: 282, y: GROUND }, facing: 1, blend: 0.45, pose: { headTurn: 0.55, head: -8 } },
      // estende a mao
      { t0: 8.6, t1: 10.0, clip: 'reach', from: { x: 282, y: GROUND }, to: { x: 300, y: GROUND }, facing: 1, blend: 0.22 },
      // congela no toque (corte para a cena 03)
      { t0: 10.0, t1: 12.0, clip: 'reach', clipT: 0.66, from: { x: 302, y: GROUND }, to: { x: 304, y: GROUND }, facing: 1, blend: 0.12 },
    ],
  });

  const shots = [
    { id: 'A', t0: 0, t1: 3.6, from: { x: -470, y: 1150, zoom: 1.0 }, to: { x: -110, y: 1140, zoom: 1.06 }, ease: 'inOutQuad' },
    {
      id: 'B', t0: 3.6, t1: 7.2, ease: 'inOutQuad',
      from: (s) => ({ x: actorX(s, 'madson') + 120, y: 1150, zoom: 1.22 }),
      to: (s) => ({ x: actorX(s, 'madson') + 90, y: 1130, zoom: 1.38 }),
    },
    { id: 'C', t0: 7.2, t1: 10.0, from: { x: 380, y: 1130, zoom: 1.42 }, to: { x: 450, y: 1080, zoom: 1.78 }, ease: 'inOutQuad' },
    { id: 'D', t0: 10.0, t1: 12.0, from: { x: 460, y: 1060, zoom: 1.82 }, to: { x: 480, y: 1044, zoom: 2.02 }, ease: 'inOutQuad' },
  ];

  return {
    id: 's02',
    name: 'Complexo subterraneo',
    start: 10,
    end: 22,
    env,
    envId: 'underground',
    actors: [madson],
    sample(localT) {
      const states = [madson.sample(localT, {})];
      let cam = cameraAt(shots, localT, states);
      cam = withShake(cam, [], localT);
      const power = 0.55 + 0.45 * Math.min(1, localT / 9);
      const propsBack = [
        { type: 'floorSigil', x: ARTIFACT.x, y: GROUND, size: 300, power: 0.9, t0: 0, dur: 1e6 },
        { type: 'artifact', x: ARTIFACT.x, y: ARTIFACT.y, size: 120, power, spin: 0.45, t0: 0, dur: 1e6 },
        { type: 'backlight', x: -180, y: 1180, r: 420, alpha: 0.16, color: '#1d6f8c', t0: 0, dur: 1e6 },
      ];
      const fx = [
        { type: 'dustPuff', t0: 0.2, dur: 1.4, x: -700, y: GROUND, count: 12, spread: 90, color: '#2a3138' },
        { type: 'dustPuff', t0: 7.25, dur: 1.0, x: 300, y: GROUND, count: 9, spread: 60, color: '#2a3138' },
        { type: 'energyBurst', t0: 9.6, dur: 2.2, x: ARTIFACT.x, y: ARTIFACT.y, r: 140, rings: 1, sparks: 10, color: '#22e0ff', power: 0.5 },
      ];
      return {
        env, cam, actors: states, effects: fx, propsBack, propsFront: [],
        post: {
          letterbox: 0.052,
          vignette: 0.86,
          grainAlpha: 0.052,
          tint: 'rgba(8,34,48,0.14)',
        },
      };
    },
  };
}
