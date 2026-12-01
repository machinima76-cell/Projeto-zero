#!/usr/bin/env node
/**
 * PROJETO ZERO — renderer/render-episode.js
 * Exporta um episodio completo para MP4 (video + audio).
 *
 *   node renderer/render-episode.js ep01
 *   node renderer/render-episode.js ep01 --scale=0.5 --from=0 --to=10
 *   node renderer/render-episode.js ep01 --crf=16 --preset=slow
 */
import path from 'node:path';
import fs from 'node:fs';
import { getEpisode } from '../episodes/index.js';
import { renderToMp4 } from './encode.js';
import { writeEpisodeAudio } from '../audio/mix.js';

const argv = process.argv.slice(2);
const epId = argv.find((a) => !a.startsWith('--')) || 'ep01';
const flag = (name, def) => {
  const found = argv.find((a) => a.startsWith(`--${name}=`));
  return found ? found.split('=')[1] : def;
};
const has = (name) => argv.includes(`--${name}`);

const parseJson = (name) => {
  const raw = flag(name, null);
  if (!raw) return undefined;
  try { return JSON.parse(raw); } catch { return undefined; }
};
const timing = parseJson('timing');
const cameraOverrides = parseJson('camera');
const ep = getEpisode(epId, { timing, camera: cameraOverrides });
const scale = parseFloat(flag('scale', '1'));
const from = parseFloat(flag('from', '0'));
const to = parseFloat(flag('to', String(ep.duration)));
const fps = parseInt(flag('fps', String(ep.fps)), 10);
const crf = parseInt(flag('crf', '19'), 10);
const preset = flag('preset', 'veryfast');
const name = flag('name', `${ep.series.replace(/\s+/g, '_')}_${String(ep.number).padStart(2, '0')}_${ep.title.replace(/\s+/g, '_')}`);

console.log(`\n  PROJETO ZERO — renderizando ${ep.id.toUpperCase()} "${ep.title}"`);
console.log(`  ${(to - from).toFixed(1)}s @ ${fps}fps  escala ${scale}  crf ${crf}  preset ${preset}\n`);

// 1. audio
let audioPath = null;
if (!has('no-audio')) {
  const ap = path.resolve(`exports/audio/${ep.id}_mix.wav`);
  const force = has('rebuild-audio') || !fs.existsSync(ap);
  if (force) {
    process.stdout.write('  mixando audio... ');
    const t0 = Date.now();
    const res = writeEpisodeAudio(ep, ap);
    console.log(`ok (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    if (res.report.missing.length) console.log(`  aviso: vozes ausentes: ${res.report.missing.join(', ')}`);
  } else {
    console.log(`  audio: ${path.basename(ap)}`);
  }
  audioPath = ap;
}

// 2. video
const outPath = path.resolve(`exports/${name}.mp4`);
let last = 0;
const t0 = Date.now();
const res = await renderToMp4(ep, {
  outPath,
  audioPath,
  scale,
  fps,
  from,
  to,
  crf,
  preset,
  onProgress: (p) => {
    const now = Date.now();
    if (now - last < 500) return;
    last = now;
    const pct = ((p.frame / p.total) * 100).toFixed(1);
    const eta = p.fps > 0 ? ((p.total - p.frame) / p.fps).toFixed(0) : '?';
    process.stdout.write(`\r  ${pct.padStart(5)}%  quadro ${p.frame}/${p.total}  ${p.fps.toFixed(1)} fps  restam ${eta}s   `);
  },
});

console.log(`\n\n  pronto: ${res.path}`);
console.log(`  ${res.width}x${res.height}  ${res.frames} quadros  ${(res.bytes / 1e6).toFixed(1)} MB  em ${((Date.now() - t0) / 1000).toFixed(0)}s`);
if (res.audio) console.log('  audio: AAC 192 kbps');
