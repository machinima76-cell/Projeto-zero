/**
 * PROJETO ZERO — environments/orderbase.js
 * CENARIO 3 — BASE DA ORDEM.
 *
 * Interior tecnologico: paineis hexagonais, emblema da ORDEM, telas de
 * vigilancia, passarela, cabos, luzes de emergencia vermelhas e piso espelhado.
 */

import { PALETTE } from '../core/config.js';
import { rgba, lerp, rng, noise1, TAU } from '../core/math.js';
import {
  W, H, skyGradient, radialGlow, fogBand, dustField, vignette, techPanel,
  perspectiveGrid, layer, sparkle,
} from './common.js';

export function create(params = {}) {
  const groundY = params.groundY ?? 1450;
  const r = rng(params.seed ?? 515);
  const hexes = [];
  for (let y = 120; y < groundY - 60; y += 120) {
    for (let x = -120; x < W + 200; x += 140) {
      hexes.push({ x: x + (Math.floor(y / 120) % 2 ? 70 : 0), y, s: 62, lit: r() });
    }
  }
  const screens = [];
  for (let i = 0; i < 5; i++) screens.push({ x: 90 + i * 200, y: 300 + (i % 2) * 90, w: 170, h: 110, seed: r() * 100 });
  const cables = [];
  for (let i = 0; i < 12; i++) cables.push({ x: -100 + i * 120 + r() * 60, sag: 60 + r() * 160, w: 1.5 + r() * 3 });

  function emblem(ctx, t) {
    const cx = W / 2;
    const cy = 700;
    const s = 250;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = 0.85;
    // hexagono externo
    ctx.strokeStyle = rgba(PALETTE.red, 0.55);
    ctx.lineWidth = 8;
    ctx.shadowColor = rgba(PALETTE.red, 0.8);
    ctx.shadowBlur = 30;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU - Math.PI / 2;
      const px = Math.cos(a) * s;
      const py = Math.sin(a) * s;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    // triangulo interno
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU - Math.PI / 2;
      const px = Math.cos(a) * s * 0.52;
      const py = Math.sin(a) * s * 0.52;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    // olho central pulsante
    const pulse = 0.6 + 0.4 * Math.sin(t * 1.6);
    ctx.fillStyle = rgba(PALETTE.red, 0.5 * pulse);
    ctx.beginPath();
    ctx.arc(0, 0, 24 * pulse, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  return {
    id: 'orderbase',
    name: 'Base da ORDEM',
    groundY,
    draw(ctx, { cam, t = 0 }) {
      layer(ctx, cam, 0.12);
      skyGradient(ctx, [[0, '#05070a'], [0.4, '#08090d'], [0.75, '#0a0c11'], [1, '#050608']]);
      radialGlow(ctx, W / 2, 700, 700, PALETTE.redDeep, 0.16);
      ctx.restore();

      layer(ctx, cam, 0.32);
      // paineis hexagonais
      for (const hx of hexes) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * TAU;
          const px = hx.x + Math.cos(a) * hx.s;
          const py = hx.y + Math.sin(a) * hx.s;
          i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
        }
        ctx.closePath();
        ctx.fillStyle = hx.lit > 0.7 ? 'rgba(22,26,32,0.7)' : 'rgba(14,17,21,0.7)';
        ctx.fill();
        ctx.strokeStyle = rgba('#2a3038', 0.55);
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      // gradiente de profundidade
      const shade = ctx.createLinearGradient(0, 0, 0, groundY);
      shade.addColorStop(0, 'rgba(0,0,0,0.65)');
      shade.addColorStop(0.6, 'rgba(0,0,0,0.2)');
      shade.addColorStop(1, 'rgba(0,0,0,0.55)');
      ctx.fillStyle = shade;
      ctx.fillRect(-W, 0, W * 3, groundY + 100);
      ctx.restore();

      layer(ctx, cam, 0.45);
      emblem(ctx, t);
      // telas de vigilancia
      for (const s of screens) {
        techPanel(ctx, s.x, s.y, s.w, s.h, { fill: 'rgba(8,10,13,0.92)', stroke: PALETTE.red, alpha: 0.35, cut: 10 });
        const rr = rng(s.seed);
        ctx.fillStyle = rgba(PALETTE.red, 0.28);
        for (let i = 0; i < 5; i++) {
          const lw = rr() * (s.w - 40);
          const yy = s.y + 22 + i * 16;
          ctx.fillRect(s.x + 18, yy, lw * (0.7 + 0.3 * Math.sin(t * 2 + i + s.seed)), 4);
        }
        // mini stickman na tela (vigilancia)
        ctx.strokeStyle = rgba(PALETTE.red, 0.4);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(s.x + s.w * 0.72, s.y + s.h * 0.35, 6, 0, TAU);
        ctx.moveTo(s.x + s.w * 0.72, s.y + s.h * 0.4);
        ctx.lineTo(s.x + s.w * 0.72, s.y + s.h * 0.62);
        ctx.moveTo(s.x + s.w * 0.72, s.y + s.h * 0.5);
        ctx.lineTo(s.x + s.w * 0.66, s.y + s.h * 0.58);
        ctx.moveTo(s.x + s.w * 0.72, s.y + s.h * 0.5);
        ctx.lineTo(s.x + s.w * 0.78, s.y + s.h * 0.58);
        ctx.moveTo(s.x + s.w * 0.72, s.y + s.h * 0.62);
        ctx.lineTo(s.x + s.w * 0.68, s.y + s.h * 0.76);
        ctx.moveTo(s.x + s.w * 0.72, s.y + s.h * 0.62);
        ctx.lineTo(s.x + s.w * 0.76, s.y + s.h * 0.76);
        ctx.stroke();
        const scan = (t * 0.5 + s.seed) % 1;
        ctx.fillStyle = rgba(PALETTE.red, 0.08);
        ctx.fillRect(s.x, s.y + scan * s.h, s.w, 2);
      }
      ctx.restore();

      layer(ctx, cam, 0.62);
      // cabos pendurados
      ctx.lineCap = 'round';
      for (const c of cables) {
        ctx.strokeStyle = 'rgba(10,12,16,0.95)';
        ctx.lineWidth = c.w;
        ctx.beginPath();
        ctx.moveTo(c.x, -40);
        ctx.quadraticCurveTo(c.x + 30, c.sag * 2.2, c.x + 12, c.sag * 3);
        ctx.stroke();
      }
      // passarela superior
      ctx.fillStyle = '#080a0e';
      ctx.fillRect(-W, 220, W * 3, 46);
      ctx.strokeStyle = rgba(PALETTE.red, 0.25);
      ctx.lineWidth = 2;
      for (let x = -W; x < W * 2; x += 70) {
        ctx.beginPath();
        ctx.moveTo(x, 220);
        ctx.lineTo(x, 180);
        ctx.stroke();
      }
      ctx.fillRect(-W, 178, W * 3, 4);
      // luzes de emergencia
      for (let i = 0; i < 4; i++) {
        const lx = 120 + i * 280;
        const blink = 0.5 + 0.5 * Math.sin(t * 3.2 + i * 1.3);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        radialGlow(ctx, lx, 260, 220, PALETTE.red, 0.22 * blink);
        ctx.restore();
        ctx.fillStyle = rgba(PALETTE.red, 0.9);
        ctx.fillRect(lx - 10, 258, 20, 6);
      }
      ctx.restore();

      layer(ctx, cam, 1);
      // piso metalico espelhado
      const g = ctx.createLinearGradient(0, groundY - 80, 0, H);
      g.addColorStop(0, '#0b0e12');
      g.addColorStop(0.3, '#070a0d');
      g.addColorStop(1, '#020405');
      ctx.fillStyle = g;
      ctx.fillRect(-W, groundY - 60, W * 3, H);
      perspectiveGrid(ctx, groundY - 40, H + 260, PALETTE.red, 0.09, 10, 12, W / 2);
      // reflexo do emblema
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rg = ctx.createRadialGradient(W / 2, groundY + 60, 0, W / 2, groundY + 60, 520);
      rg.addColorStop(0, rgba(PALETTE.red, 0.1));
      rg.addColorStop(1, rgba(PALETTE.red, 0));
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(W / 2, groundY + 60, 520, 150, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
      // faixa de pintura no chao
      ctx.fillStyle = rgba(PALETTE.red, 0.14);
      ctx.fillRect(-W, groundY + 130, W * 3, 8);
      ctx.restore();

      layer(ctx, cam, 1.2);
      // pilares em primeiro plano
      ctx.fillStyle = 'rgba(0,0,0,0.9)';
      ctx.fillRect(-200, 0, 210, H);
      ctx.fillRect(W - 10, 0, 240, H);
      ctx.restore();

      fogBand(ctx, groundY - 40, 260, '#1a0a10', 0.22, 6, t, 8);
      dustField(ctx, { seed: 8, t, count: 30, alpha: 0.1, speed: 0.25, color: PALETTE.red });
      vignette(ctx, 0.88);
    },
  };
}
