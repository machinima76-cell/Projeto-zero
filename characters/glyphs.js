/**
 * PROJETO ZERO — characters/glyphs.js
 * Simbolos geometricos do peito dos personagens. Vetoriais, reutilizaveis e
 * desenhados no mesmo sistema de coordenadas local do tronco.
 */

import { PALETTE } from '../core/config.js';
import { rgba } from '../core/math.js';

/** Executa o tracado de um simbolo (sem preencher/pintar). */
export function glyphPath(ctx, code, size) {
  const s = size;
  ctx.beginPath();
  switch (code) {
    case 'madson': {
      // Hexagono + triangulo interno + duas asas (tecnologia / visao)
      const r = s * 0.5;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i - Math.PI / 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.moveTo(0, -s * 0.22);
      ctx.lineTo(s * 0.26, s * 0.2);
      ctx.lineTo(-s * 0.26, s * 0.2);
      ctx.closePath();
      ctx.moveTo(-s * 0.5, -s * 0.62);
      ctx.lineTo(-s * 0.2, -s * 0.86);
      ctx.moveTo(s * 0.5, -s * 0.62);
      ctx.lineTo(s * 0.2, -s * 0.86);
      break;
    }
    case 'vektor': {
      const w = s * 0.5;
      const h = s * 0.62;
      ctx.moveTo(-w, -h);
      ctx.lineTo(0, h * 0.15);
      ctx.lineTo(w, -h);
      ctx.lineTo(w * 0.52, h);
      ctx.lineTo(0, h * 0.5);
      ctx.lineTo(-w * 0.52, h);
      ctx.closePath();
      break;
    }
    case 'nex': {
      // nucleo circular + orbitais
      ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2);
      const ring = s * 0.46;
      for (let i = 0; i < 3; i++) {
        const a0 = (Math.PI * 2 * i) / 3 + 0.25;
        ctx.moveTo(Math.cos(a0) * ring, Math.sin(a0) * ring);
        ctx.arc(0, 0, ring, a0, a0 + 0.9);
      }
      break;
    }
    case 'zero': {
      ctx.arc(0, 0, s * 0.46, 0, Math.PI * 2);
      ctx.moveTo(0, -s * 0.62);
      ctx.lineTo(0, s * 0.62);
      ctx.moveTo(-s * 0.2, -s * 0.3);
      ctx.lineTo(s * 0.2, s * 0.3);
      break;
    }
    default:
      ctx.arc(0, 0, s * 0.4, 0, Math.PI * 2);
  }
  ctx.closePath();
}

/**
 * Desenha o simbolo com brilho.
 * `energy` (0..1) modula a intensidade — usado em piscadas e pulso do nucleo.
 */
export function drawGlyph(ctx, code, { x, y, size, angle = 0, color, energy = 1, lineWidth = 3 }) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const col = color || (code === 'vektor' ? PALETTE.red : PALETTE.cyan);
  ctx.lineWidth = lineWidth;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(col, 0.9 * energy + 0.1);
  ctx.shadowColor = rgba(col, 0.85 * energy);
  ctx.shadowBlur = 14 * (0.5 + energy);
  glyphPath(ctx, code, size);
  ctx.stroke();
  // miolo luminoso
  ctx.shadowBlur = 24 * energy;
  ctx.strokeStyle = rgba('#ffffff', 0.28 * energy);
  ctx.lineWidth = Math.max(1, lineWidth * 0.4);
  glyphPath(ctx, code, size * 0.98);
  ctx.stroke();
  ctx.restore();
}
