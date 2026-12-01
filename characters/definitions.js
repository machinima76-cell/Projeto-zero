/**
 * PROJETO ZERO — characters/definitions.js
 * Ficha tecnica dos quatro personagens fixos da serie.
 * A aparencia e definida UMA vez aqui e reutilizada em todos os episodios/cenas.
 * Nenhuma cena deve redesenhar um personagem por conta propria.
 */

import { PALETTE } from '../core/config.js';

export const CHARACTERS = {
  madson: {
    id: 'madson',
    name: 'MADSON',
    role: 'protagonista',
    body: PALETTE.ink,
    rim: '#6f9fc4',
    rimAlpha: 0.42,
    eye: PALETTE.white,
    eyeGlow: 6,
    eyeStyle: 'dots',
    symbol: 'madson',
    symbolColor: PALETTE.cyan,
    accent: PALETTE.cyan,
    glow: 0.5,
    shadow: 0.55,
    extras: [],
  },
  vektor: {
    id: 'vektor',
    name: 'VEKTOR',
    role: 'antagonista',
    body: '#070304',
    rim: '#8e1020',
    rimAlpha: 0.3,
    eye: PALETTE.red,
    eyeGlow: 18,
    eyeStyle: 'slits',
    symbol: 'vektor',
    symbolColor: PALETTE.red,
    accent: PALETTE.red,
    glow: 0.8,
    shadow: 0.6,
    extras: ['vektorSpikes'],
  },
  nex: {
    id: 'nex',
    name: 'NEX',
    role: 'aliado',
    body: '#e9f3ff',
    rim: '#0a2a3c',
    rimAlpha: 0.85,
    eye: PALETTE.cyan,
    eyeGlow: 22,
    eyeStyle: 'digital',
    symbol: 'nex',
    symbolColor: PALETTE.cyan,
    accent: PALETTE.cyan,
    glow: 1.0,
    shadow: 0.25,
    extras: ['nexCore', 'nexHalo'],
  },
  zero: {
    id: 'zero',
    name: 'COMANDANTE ZERO',
    role: 'lider da ORDEM',
    body: PALETTE.ink,
    rim: '#8a97ad',
    rimAlpha: 0.36,
    eye: PALETTE.white,
    eyeGlow: 8,
    eyeStyle: 'dots',
    symbol: 'zero',
    symbolColor: PALETTE.white,
    accent: PALETTE.whiteDim,
    glow: 0.45,
    shadow: 0.6,
    extras: ['cape'],
  },
};

export const CHARACTER_LIST = Object.values(CHARACTERS);

export const getCharacter = (id) => CHARACTERS[id] || CHARACTERS.madson;
