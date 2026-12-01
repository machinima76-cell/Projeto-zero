/**
 * PROJETO ZERO — core/parallax.js
 * Transformacao de camadas de cenario.
 *
 * Cada camada tem `p` (0 = infinitamente longe, 1 = plano dos personagens).
 * Os cenarios sao desenhados em "espaco de cenario": x 0..1080, y 0..1920,
 * onde y coincide com o y do mundo (o chao do episodio fica em y=1450).
 */

import { VIDEO } from './config.js';

export function layerTransform(ctx, cam, p = 1, rollFactor = 0) {
  const W = VIDEO.width;
  const H = VIDEO.height;
  const z = 1 + (cam.zoom - 1) * p;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  if (rollFactor && cam.roll) ctx.rotate(-cam.roll * rollFactor);
  ctx.scale(z, z);
  ctx.translate(-W / 2 - cam.x * p, -H / 2 - (cam.y - H / 2) * p);
}

export const restoreLayer = (ctx) => ctx.restore();

/** Converte um ponto do espaco de cenario para a tela (para HUD/legendas ancoradas). */
export function envToScreen(p, cam, x, y) {
  const W = VIDEO.width;
  const H = VIDEO.height;
  const z = 1 + (cam.zoom - 1) * p;
  return {
    x: (x - W / 2 - cam.x * p) * z + W / 2,
    y: (y - H / 2 - (cam.y - H / 2) * p) * z + H / 2,
  };
}
