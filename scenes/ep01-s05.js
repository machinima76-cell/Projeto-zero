/**
 * PROJETO ZERO — scenes/ep01-s05.js
 * CENA 05 (00:48 — 01:02) — Base da ORDEM. Vektor recebe o alerta.
 * Dialogo: "Encontramos o portador."
 */

import { createActor } from '../animations/actor.js';
import { getEnvironmentInstance } from '../environments/index.js';
import { cameraAt, withShake, pulse, ramp } from './kit.js';
import { clamp01, ease } from '../core/math.js';

const GROUND = 1450;
const VEKTOR_X = -140;

export function createSceneS05() {
  const env = getEnvironmentInstance('orderbase');
  const vektor = createActor({
    id: 'vektor',
    char: 'vektor',
    beats: [
      // de costas / perfil, operando o console
      { t0: 0, t1: 3.0, clip: 'idle', from: { x: VEKTOR_X, y: GROUND }, to: { x: VEKTOR_X, y: GROUND }, facing: -1, blend: 0, pose: { headTurn: 0.25, armR: { shoulder: 62, elbow: 84 } } },
      // se vira para a tela grande
      { t0: 3.0, t1: 4.2, clip: 'turnCheck', from: { x: VEKTOR_X, y: GROUND }, to: { x: VEKTOR_X + 12, y: GROUND }, facing: 1, blend: 0.3 },
      // fala
      { t0: 4.2, t1: 6.4, clip: 'guard', from: { x: VEKTOR_X + 12, y: GROUND }, to: { x: VEKTOR_X + 16, y: GROUND }, facing: 1, blend: 0.45 },
      // aponta para o mapa
      { t0: 6.4, t1: 8.6, clip: 'point', from: { x: VEKTOR_X + 16, y: GROUND }, to: { x: VEKTOR_X + 22, y: GROUND }, facing: 1, blend: 0.3 },
      { t0: 8.6, t1: 14.0, clip: 'guard', from: { x: VEKTOR_X + 22, y: GROUND }, to: { x: VEKTOR_X + 26, y: GROUND }, facing: 1, blend: 0.5, energy: 1.15 },
    ],
  });

  const shots = [
    { id: 'A', t0: 0, t1: 3.2, from: { x: -260, y: 1080, zoom: 1.12 }, to: { x: -150, y: 1060, zoom: 1.34 }, ease: 'inOutQuad' },
    { id: 'B', t0: 3.2, t1: 5.6, from: { x: 20, y: 920, zoom: 1.12 }, to: { x: 120, y: 880, zoom: 1.3 }, ease: 'inOutQuad' },
    { id: 'C', t0: 5.6, t1: 8.6, from: { x: -122, y: 1058, zoom: 2.1 }, to: { x: -114, y: 1052, zoom: 2.55 }, ease: 'inOutQuad' },
    { id: 'D', t0: 8.6, t1: 11.6, from: { x: -140, y: 1060, zoom: 1.45 }, to: { x: -40, y: 1020, zoom: 1.18 }, ease: 'inOutQuad' },
    { id: 'E', t0: 11.6, t1: 14.0, from: { x: -40, y: 1020, zoom: 1.18 }, to: { x: 20, y: 980, zoom: 1.1 }, ease: 'inOutQuad' },
  ];

  const shakeEvents = [{ t: 0.2, amount: 5, decay: 6, freq: 20 }, { t: 5.7, amount: 9, decay: 5, freq: 18 }];

  return {
    id: 's05',
    name: 'Base da ORDEM',
    start: 48,
    end: 62,
    env,
    envId: 'orderbase',
    actors: [vektor],
    sample(localT) {
      const states = [vektor.sample(localT, {})];
      let cam = cameraAt(shots, localT, states);
      cam = withShake(cam, shakeEvents, localT);

      const holoOn = localT > 4.6;
      const propsBack = [
        { type: 'backlight', x: -110, y: 1180, r: 480, alpha: 0.16, color: '#6b1220', t0: 0, dur: 1e6 },
        { type: 'orderConsole', x: -470, y: GROUND, w: 300, h: 180, seed: 17, t0: 0, dur: 1e6 },
      ];
      if (holoOn) {
        propsBack.push({ type: 'hologramFigure', x: 370, y: GROUND, scale: 0.6, color: '#ff2b3d', t0: 4.6, dur: 1e6 });
      }

      const fx = [
        { type: 'redAlert', t0: 0.4, dur: 2.2, alpha: 0.35 },
        { type: 'redAlert', t0: 5.6, dur: 3.4, alpha: 0.5 },
        { type: 'hologramText', t0: 4.8, dur: 9.0, x: 96, y: 470, w: 400, h: 250, color: '#ff2b3d', size: 24, lines: ['RASTREAMENTO // SETOR 07', 'ASSINATURA: DESCONHECIDA', 'ENERGIA: 8.42e3', 'STATUS: PORTADOR ATIVO', 'RISCO: CRITICO'] },
        { type: 'energyBurst', t0: 6.5, dur: 0.9, x: 40, y: 1160, r: 120, rings: 1, sparks: 8, color: '#ff2b3d', power: 0.35 },
      ];

      return {
        env, cam, actors: states, effects: fx, propsBack, propsFront: [],
        overlay: {
          hud: {
            active: true,
            alert: pulse(localT, 0.35) * 0.6 + 0.4,
            target: 'ALVO: PORTADOR',
            coords: 'SETOR 07 // 44.21 / -12.90',
          },
        },
        post: {
          letterbox: 0.052,
          vignette: 0.9,
          grainAlpha: 0.055,
          tint: 'rgba(40,6,10,0.16)',
          desaturate: 0.12,
        },
      };
    },
  };
}
