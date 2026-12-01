#!/usr/bin/env node
/**
 * PROJETO ZERO — scripts/compat.js
 * Gera masters com perfil de compatibilidade maxima usando o FFmpeg:
 *   - 1080x1920  H.264 Main 4.0  yuv420p  +faststart  AAC 48 kHz
 *   -  720x1280  H.264 Main 3.1  yuv420p  +faststart  AAC 44,1 kHz
 * Depois valida a decodificacao completa (qualquer erro aparece no stderr).
 */
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const ff = req('@ffmpeg-installer/ffmpeg').path;
const src = process.argv[2] || 'exports/PROJETO_ZERO_EP01.mp4';
if (!fs.existsSync(src)) { console.error('arquivo ausente:', src); process.exit(1); }

const jobs = [
  ['exports/PROJETO_ZERO_EP01_compat.mp4', ['-c:v', 'libx264', '-preset', 'slow', '-crf', '20', '-profile:v', 'main', '-level', '4.0', '-pix_fmt', 'yuv420p', '-g', '48', '-keyint_min', '24', '-sc_threshold', '0', '-movflags', '+faststart', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-b:a', '160k', '-map_metadata', '-1']],
  ['exports/PROJETO_ZERO_EP01_720.mp4', ['-vf', 'scale=720:1280:flags=lanczos', '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-profile:v', 'main', '-level', '3.1', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-c:a', 'aac', '-ar', '44100', '-ac', '2', '-b:a', '128k']],
];

for (const [out, args] of jobs) {
  process.stdout.write(`\n  ffmpeg → ${out}\n`);
  execFileSync(ff, ['-y', '-hide_banner', '-loglevel', 'warning', '-i', src, ...args, out], { stdio: 'inherit' });
  execFileSync(ff, ['-v', 'error', '-i', out, '-f', 'null', '-'], { stdio: 'inherit' });
  console.log(`  ok: ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB, decodifica sem erros)`);
}
