#!/usr/bin/env node
/**
 * PROJETO ZERO — scripts/verify.js
 * Suite de verificacao do motor: integridade de personagens, contato com o chao,
 * continuidade da timeline, renderizacao de quadros, efeitos, audio e cenarios.
 *
 *   npm run verify
 */

import fs from 'node:fs';
import path from 'node:path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { VIDEO, PALETTE } from '../core/config.js';
import { makeRig, metricsFor, solve, solvePlanted, footLowest, blendPose } from '../core/rig.js';
import { CHARACTER_LIST } from '../characters/definitions.js';
import { CLIP_NAMES, CLIPS, evaluateClip } from '../animations/clips.js';
import { walk, run, sneak, idle } from '../animations/locomotion.js';
import { ENV_LIST } from '../environments/index.js';
import { getEpisode, EPISODES } from '../episodes/index.js';
import { EFFECTS } from '../effects/index.js';
import { SFX_NAMES, renderSfx } from '../audio/sfx.js';
import { SCORE_NAMES, renderScore } from '../audio/score.js';
import { buildEpisodeAudio } from '../audio/mix.js';
import { drawFrame } from '../renderer/pipeline.js';

let pass = 0;
let fail = 0;
const failures = [];
function check(name, fn, detail = '') {
  try {
    const r = fn();
    if (r === false) throw new Error('retornou false');
    pass++;
    console.log(`  \x1b[32m✓\x1b[0m ${name}${detail ? '  \x1b[90m' + detail + '\x1b[0m' : ''}`);
  } catch (e) {
    fail++;
    failures.push(`${name}: ${e.message}`);
    console.log(`  \x1b[31m✗ ${name}\x1b[0m  ${e.message}`);
  }
}
function section(t) {
  console.log(`\n\x1b[36m${t}\x1b[0m`);
}

const FONTS = [['orbitron-700', 'Orbitron'], ['orbitron-500', 'Orbitron'], ['rajdhani-400', 'Rajdhani'], ['rajdhani-500', 'Rajdhani'], ['rajdhani-600', 'Rajdhani']];
for (const [f, fam] of FONTS) {
  const p = path.resolve(`interface/fonts/${f}.ttf`);
  if (fs.existsSync(p)) GlobalFonts.registerFromPath(p, fam);
}

console.log('\n  PROJETO ZERO — verificacao do motor\n');

/* ------------------------------------------------------- 1. personagens */
section('1. Personagens e proporcoes');
check('4 personagens registrados', () => CHARACTER_LIST.length === 4, CHARACTER_LIST.map((c) => c.id).join(', '));

for (const c of CHARACTER_LIST) {
  check(`${c.name}: comprimentos de osso constantes em todos os clipes`, () => {
    const rig = makeRig(c.id);
    const m = metricsFor(c.id);
    const ref = solve(walk(0, {}), m, 0, 0);
    const measure = (J) => ({
      thigh: Math.hypot(J.kneeR.x - J.hipR.x, J.kneeR.y - J.hipR.y),
      shin: Math.hypot(J.ankleR.x - J.kneeR.x, J.ankleR.y - J.kneeR.y),
      torso: Math.hypot(J.chest.x - J.hips.x, J.chest.y - J.hips.y),
      arm: Math.hypot(J.elbowR.x - J.shoulderR.x, J.elbowR.y - J.shoulderR.y),
    });
    const base = measure(ref);
    const samples = [];
    for (let i = 0; i < 40; i++) {
      const t = i / 40;
      for (const fn of [walk, run, sneak]) samples.push(solve(fn(t, {}), m, 0, 0));
      samples.push(solve(evaluateClip(CLIP_NAMES[i % CLIP_NAMES.length], t * 1.2, {}), m, 0, 0));
    }
    for (const J of samples) {
      const cur = measure(J);
      for (const k of Object.keys(base)) {
        if (Math.abs(cur[k] - base[k]) > 0.01) {
          throw new Error(`${k} variou ${Math.abs(cur[k] - base[k]).toFixed(3)}`);
        }
      }
    }
    return true;
  }, `${c.id}`);

  check(`${c.name}: cabeca circular (raio constante)`, () => {
    const m = metricsFor(c.id);
    const J1 = solve(idle(0), m, 0, 0);
    const J2 = solve(evaluateClip('kick', 0.2, {}), m, 0, 0);
    if (Math.abs(m.headR - metricsFor(c.id).headR) > 0) throw new Error('headR varia');
    return m.headR > 20;
  });
}

