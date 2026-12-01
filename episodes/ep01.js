/**
 * PROJETO ZERO — episodes/ep01.js
 * EPISODIO 01 — O SINAL (75 s)
 *
 * Um episodio e: lista de cenas + linha de tempo de audio/dialogo + metadados.
 * `sample(t)` devolve o estado completo de um quadro — a mesma funcao alimenta
 * a interface (preview) e o exportador (MP4).
 */

import { VIDEO } from '../core/config.js';
import { Camera } from '../core/camera.js';
import { createSceneS01 } from '../scenes/ep01-s01.js';
import { createSceneS02 } from '../scenes/ep01-s02.js';
import { createSceneS03 } from '../scenes/ep01-s03.js';
import { createSceneS04 } from '../scenes/ep01-s04.js';
import { createSceneS05 } from '../scenes/ep01-s05.js';
import { createSceneS06 } from '../scenes/ep01-s06.js';

export const EP01_META = {
  id: 'ep01',
  number: 1,
  title: 'O SINAL',
  series: 'PROJETO ZERO',
  duration: 75,
  fps: VIDEO.fps,
  width: VIDEO.width,
  height: VIDEO.height,
  synopsis:
    'Madson encontra um dispositivo de uma civilizacao desconhecida sob a cidade abandonada. Ao toca-lo, passa a ver fragmentos do futuro — e a ORDEM descobre que o portador despertou.',
  cast: ['madson', 'vektor'],
  environments: ['city', 'underground', 'orderbase'],
  tags: ['piloto', 'temporada 1'],
};

export const EP01_SUBTITLES = [
  { from: 2.6, to: 6.3, kind: 'narration', text: 'Ha lugares que foram esquecidos pelo tempo.' },
  { from: 6.4, to: 9.9, kind: 'narration', text: 'Mas alguns foram escondidos por alguem.' },
  { from: 10.7, to: 16.9, kind: 'narration', text: 'Mas naquela noite, Madson encontrou algo que jamais deveria ter sido encontrado.' },
  { from: 23.6, to: 26.6, kind: 'narration', text: 'Ele nao sabia o que estava ativando.' },
  { from: 27.2, to: 30.4, kind: 'narration', text: 'E muito menos quem estava observando.' },
  { from: 36.2, to: 42.4, kind: 'narration', text: 'De repente, ele conseguia enxergar alguns segundos antes que o futuro acontecesse.' },
  { from: 52.6, to: 55.4, kind: 'dialogue', speaker: 'VEKTOR', text: 'Encontramos o portador.' },
  { from: 64.4, to: 69.9, kind: 'voice', speaker: 'VOZ DESCONHECIDA', text: 'Madson... se voce esta me ouvindo, nao confie em ninguem.' },
];

/** Falas para narracao (TTS). O texto aqui usa acentuacao correta. */
export const EP01_LINES = [
  { id: 'n1a', voice: 'narrator', from: 2.6, to: 6.3, text: 'Há lugares que foram esquecidos pelo tempo.' },
  { id: 'n1b', voice: 'narrator', from: 6.4, to: 9.9, text: 'Mas alguns foram escondidos por alguém.' },
  { id: 'n2', voice: 'narrator', from: 10.7, to: 16.9, text: 'Mas naquela noite, Madson encontrou algo que jamais deveria ter sido encontrado.' },
  { id: 'n3a', voice: 'narrator', from: 23.6, to: 26.6, text: 'Ele não sabia o que estava ativando.' },
  { id: 'n3b', voice: 'narrator', from: 27.2, to: 30.4, text: 'E muito menos quem estava observando.' },
  { id: 'n4', voice: 'narrator', from: 36.2, to: 42.4, text: 'De repente, ele conseguia enxergar alguns segundos antes que o futuro acontecesse.' },
  { id: 'd1', voice: 'vektor', from: 52.6, to: 55.4, text: 'Encontramos o portador.', fx: 'villain' },
  { id: 'v1', voice: 'voice', from: 64.4, to: 69.9, text: 'Madson... se você está me ouvindo, não confie em ninguém.', fx: 'transmission' },
];

/**
 * Trilha e efeitos. `cue` e interpretado por audio/score.js e audio/sfx.js.
 *  type: 'music' | 'sfx' | 'ambience'
 */
