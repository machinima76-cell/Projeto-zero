/**
 * PROJETO ZERO — core/config.js
 * Constantes globais da serie. Um unico lugar para formato, fps e paleta.
 */

export const PROJECT = {
  name: 'PROJETO ZERO',
  version: '1.0.0',
  episode: 'EP01 — O SINAL',
};

/** Formato vertical 9:16. */
export const VIDEO = {
  width: 1080,
  height: 1920,
  fps: 24,
  aspect: 9 / 16,
};

/** Paleta oficial da serie. Nao usar cores fora desta lista nos personagens. */
export const PALETTE = {
  black: '#000000',
  ink: '#05070a',       // preto de cenario (nao absoluto, evita banding)
  inkSoft: '#0a0f16',
  white: '#f4f8ff',     // branco dos personagens / detalhes
  whiteDim: '#b9c6d8',
  cyan: '#22e0ff',      // energia / tecnologia
  cyanDeep: '#0a8fb0',
  cyanPale: '#a8f4ff',
  red: '#ff2b3d',       // inimigos / ameaca
  redDeep: '#8c0a16',
  amber: '#ffb03a',     // lampadas, alerta secundario (uso raro)
  fogBlue: '#16324a',
  steel: '#1a2430',
  smoke: '#2a3138',
};

export const FONT = {
  display: 'Orbitron',   // titulos / HUD numerico
  text: 'Rajdhani',      // legendas / interface
  mono: 'Rajdhani',
};

/** Area segura vertical: margens que nunca devem conter rostos/acoes vitais. */
export const SAFE_AREA = {
  top: 120,
  bottom: 260, // zona de UI de plataformas verticais (legendas, botoes)
  left: 48,
  right: 48,
};

export const DEFAULT_SCENE_SECONDS = 12;