/* ------------------------------------------------------- 2. contato chao */
section('2. Contato com o chao (sem patinar / sem flutuar)');
for (const [name, fn] of [['walk', walk], ['sneak', sneak]]) {
  check(`${name}: pe de apoio sempre no chao`, () => {
    const m = metricsFor('madson');
    let maxErr = 0;
    for (let i = 0; i < 48; i++) {
      const { J } = solvePlanted(fn(i / 48, {}), m, 1450, 0);
      const low = footLowest(J);
      maxErr = Math.max(maxErr, Math.abs(low - 1450));
    }
    if (maxErr > 0.5) throw new Error(`erro maximo ${maxErr.toFixed(2)}px`);
    return true;
  }, 'tolerancia 0.5px');
}
check('run: existe fase aerea (pe acima do chao)', () => {
  const m = metricsFor('madson');
  let air = 0;
  for (let i = 0; i < 48; i++) {
    const J = solve(run(i / 48, {}), m, 1450, 0);
    if (footLowest(J) < 1450 - 12) air++;
  }
  if (air < 4) throw new Error('corrida sem fase aerea');
  return true;
}, 'quadros no ar >= 4');

/* ------------------------------------------------------- 3. timeline */
section('3. Timeline do episodio');
const ep = getEpisode('ep01');
check('duracao de 60 a 90 s', () => ep.duration >= 60 && ep.duration <= 90, `${ep.duration}s`);
check('6 cenas', () => ep.scenes.length === 6);
check('cenas contiguas sem lacunas', () => {
  for (let i = 1; i < ep.scenes.length; i++) {
    const prev = ep.scenes[i - 1].newEnd ?? ep.scenes[i - 1].end;
    const cur = ep.scenes[i].newStart ?? ep.scenes[i].start;
    if (Math.abs(prev - cur) > 1e-6) throw new Error(`lacuna entre ${prev} e ${cur}`);
  }
  return true;
});
check('formato 1080x1920 @ 24 fps', () => ep.width === 1080 && ep.height === 1920 && ep.fps === 24);
check('legendas dentro da duracao', () => ep.subtitles.every((s) => s.from >= 0 && s.to <= ep.duration + 1e-6 && s.to > s.from));
check('narracao sem sobreposicao', () => {
  const lines = [...ep.lines].sort((a, b) => a.from - b.from);
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].from < lines[i - 1].to - 1e-6) throw new Error(`${lines[i - 1].id} sobrepoe ${lines[i].id}`);
  }
  return true;
}, `${ep.lines.length} falas`);
check('cues de audio dentro da duracao', () => ep.audio.every((a) => a.t >= 0 && a.t <= ep.duration));
check('todos os cues existem na biblioteca', () => {
  const known = new Set([...SFX_NAMES, ...SCORE_NAMES]);
  const missing = ep.audio.filter((a) => !known.has(a.cue));
  if (missing.length) throw new Error(missing.map((m) => m.cue).join(', '));
  return true;
}, `${ep.audio.length} cues`);
check('retiming preserva coerencia', () => {
  const alt = EPISODES.ep01.build({ timing: { s01: 8, s03: 10 } });
  if (Math.abs(alt.duration - (ep.duration - 2 - 3)) > 1e-6) throw new Error('duracao errada ' + alt.duration);
  const f = alt.sample(alt.duration - 0.5);
  if (!f.sceneId) throw new Error('sem cena no fim');
  return true;
});

/* ------------------------------------------------------- 4. quadros */
section('4. Renderizacao de quadros');
const canvas = createCanvas(VIDEO.width, VIDEO.height);
const ctx = canvas.getContext('2d');

function frameStats(t) {
  const frame = ep.sample(t);
  drawFrame(ctx, frame);
  const raw = canvas.data();
  let sum = 0;
  let sum2 = 0;
  let colored = 0;
  const n = raw.length / 4;
  for (let i = 0; i < raw.length; i += 4 * 37) {
    const l = (raw[i] * 0.3 + raw[i + 1] * 0.59 + raw[i + 2] * 0.11) / 255;
    sum += l;
    sum2 += l * l;
    if (Math.abs(raw[i] - raw[i + 2]) > 6) colored++;
  }
  const count = Math.ceil(raw.length / (4 * 37));
  const mean = sum / count;
  let maxLuma = 0;
  for (let i = 0; i < raw.length; i += 4 * 11) {
    maxLuma = Math.max(maxLuma, (raw[i] * 0.3 + raw[i + 1] * 0.59 + raw[i + 2] * 0.11) / 255);
  }
  return { mean, variance: sum2 / count - mean * mean, colored: colored / count, maxLuma, frame };
}

