/**
 * PROJETO ZERO — environments/common.js
 * Blocos visuais reutilizaveis: ceu, neblina, silhuetas de predios, janelas,
 * piso molhado com reflexo, feixes de luz, fumaca, poeira, vinheta e granulado.
 *
 * Todos os geradores usam semente => o cenario e identico em todo quadro e em
 * qualquer renderizador (preview no navegador e exportacao no Node).
 */

import { VIDEO, PALETTE } from '../core/config.js';
import { rng, rgba, lerp, clamp01, noise1, noise2, fbm, TAU, mixHex } from '../core/math.js';
import { layerTransform } from '../core/parallax.js';

export const W = VIDEO.width;
export const H = VIDEO.height;

/** Fundo em gradiente vertical com faixas de cor. */
export function skyGradient(ctx, stops, x0 = 0, y0 = 0, x1 = 0, y1 = H) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [pos, col] of stops) g.addColorStop(pos, col);
  ctx.fillStyle = g;
  ctx.fillRect(-W * 2, -H, W * 5, H * 4);
  return g;
}

/** Brilho radial suave (halo, lua, lampada, luz de tunel). */
export function radialGlow(ctx, x, y, r, color, alpha = 0.5, inner = 0) {
  const g = ctx.createRadialGradient(x, y, Math.max(0.1, r * inner), x, y, r);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.45, rgba(color, alpha * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

/** Faixa de neblina horizontal com bordas suaves. */
export function fogBand(ctx, y, height, color, alpha = 0.4, seed = 1, t = 0, drift = 12) {
  const g = ctx.createLinearGradient(0, y - height / 2, 0, y + height / 2);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(0.5, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-W * 0.5, y - height / 2, W * 2, height);
  // textura de fumaca em manchas, deslocada lentamente
  ctx.save();
  ctx.globalAlpha = alpha * 0.5;
  const r = rng(seed);
  for (let i = 0; i < 14; i++) {
    const bx = r() * W * 1.4 - W * 0.2;
    const by = y + (r() - 0.5) * height * 0.8;
    const br = height * (0.25 + r() * 0.6);
    const ox = Math.sin(t * 0.2 + i) * drift;
    const grad = ctx.createRadialGradient(bx + ox, by, 0, bx + ox, by, br);
    grad.addColorStop(0, rgba(color, 0.14));
    grad.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(bx + ox, by, br, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Silhueta de skyline; pre-compilada em `buildSkyline`. */
export function buildSkyline({ seed = 1, count = 26, baseY = 1400, minH = 180, maxH = 720, width = 1800, spread = 0.35 }) {
  const r = rng(seed);
  const list = [];
  let x = -width * 0.2;
  while (x < width * 1.2) {
    const w = lerp(minH * 0.35, maxH * 0.3, r()) * 1.2;
    const h = lerp(minH, maxH, Math.pow(r(), 1.4));
    list.push({
      x,
      w,
      h,
      baseY: baseY + (r() - 0.5) * spread * 120,
      antenna: r() > 0.72,
      setback: r() > 0.6 ? r() * 0.35 : 0,
      seed: Math.floor(r() * 1e6),
      windows: [],
    });
    const b = list[list.length - 1];
    // janelas pre-compiladas (deterministicas)
    const wr = rng(b.seed);
    const cols = Math.floor(b.w / 26);
    const rows = Math.floor(b.h / 34);
    for (let c = 0; c < cols; c++) {
      for (let rr = 0; rr < rows; rr++) {
        const v = wr();
        if (v > 0.72) {
          b.windows.push({
            x: 8 + c * 26 + wr() * 4,
            y: 18 + rr * 34 + wr() * 6,
            w: 9 + wr() * 6,
            h: 12 + wr() * 8,
            lit: wr(),
            hue: wr() > 0.86 ? PALETTE.cyan : wr() > 0.94 ? PALETTE.amber : PALETTE.whiteDim,
            flick: wr(),
          });
        }
      }
    }
    x += w + lerp(6, 46, r());
  }
  return list;
}

/** Desenha skyline em uma cor, com janelas opcionais. */
export function drawSkyline(ctx, list, {
  color,
  windowAlpha = 0,
  t = 0,
  glow = 0,
  windowScale = 1,
  heightScale = 1,
  yOffset = 0,
}) {
  ctx.save();
  for (const b of list) {
    const h = b.h * heightScale;
    const top = b.baseY - h + yOffset;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.rect(b.x, top, b.w, h);
    // recuo no topo (setback) — quebra a monotonia dos retangulos
    if (b.setback > 0.05) {
      ctx.rect(b.x + b.w * b.setback * 0.5, top - h * 0.18, b.w * (1 - b.setback), h * 0.18);
    }
    ctx.fill();
    if (b.antenna) {
      ctx.fillRect(b.x + b.w * 0.5, top - h * 0.3, 3, h * 0.3);
      if (glow > 0) {
        ctx.fillStyle = rgba(PALETTE.red, 0.9 * glow * (0.5 + 0.5 * Math.sin(t * 2 + b.seed)));
        ctx.beginPath();
        ctx.arc(b.x + b.w * 0.5 + 1.5, top - h * 0.3, 3.5, 0, TAU);
        ctx.fill();
      }
    }
    if (windowAlpha > 0) {
      for (const win of b.windows) {
        const flicker = win.flick > 0.93 ? 0.55 + 0.45 * Math.sin(t * 7 + win.flick * 30) : 1;
        const a = windowAlpha * flicker * (0.35 + win.lit * 0.65);
        ctx.fillStyle = rgba(win.hue, a);
        ctx.fillRect(b.x + win.x, top + win.y, win.w * windowScale, win.h * windowScale);
      }
    }
  }
  ctx.restore();
}

/** Feixe de luz volumetrico (polygono com gradiente). */
export function lightShaft(ctx, x, y, wTop, wBottom, len, color, alpha = 0.18, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, 0, 0, len);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(0.6, rgba(color, alpha * 0.35));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-wTop / 2, 0);
  ctx.lineTo(wTop / 2, 0);
  ctx.lineTo(wBottom / 2, len);
  ctx.lineTo(-wBottom / 2, len);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Grade de piso em perspectiva (usada no complexo subterraneo). */
export function perspectiveGrid(ctx, horizonY, bottomY, color, alpha = 0.25, rows = 16, cols = 14, vanishX = W / 2) {
  ctx.save();
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = 2;
  for (let i = 0; i <= cols; i++) {
    const bx = lerp(-W * 0.8, W * 1.8, i / cols);
    ctx.beginPath();
    ctx.moveTo(vanishX, horizonY);
    ctx.lineTo(bx, bottomY);
    ctx.stroke();
  }
  for (let i = 0; i < rows; i++) {
    const p = Math.pow(i / rows, 1.9);
    const y = lerp(horizonY, bottomY, p);
    ctx.globalAlpha = alpha * (0.25 + p * 0.9);
    ctx.beginPath();
    ctx.moveTo(-W * 0.4, y);
    ctx.lineTo(W * 1.4, y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Reflexo molhado: espelha um desenho verticalmente e aplica desfoque/alpha.
 * `drawFn(ctx)` desenha o elemento na metade superior.
 */
export function wetReflection(ctx, groundY, drawFn, { alpha = 0.22, squash = 0.55, tint = PALETTE.cyanDeep } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, groundY, W, H - groundY);
  ctx.clip();
  ctx.translate(0, groundY);
  ctx.scale(1, -squash);
  ctx.translate(0, -groundY);
  ctx.globalAlpha = alpha;
  drawFn(ctx);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = rgba(tint, 0.35);
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.restore();
}

/** Particulas de poeira flutuante (deterministicas no tempo). */
export function dustField(ctx, { count = 70, seed = 3, t = 0, area = { x0: -200, y0: 0, x1: W + 200, y1: H }, color = PALETTE.whiteDim, alpha = 0.22, size = 1.8, speed = 1 }) {
  const r = rng(seed);
  ctx.save();
  ctx.fillStyle = rgba(color, alpha);
  for (let i = 0; i < count; i++) {
    const bx = lerp(area.x0, area.x1, r());
    const by = lerp(area.y0, area.y1, r());
    const sp = lerp(4, 26, r()) * speed;
    const ph = r() * TAU;
    const x = bx + Math.sin(t * 0.35 * speed + ph) * 26 + noise1(t * 0.2 + i, seed) * 18;
    const y = ((by - t * sp) % (area.y1 - area.y0) + (area.y1 - area.y0)) % (area.y1 - area.y0) + area.y0;
    const s = size * lerp(0.5, 1.5, r());
    ctx.globalAlpha = alpha * lerp(0.4, 1, r());
    ctx.beginPath();
    ctx.arc(x, y, s, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Manchas de sujeira/rachaduras no piso. */
export function floorDebris(ctx, groundY, { seed = 9, count = 40, color = '#0b1016', alpha = 0.8, height = 220 } = {}) {
  const r = rng(seed);
  ctx.save();
  for (let i = 0; i < count; i++) {
    const x = r() * W * 1.6 - W * 0.3;
    const y = groundY + r() * height;
    const w = lerp(14, 90, r());
    const h = lerp(3, 12, r());
    ctx.fillStyle = rgba(color, alpha * lerp(0.3, 1, r()));
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, (r() - 0.5) * 0.5, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

/** Escurecimento de bordas (vinheta). */
export function vignette(ctx, strength = 0.75, color = '#000000') {
  const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.22, W / 2, H * 0.5, H * 0.78);
  g.addColorStop(0, rgba(color, 0));
  g.addColorStop(0.65, rgba(color, strength * 0.35));
  g.addColorStop(1, rgba(color, strength));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Granulado de filme (deterministico por quadro). */
export function filmGrain(ctx, t, { alpha = 0.05, step = 6, seed = 5 } = {}) {
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  const r = rng(seed + Math.floor(t * 24) * 7919);
  ctx.fillStyle = rgba('#ffffff', alpha);
  for (let y = 0; y < H; y += step) {
    for (let x = 0; x < W; x += step) {
      if (r() > 0.86) ctx.fillRect(x, y, step - 1, step - 1);
    }
  }
  ctx.restore();
}

/** Linhas de varredura sutis (estetica de monitor/tempo distorcido). */
export function scanlines(ctx, alpha = 0.06, gap = 4) {
  ctx.save();
  ctx.fillStyle = rgba('#000000', alpha);
  for (let y = 0; y < H; y += gap) ctx.fillRect(0, y, W, 1);
  ctx.restore();
}

/** Faisca/estrela de 4 pontas (luzes pontuais). */
export function sparkle(ctx, x, y, size, color, alpha = 0.8) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(x, y, 0, x, y, size);
  g.addColorStop(0, rgba(color, alpha));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = rgba(color, alpha * 0.6);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - size * 1.6, y);
  ctx.lineTo(x + size * 1.6, y);
  ctx.moveTo(x, y - size * 1.6);
  ctx.lineTo(x, y + size * 1.6);
  ctx.stroke();
  ctx.restore();
}

/** Textura de nebulosidade em FBM — usada para "ar" pesado. */
export function hazeTexture(ctx, t, { color = PALETTE.fogBlue, alpha = 0.1, scale = 0.0016, seed = 12, res = 24 } = {}) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let y = 0; y < H; y += res * 3) {
    for (let x = 0; x < W; x += res * 3) {
      const n = fbm(x * scale + t * 0.05, y * scale, 3, seed);
      if (n > 0.55) {
        ctx.fillStyle = rgba(color, alpha * (n - 0.55) * 1.8);
        ctx.fillRect(x, y, res * 3, res * 3);
      }
    }
  }
  ctx.restore();
}

/** Painel/placa tecnologica com cantos cortados (identidade ORDEM). */
export function techPanel(ctx, x, y, w, h, { fill = 'rgba(10,20,28,0.85)', stroke = PALETTE.cyan, alpha = 0.7, cut = 14, lineWidth = 2 } = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x + cut, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - cut);
  ctx.lineTo(x + w - cut, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + cut);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = rgba(stroke, alpha);
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

/** Inicia uma camada de cenario com parallax. Sempre fechar com ctx.restore(). */
export function layer(ctx, cam, p = 1, rollFactor = 0) {
  layerTransform(ctx, cam, p, rollFactor);
  return ctx;
}

export { W as ENV_W, H as ENV_H };
