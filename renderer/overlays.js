/**
 * PROJETO ZERO — renderer/overlays.js
 * Camada de tela: legendas, titulos, HUD da ORDEM, cartelas e letterbox.
 * Desenhada DEPOIS da camera (coordenadas de tela).
 */

import { VIDEO, PALETTE, SAFE_AREA, FONT } from '../core/config.js';
import { rgba, clamp01, lerp, ease, TAU } from '../core/math.js';

const W = VIDEO.width;
const H = VIDEO.height;

/** Letreiro de abertura. */
export function drawTitleCard(ctx, t, { from, to, title = 'PROJETO ZERO', subtitle = 'O SINAL' }) {
  const p = clamp01((t - from) / (to - from));
  if (p <= 0 || p >= 1) return;
  const fadeIn = clamp01(p / 0.18);
  const fadeOut = clamp01((1 - p) / 0.22);
  const a = Math.min(fadeIn, fadeOut);
  ctx.save();
  ctx.globalAlpha = a;
  // linha superior
  ctx.strokeStyle = rgba(PALETTE.cyan, 0.8);
  ctx.lineWidth = 2;
  const lineW = 420 * ease('outQuart', clamp01(p / 0.35));
  ctx.beginPath();
  ctx.moveTo(W / 2 - lineW / 2, H * 0.42);
  ctx.lineTo(W / 2 + lineW / 2, H * 0.42);
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.white;
  ctx.font = `700 86px ${FONT.display}`;
  ctx.shadowColor = rgba(PALETTE.cyan, 0.9);
  ctx.shadowBlur = 40;
  ctx.fillText(title, W / 2, H * 0.42 - 34);
  ctx.shadowBlur = 14;
  ctx.fillStyle = rgba(PALETTE.cyanPale, 0.95);
  ctx.font = `500 34px ${FONT.display}`;
  ctx.fillText(subtitle, W / 2, H * 0.42 + 74);
  ctx.restore();
}

/** Legenda / narracao na area segura inferior. */
export function drawSubtitle(ctx, text, t, { from, to, kind = 'narration', speaker = '' }) {
  const p = clamp01((t - from) / (to - from));
  if (p <= 0 || p >= 1 || !text) return;
  const fadeIn = clamp01(p / 0.12);
  const fadeOut = clamp01((1 - p) / 0.12);
  const a = Math.min(fadeIn, fadeOut);
  const isVoice = kind === 'dialogue' || kind === 'voice';
  const color = kind === 'voice' ? PALETTE.cyan : kind === 'dialogue' ? PALETTE.red : PALETTE.white;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  const baseY = H - SAFE_AREA.bottom + 40;
  // placa de fundo sutil
  ctx.font = `500 ${isVoice ? 44 : 42}px ${FONT.text}`;
  const lines = wrapText(ctx, text, W - 190);
  const lineH = 54;
  const boxH = lines.length * lineH + 46;
  const g = ctx.createLinearGradient(0, baseY - boxH, 0, baseY + 30);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.55)');
  g.addColorStop(1, 'rgba(0,0,0,0.75)');
  ctx.fillStyle = g;
  ctx.fillRect(0, baseY - boxH, W, boxH + 40);

  if (speaker) {
    ctx.font = `600 24px ${FONT.display}`;
    ctx.fillStyle = rgba(color, 0.9);
    ctx.fillText(speaker, W / 2, baseY - boxH + 34);
  }
  ctx.font = `${isVoice ? 500 : 500} 44px ${FONT.text}`;
  ctx.fillStyle = rgba(kind === 'narration' ? PALETTE.white : color, 0.96);
  ctx.shadowColor = 'rgba(0,0,0,0.9)';
  ctx.shadowBlur = 12;
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, baseY - boxH + 78 + i * lineH + (speaker ? 26 : 0));
  });
  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const test = cur ? cur + ' ' + w : w;
    if (ctx.measureText(test).width > maxWidth && cur) {
      lines.push(cur);
      cur = w;
    } else cur = test;
  }
  if (cur) lines.push(cur);
  return lines;
}

/** Cartela final "CONTINUA". */
export function drawContinue(ctx, t, { from }) {
  const p = clamp01((t - from) / 1.4);
  if (p <= 0) return;
  ctx.save();
  ctx.globalAlpha = ease('outQuad', clamp01(p * 1.6));
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.white;
  ctx.font = `700 54px ${FONT.display}`;
  ctx.shadowColor = rgba(PALETTE.cyan, 0.7);
  ctx.shadowBlur = 26;
  ctx.fillText('CONTINUA', W / 2, H * 0.5);
  // linha de dados
  ctx.shadowBlur = 0;
  ctx.fillStyle = rgba(PALETTE.cyan, 0.55 * (0.5 + 0.5 * Math.sin(t * 6)));
  ctx.fillRect(W / 2 - 120, H * 0.5 + 34, 240 * ease('inOutQuad', clamp01((p - 0.3) / 0.5)), 2);
  ctx.restore();
}

