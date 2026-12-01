/**
 * PROJETO ZERO — characters/render.js
 * Renderiza um esqueleto resolvido (core/rig.js) na identidade visual do personagem.
 *
 * Estrategia de passadas (garante leitura do stickman preto sobre cenarios escuros):
 *   1. sombra projetada (deslocada, desfocada)
 *   2. rim light deslocado (contorno frio) — separa a silhueta do fundo
 *   3. corpo solido
 *   4. detalhes (olhos, simbolo, nucleos, capa)
 *
 * Funciona identicamente no Canvas 2D do navegador e no @napi-rs/canvas (Node).
 */

import { PALETTE } from '../core/config.js';
import { rgba, lerp, clamp01, TAU, noise1 } from '../core/math.js';
import { getCharacter } from './definitions.js';
import { drawGlyph } from './glyphs.js';

/** Lista de segmentos de membro com espessura por osso (afunilamento organico). */
export function bodySegments(J) {
  const M = J.metrics;
  const w = M.limbWidth;
  const back = [
    { a: J.shoulderL, b: J.elbowL, w: w * 0.92 },
    { a: J.elbowL, b: J.wristL, w: w * 0.78 },
    { a: J.shoulderL, b: J.elbowL, w: w * 0.5 }, // reforco do ombro
    { a: J.hipL, b: J.kneeL, w: w * 1.08 },
    { a: J.kneeL, b: J.ankleL, w: w * 0.92 },
    { a: J.ankleL, b: J.toeL, w: w * 0.6 },
  ];
  const front = [
    { a: J.shoulderR, b: J.elbowR, w: w * 1.0 },
    { a: J.elbowR, b: J.wristR, w: w * 0.84 },
    { a: J.hipR, b: J.kneeR, w: w * 1.14 },
    { a: J.kneeR, b: J.ankleR, w: w * 0.96 },
    { a: J.ankleR, b: J.toeR, w: w * 0.64 },
  ];
  return { back, front };
}

function strokeSegments(ctx, segs, widthScale = 1) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of segs) {
    ctx.beginPath();
    ctx.moveTo(s.a.x, s.a.y);
    ctx.lineTo(s.b.x, s.b.y);
    ctx.lineWidth = s.w * widthScale;
    ctx.stroke();
  }
}

