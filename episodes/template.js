/**
 * PROJETO ZERO — episodes/template.js
 * MODELO PARA UM EPISODIO NOVO.
 *
 * Copie este arquivo para `episodes/ep02.js`, defina as cenas e registre em
 * `episodes/index.js`. Tudo o mais (interface, renderizador, audio, testes)
 * passa a funcionar automaticamente com o novo episodio.
 *
 * ESTRUTURA DE UMA CENA (ver scenes/ep01-s01.js):
 *
 *   import { createActor } from '../animations/actor.js';
 *   import { getEnvironmentInstance } from '../environments/index.js';
 *   import { cameraAt, withShake } from './kit.js';
 *
 *   export function createScene() {
 *     const env = getEnvironmentInstance('city');
 *     const madson = createActor({
 *       id: 'madson', char: 'madson',
 *       beats: [
 *         { t0: 0, t1: 5, clip: 'walk', from: { x: -600, y: 1450 }, to: { x: 200, y: 1450 }, facing: 1 },
 *         { t0: 5, t1: 8, clip: 'idle', from: { x: 200, y: 1450 }, to: { x: 200, y: 1450 } },
 *       ],
 *     });
 *     const shots = [{ t0: 0, t1: 8, from: { x: 0, y: 1000, zoom: 1 }, to: { x: 100, y: 1050, zoom: 1.3 } }];
 *     return {
 *       id: 's01', name: 'Cena', start: 0, end: 8, env, envId: 'city', actors: [madson],
 *       sample(localT) {
 *         const states = [madson.sample(localT, {})];
 *         const cam = withShake(cameraAt(shots, localT, states), [], localT);
 *         return { env, cam, actors: states, effects: [], propsBack: [], post: { letterbox: 0.052 } };
 *       },
 *     };
 *   }
 *
 * CLIPES DISPONIVEIS (animations/clips.js):
 *   idle, walk, run, sneak, hover, punch, punchHeavy, kick, dodge, jump,
 *   jumpTakeoff, jumpAir, land, reactHit, knockdown, reach, vision, aim,
 *   point, crouch, turnCheck, guard
 *
 * CENARIOS: city, underground, orderbase, bridge
 * PERSONAGENS: madson, vektor, nex, zero
 */

export const TEMPLATE_NOTES = {
  beats: {
    t0: 'inicio (s local)',
    t1: 'fim (s local)',
    clip: 'nome do clipe',
    from: '{x,y} inicial no mundo',
    to: '{x,y} final',
    facing: '1 | -1 | "auto"',
    ease: 'linear | inOutQuad | outQuint | ...',
    arc: '{ height, start, end } para saltos',
    blend: 'segundos de crossfade com o beat anterior',
    clipT: 'congela o clipe nesse instante (pose estatica)',
  },
  composicao: '1080x1920. Chao padrao em y=1450. Personagem tem ~600 de altura.',
  areaSegura: 'Evite acao essencial abaixo de y=1660 (zona de legendas).',
};
