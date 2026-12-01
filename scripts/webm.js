#!/usr/bin/env node
/**
 * PROJETO ZERO — scripts/webm.js
 * Fallback WebM (VP8 + Vorbis) a partir do MP4 final, sem perda de sincronia.
 *   node scripts/webm.js [entrada.mp4] [saida.webm]
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const ff = req('@ffmpeg-installer/ffmpeg').path;
const src = process.argv[2] || 'exports/PROJETO_ZERO_EP01.mp4';
const out = process.argv[3] || src.replace(/\.mp4$/i, '.webm');
if (!fs.existsSync(src)) { console.error('arquivo ausente:', src); process.exit(1); }
execFileSync(ff, [
  '-y', '-loglevel', 'error', '-i', src,
  '-c:v', 'libvpx', '-crf', '30', '-b:v', '2M', '-deadline', 'good', '-cpu-used', '4',
  '-c:a', 'libvorbis', '-b:a', '128k', out,
], { stdio: 'inherit' });
console.log(`pronto: ${out} (${(fs.statSync(out).size / 1e6).toFixed(1)} MB)`);