export const EP01_AUDIO = [
  // ---- cena 01: cidade
  { t: 0, type: 'ambience', cue: 'cityWind', dur: 12, gain: 0.5 },
  { t: 0, type: 'music', cue: 'introDrone', dur: 14, gain: 0.6 },
  { t: 0.6, type: 'sfx', cue: 'distantSiren', dur: 6, gain: 0.28 },
  { t: 1.0, type: 'music', cue: 'pulseBed', dur: 9, gain: 0.35 },
  { t: 4.9, type: 'sfx', cue: 'clothStop', gain: 0.5 },
  { t: 8.5, type: 'sfx', cue: 'metalCreak', gain: 0.5 },

  // ---- cena 02: subsolo
  { t: 10, type: 'ambience', cue: 'undergroundHum', dur: 13, gain: 0.55 },
  { t: 10.2, type: 'sfx', cue: 'footstepsStone', dur: 4, gain: 0.4 },
  { t: 14.4, type: 'music', cue: 'discovery', dur: 8, gain: 0.5 },
  { t: 19.0, type: 'sfx', cue: 'artifactHum', dur: 3.4, gain: 0.5 },
  { t: 21.2, type: 'sfx', cue: 'heartbeat', gain: 0.45 },

  // ---- cena 03: ativacao
  { t: 22, type: 'ambience', cue: 'artifactRoom', dur: 13, gain: 0.5 },
  { t: 23.0, type: 'music', cue: 'riser', dur: 3.0, gain: 0.55 },
  { t: 23.15, type: 'sfx', cue: 'energyBurst', gain: 0.9 },
  { t: 23.2, type: 'music', cue: 'impactLow', gain: 0.8 },
  { t: 24.2, type: 'sfx', cue: 'shockwave', gain: 0.7 },
  { t: 25.5, type: 'music', cue: 'frozenDrone', dur: 6, gain: 0.66 },
  { t: 28.2, type: 'sfx', cue: 'watcher', gain: 0.85 },
  { t: 28.4, type: 'music', cue: 'pulseBed', dur: 6.4, gain: 0.42 },
  { t: 31.2, type: 'sfx', cue: 'glitch', gain: 0.45 },
  { t: 31.8, type: 'sfx', cue: 'riser', dur: 3.0, gain: 0.5 },
  { t: 32.4, type: 'sfx', cue: 'heartbeat', gain: 0.55 },

  // ---- cena 04: visao + esquiva
  { t: 35, type: 'music', cue: 'visionTension', dur: 13, gain: 0.55 },
  { t: 35.1, type: 'sfx', cue: 'visionWhoosh', gain: 0.6 },
  { t: 37.3, type: 'sfx', cue: 'gunshotDistant', gain: 0.5 },
  { t: 37.7, type: 'sfx', cue: 'bodyHit', gain: 0.4 },
  { t: 40.5, type: 'sfx', cue: 'timeSnap', gain: 0.7 },
  { t: 41.0, type: 'sfx', cue: 'whooshFast', gain: 0.7 },
  { t: 41.05, type: 'sfx', cue: 'gunshot', gain: 0.85 },
  { t: 41.1, type: 'music', cue: 'impactLow', gain: 0.6 },
  { t: 41.7, type: 'sfx', cue: 'wallHit', gain: 0.8 },
  { t: 44.5, type: 'music', cue: 'aftermath', dur: 3.5, gain: 0.45 },

  // ---- cena 05: ORDEM
  { t: 48, type: 'ambience', cue: 'orderHum', dur: 14, gain: 0.55 },
  { t: 48.4, type: 'music', cue: 'orderTheme', dur: 13, gain: 0.55 },
  { t: 48.5, type: 'sfx', cue: 'consoleBeep', gain: 0.4 },
  { t: 52.6, type: 'sfx', cue: 'hologramOn', gain: 0.6 },
  { t: 52.7, type: 'sfx', cue: 'alarm', dur: 1.6, gain: 0.45 },
  { t: 56.4, type: 'sfx', cue: 'techScan', gain: 0.35 },

  // ---- cena 06: cidade / sinal
  { t: 62, type: 'ambience', cue: 'cityWind', dur: 13, gain: 0.45 },
  { t: 62.2, type: 'music', cue: 'finalTheme', dur: 12, gain: 0.6 },
  { t: 69.4, type: 'sfx', cue: 'artifactPulse', gain: 0.5 },
  { t: 72.0, type: 'music', cue: 'outro', dur: 3.0, gain: 0.55 },
  { t: 73.0, type: 'sfx', cue: 'continueHit', gain: 0.5 },
];

export const EP01_OVERLAY = {
  titles: [{ from: 0.3, to: 2.6, title: 'PROJETO ZERO', subtitle: 'EPISODIO 01 — O SINAL' }],
  tags: [
    { from: 0.6, to: 4.6, text: 'CIDADE DE VERTICE', sub: 'SETOR 07 — AREA INTERDITADA' },
    { from: 10.2, to: 14.0, text: 'COMPLEXO SUBTERRANEO', sub: 'PROFUNDIDADE — 412 M' },
    { from: 48.2, to: 51.6, text: 'BASE DA ORDEM', sub: 'NIVEL — RESTRITO' },
  ],
  continueAt: 73.2,
};

/**
 * REMAPEAMENTO DE DURACAO (nao destrutivo).
 * `timing` = { s01: 12, s02: 10, ... } altera a duracao de cada cena.
 * O conteudo (beats, clipes, camera) e reescalado no tempo; nada e reescrito.
 * Devolve mapNewToAuth(t) e mapAuthToNew(t) para sincronizar audio e legendas.
 */
