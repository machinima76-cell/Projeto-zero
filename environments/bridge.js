/**
 * PROJETO ZERO — environments/bridge.js
 * CENARIO 4 — PONTE SUSPENSA (noite, neblina densa).
 * Reservado para os proximos episodios; ja disponivel na interface.
 */

import { PALETTE } from '../core/config.js';
import { rgba, lerp, rng, noise1, TAU } from '../core/math.js';
import {
  W, H, skyGradient, radialGlow, fogBand, buildSkyline, drawSkyline,
  dustField, vignette, layer, sparkle,
} from './common.js';

export function create(params = {}) {
  const groundY = params.groundY ?? 1430;
  const far = buildSkyline({ seed: 404, baseY: groundY - 120, minH: 200, maxH: 620, width: 2600, count: 26 });
  const r = rng(909);
  const lamps = [];
  for (let i = 0; i < 10; i++) lamps.push({ x: -400 + i * 300, h: 220, on: i % 3 !== 1 });

  /** Cabo principal em catenaria entre duas torres. */
  function cablePath(ctx, x0, y0, x1, y1, sag, w, color) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag, x1, y1);
    ctx.stroke();
  }

  return {
    id: 'bridge',
    name: 'Ponte Suspensa',
    groundY,
    draw(ctx, { cam, t = 0 }) {
      layer(ctx, cam, 0.05);
      skyGradient(ctx, [[0, '#04070c'], [0.35, '#071019'], [0.62, '#0d1e2a'], [1, '#14293a']]);
      radialGlow(ctx, W * 0.3, H * 0.22, 700, '#2c6f92', 0.16);
      const sr = rng(3);
      for (let i = 0; i < 110; i++) {
        ctx.fillStyle = rgba('#e8f4ff', 0.04 + sr() * 0.14);
        ctx.fillRect(sr() * W * 1.4 - W * 0.2, sr() * H * 0.45, 2, 2);
      }
      ctx.restore();

      layer(ctx, cam, 0.1);
      drawSkyline(ctx, far, { color: '#081420', windowAlpha: 0.08, t, glow: 0.4 });
      fogBand(ctx, groundY - 60, 520, PALETTE.fogBlue, 0.34, 12, t, 26);
      ctx.restore();

      // torres
      layer(ctx, cam, 0.32);
      for (const tx of [-520, 780]) {
        const topY = 340;
        ctx.strokeStyle = '#050b11';
        ctx.lineWidth = 54;
        ctx.beginPath();
        ctx.moveTo(tx, groundY + 120);
        ctx.lineTo(tx - 10, topY);
        ctx.stroke();
        // travessas
        ctx.strokeStyle = rgba('#0d1a25', 0.9);
        ctx.lineWidth = 16;
        for (let i = 1; i <= 3; i++) {
          const y = lerp(topY, groundY, i / 4);
          ctx.beginPath();
          ctx.moveTo(tx - 40, y);
          ctx.lineTo(tx + 40, y);
          ctx.stroke();
        }
        // topo em H
        ctx.lineWidth = 26;
        ctx.beginPath();
        ctx.moveTo(tx - 90, topY + 40);
        ctx.lineTo(tx + 90, topY + 40);
        ctx.stroke();
      }
      ctx.restore();

      // cabos
      layer(ctx, cam, 0.5);
      cablePath(ctx, -520, 380, 780, 380, 520, 10, '#0a141d');
      cablePath(ctx, -520, 380, 780, 380, 560, 4, rgba('#16242f', 0.9));
      cablePath(ctx, -1600, 320, -520, 380, 380, 8, '#0a141d');
      cablePath(ctx, 780, 380, 2000, 320, 380, 8, '#0a141d');
      // pendurais
      for (let i = 0; i <= 22; i++) {
        const p = i / 22;
        const x = lerp(-520, 780, p);
        const y = 380 + 520 * 4 * p * (1 - p) * 0.5;
        ctx.strokeStyle = rgba('#101c26', 0.85);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, groundY - 30);
        ctx.stroke();
      }
      ctx.restore();

      // deck
      layer(ctx, cam, 1);
      const g = ctx.createLinearGradient(0, groundY - 90, 0, H);
      g.addColorStop(0, '#0a1118');
      g.addColorStop(0.35, '#070d12');
      g.addColorStop(1, '#020406');
      ctx.fillStyle = g;
      ctx.fillRect(-W, groundY - 70, W * 3, H);
      // tabuleiro
      ctx.fillStyle = '#0c151d';
      ctx.fillRect(-W, groundY - 66, W * 3, 20);
      ctx.strokeStyle = rgba(PALETTE.whiteDim, 0.05);
      ctx.lineWidth = 2;
      for (let x = -W; x < W * 2; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, groundY - 46);
        ctx.lineTo(x - 30, H);
        ctx.stroke();
      }
      // guarda-corpo
      ctx.strokeStyle = '#0b141b';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-W, groundY - 110);
      ctx.lineTo(W * 2, groundY - 110);
      ctx.stroke();
      ctx.lineWidth = 4;
      for (let x = -W; x < W * 2; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, groundY - 110);
        ctx.lineTo(x, groundY - 60);
        ctx.stroke();
      }
      // postes de luz
      for (const l of lamps) {
        ctx.strokeStyle = '#0a1117';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(l.x, groundY - 100);
        ctx.lineTo(l.x, groundY - 100 - l.h);
        ctx.stroke();
        if (l.on) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          radialGlow(ctx, l.x, groundY - 100 - l.h, 180, PALETTE.amber, 0.13);
          ctx.restore();
          ctx.fillStyle = rgba(PALETTE.amber, 0.85);
          ctx.fillRect(l.x - 9, groundY - 106 - l.h, 18, 7);
        }
      }
      ctx.restore();

      // neblina em primeiro plano
      layer(ctx, cam, 1.22);
      const fw = ctx.createLinearGradient(0, H * 0.62, 0, H);
      fw.addColorStop(0, 'rgba(10,22,32,0)');
      fw.addColorStop(1, 'rgba(12,26,38,0.75)');
      ctx.fillStyle = fw;
      ctx.fillRect(-W, H * 0.55, W * 3, H * 0.6);
      ctx.restore();

      fogBand(ctx, groundY - 260, 460, PALETTE.fogBlue, 0.3, 21, t, 34);
      dustField(ctx, { seed: 33, t, count: 34, alpha: 0.12, speed: 1.4, color: PALETTE.whiteDim });
      vignette(ctx, 0.88);
    },
  };
}
