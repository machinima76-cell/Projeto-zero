#!/usr/bin/env node
/** PROJETO ZERO — scripts/probe.js : inspeciona os arquivos exportados. */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const req = createRequire(import.meta.url);
const ff = req('@ffmpeg-installer/ffmpeg').path;
const dir = path.resolve('exports');
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(mp4|webm|wav)$/i.test(f)) : [];
if (!files.length) { console.log('nenhum arquivo em exports/'); process.exit(0); }
for (const f of files) {
  const full = path.join(dir, f);
  const size = fs.statSync(full).size;
  let info = '';
  try {
    const out = execFileSync(ff, ['-i', full, '-hide_banner'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    info = out;
  } catch (e) {
    info = (e.stderr || '') + (e.stdout || '');
  }
  const dur = info.match(/Duration: ([\d:.]+)/)?.[1] || '?';
  const v = info.match(/Stream #\d+:\d+.*?: Video: ([^,]+), ([^,]+), (\d+x\d+), ([^,]+), ([\d.]+ fps)/);
  const a = info.match(/Stream #\d+:\d+.*?: Audio: ([^,]+), (\d+ Hz), (\w+)/);
  console.log(`\n  ${f}  (${(size / 1e6).toFixed(2)} MB, ${dur})`);
  if (v) console.log(`    vídeo: ${v[1]} ${v[2]} ${v[3]} ${v[5]}`);
  if (a) console.log(`    áudio: ${a[1]} ${a[2]} ${a[3]}`);
  if (!v && !a) console.log('    (sem streams detectados)');
}