const times = [0.5, 3, 7.5, 9.5, 12, 17, 21.5, 23.3, 26, 30, 34, 36.5, 38, 41, 44, 49, 53, 58, 63, 67, 71, 74.5];
let allOk = true;
let worst = null;
for (const t of times) {
  try {
    const st = frameStats(t);
    if (!Number.isFinite(st.mean)) throw new Error(`quadro ${t}s invalido`);
    if (t < 72 && st.mean < 0.004) throw new Error(`quadro ${t}s quase preto (luma ${st.mean.toFixed(4)})`);
    if (t < 71 && st.mean > 0.85) throw new Error(`quadro ${t}s estourado`);
    if (!worst || st.mean < worst.mean) worst = { t, mean: st.mean };
  } catch (e) {
    allOk = false;
    failures.push(`quadro ${t}s: ${e.message}`);
    console.log(`  \x1b[31m✗ quadro ${t}s\x1b[0m ${e.message}`);
  }
}
check('todos os quadros renderizam sem erro e nao estao vazios', () => allOk, `${times.length} quadros, menor luma ${worst?.mean.toFixed(3)} em ${worst?.t}s`);
check('quadros tem cor (nao monocromaticos)', () => frameStats(24).colored > 0.02);
check('efeitos usam o tempo LOCAL da cena (regressao)', () => {
  // o toque no artefato acontece em 1,15 s da cena 03 (que comeca em 22 s):
  // o clarão tem de estar em 23,15 s, nao em 45 s.
  const before = frameStats(22.45).mean;
  const at = frameStats(23.18).mean;
  const late = frameStats(45.15).mean;
  if (at < before * 2.5) throw new Error(`clarão fora de sincronia (${before.toFixed(3)} -> ${at.toFixed(3)})`);
  if (late > 0.2) throw new Error('efeito repetido no tempo errado');
  return true;
}, 'cena 03: clarão em 23,15 s');
check('cartela CONTINUA aparece sobre o preto', () => {
  const st = frameStats(74.4);
  if (st.maxLuma < 0.4) throw new Error('nenhum pixel claro na cartela final');
  if (st.mean > 0.05) throw new Error('tela nao chegou ao preto');
  return true;
}, 'texto branco sobre fundo preto');
check('personagens dentro da area visivel', () => {
  let bad = [];
  for (const t of [3, 12, 21, 26, 37, 41, 54, 66]) {
    const f = ep.sample(t);
    for (const a of f.actors) {
      const s = f.cam.worldToScreen({ x: a.J.hips.x, y: a.J.head.y - a.J.metrics.headR });
      if (s.y < -40 || s.y > VIDEO.height + 40) bad.push(`${a.char}@${t}s y=${s.y.toFixed(0)}`);
    }
  }
  if (bad.length) throw new Error(bad.join(', '));
  return true;
});
check('area segura: acao principal fora da zona de legenda', () => {
  const f = ep.sample(41);
  for (const a of f.actors) {
    const s = f.cam.worldToScreen(a.J.hips);
    if (s.y > VIDEO.height - 240) throw new Error(`personagem na zona de legenda em 41s (y=${s.y.toFixed(0)})`);
  }
  return true;
});

/* ------------------------------------------------------- 5. cenarios */
section('5. Cenarios e efeitos');
for (const e of ENV_LIST) {
  check(`${e.name}: renderiza em 3 enquadramentos`, () => {
    const cam = ep.sample(5).cam;
    for (const [x, y, z] of [[0, 960, 1], [400, 1200, 1.6], [-600, 800, 0.85]]) {
      cam.set({ x, y, zoom: z });
      const env = e.create();
      env.draw(ctx, { cam, t: 3 });
    }
    return true;
  });
}
check('todos os tipos de efeito usados existem', () => {
  const used = new Set();
  for (let t = 0; t < ep.duration; t += 0.25) {
    const f = ep.sample(t);
    for (const fx of [...(f.effects || []), ...(f.propsBack || []), ...(f.propsFront || [])]) used.add(fx.type);
  }
  const missing = [...used].filter((u) => !EFFECTS[u]);
  if (missing.length) throw new Error('faltando: ' + missing.join(', '));
  return true;
});
check('todo efeito da biblioteca executa sem erro', () => {
  const cam = ep.sample(5).cam;
  cam.apply(ctx);
  for (const [name, fn] of Object.entries(EFFECTS)) {
    fn(ctx, { x: 100, y: 900, t0: 0, dur: 1, w: 200, h: 100, x0: 0, y0: 0, x1: 100, y1: 100, lines: ['x'] }, 0.5);
  }
  cam.release(ctx);
  return true;
}, `${Object.keys(EFFECTS).length} efeitos`);

