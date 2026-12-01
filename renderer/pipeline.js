/**
 * PROJETO ZERO — renderer/pipeline.js
 * Pipeline de desenho compartilhado: navegador (preview) e Node (exportacao)
 * chamam exatamente esta funcao, garantindo que o video final seja identico
 * ao que aparece na interface.
 *
 * ORDEM: fundo -> cenario (camadas com parallax) -> atores -> efeitos de mundo
 *        -> efeitos de tela -> overlays -> pos-processamento.
 */

import { VIDEO, PALETTE } from '../core/config.js';
import { rgba, clamp01 } from '../core/math.js';
import { drawCharacter } from '../characters/render.js';
import { drawEffects } from '../effects/index.js';
import { drawOverlays, drawContinue } from './overlays.js';
import { filmGrain, vignette, scanlines } from '../environments/common.js';

const W = VIDEO.width;
const H = VIDEO.height;

/** Preenche o quadro com preto absoluto (evita restos do quadro anterior). */
export function clearFrame(ctx) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

/**
 * Desenha um quadro completo.
 * @param {CanvasRenderingContext2D} ctx
 * @param {object} frame estado amostrado do episodio
 */
export function drawFrame(ctx, frame) {
  const { env, cam, t, actors = [], effects = [], overlay = null, post = {} } = frame;
  // Os efeitos de uma cena sao autorados em tempo LOCAL (t0 relativo ao inicio da
  // cena). O overlay (legendas/cartelas) usa o tempo GLOBAL do episodio.
  const ft = frame.sceneT ?? t;
  clearFrame(ctx);

  // 1. cenario
  if (env) env.draw(ctx, { cam, t: frame.sceneT ?? t, params: frame.envParams || {} });

  // 2. atores (em coordenadas de mundo)
  cam.apply(ctx);
  // props de cenario atras dos personagens (artefato, consoles, portais)
  drawEffects(ctx, frame.propsBack || [], ft, 'world');
  for (const a of actors) {
    if (a.skipDraw) continue;
    drawCharacter(ctx, a.char, a.J, { ...a.opts, time: t });
  }
  // 3. efeitos de mundo
  drawEffects(ctx, effects, ft, 'world');
  drawEffects(ctx, frame.propsFront || [], ft, 'world');
  cam.release(ctx);

  // 4. efeitos de tela
  drawEffects(ctx, effects, ft, 'screen');

  // 5. overlays (legendas, HUD, cartelas)
  drawOverlays(ctx, overlay, t);

  // 6. pos-processamento
  if (post.letterbox) {
    ctx.save();
    ctx.fillStyle = '#000';
    const h = H * (post.letterbox === true ? 0.055 : post.letterbox);
    ctx.fillRect(0, 0, W, h);
    ctx.fillRect(0, H - h, W, h);
    ctx.restore();
  }
  if (post.desaturate > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = rgba('#808080', post.desaturate * 0.85);
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (post.tint) {
    ctx.save();
    ctx.globalCompositeOperation = 'overlay';
    ctx.fillStyle = post.tint;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  if (post.grain !== false) filmGrain(ctx, t, { alpha: post.grainAlpha ?? 0.045, step: 7, seed: 3 });
  if (post.scanlines) scanlines(ctx, post.scanlines, 4);
  vignette(ctx, post.vignette ?? 0.7);

  if (post.fadeToBlack > 0) {
    ctx.save();
    ctx.fillStyle = rgba('#000000', clamp01(post.fadeToBlack));
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
  // cartela final fica ACIMA do fade para preto
  if (frame.overlay && frame.overlay.continueAt != null) {
    drawContinue(ctx, t, { from: frame.overlay.continueAt });
  }
  if (post.flash > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rgba(post.flashColor || '#ffffff', clamp01(post.flash));
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}

export { W, H };
