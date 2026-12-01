/**
 * PROJETO ZERO — core/rig.js
 * Esqueleto por articulacoes (FK) e sistema de poses.
 *
 * Convencoes:
 *  - Mundo em unidades de pixel (1 unidade = 1px com zoom 1). Y cresce para baixo.
 *  - Personagem "olha" para +x por padrao. `facing = -1` espelha.
 *  - Angulos em GRAUS na autoria (poses e clipes) e RADIANOS no solver.
 *  - Angulo de osso 0 = apontando para BAIXO; positivo gira para +x (frente).
 *  - Joelho dobra sempre para tras: shinAngle = hipAngle - kneeBend (kneeBend >= 0).
 *  - Cotovelo dobra para frente: foreArmAngle = shoulderAngle + elbowBend (>= 0).
 *  - Comprimentos de osso sao CONSTANTES: as proporcoes nunca deformam.
 */

import { DEG, clamp, lerp, TAU } from './math.js';

export const BASE = {
  height: 600,
  thigh: 152,
  shin: 152,
  foot: 50,
  torso: 188,
  neck: 10,
  headR: 44,
  upperArm: 116,
  foreArm: 104,
  hand: 19,
  hipWidth: 16,
  shoulderWidth: 21,
  limbWidth: 16.5,
  torsoWidth: 17,
};

/** Proporcoes por personagem (multiplicadores sobre BASE). */
export const PROPORTIONS = {
  madson: { scale: 1.0, limb: 1.0, head: 1.0, torso: 1.0, stride: 1.0, lean: 0 },
  vektor: { scale: 1.07, limb: 0.94, head: 0.96, torso: 1.02, stride: 1.08, lean: 2 },
  nex: { scale: 0.99, limb: 0.92, head: 1.02, torso: 1.0, stride: 0.98, lean: -1 },
  zero: { scale: 1.12, limb: 1.02, head: 0.98, torso: 1.04, stride: 1.02, lean: 0 },
};

/** Medidas resolvidas de um personagem. */
export function metricsFor(charId) {
  const p = PROPORTIONS[charId] || PROPORTIONS.madson;
  const s = p.scale;
  const m = {
    thigh: BASE.thigh * s,
    shin: BASE.shin * s,
    foot: BASE.foot * s,
    torso: BASE.torso * s,
    neck: BASE.neck * s,
    headR: BASE.headR * s * p.head,
    upperArm: BASE.upperArm * s,
    foreArm: BASE.foreArm * s,
    hand: BASE.hand * s,
    hipWidth: BASE.hipWidth * s,
    shoulderWidth: BASE.shoulderWidth * s,
    limbWidth: BASE.limbWidth * s * p.limb,
    torsoWidth: BASE.torsoWidth * s,
    stride: p.stride,
    lean: p.lean,
  };
  m.standHeight = m.thigh + m.shin + m.torso + m.neck + m.headR * 2;
  m.hipHeight = m.thigh + m.shin;
  return m;
}

/** Pose neutra (em pe, de frente para +x). Valores em GRAUS. */
export function neutralPose() {
  return {
    rootX: 0,
    rootY: 0, // altura do quadril acima do chao (0 = usa altura padrao)
    rootRot: 0,
    spine: 3,
    chest: 0,
    neck: 0,
    head: 0,
    headTurn: 0,
    squash: 1,
    facing: 1,
    armL: { shoulder: 4, elbow: 8, wrist: 0, spread: 0 },
    armR: { shoulder: -4, elbow: 10, wrist: 0, spread: 0 },
    legL: { hip: 3, knee: 4, foot: 0 },
    legR: { hip: -3, knee: 4, foot: 0 },
    flags: {},
  };
}

const NUM_KEYS = [
  ['rootX'], ['rootY'], ['rootRot'], ['spine'], ['chest'], ['neck'], ['head'], ['headTurn'], ['squash'],
  ['armL.shoulder'], ['armL.elbow'], ['armL.wrist'], ['armL.spread'],
  ['armR.shoulder'], ['armR.elbow'], ['armR.wrist'], ['armR.spread'],
  ['legL.hip'], ['legL.knee'], ['legL.foot'],
  ['legR.hip'], ['legR.knee'], ['legR.foot'],
];

