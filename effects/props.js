/**
 * PROJETO ZERO — effects/props.js
 * Objetos de cena em coordenadas de mundo: artefato, console da ORDEM,
 * porta de acesso, marcas do piso. Registrados na biblioteca de efeitos.
 */

import { PALETTE } from '../core/config.js';
import { rgba, rng, lerp, clamp01, TAU, noise1 } from '../core/math.js';
import { radialGlow } from '../environments/common.js';

/** Dispositivo artefato: corpo geométrico + aneis + aura. */
export function artifact(ctx, fx, t) {
  const x = fx.x ?? 0;
  const y = fx.y ?? 0;
  const s = fx.size ?? 150;
  const power = fx.power ?? 1;
  const spin = t * (fx.spin ?? 0.5);
  ctx.save();
  ctx.translate(x + Math.sin(t * 1.1) * 8, y + Math.cos(t * 0.9) * 10);

  // aura difusa
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  radialGlow(ctx, 0, 0, s * 2.4, PALETTE.cyan, 0.14 * power);
  ctx.restore();

  // aneis orbitais (elipses achatadas)
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate(spin * (i % 2 ? -1 : 1) * (1 + i * 0.3) + i);
    ctx.scale(1, 0.26);
    ctx.strokeStyle = rgba(PALETTE.cyan, (0.5 - i * 0.1) * power);
    ctx.lineWidth = 4 - i;
    ctx.shadowColor = PALETTE.cyan;
    ctx.shadowBlur = 18 * power;
    ctx.beginPath();
    ctx.arc(0, 0, s * (0.8 + i * 0.22), 0, TAU);
    ctx.stroke();
    ctx.shadowBlur = 0;
    // marcas
    for (let k = 0; k < 5; k++) {
      const a0 = (k / 5) * TAU + spin;
      ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.7 * power);
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(0, 0, s * (0.8 + i * 0.22), a0, a0 + 0.1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // corpo central octaedrico
  ctx.save();
  ctx.rotate(spin * 0.6);
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const rr = s * 0.42;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr * 0.9;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -s * 0.45, 0, s * 0.45);
  g.addColorStop(0, '#0d2f3d');
  g.addColorStop(0.5, '#061620');
  g.addColorStop(1, '#030a10');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.95 * power);
  ctx.lineWidth = 3.5;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 26 * power;
  ctx.stroke();
  // nucleo interno
  radialGlow(ctx, 0, 0, s * 0.34, PALETTE.cyanPale, 0.85 * power);
  ctx.restore();
  ctx.restore();
}

/** Marcas do piso sob o artefato (circulos e raios gravados). */
export function floorSigil(ctx, fx, t) {
  const x = fx.x ?? 0;
  const y = fx.y ?? 0;
  const s = fx.size ?? 260;
  const power = fx.power ?? 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.32);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = rgba(PALETTE.cyan, 0.5 * power);
  ctx.lineWidth = 3;
  for (const r of [s, s * 0.78, s * 0.42]) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.stroke();
  }
  ctx.rotate(t * 0.15);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * s * 0.82, Math.sin(a) * s * 0.82);
    ctx.lineTo(Math.cos(a) * s * 0.97, Math.sin(a) * s * 0.97);
    ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.45 * power);
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
}

/** Console da ORDEM com holografia de alerta. */
export function orderConsole(ctx, fx, t) {
  const x = fx.x ?? 0;
  const y = fx.y ?? 0;
  const w = fx.w ?? 260;
  const h = fx.h ?? 160;
  ctx.save();
  ctx.translate(x, y);
  // base
  ctx.fillStyle = '#080e14';
  ctx.strokeStyle = rgba(PALETTE.red, 0.45);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(w / 2, 0);
  ctx.lineTo(w / 2 - 18, -h);
  ctx.lineTo(-w / 2 + 18, -h);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // tela
  const g = ctx.createLinearGradient(0, -h, 0, 0);
  g.addColorStop(0, rgba(PALETTE.red, 0.18));
  g.addColorStop(1, rgba(PALETTE.red, 0.03));
  ctx.fillStyle = g;
  ctx.fillRect(-w / 2 + 20, -h + 12, w - 40, h - 24);
  // dados rolando
  const r = rng(fx.seed ?? 13);
  ctx.fillStyle = rgba(PALETTE.red, 0.55);
  for (let i = 0; i < 7; i++) {
    const lw = (0.25 + r() * 0.6) * (w - 60);
    const yy = -h + 26 + i * 16;
    ctx.fillRect(-w / 2 + 30, yy, lw * (0.6 + 0.4 * Math.sin(t * 3 + i)), 5);
  }
  // varredura
  const sy = -h + 12 + ((t * 90) % (h - 24));
  ctx.fillStyle = rgba(PALETTE.red, 0.22);
  ctx.fillRect(-w / 2 + 20, sy, w - 40, 3);
  ctx.restore();
}