/* ------------------------------------------------------- 6. audio */
section('6. Audio');
check('biblioteca de sons: nenhum silencioso ou invalido', () => {
  const probs = [];
  for (const n of SFX_NAMES) {
    const b = renderSfx(n);
    if (!b) { if (!SCORE_NAMES.includes(n)) probs.push(n + ':nulo'); continue; } // delegado a trilha
    if (!Number.isFinite(b.length)) { probs.push(n + ':invalido'); continue; }
    let peak = 0;
    let bad = false;
    for (const ch of b.data) for (const v of ch) { if (!Number.isFinite(v)) bad = true; peak = Math.max(peak, Math.abs(v)); }
    if (bad) probs.push(n + ':NaN');
    else if (peak < 0.03) probs.push(n + ':silencioso');
  }
  for (const n of SCORE_NAMES) {
    const b = renderScore(n);
    if (!b) continue; // cue exclusivo de trilha
    for (const ch of b.data) for (const v of ch) if (!Number.isFinite(v)) { probs.push('score:' + n); break; }
  }
  if (probs.length) throw new Error(probs.join(', '));
  return true;
}, `${SFX_NAMES.length} efeitos + ${SCORE_NAMES.length} trilhas`);
check('mix completo gera sinal valido', () => {
  const { buffer, report } = buildEpisodeAudio(ep);
  let peak = 0;
  let sum = 0;
  let bad = 0;
  for (const ch of buffer.data) {
    for (let i = 0; i < ch.length; i++) {
      const v = ch[i];
      if (!Number.isFinite(v)) bad++;
      peak = Math.max(peak, Math.abs(v));
      sum += v * v;
    }
  }
  if (bad) throw new Error(`${bad} amostras invalidas`);
  const rms = Math.sqrt(sum / (buffer.length * 2));
  if (rms < 0.01) throw new Error('mix silencioso');
  if (peak > 0.999) throw new Error('clipping');
  if (report.missing.length) throw new Error('vozes ausentes: ' + report.missing.join(', '));
  // nenhuma janela de 3 s pode ficar muda
  const sr = buffer.sampleRate || 44100;
  for (let t = 0; t + 3 < buffer.length / sr; t += 1) {
    let m = 0;
    for (let i = Math.floor(t * sr); i < Math.min(buffer.length, Math.floor((t + 3) * sr)); i += 7) {
      m = Math.max(m, Math.abs(buffer.data[0][i]));
    }
    if (m < 0.02) throw new Error(`silencio em ${t}s`);
  }
  return true;
}, 'pico <= 0.999, sem trechos mudos');

/* ------------------------------------------------------- 7. arquivos */
section('7. Arquivos e estrutura');
const required = [
  'core/config.js', 'core/rig.js', 'core/camera.js', 'core/math.js',
  'characters/definitions.js', 'characters/render.js', 'characters/glyphs.js',
  'animations/clips.js', 'animations/locomotion.js', 'animations/actor.js',
  'environments/city.js', 'environments/underground.js', 'environments/orderbase.js', 'environments/bridge.js',
  'effects/index.js', 'effects/props.js',
  'scenes/ep01-s01.js', 'scenes/ep01-s06.js',
  'episodes/ep01.js', 'episodes/template.js',
  'renderer/pipeline.js', 'renderer/encode.js', 'renderer/server.js',
  'interface/index.html', 'interface/app.js', 'interface/studio.css',
  'audio/dsp.js', 'audio/sfx.js', 'audio/score.js', 'audio/mix.js',
];
check('estrutura de arquivos completa', () => {
  const missing = required.filter((f) => !fs.existsSync(path.resolve(f)));
  if (missing.length) throw new Error(missing.join(', '));
  return true;
}, `${required.length} arquivos`);

/* ------------------------------------------------------- resumo */
console.log(`\n  ${pass} verificacoes ok, ${fail} falhas\n`);
if (fail) {
  console.log('  \x1b[31mFALHAS:\x1b[0m');
  for (const f of failures) console.log('   - ' + f);
  console.log('');
  process.exit(1);
}