const getPath = (o, path) => path.split('.').reduce((a, k) => a[k], o);
function setPath(o, path, v) {
  const parts = path.split('.');
  const last = parts.pop();
  const t = parts.reduce((a, k) => a[k], o);
  t[last] = v;
}

/** Interpolacao entre duas poses (t=0 -> a, t=1 -> b). */
export function blendPose(a, b, t) {
  const out = structuredCloneSafe(a);
  for (const [path] of NUM_KEYS) {
    setPath(out, path, lerp(getPath(a, path), getPath(b, path), t));
  }
  out.facing = t < 0.5 ? a.facing : b.facing;
  out.flags = { ...a.flags, ...b.flags };
  return out;
}

/** Soma aditiva de poses (usada para camadas: respiracao, recuo de impacto, olhar). */
export function addPose(base, delta, weight = 1) {
  const out = structuredCloneSafe(base);
  for (const [path] of NUM_KEYS) {
    const d = getPath(delta, path);
    if (typeof d === 'number') setPath(out, path, getPath(base, path) + d * weight);
  }
  return out;
}

/** Clona uma pose sem depender de structuredClone do ambiente. */
export function structuredCloneSafe(o) {
  return {
    ...o,
    armL: { ...o.armL },
    armR: { ...o.armR },
    legL: { ...o.legL },
    legR: { ...o.legR },
    flags: { ...(o.flags || {}) },
  };
}

const DOWN = (a) => ({ x: Math.sin(a), y: Math.cos(a) });
const UP = (a) => ({ x: Math.sin(a), y: -Math.cos(a) });

/**
 * Cinematica direta: pose + posicao no mundo -> articulacoes em coordenadas de mundo.
 * `ground` e o y do chao sob o personagem; `pose.rootY` desloca o quadril para cima.
 */