function paintSilhouette(ctx, J, char, { offset = [0, 0], color, alpha = 1, blur = 0, widthScale = 1, backAlpha = 0.78 }) {
  const { back, front } = bodySegments(J);
  const M = J.metrics;
  ctx.save();
  ctx.translate(offset[0], offset[1]);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  if (blur > 0) {
    ctx.shadowColor = color;
    ctx.shadowBlur = blur;
  }
  ctx.globalAlpha = alpha;

  // membros de tras: mesma silhueta, um pouco mais finos e sutis (profundidade)
  ctx.globalAlpha = alpha * backAlpha;
  strokeSegments(ctx, back, widthScale * 0.94);
  ctx.globalAlpha = alpha;

  // tronco
  ctx.beginPath();
  ctx.moveTo(J.hips.x, J.hips.y);
  ctx.lineTo(J.chest.x, J.chest.y);
  ctx.lineWidth = M.torsoWidth * widthScale;
  ctx.strokeStyle = color;
  ctx.stroke();
  // quadril: pequeno losango para dar volume
  ctx.beginPath();
  ctx.ellipse(J.hips.x, J.hips.y, M.torsoWidth * 0.85, M.torsoWidth * 1.05, 0, 0, TAU);
  ctx.fill();

  // membros da frente
  strokeSegments(ctx, front, widthScale);

  // maos
  ctx.beginPath();
  ctx.arc(J.handL.x, J.handL.y, M.limbWidth * 0.52 * widthScale, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(J.handR.x, J.handR.y, M.limbWidth * 0.58 * widthScale, 0, TAU);
  ctx.fill();

  // cabeca: circulo perfeito (requisito de identidade)
  ctx.beginPath();
  ctx.arc(J.head.x, J.head.y, M.headR, 0, TAU);
  ctx.fill();

  ctx.restore();
}

function drawEyes(ctx, J, char, opts) {
  const M = J.metrics;
  const r = M.headR;
  const turn = clamp01(J.pose.headTurn || 0);
  ctx.save();
  ctx.translate(J.head.x, J.head.y);
  ctx.rotate(J.headAngle);
  ctx.shadowColor = rgba(char.eye, 0.9);
  ctx.shadowBlur = char.eyeGlow;

  if (char.eyeStyle === 'slits') {
    ctx.fillStyle = char.eye;
    for (const [ex, ey, sw] of [
      [r * 0.26, -r * 0.16, 0.34],
      [r * 0.5, r * 0.02, 0.24],
    ]) {
      ctx.save();
      ctx.translate(ex + turn * r * 0.1, ey);
      ctx.rotate(-0.22);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * sw * 0.42, r * 0.075, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  if (char.eyeStyle === 'digital') {
    // visor digital: arco horizontal + nucleo
    ctx.strokeStyle = char.eye;
    ctx.lineWidth = r * 0.11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.44, -0.5, 0.5);
    ctx.stroke();
    ctx.fillStyle = PALETTE.white;
    ctx.beginPath();
    ctx.arc(r * 0.3, 0, r * 0.09, 0, TAU);
    ctx.fill();
    // leitura lateral
    ctx.strokeStyle = rgba(char.eye, 0.55);
    ctx.lineWidth = r * 0.05;
    ctx.beginPath();
    ctx.moveTo(r * 0.05, -r * 0.24);
    ctx.lineTo(r * 0.62, -r * 0.24);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // olhos brancos pequenos (Madson / Zero)
  ctx.fillStyle = char.eye;
  const baseX = r * (0.28 + turn * 0.02);
  const spread = lerp(0.1, 0.3, turn);
  for (const [ex, ey] of [
    [baseX + r * 0.14, -r * spread],
    [baseX - r * 0.05, r * spread * 0.8],
  ]) {
    ctx.beginPath();
    ctx.ellipse(ex, ey, r * 0.085, r * 0.1, 0, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

function drawCape(ctx, J, char, t) {
  const M = J.metrics;
  const top = J.neckBase;
  const dirX = Math.sin(J.headAngle);
  const dirY = -Math.cos(J.headAngle);
  const perp = { x: Math.cos(J.headAngle), y: Math.sin(J.headAngle) };
  const len = M.torso * 2.35;
  const width = M.shoulderWidth * 3.4;
  const sway = Math.sin(t * 2.1) * 0.12 + noise1(t * 1.3, 5) * 0.1;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(top.x + perp.x * M.shoulderWidth, top.y + perp.y * M.shoulderWidth);
  ctx.quadraticCurveTo(
    top.x - dirX * len * 0.5 - perp.x * width * (0.9 + sway),
    top.y - dirY * len * 0.5 - perp.y * width * (0.9 + sway),
    top.x - dirX * len - perp.x * width * (0.35 - sway * 2),
    top.y - dirY * len - perp.y * width * (0.35 - sway * 2)
  );
  ctx.lineTo(top.x - dirX * len * 1.02 + perp.x * width * 0.12, top.y - dirY * len * 1.02 + perp.y * width * 0.12);
  ctx.quadraticCurveTo(
    top.x - dirX * len * 0.45 + perp.x * width * 0.45,
    top.y - dirY * len * 0.45 + perp.y * width * 0.45,
    top.x - perp.x * M.shoulderWidth * 0.9,
    top.y - perp.y * M.shoulderWidth * 0.9
  );
  ctx.closePath();
  const g = ctx.createLinearGradient(top.x, top.y, top.x - dirX * len, top.y - dirY * len);
  g.addColorStop(0, rgba('#101820', 0.98));
  g.addColorStop(1, rgba('#05080c', 0.92));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = rgba(char.rim, 0.45);
  ctx.lineWidth = 2;
  ctx.stroke();
  // recortes geometricos da capa (identidade de Zero)
  ctx.strokeStyle = rgba(PALETTE.whiteDim, 0.16);
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(top.x - dirX * len * 0.22 * i, top.y - dirY * len * 0.22 * i);
    ctx.lineTo(top.x - dirX * len * 0.2 * i - perp.x * width * 0.5, top.y - dirY * len * 0.2 * i - perp.y * width * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Desenha o personagem completo.
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} charId
 * @param {object} J articulacoes resolvidas (core/rig.js solve)
 * @param {object} opts { time, energy, alpha, ghost, ghostColor, silhouette }
 */
export function drawCharacter(ctx, charId, J, opts = {}) {
  const char = getCharacter(charId);
  const M = J.metrics;
  const t = opts.time || 0;
  const energy = opts.energy ?? 1;
  const alpha = opts.alpha ?? 1;
  const scale = M.standHeight / 600;

  ctx.save();
  if ((J.pose.facing || 1) < 0) {
    ctx.translate(J.hips.x, 0);
    ctx.scale(-1, 1);
    ctx.translate(-J.hips.x, 0);
  }
  ctx.globalAlpha = alpha;

  // 1. capa (atras de tudo)
  if (char.extras.includes('cape')) drawCape(ctx, J, char, t);

  if (opts.silhouette) {
    paintSilhouette(ctx, J, char, {
      color: opts.silhouetteColor || '#01030a',
      alpha: 1,
      blur: 0,
    });
    ctx.restore();
    return;
  }

  // 2. sombra
  paintSilhouette(ctx, J, char, {
    offset: [7 * scale, 9 * scale],
    color: '#000000',
    alpha: char.shadow,
    blur: 18 * scale,
  });

  // 3. rim light: separa a silhueta do fundo escuro
  paintSilhouette(ctx, J, char, {
    offset: [-2.2 * scale, -3 * scale],
    color: char.rim,
    alpha: char.rimAlpha,
    blur: 5 * scale,
  });

  // 4. corpo
  if (opts.ghost) {
    // PRE-IMAGEM DO FUTURO: aramado holografico (wireframe), sem massa.
    const gc = opts.ghostColor || char.accent;
    const a = opts.ghostAlpha ?? 0.5;
    const { front, back } = bodySegments(J);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    // aura minima
    const g0 = ctx.createRadialGradient(J.chest.x, J.chest.y - 60, 0, J.chest.x, J.chest.y - 60, M.headR * 6);
    g0.addColorStop(0, rgba(gc, 0.1 * a));
    g0.addColorStop(1, rgba(gc, 0));
    ctx.fillStyle = g0;
    ctx.beginPath();
    ctx.arc(J.chest.x, J.chest.y - 60, M.headR * 6, 0, TAU);
    ctx.fill();
    // membros em aramado
    ctx.strokeStyle = rgba(gc, 0.55 * a);
    ctx.lineWidth = Math.max(1.4, M.limbWidth * 0.18);
    for (const seg of [...back, ...front]) {
      ctx.beginPath();
      ctx.moveTo(seg.a.x, seg.a.y);
      ctx.lineTo(seg.b.x, seg.b.y);
      ctx.stroke();
    }
    // tronco e cabeca
    ctx.beginPath();
    ctx.moveTo(J.hips.x, J.hips.y);
    ctx.lineTo(J.chest.x, J.chest.y);
    ctx.stroke();
    ctx.lineWidth = Math.max(1.6, M.limbWidth * 0.22);
    ctx.strokeStyle = rgba(gc, 0.7 * a);
    ctx.beginPath();
    ctx.arc(J.head.x, J.head.y, M.headR, 0, TAU);
    ctx.stroke();
    // articulacoes
    ctx.fillStyle = rgba('#ffffff', 0.5 * a);
    for (const k of ['elbowL', 'elbowR', 'kneeL', 'kneeR', 'handL', 'handR']) {
      ctx.beginPath();
      ctx.arc(J[k].x, J[k].y, 2.4, 0, TAU);
      ctx.fill();
    }
    // varredura horizontal
    ctx.globalAlpha = 0.22 * a;
    ctx.fillStyle = gc;
    const top = J.head.y - M.headR;
    const bot = Math.max(J.ankleL.y, J.ankleR.y);
    for (let y = top; y < bot; y += 8) {
      ctx.fillRect(J.hips.x - M.headR * 2.4, y, M.headR * 4.8, 1.5);
    }
    ctx.restore();
  } else {
    paintSilhouette(ctx, J, char, { color: char.body, alpha: 1, blur: 0 });
  }

  // 5. extras luminosos
  if (char.extras.includes('nexHalo')) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(J.head.x, J.head.y, M.headR * 0.4, J.head.x, J.head.y, M.headR * 2.6);
    g.addColorStop(0, rgba(PALETTE.cyan, 0.16 * energy));
    g.addColorStop(1, rgba(PALETTE.cyan, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(J.head.x, J.head.y, M.headR * 2.6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // 6. olhos
  if (!opts.ghost) drawEyes(ctx, J, char, opts);

  // 7. simbolo do peito
  const chestAng = Math.atan2(J.chest.x - J.hips.x, -(J.chest.y - J.hips.y));
  const perp = { x: Math.cos(chestAng), y: Math.sin(chestAng) };
  const mx = (J.hips.x + J.chest.x) / 2 + perp.x * M.torsoWidth * 0.5;
  const my = (J.hips.y + J.chest.y) / 2 + perp.y * M.torsoWidth * 0.5;
  if (!opts.ghost || opts.ghostDetails) {
    drawGlyph(ctx, char.symbol, {
      x: mx,
      y: my,
      size: M.torsoWidth * 1.55,
      angle: chestAng,
      color: char.symbolColor,
      energy: char.symbol === 'zero' ? 0.55 * energy : energy,
      lineWidth: 2.4 * scale,
    });
  }

  // 8. nucleo luminoso do NEX
  if (char.extras.includes('nexCore')) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const pulse = 0.7 + Math.sin(t * 3.4) * 0.3;
    const g = ctx.createRadialGradient(mx, my, 0, mx, my, M.torsoWidth * 3.4 * pulse * energy);
    g.addColorStop(0, rgba(PALETTE.cyanPale, 0.85 * energy));
    g.addColorStop(0.35, rgba(PALETTE.cyan, 0.4 * energy));
    g.addColorStop(1, rgba(PALETTE.cyan, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(mx, my, M.torsoWidth * 3.4 * pulse * energy, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  // 9. fragmentos de Vektor nos ombros
  if (char.extras.includes('vektorSpikes')) {
    ctx.save();
    ctx.strokeStyle = rgba(PALETTE.red, 0.75 * energy);
    ctx.lineWidth = 3 * scale;
    ctx.shadowColor = rgba(PALETTE.red, 0.9);
    ctx.shadowBlur = 12;
    for (const s of [J.shoulderL, J.shoulderR]) {
      ctx.beginPath();
      ctx.moveTo(s.x - M.shoulderWidth * 0.8, s.y - M.shoulderWidth * 0.4);
      ctx.lineTo(s.x - M.shoulderWidth * 1.5, s.y - M.shoulderWidth * 1.3);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
}

/** Linha de mira / rastro de velocidade reutilizavel por efeitos. */
export function limbTrail(ctx, a, b, color, width, alpha) {
  ctx.save();
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.restore();
}
