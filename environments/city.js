/**
 * PROJETO ZERO — environments/city.js
 * CENARIO 1 — CIDADE DE VERTICE (abandonada, noite).
 *
 * Camadas independentes (profundidade):
 *  0.00  ceu / lua / bruma alta
 *  0.10  skyline distante
 *  0.28  skyline medio com janelas apagadas
 *  0.50  predios proximos (escala grande, contraste baixo)
 *  0.72  mobiliario urbano: postes, fios, placas
 *  1.00  calcada e asfalto molhado (plano dos personagens)
 *  1.14  entulho em primeiro plano (enquadramento)
 */

import { PALETTE } from '../core/config.js';
import { rgba, lerp, rng, noise1, TAU, clamp01 } from '../core/math.js';
import {
  W, H, skyGradient, radialGlow, fogBand, buildSkyline, drawSkyline,
  lightShaft, wetReflection, dustField, floorDebris, vignette, sparkle, techPanel, layer,
} from './common.js';

export function create(params = {}) {
  const groundY = params.groundY ?? 1450;
  const far = buildSkyline({ seed: 21, baseY: groundY - 260, minH: 260, maxH: 900, width: 2600, count: 30 });
  const mid = buildSkyline({ seed: 77, baseY: groundY - 120, minH: 300, maxH: 1150, width: 2800, count: 24 });
  const near = buildSkyline({ seed: 133, baseY: groundY + 40, minH: 420, maxH: 1500, width: 3000, count: 12 });
  const r = rng(4242);

  // postes de luz
  const lamps = [];
  for (let i = 0; i < 9; i++) {
    lamps.push({
      x: -900 + i * 360 + r() * 120,
      h: 520 + r() * 90,
      alive: i === 4,
      flick: r(),
    });
  }
  // entulho em primeiro plano
  const rubble = [];
  for (let i = 0; i < 12; i++) {
    const left = i % 2 === 0;
    rubble.push({
      x: left ? -340 + r() * 330 : W - 120 + r() * 360,
      w: 120 + r() * 190,
      h: 40 + r() * 120,
      seed: r() * 100,
    });
  }
  // poças
  const puddles = [];
  for (let i = 0; i < 7; i++) {
    puddles.push({ x: r() * 2200 - 560, y: groundY + 60 + r() * 340, w: 120 + r() * 300, h: 16 + r() * 34 });
  }

  function drawLamp(ctx, l, t) {
    const topY = groundY - l.h;
    ctx.strokeStyle = '#0a1119';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(l.x, groundY + 10);
    ctx.lineTo(l.x, topY);
    ctx.quadraticCurveTo(l.x, topY - 34, l.x + 58, topY - 34);
    ctx.stroke();
    ctx.fillStyle = '#0d1620';
    ctx.beginPath();
    ctx.ellipse(l.x + 66, topY - 32, 22, 10, 0.2, 0, TAU);
    ctx.fill();
    if (l.alive) {
      const flick = 0.72 + 0.28 * Math.sin(t * 13 + l.flick * 20) * (noise1(t * 3, 4) > 0.2 ? 1 : 0.2);
      const g = ctx.createRadialGradient(l.x + 66, topY - 26, 0, l.x + 66, topY - 26, 420 * flick);
      g.addColorStop(0, rgba(PALETTE.cyanPale, 0.5 * flick));
      g.addColorStop(0.2, rgba(PALETTE.cyan, 0.16 * flick));
      g.addColorStop(1, rgba(PALETTE.cyan, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(l.x + 66, topY - 26, 420 * flick, 0, TAU);
      ctx.fill();
      lightShaft(ctx, l.x + 66, topY - 20, 40, 300, groundY - topY + 40, PALETTE.cyanPale, 0.07 * flick, 0.06);
    }
  }

  function drawGround(ctx, t) {
    // asfalto
    const g = ctx.createLinearGradient(0, groundY - 40, 0, H + 200);
    g.addColorStop(0, '#0a1219');
    g.addColorStop(0.35, '#070d13');
    g.addColorStop(1, '#03060a');
    ctx.fillStyle = g;
    ctx.fillRect(-W, groundY - 60, W * 3, H * 2);
    // meio-fio
    ctx.fillStyle = '#101b24';
    ctx.fillRect(-W, groundY - 58, W * 3, 12);
    ctx.fillStyle = rgba(PALETTE.cyanDeep, 0.25);
    ctx.fillRect(-W, groundY - 47, W * 3, 2);
    // linha central quebrada
    ctx.strokeStyle = rgba(PALETTE.whiteDim, 0.06);
    ctx.lineWidth = 8;
    ctx.setLineDash([70, 90]);
    ctx.beginPath();
    ctx.moveTo(-W, groundY + 250);
    ctx.lineTo(W * 2, groundY + 250);
    ctx.stroke();
    ctx.setLineDash([]);
    // poças com reflexo
    for (const p of puddles) {
      const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.w);
      rg.addColorStop(0, rgba(PALETTE.cyanDeep, 0.16));
      rg.addColorStop(0.7, rgba(PALETTE.cyanDeep, 0.06));
      rg.addColorStop(1, rgba(PALETTE.cyanDeep, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.w, p.h, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.05 + 0.03 * Math.sin(t * 2 + p.x));
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, p.w * 0.8, p.h * 0.7, 0, 0, TAU);
      ctx.stroke();
    }
    floorDebris(ctx, groundY + 20, { seed: 31, count: 60, color: '#0e1822', alpha: 0.7, height: 420 });
  }

  return {
    id: 'city',
    name: 'Cidade de Vertice',
    groundY,
    draw(ctx, { cam, t = 0 }) {
      // ---- ceu
      layer(ctx, cam, 0);
      skyGradient(ctx, [
        [0, '#04070c'], [0.28, '#061019'], [0.55, '#0a1c28'], [0.74, '#102c3a'], [1, '#16323f'],
      ]);
      radialGlow(ctx, W * 0.72, H * 0.18, 760, '#2a6f8c', 0.16);
      radialGlow(ctx, W * 0.72, H * 0.18, 190, '#cfe9f5', 0.10);
      // estrelas tênues
      const sr = rng(9);
      for (let i = 0; i < 90; i++) {
        const x = sr() * W * 1.4 - W * 0.2;
        const y = sr() * H * 0.5;
        ctx.fillStyle = rgba('#dfefff', 0.05 + sr() * 0.16);
        ctx.fillRect(x, y, 2, 2);
      }
      // lua
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      radialGlow(ctx, W * 0.72, H * 0.15, 260, '#9fd8ef', 0.10);
      ctx.fillStyle = 'rgba(215,238,250,0.16)';
      ctx.beginPath();
      ctx.arc(W * 0.72, H * 0.15, 62, 0, TAU);
      ctx.fill();
      ctx.restore();
      // brilho do horizonte (poluicao luminosa da cidade morta)
      const horizon = ctx.createLinearGradient(0, groundY - 620, 0, groundY - 120);
      horizon.addColorStop(0, 'rgba(30,86,110,0)');
      horizon.addColorStop(0.7, 'rgba(30,86,110,0.16)');
      horizon.addColorStop(1, 'rgba(24,64,84,0.06)');
      ctx.fillStyle = horizon;
      ctx.fillRect(-W, groundY - 620, W * 3, 500);
      ctx.restore();

      // ---- skyline distante
      layer(ctx, cam, 0.1);
      drawSkyline(ctx, far, { color: '#0a1a26', windowAlpha: 0.06, t, glow: 0.3, heightScale: 1.1 });
      fogBand(ctx, groundY - 220, 420, PALETTE.fogBlue, 0.3, 3, t, 22);
      ctx.restore();

      // ---- skyline medio
      layer(ctx, cam, 0.28);
      drawSkyline(ctx, mid, { color: '#07131d', windowAlpha: 0.10, t, glow: 0.45 });
      // letreiro neon quebrado
      ctx.save();
      const nx = 700;
      const ny = groundY - 620;
      const on = noise1(t * 2.2, 8) > 0.25 ? 1 : 0.25;
      ctx.strokeStyle = rgba(PALETTE.cyan, 0.5 * on);
      ctx.lineWidth = 3;
      ctx.strokeRect(nx, ny, 190, 74);
      ctx.fillStyle = rgba(PALETTE.cyan, 0.10 * on);
      ctx.fillRect(nx, ny, 190, 74);
      ctx.fillStyle = rgba(PALETTE.cyanPale, 0.75 * on);
      ctx.font = '700 34px Orbitron';
      ctx.textAlign = 'center';
      ctx.fillText('VERTICE', nx + 95, ny + 50);
      ctx.restore();
      fogBand(ctx, groundY - 120, 320, PALETTE.fogBlue, 0.26, 7, t, 16);
      ctx.restore();

      // ---- predios proximos
      layer(ctx, cam, 0.5);
      drawSkyline(ctx, near, { color: '#040c14', windowAlpha: 0.16, t, glow: 0.7 });
      // fios de energia
      ctx.strokeStyle = rgba('#02060a', 0.9);
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const y0 = groundY - 700 + i * 90;
        ctx.beginPath();
        ctx.moveTo(-W * 0.3, y0);
        ctx.quadraticCurveTo(W * 0.5, y0 + 150 + i * 30, W * 1.3, y0 - 30);
        ctx.stroke();
      }
      ctx.restore();

      // ---- mobiliario urbano
      layer(ctx, cam, 0.72);
      for (const l of lamps) drawLamp(ctx, l, t);
      // placa de rua torta
      ctx.save();
      // poste da placa
      ctx.strokeStyle = '#0b131b';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(300, groundY + 10);
      ctx.lineTo(300, groundY - 420);
      ctx.stroke();
      ctx.translate(300, groundY - 330);
      ctx.rotate(-0.08);
      techPanel(ctx, -90, -46, 180, 92, { fill: 'rgba(6,12,18,0.92)', stroke: PALETTE.cyanDeep, alpha: 0.35, cut: 10 });
      ctx.fillStyle = rgba(PALETTE.whiteDim, 0.28);
      ctx.font = '500 22px Rajdhani';
      ctx.textAlign = 'center';
      ctx.fillText('SETOR 07', 0, -6);
      ctx.font = '400 15px Rajdhani';
      ctx.fillStyle = rgba(PALETTE.whiteDim, 0.16);
      ctx.fillText('AREA INTERDITADA', 0, 22);
      ctx.restore();
      ctx.restore();

      // ---- calcada / asfalto
      layer(ctx, cam, 1);
      drawGround(ctx, t);
      ctx.restore();

      // ---- primeiro plano (entulho)
      layer(ctx, cam, 1.14);
      for (const b of rubble) {
        const grd = ctx.createLinearGradient(b.x, groundY, b.x, groundY - b.h);
        grd.addColorStop(0, 'rgba(2,5,9,0.98)');
        grd.addColorStop(1, 'rgba(4,10,16,0.9)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.moveTo(b.x, groundY + 320);
        ctx.lineTo(b.x - b.w * 0.08, groundY + 60);
        ctx.lineTo(b.x + b.w * 0.3, groundY - b.h);
        ctx.lineTo(b.x + b.w * 0.72, groundY - b.h * 0.45);
        ctx.lineTo(b.x + b.w * 1.02, groundY + 70);
        ctx.lineTo(b.x + b.w * 1.1, groundY + 320);
        ctx.closePath();
        ctx.fill();
        if (b.seed > 40) {
          ctx.fillStyle = rgba(PALETTE.cyan, 0.07);
          ctx.fillRect(b.x + b.w * 0.34, groundY - b.h, 2, b.h * 0.9);
        }
      }
      // umidade no chao em primeiro plano
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(-W, H - 120, W * 3, 220);
      ctx.restore();

      // ---- atmosfera
      dustField(ctx, { seed: 17, t, count: 46, alpha: 0.16, speed: 0.5 });
      const heat = ctx.createLinearGradient(0, 0, 0, H);
      heat.addColorStop(0, 'rgba(0,0,0,0.35)');
      heat.addColorStop(0.4, 'rgba(0,0,0,0)');
      heat.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = heat;
      ctx.fillRect(0, 0, W, H);
      vignette(ctx, 0.85);
    },
  };
}
