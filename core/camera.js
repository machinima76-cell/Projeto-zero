/**
 * PROJETO ZERO — core/camera.js
 * Camera cinematografica 2D: posicao, zoom, roll e tremor de impacto.
 *
 * O tremor e ANALITICO (funcao do tempo), nao acumulativo: qualquer quadro pode
 * ser renderizado isoladamente (scrub na interface, exportacao paralela) e o
 * resultado e sempre o mesmo.
 */

import { VIDEO } from './config.js';
import { clamp, lerp, noise1, smoothstep } from './math.js';

export class Camera {
  constructor(width = VIDEO.width, height = VIDEO.height) {
    this.width = width;
    this.height = height;
    this.x = 0;
    this.y = height / 2;
    this.zoom = 1;
    this.roll = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.shakeRot = 0;
    this.stats = {};
  }

  set(s = {}) {
    this.x = s.x ?? this.x;
    this.y = s.y ?? this.y;
    this.zoom = s.zoom ?? 1;
    this.roll = s.roll ?? 0;
    this.shakeX = s.shakeX ?? 0;
    this.shakeY = s.shakeY ?? 0;
    this.shakeRot = s.shakeRot ?? 0;
    this.stats = { zoom: this.zoom, x: this.x, y: this.y };
    return this;
  }

  apply(ctx) {
    const { width, height } = this;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-(this.roll + this.shakeRot));
    const z = this.zoom;
    ctx.scale(z, z);
    ctx.translate(-(this.x + this.shakeX), -(this.y + this.shakeY));
  }

  release(ctx) {
    ctx.restore();
  }

  worldToScreen(p) {
    const dx = p.x - (this.x + this.shakeX);
    const dy = p.y - (this.y + this.shakeY);
    const r = -(this.roll + this.shakeRot);
    const c = Math.cos(r);
    const s = Math.sin(r);
    return {
      x: this.width / 2 + (dx * c - dy * s) * this.zoom,
      y: this.height / 2 + (dx * s + dy * c) * this.zoom,
    };
  }

  screenToWorld(p) {
    const dx = (p.x - this.width / 2) / this.zoom;
    const dy = (p.y - this.height / 2) / this.zoom;
    const r = -(this.roll + this.shakeRot);
    const c = Math.cos(r);
    const s = Math.sin(r);
    return {
      x: this.x + this.shakeX + (dx * c + dy * s),
      y: this.y + this.shakeY + (-dx * s + dy * c),
    };
  }

  visibleWorldRect() {
    const halfW = this.width / 2 / this.zoom;
    const halfH = this.height / 2 / this.zoom;
    return { x0: this.x - halfW, x1: this.x + halfW, y0: this.y - halfH, y1: this.y + halfH };
  }
}

/**
 * Soma de impulsos de tremor (funcao do tempo).
 * events: [{ t, amount, decay, freq }]
 */
export function shakeOffsets(events, t, scale = 1) {
  let x = 0;
  let y = 0;
  let rot = 0;
  for (const e of events) {
    const dt = t - e.t;
    if (dt < 0) continue;
    const decay = e.decay ?? 8;
    const amp = (e.amount ?? 20) * Math.exp(-decay * dt);
    if (amp < 0.05) continue;
    const f = e.freq ?? 30;
    x += (noise1(t * f, 11) * 2 - 1) * amp;
    y += (noise1(t * f + 40, 27) * 2 - 1) * amp;
    rot += ((noise1(t * f * 0.7 + 9, 5) * 2 - 1) * amp) / 1100;
  }
  return { x: x * scale, y: y * scale, rot: rot * scale };
}

/**
 * Enquadramento de camera por chaves com foco/zoom suaves.
 * shots: [{ t0, t1, from:{x,y,zoom,roll}, to:{...}, ease }]
 */
export function sampleShots(shots, t) {
  if (!shots.length) return { x: 0, y: VIDEO.height / 2, zoom: 1, roll: 0 };
  let s = shots[0];
  for (const sh of shots) if (t >= sh.t0) s = sh;
  const p = clamp((t - s.t0) / Math.max(1e-4, s.t1 - s.t0), 0, 1);
  const e = (s.curve || smoothstep)(p);
  const a = s.from;
  const b = s.to;
  return {
    x: lerp(a.x, b.x, e),
    y: lerp(a.y, b.y, e),
    zoom: lerp(a.zoom ?? 1, b.zoom ?? 1, e),
    roll: lerp(a.roll ?? 0, b.roll ?? 0, e),
  };
}
