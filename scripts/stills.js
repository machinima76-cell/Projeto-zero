#!/usr/bin/env node
/**
 * PROJETO ZERO — scripts/stills.js
 * Renderiza quadros estaticos do episodio para inspecao visual.
 *   node scripts/stills.js ep01 3.5 12 23.2
 *   node scripts/stills.js ep01 --sheet            (folha de contato)
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { getEpisode } from '../episodes/index.js';
import { drawFrame } from '../renderer/pipeline.js';
import { VIDEO } from '../core/config.js';

const FONTS = ['orbitron-700', 'orbitron-500', 'rajdhani-400', 'rajdhani-500', 'rajdhani-600'];
export function registerFonts() {
  for (const f of FONTS) {
    const family = f.startsWith('orbitron') ? 'Orbitron' : 'Rajdhani';
    try { GlobalFonts.registerFromPath(new URL(`../interface/fonts/${f}.ttf`, import.meta.url).pathname, family); } catch (e) {}
  }
}

registerFonts();
const args = process.argv.slice(2);
const epId = args[0] || 'ep01';
const ep = getEpisode(epId);
const outDir = path.resolve('exports/stills');
fs.mkdirSync(outDir, { recursive: true });

const canvas = createCanvas(VIDEO.width, VIDEO.height);
const ctx = canvas.getContext('2d');

function renderAt(t) {
  const frame = ep.sample(t);
  drawFrame(ctx, frame);
  return canvas.toBuffer('image/png');
}

if (args.includes('--sheet')) {
  const times = [0.8, 3.0, 5.5, 8.6, 11.5, 15.0, 18.5, 21.2, 23.2, 24.6, 26.5, 29.5, 33.0, 36.0, 38.0, 41.2, 43.5, 46.5, 50.0, 54.0, 58.5, 63.0, 67.0, 73.8];
  const cols = 6, rows = Math.ceil(times.length / cols);
  const tw = 300, th = 533;
  const sheet = createCanvas(cols * tw, rows * th + 40);
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#05070a'; sctx.fillRect(0, 0, sheet.width, sheet.height);
  times.forEach((t, i) => {
    renderAt(t);
    const x = (i % cols) * tw, y = Math.floor(i / cols) * th;
    sctx.drawImage(canvas, x, y, tw, th);
    sctx.fillStyle = 'rgba(0,0,0,0.7)'; sctx.fillRect(x, y + th - 26, 90, 26);
    sctx.fillStyle = '#7de6ff'; sctx.font = '18px Orbitron'; sctx.textAlign = 'left';
    sctx.fillText(t.toFixed(1) + 's', x + 8, y + th - 8);
    sctx.strokeStyle = 'rgba(80,120,150,0.3)'; sctx.strokeRect(x, y, tw, th);
  });
  const p = path.join(outDir, `${epId}_sheet.png`);
  fs.writeFileSync(p, sheet.toBuffer('image/png'));
  console.log('folha de contato:', p);
} else {
  const times = args.slice(1).map(Number).filter((n) => !Number.isNaN(n));
  const list = times.length ? times : [3, 15, 24, 41, 54, 67];
  for (const t of list) {
    const buf = renderAt(t);
    const p = path.join(outDir, `${epId}_${t.toFixed(2)}s.png`);
    fs.writeFileSync(p, buf);
    console.log('quadro:', p);
  }
}
