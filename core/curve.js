/**
 * PROJETO ZERO — core/curve.js
 * Curvas ciclicas autorais. Servem para desenhar ciclos de caminhada/corrida com
 * pontos de contato reais (toque de calcanhar, apoio, impulsao) em vez de senoides
 * genericas, que produzem aquele efeito "flutuante".
 */

import { clamp01, smoothstep } from './math.js';

/**
 * Cria uma curva ciclica a partir de pontos [fase(0..1), valor].
 * Interpolacao com smoothstep (facil de controlar e estavel nos extremos).
 */
export function cyclic(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0]);
  if (pts[0][0] > 0) pts.unshift([0, pts[pts.length - 1][1]]);
  if (pts[pts.length - 1][0] < 1) pts.push([1, pts[0][1]]);
  return (phase) => {
    const p = ((phase % 1) + 1) % 1;
    for (let i = 0; i < pts.length - 1; i++) {
      const [t0, v0] = pts[i];
      const [t1, v1] = pts[i + 1];
      if (p >= t0 && p <= t1) {
        const k = t1 === t0 ? 0 : (p - t0) / (t1 - t0);
        return v0 + (v1 - v0) * smoothstep(k);
      }
    }
    return pts[pts.length - 1][1];
  };
}

/** Curva ciclica com derivada continua (Catmull-Rom periodico) para movimentos organicos. */
export function cyclicSmooth(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0]);
  if (pts[0][0] > 0) pts.unshift([0, pts[pts.length - 1][1]]);
  if (pts[pts.length - 1][0] < 1) pts.push([1, pts[0][1]]);
  return (phase) => {
    const p = ((phase % 1) + 1) % 1;
    let i = 0;
    while (i < pts.length - 2 && p > pts[i + 1][0]) i++;
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[Math.min(i + 1, pts.length - 1)];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];
    const k = p2[0] === p1[0] ? 0 : clamp01((p - p1[0]) / (p2[0] - p1[0]));
    const k2 = k * k;
    const k3 = k2 * k;
    return (
      0.5 *
      (2 * p1[1] +
        (-p0[1] + p2[1]) * k +
        (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * k2 +
        (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * k3)
    );
  };
}