export function solve(pose, metric, ground = 0, worldX = 0) {
  const M = metric;
  const J = {};

  const hipH = M.hipHeight * (pose.squash ?? 1) + (pose.rootY || 0);
  const spineRad = ((pose.spine || 0) + (M.lean || 0)) * DEG;
  const chestRad = spineRad + (pose.chest || 0) * DEG;
  const neckRad = chestRad + (pose.neck || 0) * DEG;
  const headRad = neckRad + (pose.head || 0) * DEG;

  J.hips = { x: worldX, y: ground - hipH };
  // Tronco: quadril -> peito
  J.chest = {
    x: J.hips.x + Math.sin(chestRad) * M.torso,
    y: J.hips.y - Math.cos(chestRad) * M.torso,
  };
  J.neckBase = {
    x: J.chest.x + Math.sin(chestRad) * M.neck,
    y: J.chest.y - Math.cos(chestRad) * M.neck,
  };
  J.head = {
    x: J.neckBase.x + Math.sin(headRad) * (M.headR * 0.88),
    y: J.neckBase.y - Math.cos(headRad) * (M.headR * 0.88),
  };
  J.headAngle = headRad;

  // Perpendicular ao tronco (lateral aparente na vista de perfil)
  const perp = { x: Math.cos(chestRad), y: Math.sin(chestRad) };

  // Ombro da frente (R) e de tras (L)
  J.shoulderR = {
    x: J.chest.x + perp.x * M.shoulderWidth * 0.55,
    y: J.chest.y + perp.y * M.shoulderWidth * 0.55,
  };
  J.shoulderL = {
    x: J.chest.x - perp.x * M.shoulderWidth * 0.75,
    y: J.chest.y - perp.y * M.shoulderWidth * 0.75,
  };

  // Bracos
  for (const [side, sh] of [['L', J.shoulderL], ['R', J.shoulderR]]) {
    const arm = pose['arm' + side];
    const spread = (arm.spread || 0) * DEG;
    const shA = chestRad + (arm.shoulder || 0) * DEG + (side === 'L' ? -spread : spread);
    J['shoulderAngle' + side] = shA;
    J['elbow' + side] = {
      x: sh.x + DOWN(shA).x * M.upperArm,
      y: sh.y + DOWN(shA).y * M.upperArm,
    };
    const faA = shA + (arm.elbow || 0) * DEG;
    J['foreAngle' + side] = faA;
    J['wrist' + side] = {
      x: J['elbow' + side].x + DOWN(faA).x * M.foreArm,
      y: J['elbow' + side].y + DOWN(faA).y * M.foreArm,
    };
    const handA = faA + (arm.wrist || 0) * DEG;
    J['hand' + side] = {
      x: J['wrist' + side].x + DOWN(handA).x * M.hand * 0.7,
      y: J['wrist' + side].y + DOWN(handA).y * M.hand * 0.7,
    };
  }

  // Pernas
  for (const [side, sgn] of [['L', -1], ['R', 1]]) {
    const leg = pose['leg' + side];
    const hipA = (leg.hip || 0) * DEG;
    J['hip' + side] = {
      x: J.hips.x + sgn * Math.cos(spineRad) * M.hipWidth * 0.35,
      y: J.hips.y + sgn * Math.sin(spineRad) * M.hipWidth * 0.35,
    };
    J['knee' + side] = {
      x: J['hip' + side].x + DOWN(hipA).x * M.thigh,
      y: J['hip' + side].y + DOWN(hipA).y * M.thigh,
    };
    const shinA = hipA - (leg.knee || 0) * DEG;
    J['shinAngle' + side] = shinA;
    J['ankle' + side] = {
      x: J['knee' + side].x + DOWN(shinA).x * M.shin,
      y: J['knee' + side].y + DOWN(shinA).y * M.shin,
    };
    // Pe: 0 = apontando para frente (+x), acompanha a rotacao da canela
    const footA = shinA + (leg.foot || 0) * DEG;
    J['footAngle' + side] = footA;
    J['toe' + side] = {
      x: J['ankle' + side].x + Math.cos(footA) * M.foot,
      y: J['ankle' + side].y + Math.sin(footA) * M.foot,
    };
    J['heel' + side] = {
      x: J['ankle' + side].x - Math.cos(footA) * M.foot * 0.22,
      y: J['ankle' + side].y - Math.sin(footA) * M.foot * 0.22,
    };
  }

  // Rotacao global (cabeca para o lado, giro de corpo no ar)
  if (pose.rootRot) {
    const a = pose.rootRot * DEG;
    const c = Math.cos(a);
    const s = Math.sin(a);
    for (const k of Object.keys(J)) {
      const p = J[k];
      if (p && typeof p === 'object' && 'x' in p) {
        const dx = p.x - J.hips.x;
        const dy = p.y - J.hips.y;
        p.x = J.hips.x + dx * c - dy * s;
        p.y = J.hips.y + dx * s + dy * c;
      }
    }
  }

  J.metrics = M;
  J.pose = pose;
  J.ground = ground;
  J.facing = pose.facing || 1;
  return J;
}

/** Caixa envolvente do esqueleto (para validacao de area segura e enquadramento). */
export function skeletonBounds(J) {
  const pts = [
    J.hips, J.chest, J.head, J.neckBase,
    J.elbowL, J.elbowR, J.wristL, J.wristR, J.handL, J.handR,
    J.kneeL, J.kneeR, J.ankleL, J.ankleR, J.toeL, J.toeR,
  ];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) {
    x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x);
    y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y);
  }
  const r = J.metrics.headR;
  return { x0: x0 - r * 0.4, y0: y0 - r * 0.2, x1: x1 + r * 0.4, y1 };
}

/** Utilitario de autoria: resolve uma pose com medidas e chao, pronta para os clipes. */
export function makeRig(charId) {
  const metric = metricsFor(charId);
  return {
    charId,
    metric,
    solve: (pose, ground = 0, worldX = 0) => solve(pose, metric, ground, worldX),
  };
}