export function buildTimeline(scenes, timing = null) {
  const authored = scenes.map((s) => ({ id: s.id, start: s.start, end: s.end, dur: s.end - s.start }));
  const durs = authored.map((a) => Math.max(1, timing && timing[a.id] ? Number(timing[a.id]) : a.dur));
  const starts = [];
  let acc = 0;
  for (const d of durs) { starts.push(acc); acc += d; }
  const total = acc;
  const blocks = authored.map((a, i) => ({
    id: a.id, newStart: starts[i], newEnd: starts[i] + durs[i], newDur: durs[i],
    authStart: a.start, authEnd: a.end, authDur: a.dur, scale: durs[i] / a.dur,
  }));
  function newToAuth(t) {
    const b = blocks.find((x) => t >= x.newStart && t < x.newEnd) || (t < 0 ? blocks[0] : blocks[blocks.length - 1]);
    if (t < 0) return blocks[0].authStart + t;
    const local = Math.min(Math.max(t - b.newStart, 0), b.newDur);
    return b.authStart + local / b.scale;
  }
  function authToNew(t) {
    const b = blocks.find((x) => t >= x.authStart && t < x.authEnd) || (t < 0 ? blocks[0] : blocks[blocks.length - 1]);
    if (t < 0) return blocks[0].newStart + t;
    const local = Math.min(Math.max(t - b.authStart, 0), b.authDur);
    return b.newStart + local * b.scale;
  }
  return { blocks, total, newToAuth, authToNew };
}

function createEpisodeRuntime(timing = null, cameraOverrides = null) {
  const scenes = [createSceneS01(), createSceneS02(), createSceneS03(), createSceneS04(), createSceneS05(), createSceneS06()];
  const timeline = buildTimeline(scenes, timing);
  const camera = new Camera();

  function sceneAt(t) {
    const auth = timeline.newToAuth(t);
    for (const s of scenes) if (auth >= s.start && auth < s.end) return s;
    return auth < scenes[0].start ? scenes[0] : scenes[scenes.length - 1];
  }

  function sample(t) {
    const scene = sceneAt(t);
    const authT = timeline.newToAuth(t);
    const localT = Math.min(Math.max(authT - scene.start, 0), scene.end - scene.start - 1e-6);
    const st = scene.sample(localT);
    const ov = (cameraOverrides && cameraOverrides[scene.id]) || null;
    if (ov) {
      st.cam = {
        ...st.cam,
        zoom: (st.cam.zoom || 1) * (ov.zoom || 1),
        y: (st.cam.y || 0) + (ov.y || 0),
        x: (st.cam.x || 0) + (ov.x || 0),
      };
    }
    camera.set(st.cam);

    const overlay = {
      ...EP01_OVERLAY,
      ...(st.overlay || {}),
      subtitles: EP01_SUBTITLES.filter((s) => authT >= s.from && authT <= s.to),
      tags: (st.overlay?.tags || EP01_OVERLAY.tags).filter((s) => authT >= s.from && authT <= s.to),
      titles: EP01_OVERLAY.titles.filter((s) => authT >= s.from && authT <= s.to),
      continueAt: timeline.authToNew(EP01_OVERLAY.continueAt),
    };

    return {
      t,
      sceneId: scene.id,
      sceneName: scene.name,
      sceneT: localT,
      env: st.env,
      envId: scene.envId,
      cam: camera,
      camState: { ...st.cam },
      actors: st.actors,
      effects: st.effects || [],
      propsBack: st.propsBack || [],
      propsFront: st.propsFront || [],
      overlay,
      post: st.post || {},
    };
  }

  return { scenes, camera, sample, sceneAt, timeline };
}

export function createEpisode(opts = {}) {
  const runtime = createEpisodeRuntime(opts.timing || null, opts.camera || null);
  const tl = runtime.timeline;
  const retime = (t) => tl.authToNew(t);
  const lines = EP01_LINES.map((l) => ({ ...l, from: retime(l.from), to: retime(l.to) }));
  const audio = EP01_AUDIO.map((c) => ({ ...c, t: retime(c.t) }));
  return {
    ...EP01_META,
    duration: tl.total,
    timing: opts.timing || null,
    timeline: tl.blocks,
    scenes: runtime.scenes.map((s, i) => ({ ...s, newStart: tl.blocks[i].newStart, newEnd: tl.blocks[i].newEnd })),
    subtitles: EP01_SUBTITLES.map((s) => ({ ...s, from: retime(s.from), to: retime(s.to) })),
    lines,
    audio,
    overlay: EP01_OVERLAY,
    sample: runtime.sample,
    sceneAt: runtime.sceneAt,
    frameCount: Math.round(tl.total * EP01_META.fps),
  };
}

export default createEpisode;