/** HUD da ORDEM (canto superior): leitura de alvo, coordenadas, alerta. */
export function drawOrderHud(ctx, t, { active = true, alert = 0, target = 'ALVO: DESCONHECIDO', coords = 'S-07 / 44.21 / -12.90' }) {
  if (!active) return;
  const a = 0.9;
  ctx.save();
  ctx.globalAlpha = a;
  const x = 54;
  const y = 92;
  ctx.strokeStyle = rgba(PALETTE.red, 0.55);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 300, y);
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + 70);
  ctx.stroke();
  ctx.font = `600 22px ${FONT.display}`;
  ctx.fillStyle = rgba(PALETTE.red, 0.9);
  ctx.fillText('ORDEM // ATIVO', x + 6, y + 30);
  ctx.font = `500 26px ${FONT.text}`;
  ctx.fillStyle = rgba(PALETTE.whiteDim, 0.85);
  ctx.fillText(target, x + 6, y + 62);
  ctx.font = `400 20px ${FONT.text}`;
  ctx.fillStyle = rgba(PALETTE.whiteDim, 0.45);
  ctx.fillText(coords, x + 6, y + 92);
  // barra de varredura
  const sx = W - 54 - 220;
  ctx.strokeStyle = rgba(PALETTE.red, 0.3);
  ctx.beginPath();
  ctx.moveTo(sx, y);
  ctx.lineTo(W - 54, y);
  ctx.stroke();
  const sweep = (Math.sin(t * 2.2) * 0.5 + 0.5) * 220;
  ctx.fillStyle = rgba(PALETTE.red, 0.85);
  ctx.fillRect(sx + sweep, y - 3, 3, 14);
  if (alert > 0) {
    ctx.globalAlpha = alert * (0.55 + 0.45 * Math.sin(t * 12));
    ctx.fillStyle = rgba(PALETTE.red, 0.9);
    ctx.font = `700 30px ${FONT.display}`;
    ctx.textAlign = 'right';
    ctx.fillText('ALERTA', W - 54, y + 68);
  }
  ctx.restore();
}

/** Letterbox cinematografico (opcional por cena). */
export function drawLetterbox(ctx, ratio = 0.055) {
  const h = H * ratio;
  ctx.save();
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, h);
  ctx.fillRect(0, H - h, W, h);
  ctx.restore();
}

/** Vinheta adicional + aberracao cromatica simulada (bordas). */
export function drawChromaticEdge(ctx, amount = 1) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.34, W / 2, H / 2, H * 0.62);
  g.addColorStop(0, rgba(PALETTE.cyan, 0));
  g.addColorStop(1, rgba('#0a4a66', 0.18 * amount));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, H * 0.66);
  r.addColorStop(0, rgba(PALETTE.red, 0));
  r.addColorStop(1, rgba('#5a0a12', 0.12 * amount));
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/** Texto central de capitulo / local. */
export function drawLocationTag(ctx, text, t, { from, to, sub = '' }) {
  const p = clamp01((t - from) / (to - from));
  if (p <= 0 || p >= 1) return;
  const a = Math.min(clamp01(p / 0.15), clamp01((1 - p) / 0.2)) * 0.85;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'left';
  ctx.font = `600 26px ${FONT.display}`;
  ctx.fillStyle = rgba(PALETTE.cyanPale, 0.85);
  ctx.fillText(text, 60, H * 0.17);
  ctx.fillStyle = rgba(PALETTE.cyan, 0.4);
  ctx.fillRect(60, H * 0.17 + 12, 90, 2);
  if (sub) {
    ctx.font = `400 24px ${FONT.text}`;
    ctx.fillStyle = rgba(PALETTE.whiteDim, 0.5);
    ctx.fillText(sub, 60, H * 0.17 + 46);
  }
  ctx.restore();
}

/** Desenha todas as camadas de overlay de um quadro. */
export function drawOverlays(ctx, overlay, t) {
  if (!overlay) return;
  for (const tag of overlay.tags || []) drawLocationTag(ctx, tag.text, t, tag);
  for (const card of overlay.titles || []) drawTitleCard(ctx, t, { ...card });
  if (overlay.hud) drawOrderHud(ctx, t, overlay.hud);
  for (const sub of overlay.subtitles || []) drawSubtitle(ctx, sub.text, t, sub);
}
