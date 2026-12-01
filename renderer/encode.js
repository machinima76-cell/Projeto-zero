/**
 * PROJETO ZERO — renderer/encode.js
 * Renderizacao quadro a quadro -> pipe de RGBA -> FFmpeg -> MP4 (H.264/AAC).
 *
 * Fluxo:
 *   1. cada quadro e desenhado pelo pipeline compartilhado (o mesmo do preview)
 *   2. os pixels crus vao direto para o stdin do ffmpeg (sem PNG intermediario)
 *   3. o audio mixado e adicionado na mesma passada
 *
 * Isso mantem o uso de disco em zero e a sincronia exata entre audio e video.
 */

import { spawn } from 'node:child_process';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { drawFrame } from './pipeline.js';
import { VIDEO } from '../core/config.js';

const FONT_FILES = [
  ['orbitron-700', 'Orbitron'],
  ['orbitron-500', 'Orbitron'],
  ['rajdhani-400', 'Rajdhani'],
  ['rajdhani-500', 'Rajdhani'],
  ['rajdhani-600', 'Rajdhani'],
];

let fontsRegistered = false;
export function registerFonts() {
  if (fontsRegistered) return;
  const dir = path.resolve('interface/fonts');
  for (const [file, family] of FONT_FILES) {
    const p = path.join(dir, `${file}.ttf`);
    if (fs.existsSync(p)) {
      try { GlobalFonts.registerFromPath(p, family); } catch (e) { /* fonte opcional */ }
    }
  }
  fontsRegistered = true;
}

export function ffmpegBin() {
  try {
    const req = createRequire(import.meta.url);
    return req('@ffmpeg-installer/ffmpeg').path;
  } catch {
    return 'ffmpeg';
  }
}

/**
 * Renderiza um episodio para MP4.
 * @param {object} ep episodio (createEpisode())
 * @param {object} opts { outPath, audioPath, scale, fps, from, to, crf, preset, onProgress, signal }
 */
export async function renderToMp4(ep, opts = {}) {
  registerFonts();
  const scale = opts.scale ?? 1;
  const fps = opts.fps ?? ep.fps ?? VIDEO.fps;
  const width = Math.round((ep.width || VIDEO.width) * scale);
  const height = Math.round((ep.height || VIDEO.height) * scale);
  const from = opts.from ?? 0;
  const to = opts.to ?? ep.duration;
  const frameCount = Math.max(1, Math.round((to - from) * fps));
  const outPath = opts.outPath || path.resolve(`exports/${ep.id}.mp4`);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  // O desenho e sempre feito nas dimensoes nativas e reduzido no canvas,
  // garantindo que a composicao nao mude com a escala do preview.
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const nativeW = ep.width || VIDEO.width;
  const nativeH = ep.height || VIDEO.height;

  const audioPath = opts.audioPath && fs.existsSync(opts.audioPath) ? opts.audioPath : null;
  const args = [
    '-y',
    '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(fps), '-i', 'pipe:0',
  ];
  if (audioPath) args.push('-ss', String(from), '-i', audioPath);
  args.push(
    '-c:v', 'libx264', '-preset', opts.preset || 'veryfast', '-crf', String(opts.crf ?? 19),
    '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
    '-movflags', '+faststart', '-g', String(fps * 2), '-bf', '2',
  );
  if (audioPath) args.push('-c:a', 'aac', '-b:a', '192k', '-shortest');
  args.push('-metadata', `title=${ep.series || 'PROJETO ZERO'} - ${ep.title || ''}`, outPath);

  const ff = spawn(ffmpegBin(), args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffErr = '';
  ff.stderr.on('data', (d) => { ffErr += d.toString(); if (ffErr.length > 8000) ffErr = ffErr.slice(-8000); });

  const done = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', (code) => {
      if (code === 0) resolve(outPath);
      else reject(new Error(`ffmpeg saiu com codigo ${code}\n${ffErr.slice(-1500)}`));
    });
  });

  const write = (buf) => new Promise((resolve) => {
    if (!ff.stdin.write(buf)) ff.stdin.once('drain', resolve);
    else resolve();
  });

  const t0 = Date.now();
  for (let i = 0; i < frameCount; i++) {
    if (opts.signal?.aborted) {
      ff.stdin.end();
      throw new Error('renderizacao cancelada');
    }
    const t = from + i / fps;
    ctx.save();
    if (scale !== 1) ctx.scale(scale, scale);
    const frame = ep.sample(t);
    drawFrame(ctx, frame);
    ctx.restore();

    const raw = canvas.data(); // RGBA
    await write(Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength));

    if (opts.onProgress) {
      opts.onProgress({
        frame: i + 1,
        total: frameCount,
        time: t,
        elapsed: (Date.now() - t0) / 1000,
        fps: (i + 1) / ((Date.now() - t0) / 1000 || 1),
      });
    }
  }
  ff.stdin.end();
  await done;
  const stat = fs.statSync(outPath);
  return {
    path: outPath,
    frames: frameCount,
    width,
    height,
    fps,
    duration: frameCount / fps,
    bytes: stat.size,
    seconds: (Date.now() - t0) / 1000,
    audio: !!audioPath,
  };
}
