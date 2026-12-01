/**
 * PROJETO ZERO — environments/underground.js
 * CENARIO 2 — COMPLEXO SUBTERRANEO (camara do artefato).
 *
 * Perspectiva de tunel: arcos que recuam, piso gradeado, tubulacao, umidade,
 * feixes de luz vindos de respiros e a marca circular no chao.
 */

import { PALETTE } from '../core/config.js';
import { rgba, lerp, rng, noise1, TAU, fbm } from '../core/math.js';
import {
  W, H, skyGradient, radialGlow, fogBand, lightShaft, dustField, vignette,
  perspectiveGrid, floorDebris, techPanel, layer,
} from './common.js';

export function create(params = {}) {
  const groundY = params.groundY ?? 1450;
  const vanishX = params.vanishX ?? 520;
  const vanishY = params.vanishY ?? 880;
  const r = rng(params.seed ?? 808);
  const drips = [];
  for (let i = 0; i < 22; i++) drips.push({ x: r() * 1400 - 200, y: 200 + r() * 900, len: 20 + r() * 90, sp: 0.4 + r() * 1.4, ph: r() * 10 });
  const panels = [];
  for (let i = 0; i < 26; i++) panels.push({ x: r() * 1400 - 200, y: 700 + r() * 700, w: 40 + r() * 110, h: 30 + r() * 70, rot: (r() - 0.5) * 0.3 });

  function arches(ctx, t) {
    // arcos em profundidade: do fundo para frente
    for (let i = 6; i >= 0; i--) {
      const k = i / 6;
      const w = lerp(240, 1500, k);
      const h = lerp(180, 1180, k);
      const cx = lerp(vanishX, W * 0.5, k);
      const cy = lerp(vanishY, groundY - 220, k);
      const alpha = lerp(0.55, 0.12, k);
      ctx.strokeStyle = rgba('#22323f', alpha);
      ctx.lineWidth = lerp(6, 26, k);
      ctx.beginPath();
      ctx.moveTo(cx - w / 2, cy + h * 0.62);
      ctx.lineTo(cx - w / 2, cy - h * 0.1);
      ctx.quadraticCurveTo(cx, cy - h * 0.72, cx + w / 2, cy - h * 0.1);
      ctx.lineTo(cx + w / 2, cy + h * 0.62);
      ctx.stroke();
      // reforços internos
      ctx.strokeStyle = rgba(PALETTE.cyanDeep, alpha * 0.45);
      ctx.lineWidth = lerp(2, 7, k);
      ctx.beginPath();
      ctx.moveTo(cx - w / 2 + 8, cy + h * 0.5);
      ctx.lineTo(cx + w / 2 - 8, cy + h * 0.5);
      ctx.stroke();
    }
    // canos horizontais
    for (let i = 0; i < 4; i++) {
      const y = 760 + i * 90;
      ctx.strokeStyle = rgba('#1b2733', 0.8);
      ctx.lineWidth = 12 - i;
      ctx.beginPath();
      ctx.moveTo(-100, y);
      ctx.bezierCurveTo(W * 0.35, y - 20, W * 0.6, y + 20, W + 100, y - 10);
      ctx.stroke();
      ctx.strokeStyle = rgba('#2b3c4a', 0.35);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-100, y - 4);
      ctx.bezierCurveTo(W * 0.35, y - 24, W * 0.6, y + 16, W + 100, y - 14);
      ctx.stroke();
    }
  }

  function floor(ctx, t) {
    const g = ctx.createLinearGradient(0, groundY - 120, 0, H);
    g.addColorStop(0, '#080f15');
    g.addColorStop(0.4, '#050a0e');
    g.addColorStop(1, '#020507');
    ctx.fillStyle = g;
    ctx.fillRect(-W, groundY - 40, W * 3, H);
    perspectiveGrid(ctx, groundY - 30, H + 200, PALETTE.cyanDeep, 0.16, 12, 10, vanishX);
    floorDebris(ctx, groundY, { seed: 5, count: 36, color: '#0c1720', alpha: 0.7, height: 320 });
    // reflexo do artefato no piso
    const glowX = params.artifactX ?? 430;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [gx, gr, ga] of [[glowX, 620, 0.2], [-420, 480, 0.1]]) {
      const rg = ctx.createRadialGradient(gx, groundY + 40, 0, gx, groundY + 40, gr);
      rg.addColorStop(0, rgba(PALETTE.cyan, ga));
      rg.addColorStop(1, rgba(PALETTE.cyan, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(gx, groundY + 40, gr, gr * 0.28, 0, 0, TAU);
      ctx.fill();
    }
    // coluna de luz atmosferica sobre o dispositivo
    const col = ctx.createLinearGradient(glowX, groundY - 900, glowX, groundY);
    col.addColorStop(0, rgba(PALETTE.cyan, 0));
    col.addColorStop(0.75, rgba(PALETTE.cyan, 0.06));
    col.addColorStop(1, rgba(PALETTE.cyan, 0.14));
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(glowX - 130, groundY);
    ctx.lineTo(glowX - 60, groundY - 900);
    ctx.lineTo(glowX + 60, groundY - 900);
    ctx.lineTo(glowX + 130, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return {
    id: 'underground',
    name: 'Complexo Subterraneo',
    groundY,
    draw(ctx, { cam, t = 0 }) {
      layer(ctx, cam, 0.08);
      skyGradient(ctx, [[0, '#03070a'], [0.45, '#050d13'], [0.8, '#071318'], [1, '#040a0e']]);
      radialGlow(ctx, vanishX, vanishY, 700, PALETTE.cyanDeep, 0.24);
      ctx.restore();

      layer(ctx, cam, 0.3);
      // parede de fundo
      ctx.fillStyle = '#060d12';
      ctx.fillRect(-W, 0, W * 3, groundY + 100);
      ctx.restore();

      layer(ctx, cam, 0.5);
      arches(ctx, t);
      ctx.restore();

      layer(ctx, cam, 0.68);
      // nervuras do teto e tubulacao fina
      for (let i = 0; i < 6; i++) {
        const y = 60 + i * 120;
        ctx.strokeStyle = rgba('#1b2733', 0.75 - i * 0.08);
        ctx.lineWidth = 16 - i * 2;
        ctx.beginPath();
        ctx.moveTo(-200, y);
        ctx.lineTo(W + 200, y + 14);
        ctx.stroke();
        ctx.strokeStyle = rgba('#2b3c4a', 0.25);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-200, y - 9);
        ctx.lineTo(W + 200, y + 5);
        ctx.stroke();
      }
      // ventilacoes na parede
      for (let i = 0; i < 4; i++) {
        const vx = 120 + i * 260;
        const vy = 640;
        ctx.fillStyle = rgba('#070f15', 0.95);
        ctx.fillRect(vx, vy, 120, 70);
        ctx.strokeStyle = rgba('#24333f', 0.5);
        ctx.lineWidth = 1.5;
        ctx.strokeRect(vx, vy, 120, 70);
        for (let k = 0; k < 5; k++) {
          ctx.beginPath();
          ctx.moveTo(vx + 8, vy + 10 + k * 12);
          ctx.lineTo(vx + 112, vy + 10 + k * 12);
          ctx.stroke();
        }
      }
      // gotas caindo
      for (const d of drips) {
        const fall = ((t * d.sp + d.ph) % 3) / 3;
        const y = d.y + fall * 420;
        ctx.fillStyle = rgba(PALETTE.cyanPale, 0.35 * (1 - fall));
        ctx.fillRect(d.x, y, 2, d.len * (0.3 + fall));
      }
      // respiros com luz
      for (let i = 0; i < 3; i++) {
        const x = 180 + i * 380;
        lightShaft(ctx, x, 120, 50, 320, 900, PALETTE.cyanPale, 0.055, 0.03 * (i - 1));
      }
      ctx.restore();

      layer(ctx, cam, 1);
      floor(ctx, t);
      ctx.restore();

      // moldura de primeiro plano (arco escuro em volta do quadro)
      layer(ctx, cam, 1.16);
      const fg = ctx.createLinearGradient(0, 0, 0, H);
      fg.addColorStop(0, 'rgba(0,0,0,0.92)');
      fg.addColorStop(0.22, 'rgba(0,0,0,0.35)');
      fg.addColorStop(0.5, 'rgba(0,0,0,0)');
      fg.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = fg;
      ctx.fillRect(-W, 0, W * 3, 560);
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.ellipse(W / 2, -140, 760, 470, 0, 0, TAU);
      ctx.fill();
      // pilares laterais
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      ctx.fillRect(-260, 0, 300, H);
      ctx.fillRect(W - 60, 0, 320, H);
      ctx.restore();

      // atmosfera
      fogBand(ctx, groundY + 60, 340, PALETTE.fogBlue, 0.24, 4, t, 10);
      dustField(ctx, { seed: 29, t, count: 40, alpha: 0.14, speed: 0.35, color: PALETTE.cyanPale });
      vignette(ctx, 0.9);
    },
  };
}