/** Normaliza angulo para -PI..PI (util em interpolacoes de rotacao). */
export const wrapAngle = (a) => {
  let x = a % TAU;
  if (x > Math.PI) x -= TAU;
  if (x < -Math.PI) x += TAU;
  return x;
};

/** Compat: mantem a API de clamp de angulo usada pelos clipes. */
export const clampDeg = (v, a, b) => clamp(v, a, b);

/**
 * TRAVA DE CONTATO COM O CHAO.
 * Resolve a pose e reposiciona o personagem para que o pe de apoio toque o chao.
 * Isso gera automaticamente a oscilacao vertical correta da bacia durante a
 * caminhada (o que remove o efeito de "flutuacao").
 *
 * Retorna { J, adjusted, support }.
 *  - adjusted: quanto o chao foi deslocado para plantar o pe (0 se opt-out)
 *  - support: altura do ponto mais baixo do pe antes do ajuste
 */
export function solvePlanted(pose, metric, ground = 0, worldX = 0, opts = {}) {
  const J = solve(pose, metric, ground, worldX);
  if (opts.plant === false) return { J, adjusted: 0, support: footLowest(J) };
  const support = footLowest(J);
  const target = opts.supportY ?? ground;
  const delta = target - support;
  if (Math.abs(delta) < 0.001) return { J, adjusted: 0, support };
  const J2 = solve(pose, metric, ground + delta, worldX);
  return { J: J2, adjusted: delta, support };
}

/** Ponto mais baixo das duas extremidades inferiores. */
export function footLowest(J) {
  let low = -Infinity;
  for (const side of ['L', 'R']) {
    const pts = [J['ankle' + side], J['toe' + side], J['heel' + side]];
    for (const p of pts) if (p && p.y > low) low = p.y;
  }
  return low;
}

/** Ponto de contato do pe (usado para poeira/impacto). */
export function footContactPoint(J, side = 'R') {
  const a = J['ankle' + side];
  const t = J['toe' + side];
  return { x: (a.x + t.x) / 2, y: Math.max(a.y, t.y) };
}

/**
 * Mede o comprimento de passada de um clipe ciclico em unidades de mundo:
 * distancia horizontal percorrida pelo pe de apoio durante a fase de apoio.
 * Permite que a fase seja derivada da distancia (sem patinar).
 */
export function measureStride(clipFn, metric, samples = 96) {
  // 1) acha o instante em que cada perna esta mais plantada (pe mais baixo no mundo)
  let stance = { L: { p: 0, y: -Infinity }, R: { p: 0, y: -Infinity } };
  let minY = { L: Infinity, R: Infinity };
  const frames = [];
  for (let i = 0; i < samples; i++) {
    const p = i / samples;
    const J = solve(clipFn(p), metric, 0, 0);
    frames.push(J);
    for (const side of ['L', 'R']) {
      const y = J['ankle' + side].y;
      if (y > stance[side].y) stance[side] = { p, y, x: J['ankle' + side].x };
    }
  }
  // 2) deslocamento do pe de apoio entre o contato e o fim do apoio
  let best = 0;
  for (const side of ['L', 'R']) {
    const contact = stance[side].p;
    // procura o proximo contato da MESMA perna (meio ciclo depois)
    for (let i = 0; i < samples; i++) {
      const p = (contact + i / samples) % 1;
      const J = frames[Math.floor(p * samples) % samples];
      // fim do apoio = quando a perna dessa vez e a mais alta das duas
      const other = side === 'L' ? 'R' : 'L';
      if (J['ankle' + side].y < J['ankle' + other].y - 6) {
        const d = Math.abs(J['ankle' + side].x - stance[side].x);
        if (d > best) best = d;
        break;
      }
    }
  }
  // O corpo avanca o dobro do recuo de um pe por ciclo completo
  return best > 1 ? best * 2 : 300;
}
