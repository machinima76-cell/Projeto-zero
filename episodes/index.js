/**
 * PROJETO ZERO — episodes/index.js
 * Registro de episodios. Para adicionar um episodio novo:
 *   1. copie episodes/template.js para episodes/epXX.js
 *   2. registre aqui
 *   3. rode `npm run verify` e `npm run render`
 */

import { createEpisode as ep01 } from './ep01.js';

export const EPISODES = {
  ep01: { id: 'ep01', title: 'O SINAL', build: ep01 },
};

export const EPISODE_LIST = Object.values(EPISODES);

export function getEpisode(id = 'ep01', opts = {}) {
  const def = EPISODES[id] || EPISODES.ep01;
  return def.build(opts);
}

export const EPISODE_SUMMARY = EPISODE_LIST.map((e) => {
  const ep = e.build();
  return {
    id: ep.id,
    title: ep.title,
    number: ep.number,
    duration: ep.duration,
    fps: ep.fps,
    scenes: ep.scenes.map((s) => ({ id: s.id, name: s.name, start: s.start, end: s.end, env: s.envId })),
    cast: ep.cast,
    environments: ep.environments,
    synopsis: ep.synopsis,
  };
});