/** Holograma flutuante (Zero a distancia / mapa da cidade). */
export function hologramFigure(ctx, fx, t) {
  const x = fx.x ?? 0;
  const y = fx.y ?? 0;
  const s = fx.scale ?? 1;
  const color = fx.color || PALETTE.red;
  const flicker = 0.75 + 0.25 * noise1(t * 5, 9);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.75 * flicker;
  ctx.strokeStyle = rgba(color, 0.8);
  ctx.shadowColor = color;
  ctx.shadowBlur = 22;
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  // silhueta de stickman (Zero) em holograma
  ctx.beginPath();
  ctx.moveTo(0, -420);
  ctx.lineTo(0, -220);
  ctx.moveTo(0, -220);
  ctx.lineTo(-45, -120);
  ctx.moveTo(0, -220);
  ctx.lineTo(45, -120);
  ctx.moveTo(0, -380);
  ctx.lineTo(-60, -280);
  ctx.moveTo(0, -380);
  ctx.lineTo(60, -280);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, -460, 40, 0, TAU);
  ctx.stroke();
  // capa
  ctx.beginPath();
  ctx.moveTo(-70, -400);
  ctx.quadraticCurveTo(-120, -260, -80, -140);
  ctx.stroke();
  // scanlines do holograma
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = color;
  for (let yy = -500; yy < -100; yy += 6) ctx.fillRect(-110, yy, 220, 2);
  ctx.restore();
}

/** Porta de acesso no chao (alçapão) da cidade. */
export function hatch(ctx, fx, t) {
  const x = fx.x ?? 0;
  const y = fx.y ?? 0;
  const w = fx.w ?? 340;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.34);
  // vao escuro
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.5, w * 0.5, 0, 0, TAU);
  ctx.fill();
  // degraus descendo
  for (let i = 1; i <= 4; i++) {
    const k = i / 5;
    ctx.strokeStyle = rgba(PALETTE.cyanDeep, 0.28 - k * 0.05);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, k * w * 0.06, w * 0.5 * (1 - k * 0.35), w * 0.5 * (1 - k * 0.35), 0, 0, TAU);
    ctx.stroke();
  }
  // borda metalica
  ctx.strokeStyle = 'rgba(58,84,104,0.95)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.5, w * 0.5, 0, 0, TAU);
  ctx.stroke();
  ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.18);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.5 + 9, w * 0.5 + 9, 0, 0, TAU);
  ctx.stroke();
  // tampa aberta
  ctx.save();
  ctx.rotate(-0.5);
  ctx.fillStyle = '#0a1118';
  ctx.strokeStyle = 'rgba(60,80,96,0.8)';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(-w * 0.62, -w * 0.1, w * 0.42, w * 0.42, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  // brilho interno
  const p = 0.5 + 0.5 * Math.sin(t * 2.4);
  ctx.globalCompositeOperation = 'lighter';
  radialGlow(ctx, 0, 0, w * 0.55, PALETTE.cyan, 0.22 * p);
  ctx.restore();
}

/** Escada em perspectiva descendo (transicao cidade -> subsolo). */
export function stairway(ctx, fx, t) {
  const x = fx.x ?? 0;
  const y = fx.y ?? 0;
  const w = fx.w ?? 320;
  const depth = fx.depth ?? 380;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.moveTo(-w * 0.5, 0);
  ctx.lineTo(w * 0.5, 0);
  ctx.lineTo(w * 0.16, -depth);
  ctx.lineTo(-w * 0.16, -depth);
  ctx.closePath();
  ctx.fill();
  for (let i = 0; i < 9; i++) {
    const p = i / 9;
    const yy = -p * depth;
    const ww = lerp(w * 0.5, w * 0.16, p);
    ctx.strokeStyle = rgba(PALETTE.cyanDeep, 0.35 * (1 - p) + 0.08);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-ww, yy);
    ctx.lineTo(ww, yy);
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  radialGlow(ctx, 0, -depth, w * 0.4, PALETTE.cyan, 0.16);
  ctx.restore();
}

export const PROP_EFFECTS = { artifact, floorSigil, orderConsole, hologramFigure, hatch, stairway, watcherEyes, backlight };

/** Olhos do observador na escuridao (aparição discreta da ORDEM). */
export function watcherEyes(ctx, fx, t) {
  const local = t - (fx.t0 ?? 0);
  const dur = fx.dur ?? 2;
  const a = Math.min(1, local * 3) * Math.min(1, (dur - local) * 2) * (fx.alpha ?? 1);
  if (a <= 0) return;
  const s = fx.size ?? 1;
  ctx.save();
  ctx.translate(fx.x ?? 0, fx.y ?? 0);
  ctx.scale(s, s);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = Math.min(1, a * 1.35);
  radialGlow(ctx, 0, 0, 190, PALETTE.red, 0.3);
  const blink = Math.sin(t * 1.7) > -0.92 ? 1 : 0.12;
  for (const [ex, ey, sw] of [[-27, 0, 21], [27, 2, 19]]) {
    ctx.fillStyle = PALETTE.red;
    ctx.shadowColor = PALETTE.red;
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.ellipse(ex, ey, sw, 7.5 * blink, -0.1, 0, TAU);
    ctx.fill();
    radialGlow(ctx, ex, ey, 54, PALETTE.red, 0.65);
  }
  ctx.restore();
}

/** Luz de recorte atras do personagem (separa a silhueta em cenarios escuros). */
export function backlight(ctx, fx, t) {
  const a = (fx.alpha ?? 0.22) * (0.85 + 0.15 * Math.sin(t * 1.7));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  radialGlow(ctx, fx.x ?? 0, fx.y ?? 0, fx.r ?? 420, fx.color || PALETTE.cyanDeep, a);
  ctx.restore();
}
