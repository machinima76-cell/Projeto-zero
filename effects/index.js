/**
 * PROJETO ZERO — effects/index.js
 * Biblioteca de efeitos visuais reutilizaveis.
 *
 * Cada efeito e uma funcao pura: (ctx, fx, t) => nada.
 * `fx` carrega parametros e o instante de nascimento; `t` e o tempo absoluto.
 * A pipeline aplica a camera antes de chamar os efeitos de mundo (space:'world').
 * Efeitos de tela (space:'screen') sao desenhados depois, sem camera.
 */

import { PALETTE } from '../core/config.js';
import { rgba, rng, lerp, clamp01, TAU, noise1, noise2, ease, smoothstep, mixHex } from '../core/math.js';
import { H, W, radialGlow } from '../environments/common.js';
import { PROP_EFFECTS } from './props.js';

const age = (fx, t) => clamp01((t - (fx.t0 ?? 0)) / (fx.dur ?? 0.6));

// ------------------------------------------------------------------ energia

function energyBurst(ctx, fx, t) {
  const p = age(fx, t);
  const x = fx.x ?? 0;
  const y = fx.y ?? 0;
  const color = fx.color || PALETTE.cyan;
  const maxR = fx.r ?? 320;
  const fade = 1 - p;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // nucleo
  radialGlow(ctx, x, y, maxR * (0.25 + p * 0.9), color, 0.55 * fade * (fx.power ?? 1));
  radialGlow(ctx, x, y, maxR * 0.3 * fade, '#ffffff', 0.75 * fade);
  // aneis
  for (let i = 0; i < (fx.rings ?? 3); i++) {
    const rp = clamp01(p * 1.3 - i * 0.14);
    if (rp <= 0) continue;
    const r = maxR * 1.35 * ease('outQuart', rp);
    ctx.strokeStyle = rgba(color, 0.75 * (1 - rp));
    ctx.lineWidth = lerp(16, 2, rp) * (fx.power ?? 1);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.stroke();
  }
  // raios
  const r = rng(fx.seed ?? 7);
  for (let i = 0; i < (fx.sparks ?? 22); i++) {
    const a = r() * TAU;
    const len = maxR * (0.4 + r() * 1.1) * ease('outCubic', p);
    const w = 1 + r() * 3;
    ctx.strokeStyle = rgba(i % 3 ? color : '#ffffff', 0.6 * fade);
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * len * 0.35, y + Math.sin(a) * len * 0.35);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function shockwave(ctx, fx, t) {
  const p = age(fx, t);
  const e = ease('outQuart', p);
  const color = fx.color || PALETTE.cyan;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const rx = (fx.rx ?? 700) * e;
  const ry = (fx.ry ?? 140) * e;
  const a = 0.65 * (1 - p);
  for (let i = 0; i < 2; i++) {
    ctx.strokeStyle = rgba(color, a * (i ? 0.5 : 1));
    ctx.lineWidth = (i ? 10 : 22) * (1 - p) + 1;
    ctx.beginPath();
    ctx.ellipse(fx.x ?? 0, fx.y ?? 0, rx * (1 - i * 0.06), ry * (1 - i * 0.06), 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function energyTrail(ctx, fx, t) {
  const p = age(fx, t);
  const color = fx.color || PALETTE.cyan;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const n = 10;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const px = lerp(fx.x0, fx.x1, k);
    const py = lerp(fx.y0, fx.y1, k) + Math.sin(k * 6 + t * 12) * 6;
    const r = (1 - k) * (fx.r ?? 26) * (1 - p * 0.6);
    radialGlow(ctx, px, py, r, color, 0.4 * (1 - p));
  }
  ctx.restore();
}

function projectile(ctx, fx, t) {
  const p = age(fx, t);
  const color = fx.color || PALETTE.red;
  const x = lerp(fx.x0, fx.x1, ease(fx.ease || 'linear', p));
  const y = lerp(fx.y0, fx.y1, ease(fx.ease || 'linear', p)) + (fx.gravity ? 400 * p * p : 0);
  const tail = fx.tail ?? 120;
  const dirX = (fx.x1 - fx.x0) / (Math.hypot(fx.x1 - fx.x0, fx.y1 - fx.y0) || 1);
  const dirY = (fx.y1 - fx.y0) / (Math.hypot(fx.x1 - fx.x0, fx.y1 - fx.y0) || 1);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 14; i++) {
    const k = i / 14;
    radialGlow(ctx, x - dirX * tail * k, y - dirY * tail * k, 26 * (1 - k) + 4, color, 0.5 * (1 - k));
  }
  radialGlow(ctx, x, y, 54, '#ffffff', 0.85);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function muzzleFlash(ctx, fx, t) {
  const p = age(fx, t);
  const a = Math.pow(1 - p, 2);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(fx.x, fx.y);
  ctx.rotate(fx.angle || 0);
  const g = ctx.createLinearGradient(0, 0, 220, 0);
  g.addColorStop(0, rgba('#ffffff', 0.9 * a));
  g.addColorStop(0.3, rgba(fx.color || PALETTE.red, 0.6 * a));
  g.addColorStop(1, rgba(fx.color || PALETTE.red, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -30 * a);
  ctx.lineTo(240 * (0.6 + p), 0);
  ctx.lineTo(0, 30 * a);
  ctx.closePath();
  ctx.fill();
  radialGlow(ctx, 0, 0, 120, '#ffffff', 0.7 * a);
  ctx.restore();
}

// -------------------------------------------------------------------- poeira

function dustPuff(ctx, fx, t) {
  const p = age(fx, t);
  const r = rng(fx.seed ?? 11);
  const n = fx.count ?? 16;
  ctx.save();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + r() * 0.6;
    const sp = (fx.spread ?? 120) * (0.4 + r() * 0.9);
    const d = sp * ease('outCubic', p);
    const x = (fx.x ?? 0) + Math.cos(a) * d * 1.4;
    const y = (fx.y ?? 0) + Math.sin(a) * d * 0.35;
    const rad = lerp(10, 46, r()) * (0.6 + p * 1.2);
    const alpha = 0.3 * (1 - p) * (0.4 + r() * 0.6);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, rgba(fx.color || PALETTE.smoke, alpha));
    g.addColorStop(1, rgba(fx.color || PALETTE.smoke, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function smokePlume(ctx, fx, t) {
  const p = age(fx, t);
  const r = rng(fx.seed ?? 5);
  ctx.save();
  for (let i = 0; i < (fx.count ?? 14); i++) {
    const delay = r() * 0.5;
    const lp = clamp01((p - delay) / (1 - delay));
    const x = (fx.x ?? 0) + (r() - 0.5) * (fx.spread ?? 90) + Math.sin(lp * 3 + i) * 30;
    const y = (fx.y ?? 0) - lp * (fx.rise ?? 260) - r() * 40;
    const rad = lerp(24, 120, r()) * (0.4 + lp);
    const a = 0.16 * (1 - lp) * (0.5 + r() * 0.5);
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, rgba(fx.color || PALETTE.smoke, a));
    g.addColorStop(1, rgba(fx.color || PALETTE.smoke, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function sparks(ctx, fx, t) {
  const p = age(fx, t);
  const r = rng(fx.seed ?? 3);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (fx.count ?? 24); i++) {
    const a = -Math.PI / 2 + (r() - 0.5) * 2.4;
    const v = 200 + r() * 520;
    const x = (fx.x ?? 0) + Math.cos(a) * v * p;
    const y = (fx.y ?? 0) + Math.sin(a) * v * p + 900 * p * p * (fx.gravity ?? 1);
    const alpha = (1 - p) * (0.5 + r() * 0.5);
    ctx.strokeStyle = rgba(r() > 0.5 ? '#ffffff' : fx.color || PALETTE.cyan, alpha);
    ctx.lineWidth = 1 + r() * 2.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - Math.cos(a) * 12, y - Math.sin(a) * 12 + 8);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------------------ impactos

function impactFlash(ctx, fx, t) {
  const p = age(fx, t);
  const a = Math.pow(1 - p, 3);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  radialGlow(ctx, fx.x, fx.y, (fx.r ?? 260) * (0.4 + p), fx.color || '#ffffff', 0.85 * a);
  // estilhacos
  const r = rng(fx.seed ?? 19);
  for (let i = 0; i < 16; i++) {
    const ang = r() * TAU;
    const len = (60 + r() * 220) * ease('outCubic', p);
    ctx.strokeStyle = rgba(fx.color || '#ffffff', 0.7 * a);
    ctx.lineWidth = 3 + r() * 5;
    ctx.beginPath();
    ctx.moveTo(fx.x + Math.cos(ang) * len * 0.2, fx.y + Math.sin(ang) * len * 0.2);
    ctx.lineTo(fx.x + Math.cos(ang) * len, fx.y + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

function speedLines(ctx, fx, t) {
  const p = age(fx, t);
  const r = rng(fx.seed ?? 23);
  const a = Math.sin(Math.PI * clamp01(p)) * 0.6;
  ctx.save();
  ctx.strokeStyle = rgba(fx.color || PALETTE.white, a);
  for (let i = 0; i < (fx.count ?? 26); i++) {
    const y = (fx.y ?? 0) - 700 + r() * 1400;
    const len = 120 + r() * 400;
    const x = (fx.x ?? 0) + (r() - 0.5) * 300 - (fx.dir ?? 1) * p * 260;
    ctx.lineWidth = 1 + r() * 3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * (fx.dir ?? 1), y);
    ctx.stroke();
  }
  ctx.restore();
}

function speedTrail(ctx, fx, t) {
  const p = age(fx, t);
  const a = (1 - p) * (fx.alpha ?? 0.5);
  ctx.save();
  ctx.strokeStyle = rgba(fx.color || PALETTE.cyan, a);
  ctx.lineCap = 'round';
  for (let i = 0; i < (fx.lines ?? 6); i++) {
    const o = (i - (fx.lines ?? 6) / 2) * 14;
    ctx.lineWidth = 4 + i * 2;
    ctx.beginPath();
    ctx.moveTo(fx.x0 + o, fx.y0);
    ctx.lineTo(fx.x1 + o, fx.y1);
    ctx.stroke();
  }
  ctx.restore();
}

// ------------------------------------------------------- distorcao temporal

function temporalRipple(ctx, fx, t) {
  const p = age(fx, t);
  const cx = fx.x ?? W / 2;
  const cy = fx.y ?? H / 2;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (fx.rings ?? 4); i++) {
    const rp = clamp01(p * 1.4 - i * 0.1);
    if (rp <= 0) continue;
    const r = (fx.r ?? 1000) * ease('outQuart', rp);
    ctx.strokeStyle = rgba(fx.color || PALETTE.cyan, 0.4 * (1 - rp));
    ctx.lineWidth = 3 + 14 * (1 - rp);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

function temporalDistortion(ctx, fx, t) {
  const p = age(fx, t);
  const cx = fx.x ?? W / 2;
  const cy = fx.y ?? H / 2;
  const a = Math.sin(Math.PI * clamp01(p)) * (fx.strength ?? 1);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // fatias radiais
  const r = rng(fx.seed ?? 41);
  for (let i = 0; i < 90; i++) {
    const ang = r() * TAU;
    const r0 = 140 + r() * 260;
    const r1 = r0 + 200 + r() * 600;
    ctx.strokeStyle = rgba(i % 4 === 0 ? '#ffffff' : PALETTE.cyan, 0.09 * a * (0.3 + r()));
    ctx.lineWidth = 1 + r() * 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
    ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
    ctx.stroke();
  }
  // anel pulsante
  ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.22 * a);
  ctx.lineWidth = 2;
  for (let k = 0; k < 3; k++) {
    const rr = 220 + k * 90 + Math.sin(t * 4 - k) * 20;
    ctx.beginPath();
    ctx.arc(cx, cy, rr, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
}

// --------------------------------------------------------------- artefato

function artifactAura(ctx, fx, t) {
  const x = fx.x ?? 0;
  const y = fx.y ?? 0;
  const power = fx.power ?? 1;
  const r = fx.r ?? 150;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  radialGlow(ctx, x, y, r * 1.8, PALETTE.cyan, 0.22 * power);
  radialGlow(ctx, x, y, r * 0.7, PALETTE.cyanPale, 0.5 * power);
  // aneis orbitais
  for (let i = 0; i < 3; i++) {
    const rr = r * (0.75 + i * 0.24);
    const rot = t * (0.35 + i * 0.22) * (i % 2 ? -1 : 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.scale(1, 0.28);
    ctx.strokeStyle = rgba(PALETTE.cyan, (0.55 - i * 0.12) * power);
    ctx.lineWidth = 3.5 - i * 0.6;
    ctx.beginPath();
    ctx.arc(0, 0, rr, 0, TAU);
    ctx.stroke();
    // marcas no anel
    for (let k = 0; k < 6; k++) {
      const a0 = (k / 6) * TAU;
      ctx.beginPath();
      ctx.arc(0, 0, rr, a0, a0 + 0.16);
      ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.8 * power);
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.restore();
  }
  // nucleo do dispositivo
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(t * 0.8);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const rr = i % 2 ? r * 0.18 : r * 0.34;
    const px = Math.cos(a) * rr;
    const py = Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = rgba('#04121a', 0.9);
  ctx.fill();
  ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.95);
  ctx.lineWidth = 3;
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 30 * power;
  ctx.stroke();
  ctx.restore();
  // faiscas orbitando
  const rnd = rng(fx.seed ?? 88);
  for (let i = 0; i < 16; i++) {
    const a = rnd() * TAU + t * (0.5 + rnd());
    const rr = r * (0.6 + rnd() * 0.9);
    const py = y + Math.sin(a) * rr * 0.3;
    const px = x + Math.cos(a) * rr;
    ctx.fillStyle = rgba('#ffffff', 0.5 * power * (0.4 + rnd() * 0.6));
    ctx.beginPath();
    ctx.arc(px, py, 1.5 + rnd() * 2, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function energyColumn(ctx, fx, t) {
  const p = age(fx, t);
  const a = Math.sin(Math.PI * clamp01(p));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const w = (fx.w ?? 140) * (0.6 + p * 0.8);
  const topY = fx.y1 ?? -400;
  const botY = fx.y0 ?? 1500;
  const g = ctx.createLinearGradient(0, botY, 0, topY);
  g.addColorStop(0, rgba(fx.color || PALETTE.cyan, 0.55 * a));
  g.addColorStop(0.5, rgba(fx.color || PALETTE.cyanPale, 0.3 * a));
  g.addColorStop(1, rgba(fx.color || PALETTE.cyan, 0));
  ctx.fillStyle = g;
  ctx.fillRect(fx.x - w / 2, topY, w, botY - topY);
  // linhas internas
  for (let i = 0; i < 7; i++) {
    const ox = (noise1(i * 3.3 + t * 2, 12) - 0.5) * w;
    ctx.strokeStyle = rgba('#ffffff', 0.25 * a);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(fx.x + ox, botY);
    ctx.lineTo(fx.x + ox * 0.5, topY);
    ctx.stroke();
  }
  ctx.restore();
}

// --------------------------------------------------------------- tela (post)

function flashScreen(ctx, fx, t) {
  const p = age(fx, t);
  const a = Math.pow(1 - p, 2) * (fx.alpha ?? 0.8);
  ctx.save();
  ctx.fillStyle = rgba(fx.color || '#ffffff', a);
  ctx.fillRect(-W, -H, W * 3, H * 3);
  ctx.restore();
}

function glitchSlices(ctx, fx, t) {
  const p = age(fx, t);
  const a = Math.sin(Math.PI * clamp01(p));
  const r = rng(fx.seed ?? 5);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 22; i++) {
    const y = r() * H;
    const h = 2 + r() * 26;
    const dx = (r() - 0.5) * 120 * a;
    ctx.fillStyle = rgba(r() > 0.6 ? PALETTE.cyan : PALETTE.red, 0.16 * a);
    ctx.fillRect(dx, y, W, h);
    ctx.fillStyle = rgba('#ffffff', 0.08 * a);
    ctx.fillRect(-dx * 0.6, y + h * 0.4, W, 2);
  }
  ctx.restore();
}

function visionFrame(ctx, fx, t) {
  // moldura de "visao do futuro": bordas pulsantes + scanlines
  const p = age(fx, t);
  const a = Math.sin(Math.PI * clamp01(p)) * (fx.alpha ?? 1);
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.72);
  g.addColorStop(0, rgba(PALETTE.cyan, 0));
  g.addColorStop(1, rgba(PALETTE.cyan, 0.2 * a));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rgba(PALETTE.cyan, 0.05 * a);
  for (let y = 0; y < H; y += 5) ctx.fillRect(0, y, W, 1);
  ctx.strokeStyle = rgba(PALETTE.cyanPale, 0.25 * a);
  ctx.lineWidth = 2;
  const m = 26;
  const c = 90;
  for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) {
    ctx.beginPath();
    ctx.moveTo(x, y + sy * c);
    ctx.lineTo(x, y);
    ctx.lineTo(x + sx * c, y);
    ctx.stroke();
  }
  ctx.restore();
}

function redAlert(ctx, fx, t) {
  const p = age(fx, t);
  const a = Math.sin(Math.PI * clamp01(p)) * (fx.alpha ?? 0.6);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.8);
  g.addColorStop(0, rgba(PALETTE.red, 0));
  g.addColorStop(1, rgba(PALETTE.red, 0.45 * a));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = rgba(PALETTE.red, 0.12 * a * (0.5 + 0.5 * Math.sin(t * 9)));
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

function hologramText(ctx, fx, t) {
  const p = age(fx, t);
  const a = Math.min(1, p * 3) * (1 - Math.max(0, p - 0.8) / 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, a);
  ctx.translate(fx.x, fx.y);
  ctx.fillStyle = rgba(fx.color || PALETTE.cyan, 0.08);
  ctx.fillRect(0, 0, fx.w ?? 420, fx.h ?? 260);
  ctx.strokeStyle = rgba(fx.color || PALETTE.cyan, 0.5);
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, fx.w ?? 420, fx.h ?? 260);
  ctx.fillStyle = rgba(fx.color || PALETTE.cyan, 0.85);
  ctx.font = `${fx.weight || 500} ${fx.size || 26}px ${fx.font || 'Rajdhani'}`;
  ctx.textAlign = 'left';
  (fx.lines || []).forEach((line, i) => {
    if (p * 6 > i) ctx.fillText(line, 24, 46 + i * (fx.lineH || 34));
  });
  ctx.fillStyle = rgba('#ffffff', 0.05);
  for (let y = 0; y < (fx.h ?? 260); y += 4) ctx.fillRect(0, y, fx.w ?? 420, 1);
  ctx.restore();
}

function fallingDebris(ctx, fx, t) {
  const p = age(fx, t);
  const r = rng(fx.seed ?? 61);
  ctx.save();
  for (let i = 0; i < (fx.count ?? 14); i++) {
    const x = (fx.x ?? 0) + (r() - 0.5) * (fx.spread ?? 900);
    const y0 = (fx.y ?? 0) - r() * 500;
    const y = y0 + 1100 * p * (0.5 + r());
    ctx.fillStyle = rgba('#050a10', 0.85 * (1 - p * 0.4));
    const s = 6 + r() * 22;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + s, y + s * 0.4);
    ctx.lineTo(x + s * 0.3, y + s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function hearbeatPulse(ctx, fx, t) {
  const p = age(fx, t);
  const a = (1 - p) * 0.5;
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.25, W / 2, H / 2, H * 0.75);
  g.addColorStop(0, rgba(PALETTE.red, 0));
  g.addColorStop(1, rgba(PALETTE.red, a));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

export const EFFECTS = {
  ...PROP_EFFECTS,
  energyBurst,
  shockwave,
  energyTrail,
  projectile,
  muzzleFlash,
  dustPuff,
  smokePlume,
  sparks,
  impactFlash,
  speedLines,
  speedTrail,
  temporalRipple,
  temporalDistortion,
  artifactAura,
  energyColumn,
  flashScreen,
  glitchSlices,
  visionFrame,
  redAlert,
  hologramText,
  fallingDebris,
  hearbeatPulse,
};

/** Efeitos que devem ser desenhados em coordenadas de tela (depois da camera). */
export const SCREEN_FX = new Set(['flashScreen', 'glitchSlices', 'visionFrame', 'redAlert', 'hologramText', 'hearbeatPulse']);

export function drawEffects(ctx, effects, t, space = 'world') {
  for (const fx of effects) {
    const fn = EFFECTS[fx.type];
    if (!fn) continue;
    // efeito so existe dentro da sua janela de vida (t0 .. t0+dur);
    // dur >= 1e5 significa "persistente" (props de cenario).
    const t0 = fx.t0 ?? 0;
    const dur = fx.dur ?? 0.6;
    if (t < t0 - 1e-6) continue;
    if (dur < 1e5 && t > t0 + dur + 1e-6) continue;
    const isScreen = SCREEN_FX.has(fx.type);
    if (space === 'world' && isScreen) continue;
    if (space === 'screen' && !isScreen) continue;
    fn(ctx, fx, t);
  }
}
