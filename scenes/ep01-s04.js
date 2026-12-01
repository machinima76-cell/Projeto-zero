/**
 * PROJETO ZERO — scenes/ep01-s04.js
 * CENA 04 (00:35 — 00:48) — A visao do futuro e a esquiva impossivel.
 *
 * Ele ve a si mesmo sendo atingido (pre-imagem fantasma), entao volta ao
 * presente e desvia ANTES do disparo — a demonstracao do poder.
 */

import { createActor } from '../animations/actor.js';
import { getEnvironmentInstance } from '../environments/index.js';
import { cameraAt, withShake, actorX, actorHead, ramp, pulse } from './kit.js';
import { clamp01, ease } from '../core/math.js';

const GROUND = 1450;
const ARTIFACT = { x: 470, y: 1010 };

// marcos narrativos (s local)
const VISION_END = 5.4;
const DODGE_AT = 5.6;
const SHOT_AT = 5.95;
const HIT_WALL = 6.6;

export function createSceneS04() {
  const env = getEnvironmentInstance('underground', { artifactX: ARTIFACT.x });
  const madson = createActor({
    id: 'madson',
    char: 'madson',
    beats: [
      // ainda dentro da visao
      { t0: 0, t1: VISION_END, clip: 'vision', clipT: 0.55, from: { x: 250, y: GROUND }, to: { x: 250, y: GROUND }, facing: 1, blend: 0 },
      // volta ao presente e desvia
      { t0: VISION_END, t1: DODGE_AT + 0.72, clip: 'dodge', from: { x: 250, y: GROUND }, to: { x: 236, y: GROUND }, facing: -1, blend: 0.12 },
      // aterrissa agachado (segura a pose baixa: leitura clara da esquiva)
      { t0: DODGE_AT + 0.72, t1: 7.35, clip: 'crouch', clipT: 1, from: { x: 236, y: GROUND }, to: { x: 238, y: GROUND }, facing: -1, blend: 0.3, pose: { headTurn: 0.35, head: -8 } },
      { t0: 7.35, t1: 8.1, clip: 'idle', from: { x: 238, y: GROUND }, to: { x: 240, y: GROUND }, facing: -1, blend: 0.4, pose: { headTurn: 0.2, head: -4 } },
      // levanta e olha a marca do disparo
      { t0: 8.1, t1: 10.2, clip: 'turnCheck', from: { x: 240, y: GROUND }, to: { x: 250, y: GROUND }, facing: -1, blend: 0.4 },
      { t0: 10.2, t1: 13.0, clip: 'idle', from: { x: 250, y: GROUND }, to: { x: 258, y: GROUND }, facing: -1, blend: 0.5, pose: { headTurn: 0.55, head: -2 } },
    ],
  });

  // pre-imagem do futuro: clone fantasma que leva o tiro
  const ghost = createActor({
    id: 'ghost',
    char: 'madson',
    beats: [
      { t0: 0, t1: VISION_END, clip: 'vision', clipT: 0.55, from: { x: 250, y: GROUND }, to: { x: 250, y: GROUND }, facing: 1, blend: 0 },
      { t0: 2.6, t1: 5.5, clip: 'reactHit', from: { x: 250, y: GROUND }, to: { x: 226, y: GROUND }, facing: 1, blend: 0.1 },
    ],
  });

  const shots = [
    { id: 'A', t0: 0, t1: 2.4, from: { x: 256, y: 1120, zoom: 2.3 }, to: { x: 252, y: 1112, zoom: 2.6 }, ease: 'inOutQuad' },
    { id: 'B', t0: 2.4, t1: VISION_END + 0.2, from: { x: 250, y: 1140, zoom: 1.9 }, to: { x: 215, y: 1160, zoom: 1.62 }, ease: 'inOutQuad' },
    { id: 'C', t0: VISION_END + 0.2, t1: 7.4, from: { x: 200, y: 1200, zoom: 1.5 }, to: { x: 260, y: 1180, zoom: 1.32 }, ease: 'outQuad' },
    { id: 'D', t0: 7.4, t1: 10.4, from: { x: 340, y: 1160, zoom: 1.5 }, to: { x: 260, y: 1200, zoom: 1.85 }, ease: 'inOutQuad' },
    { id: 'E', t0: 10.4, t1: 13.0, from: { x: 240, y: 1220, zoom: 1.9 }, to: { x: 250, y: 1120, zoom: 1.24 }, ease: 'inOutQuad' },
  ];

  const shakeEvents = [
    { t: VISION_END + 0.05, amount: 16, decay: 9, freq: 40 },
    { t: HIT_WALL, amount: 30, decay: 4.2, freq: 30 },
  ];

  return {
    id: 's04',
    name: 'Visao e esquiva',
    start: 35,
    end: 48,
    env,
    envId: 'underground',
    actors: [madson, ghost],
    sample(localT) {
      const states = [madson.sample(localT, {})];
      const ghostState = ghost.sample(Math.min(localT, VISION_END), {});
      const inVision = localT < VISION_END;
      let cam = cameraAt(shots, localT, states);
      cam = withShake(cam, shakeEvents, localT);

      // Dentro da visao, o corpo real e substituido pela pre-imagem do futuro.
      const showingGhost = localT >= 2.2 && localT < VISION_END;
      const actors = [];
      if (!showingGhost) actors.push(states[0]);
      if (inVision) {
        actors.push({
          ...ghostState,
          skipDraw: false,
          opts: { time: localT, ghost: true, ghostColor: '#38e8ff', ghostAlpha: showingGhost ? 0.9 : 0.5, ghostDetails: true, energy: 0.8 },
        });
      }

      const propsBack = [
        { type: 'floorSigil', x: ARTIFACT.x, y: GROUND, size: 300, power: 1.2, t0: 0, dur: 1e6 },
        { type: 'artifact', x: ARTIFACT.x, y: ARTIFACT.y, size: 120, power: 1.5, spin: 1.1, t0: 0, dur: 1e6 },
      ];

      const fx = [];
      if (inVision) {
        fx.push({ type: 'temporalDistortion', t0: 0, dur: VISION_END + 0.3, x: 290, y: 1130, r: 950, strength: 0.9 });
        fx.push({ type: 'visionFrame', t0: 0, dur: VISION_END + 0.2, alpha: 0.9 });
        // o disparo que atinge o fantasma
        fx.push({ type: 'projectile', t0: 2.25, dur: 0.42, x0: 1150, y0: 1090, x1: 290, y1: 1120, tail: 150, color: '#ff2b3d' });
        fx.push({ type: 'muzzleFlash', t0: 2.2, dur: 0.2, x: 1120, y: 1090, angle: Math.PI, color: '#ff2b3d' });
        fx.push({ type: 'impactFlash', t0: 2.66, dur: 0.5, x: 290, y: 1120, r: 300, color: '#ff2b3d', seed: 5 });
        fx.push({ type: 'flashScreen', t0: VISION_END - 0.1, dur: 0.5, alpha: 0.4, color: '#a8f4ff' });
      } else {
        // presente: desvio antes do disparo
        fx.push({ type: 'muzzleFlash', t0: SHOT_AT, dur: 0.18, x: 1120, y: 1090, angle: Math.PI, color: '#ff2b3d' });
        fx.push({ type: 'projectile', t0: SHOT_AT - 0.02, dur: 0.52, x0: 980, y0: 1086, x1: -40, y1: 1074, tail: 240, color: '#ff2b3d' });
        fx.push({ type: 'impactFlash', t0: HIT_WALL, dur: 0.7, x: 60, y: 1080, r: 380, color: '#ff2b3d', seed: 9 });
        fx.push({ type: 'sparks', t0: HIT_WALL, dur: 0.9, x: 60, y: 1080, count: 28, color: '#ff2b3d' });
        fx.push({ type: 'dustPuff', t0: HIT_WALL, dur: 1.6, x: 60, y: 1400, count: 14, spread: 200, color: '#2a3138' });
        fx.push({ type: 'flashScreen', t0: HIT_WALL, dur: 0.22, alpha: 0.35, color: '#ffb0b6' });
        // rastro de velocidade na esquiva
        fx.push({ type: 'speedLines', t0: DODGE_AT + 0.02, dur: 0.5, x: 280, y: 1180, count: 22, dir: -1, color: '#a8f4ff' });
        fx.push({ type: 'speedTrail', t0: DODGE_AT + 0.02, dur: 0.55, x0: 300, y0: 1160, x1: 200, y1: 1220, lines: 6, color: '#22e0ff' });
      }
      // brilho no simbolo quando o poder se manifesta
      fx.push({ type: 'energyBurst', t0: DODGE_AT - 0.15, dur: 0.9, x: 262, y: 1150, r: 150, rings: 2, sparks: 12, color: '#22e0ff', power: 0.4 });

      return {
        env, cam, actors, effects: fx, propsBack, propsFront: [],
        post: {
          letterbox: 0.052,
          vignette: 0.86,
          grainAlpha: 0.055,
          desaturate: inVision ? 0.35 : 0,
          tint: inVision ? 'rgba(10,54,72,0.18)' : 'rgba(8,26,38,0.1)',
          scanlines: inVision ? 0.045 : 0,
          flash: 0,
        },
      };
    },
  };
}
