/**
 * PROJETO ZERO — scenes/ep01-s03.js
 * CENA 03 (00:22 — 00:35) — O toque, a onda de energia, o congelamento
 * e a primeira aparição do observador.
 */

import { createActor } from '../animations/actor.js';
import { getEnvironmentInstance } from '../environments/index.js';
import { cameraAt, withShake, ramp, pulse } from './kit.js';
import { clamp01, ease } from '../core/math.js';

const GROUND = 1450;
const ARTIFACT = { x: 545, y: 1010 };
const TOUCH = 1.15; // instante do toque (s local)

export function createSceneS03() {
  const env = getEnvironmentInstance('underground', { artifactX: ARTIFACT.x });
  const madson = createActor({
    id: 'madson',
    char: 'madson',
    beats: [
      // mao no dispositivo (pose congelada do toque)
      { t0: 0, t1: TOUCH, clip: 'reach', clipT: 0.66, from: { x: 304, y: GROUND }, to: { x: 308, y: GROUND }, facing: 1, blend: 0 },
      // recuo do impacto da onda
      { t0: TOUCH, t1: TOUCH + 0.55, clip: 'reactHit', from: { x: 308, y: GROUND }, to: { x: 258, y: GROUND }, facing: 1, blend: 0.1, arcHeight: 0 },
      // congelado no ar por um instante
      { t0: TOUCH + 0.55, t1: TOUCH + 1.25, clip: 'reactHit', clipT: 0.14, from: { x: 258, y: GROUND }, to: { x: 254, y: GROUND }, facing: 1, blend: 0.1 },
      // recupera e olha as maos
      { t0: TOUCH + 1.25, t1: TOUCH + 2.35, clip: 'idle', from: { x: 254, y: GROUND }, to: { x: 250, y: GROUND }, facing: 1, blend: 0.4, pose: { headTurn: 0.85, head: -6, armR: { shoulder: 46, elbow: 96 }, armL: { shoulder: 38, elbow: 92 } } },
      // visao comeca: corpo tensiona
      { t0: 9.2, t1: 13.0, clip: 'vision', from: { x: 250, y: GROUND }, to: { x: 250, y: GROUND }, facing: 1, blend: 0.6 },
    ],
  });

  // observador: somente olhos vermelhos no escuro
  const shots = [
    { id: 'A', t0: 0, t1: TOUCH + 0.1, from: { x: 420, y: 1044, zoom: 1.95 }, to: { x: 428, y: 1036, zoom: 2.15 }, ease: 'inOutQuad' },
    { id: 'B', t0: TOUCH + 0.1, t1: 3.4, from: { x: 424, y: 1040, zoom: 1.7 }, to: { x: 400, y: 1080, zoom: 1.42 }, ease: 'outQuad' },
    { id: 'C', t0: 3.4, t1: 6.2, from: { x: 380, y: 1080, zoom: 1.3 }, to: { x: 520, y: 1060, zoom: 1.16 }, ease: 'inOutQuad' },
    { id: 'D', t0: 6.2, t1: 8.4, from: { x: 878, y: 1082, zoom: 1.42 }, to: { x: 852, y: 1088, zoom: 1.66 }, ease: 'outQuad' },
    { id: 'E', t0: 8.4, t1: 13.0, from: { x: 640, y: 1100, zoom: 1.7 }, to: { x: 340, y: 1140, zoom: 2.3 }, ease: 'inOutQuad' },
  ];

  const shakeEvents = [{ t: TOUCH, amount: 34, decay: 3.4, freq: 26 }];

  return {
    id: 's03',
    name: 'Ativacao do artefato',
    start: 22,
    end: 35,
    env,
    envId: 'underground',
    actors: [madson],
    sample(localT) {
      const states = [madson.sample(localT, {})];
      let cam = cameraAt(shots, localT, states);
      cam = withShake(cam, shakeEvents, localT);

      const t = localT;
      const freeze = ramp(t, 1.9, 3.2);
      const watcher = t > 6.15 && t < 9.15;
      const vision = ramp(t, 9.2, 10.4);

      const propsBack = [
        { type: 'floorSigil', x: ARTIFACT.x, y: GROUND, size: 300, power: 1 + (t > TOUCH ? 1 : 0), t0: 0, dur: 1e6 },
        { type: 'artifact', x: ARTIFACT.x, y: ARTIFACT.y, size: 120, power: 0.9 + (t > TOUCH ? 1.4 : 0), spin: 0.45 + (t > TOUCH ? 1.4 : 0), t0: 0, dur: 1e6 },
      ];

      const fx = [
        // onda de choque + explosao de energia no toque
        { type: 'energyBurst', t0: TOUCH, dur: 2.6, x: ARTIFACT.x, y: ARTIFACT.y, r: 420, rings: 4, sparks: 34, color: '#22e0ff', power: 1.25 },
        { type: 'shockwave', t0: TOUCH + 0.05, dur: 2.2, x: ARTIFACT.x, y: GROUND, rx: 900, ry: 170, color: '#a8f4ff' },
        { type: 'shockwave', t0: TOUCH + 0.5, dur: 2.6, x: ARTIFACT.x, y: GROUND - 300, rx: 1200, ry: 420, color: '#22e0ff' },
        { type: 'sparks', t0: TOUCH, dur: 2.4, x: ARTIFACT.x, y: ARTIFACT.y, count: 40, color: '#a8f4ff' },
        { type: 'dustPuff', t0: TOUCH + 0.1, dur: 2.6, x: ARTIFACT.x, y: GROUND, count: 26, spread: 420, color: '#2a3138' },
        // raios de energia atravessando a instalacao
        { type: 'energyColumn', t0: TOUCH, dur: 2.8, x: ARTIFACT.x, y0: GROUND, y1: -200, w: 190, color: '#22e0ff' },
        // flash de tela
        { type: 'flashScreen', t0: TOUCH, dur: 0.38, alpha: 0.34, color: '#dffaff' },
        { type: 'temporalRipple', t0: TOUCH, dur: 3.0, x: ARTIFACT.x, y: ARTIFACT.y, r: 1600, rings: 3, color: '#22e0ff' },
        // observador (olhos vermelhos)
        { type: 'sparks', t0: 6.2, dur: 2.2, x: 780, y: 1090, count: 10, color: '#ff2b3d' },
        // visao
        { type: 'temporalDistortion', t0: 9.2, dur: 4.0, x: 300, y: 1120, r: 900, strength: 0.85 },
        { type: 'visionFrame', t0: 9.6, dur: 3.6, alpha: 1 },
        { type: 'glitchSlices', t0: 9.7, dur: 0.32, seed: 12 },
        { type: 'flashScreen', t0: 12.4, dur: 0.6, alpha: 0.5, color: '#22e0ff' },
      ];

      // olhos do observador (desenhados como efeito de mundo)
      const propsFront = [];
      if (watcher) {
        propsFront.push({ type: 'watcherEyes', x: 830, y: 1090, t, t0: 6.15, dur: 3.0, alpha: 1, size: 2.1 });
      }

      return {
        env, cam, actors: states, effects: fx, propsBack, propsFront,
        post: {
          letterbox: 0.052,
          vignette: 0.88,
          grainAlpha: 0.06,
          desaturate: freeze * 0.55 + vision * 0.15,
          tint: t > TOUCH ? `rgba(8,50,70,${0.12 + freeze * 0.1})` : 'rgba(8,30,44,0.12)',
          scanlines: vision > 0.2 ? 0.05 : 0,
          flash: Math.max(0, 1 - Math.abs(t - TOUCH) * 7) * 0.26,
          flashColor: '#bfefff',
        },
      };
    },
  };
}
