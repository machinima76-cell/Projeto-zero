#!/usr/bin/env node
/**
 * PROJETO ZERO — scripts/mux-audio.js
 * Adiciona/substitui a trilha de um MP4 ja renderizado sem reencodar o video.
 *   node scripts/mux-audio.js exports/video.mp4 exports/audio/ep01_mix.wav exports/final.mp4
 */
import path from 'node:path';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const ff = req('@ffmpeg-installer/ffmpeg').path;
const [video, audio, out] = process.argv.slice(2);
if (!video || !audio || !out) {
  console.error('uso: node scripts/mux-audio.js <video.mp4> <audio.wav> <saida.mp4>');
  process.exit(1);
}
for (const f of [video, audio]) if (!fs.existsSync(f)) { console.error('arquivo ausente:', f); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
execFileSync(ff, [
  '-y', '-i', video, '-i', audio,
  '-map', '0:v:0', '-map', '1:a:0',
  '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k',
  '-shortest', '-movflags', '+faststart',
  out,
], { stdio: 'inherit' });
const st = fs.statSync(out);
console.log(`pronto: ${out} (${(st.size / 1e6).toFixed(1)} MB)`);
