/**
 * PROJETO ZERO — audio/mix.js
 * Monta a trilha completa do episodio: ambiencia + trilha + efeitos + vozes,
 * com ducking automatico da musica durante as falas e masterizacao.
 *
 * As vozes vem de arquivos gerados por TTS (audio/voice/*.mp3). Se um arquivo
 * nao existir, o mixer segue sem ele (e avisa), permitindo renderizar o video
 * antes da narracao estar pronta.
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  buffer, mixInto, decodeWav, encodeWav, resample, timeStretch, filter, reverb,
  delay, crush, normalize, limiter, SR, fade,
} from './dsp.js';
import { renderSfx } from './sfx.js';
import { renderScore } from './score.js';

export const AUDIO_DIR = path.resolve('audio');
export const VOICE_DIR = path.join(AUDIO_DIR, 'voice');
export const BUILD_DIR = path.resolve('exports/audio');

function ffmpegPath() {
  try {
    return execFileSync('node', ['-e', "import('@ffmpeg-installer/ffmpeg').then(m=>process.stdout.write(m.default.path))"], { encoding: 'utf8' }).trim();
  } catch {
    return 'ffmpeg';
  }
}

/** Converte qualquer audio para WAV 44.1 kHz mono usando ffmpeg. */
export function toWav(input, output) {
  const ff = ffmpegPath();
  fs.mkdirSync(path.dirname(output), { recursive: true });
  execFileSync(ff, ['-y', '-i', input, '-ac', '1', '-ar', String(SR), '-c:a', 'pcm_s16le', output], { stdio: 'ignore' });
  return output;
}

/** Carrega uma voz (mp3/wav) como AudioBuffer mono em 44.1k. */
export function loadVoice(fileBase) {
  const wavPath = path.join(VOICE_DIR, fileBase.endsWith('.wav') ? fileBase : `${fileBase}.wav`);
  const mp3Path = path.join(VOICE_DIR, fileBase.endsWith('.mp3') ? fileBase : `${fileBase}.mp3`);
  if (fs.existsSync(wavPath)) return decodeWav(fs.readFileSync(wavPath));
  if (fs.existsSync(mp3Path)) {
    const tmp = path.join(BUILD_DIR, `${path.basename(fileBase, '.mp3')}.conv.wav`);
    toWav(mp3Path, tmp);
    return decodeWav(fs.readFileSync(tmp));
  }
  return null;
}

/** Tratamentos de voz por personagem. */
export function applyVoiceFx(buf, kind) {
  if (kind === 'villain') {
    // Vektor: grave, com corpo e caverna
    let b = timeStretch(buf, 0.9);
    filter(b, { type: 'lowpass', freq: 5200, q: 0.7 });
    const r = reverb(b, { mix: 0.34, decay: 0.5, size: 0.8 });
    return r;
  }
  if (kind === 'transmission') {
    // voz desconhecida: radio, ruido, digitos
    let b = buf;
    filter(b, { type: 'bandpass', freq: 1500, q: 0.9 });
    filter(b, { type: 'highpass', freq: 420 });
    crush(b, { bits: 7, hold: 3 });
    const d = delay(b, { time: 0.13, feedback: 0.28, mix: 0.22 });
    const n = renderSfx('glitch');
    if (n) mixInto(d, n, 0.05, 0.05);
    return reverb(d, { mix: 0.3, size: 0.9 });
  }
  return buf;
}

/**
 * Constroi a trilha do episodio.
 * @returns {{ buffer, report }}
 */
export function buildEpisodeAudio(ep) {
  const total = ep.duration + 0.2;
  const music = buffer(total);
  const sfx = buffer(total);
  const voice = buffer(total);
  const report = { music: 0, sfx: 0, voices: 0, missing: [] };

  for (const cue of ep.audio) {
    const bus = cue.type === 'music' ? music : sfx;
    const sound = cue.type === 'music' ? renderScore(cue.cue) : renderSfx(cue.cue);
    if (!sound) continue;
    mixInto(bus, sound, cue.t, (cue.gain ?? 1) * (cue.type === 'music' ? 0.55 : 0.5), cue.pan ?? 0);
    if (cue.type === 'music') report.music++;
    else report.sfx++;
  }

  // ---- vozes
  for (const line of ep.lines) {
    let b = loadVoice(line.id);
    if (!b) {
      report.missing.push(line.id);
      continue;
    }
    b = applyVoiceFx(b, line.fx);
    const win = line.to - line.from;
    if (b.duration > win * 1.02) {
      // acelera levemente para caber na janela (max 20%)
      const f = Math.min(1.2, b.duration / win);
      b = timeStretch(b, f);
      report[`fit_${line.id}`] = f.toFixed(2);
    }
    mixInto(voice, b, line.from, 1.0);
    report.voices++;
  }

  // ---- ducking da musica pela voz
  const ducked = buffer(total);
  const win = Math.floor(0.05 * SR);
  let env = 0;
  for (let i = 0; i < music.length; i++) {
    if (i % win === 0) {
      let sum = 0;
      const n = Math.min(win, voice.length - i);
      for (let k = 0; k < n; k++) sum += Math.abs(voice.data[0][i + k]);
      const rms = sum / win;
      env = Math.max(rms * 5.5, env * 0.86);
    }
    const g = 1 - Math.min(0.55, env * 0.55);
    ducked.data[0][i] = music.data[0][i] * g;
    ducked.data[1][i] = music.data[1][i] * g;
  }

  // ---- mix final
  const master = buffer(total);
  for (let c = 0; c < 2; c++) {
    const m = master.data[c];
    const mu = ducked.data[c];
    const s = sfx.data[c];
    const v = voice.data[c];
    for (let i = 0; i < master.length; i++) {
      m[i] = mu[i] * 0.9 + s[i] * 0.8 + v[i] * 1.05;
    }
  }
  limiter(master, 0.85, 6);
  normalize(master, 0.92);
  fade(master, { in: 0.35, out: 0.6 });

  return { buffer: master, report };
}

/** Grava o WAV do episodio. */
export function writeEpisodeAudio(ep, outPath) {
  const { buffer: master, report } = buildEpisodeAudio(ep);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, encodeWav(master));
  return { path: outPath, duration: master.duration, report };
}
