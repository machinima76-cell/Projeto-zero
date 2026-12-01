#!/usr/bin/env node
/**
 * PROJETO ZERO — scripts/render-ffmpeg.js
 * Montagem do episodio 100% explicita com FFmpeg:
 *
 *   1) o motor desenha cada quadro e salva PNG (image2)
 *   2) ffmpeg le a sequencia:  -framerate 24 -i frames/%05d.png
 *   3) ffmpeg codifica:        -c:v libx264 -pix_fmt yuv420p -movflags +faststart
 *      e muxa o audio:         -i ep01_mix.wav -c:a aac -b:a 192k -shortest
 *
 * Uso:
 *   node scripts/render-ffmpeg.js ep01 [--scale=1] [--crf=18] [--preset=slow]
 *                                      [--from=0] [--to=75] [--name=saida]
 *                                      [--keep-frames] [--audio=arquivo.wav]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync, spawn } from 'node:child_process';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { VIDEO } from '../core/config.js';
import { getEpisode } from '../episodes/index.js';
import { drawFrame } from '../renderer/pipeline.js';
import { ffmpegBin } from '../renderer/encode.js';

const argv = process.argv.slice(2);
const epId = argv[0] && !argv[0].startsWith('--') ? argv[0] : 'ep01';
const flag = (name, def = null) => {
  const hit = argv.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
  if (!hit) return def;
  const i = hit.indexOf('=');
  return i === -1 ? true : hit.slice(i + 1);
};

const scale = parseFloat(flag('scale', '1'));
const crf = String(flag('crf', '18'));
const preset = String(flag('preset', 'slow'));
const name = String(flag('name', 'PROJETO_ZERO_EP01'));
const keepFrames = !!flag('keep-frames', null);
const from = parseFloat(flag('from', '0'));
const ep = getEpisode(epId);
const to = parseFloat(flag('to', String(ep.duration)));

const W = Math.round(VIDEO.width * scale);
const H = Math.round(VIDEO.height * scale);
const FPS = ep.fps;
const totalFrames = Math.round((to - from) * FPS);

const ROOT = path.resolve('.');
const framesDir = path.join(ROOT, 'exports', '.frames');
const outPath = path.join(ROOT, 'exports', `${name}.mp4`);
let audioPath = flag('audio', null);
if (!audioPath) {
  const mix = path.join(ROOT, 'exports', 'audio', `${epId}_mix.wav`);
  if (fs.existsSync(mix)) audioPath = mix;
}

for (const [f, fam] of [['orbitron-700', 'Orbitron'], ['orbitron-500', 'Orbitron'], ['rajdhani-400', 'Rajdhani'], ['rajdhani-500', 'Rajdhani'], ['rajdhani-600', 'Rajdhani']]) {
  const p = path.join(ROOT, 'interface', 'fonts', `${f}.ttf`);
  if (fs.existsSync(p)) GlobalFonts.registerFromPath(p, fam);
}

fs.rmSync(framesDir, { recursive: true, force: true });
fs.mkdirSync(framesDir, { recursive: true });

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

console.log(`\n  FFmpeg: ${ffmpegBin()}`);
console.log(`  EP ${epId} · ${W}x${H} · ${FPS} fps · ${totalFrames} quadros (${from}s → ${to}s)`);
console.log(`  frames: ${path.relative(ROOT, framesDir)}   audio: ${audioPath ? path.relative(ROOT, audioPath) : 'sem audio'}\n`);

const t0 = Date.now();
for (let i = 0; i < totalFrames; i++) {
  const t = from + i / FPS;
  drawFrame(ctx, ep.sample(t));
  const file = path.join(framesDir, `${String(i).padStart(5, '0')}.png`);
  fs.writeFileSync(file, canvas.toBuffer('image/png'));
  if (i % 60 === 0 || i === totalFrames - 1) {
    const el = (Date.now() - t0) / 1000;
    const rate = (i + 1) / Math.max(el, 0.001);
    const eta = Math.round((totalFrames - i - 1) / Math.max(rate, 0.001));
    process.stdout.write(`\r  desenhando ${i + 1}/${totalFrames}  ${rate.toFixed(1)} q/s  restam ${eta}s      `);
  }
}
console.log(`\n  quadros prontos em ${((Date.now() - t0) / 1000).toFixed(1)}s\n`);

const args = [
  '-y', '-hide_banner', '-loglevel', 'warning',
  '-framerate', String(FPS),
  '-i', path.join(framesDir, '%05d.png'),
];
if (audioPath) args.push('-i', audioPath);
args.push(
  '-c:v', 'libx264', '-preset', preset, '-crf', crf,
  '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.2',
  '-g', String(FPS * 2), '-bf', '2',
  '-movflags', '+faststart',
);
if (audioPath) args.push('-c:a', 'aac', '-b:a', '192k', '-ar', '44100', '-ac', '2', '-shortest');
args.push(outPath);

console.log('  ffmpeg ' + args.join(' ').replace(process.cwd() + '/', '') + '\n');
const ff = spawnSync(ffmpegBin(), args, { stdio: 'inherit' });
if (ff.status !== 0) {
  console.error('ffmpeg falhou com codigo', ff.status);
  process.exit(1);
}

if (!keepFrames) fs.rmSync(framesDir, { recursive: true, force: true });

const size = fs.statSync(outPath).size;
console.log(`\n  pronto: ${path.relative(ROOT, outPath)}  ${(size / 1e6).toFixed(1)} MB  ${totalFrames} quadros\n`);
