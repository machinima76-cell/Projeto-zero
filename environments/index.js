/**
 * PROJETO ZERO — environments/index.js
 * Registro dos cenarios. A interface e as cenas consultam por id.
 */

import { create as city } from './city.js';
import { create as underground } from './underground.js';
import { create as orderbase } from './orderbase.js';
import { create as bridge } from './bridge.js';

export const ENVIRONMENTS = {
  city: { id: 'city', name: 'Cidade de Vertice', create: city, groundY: 1450, description: 'Cidade abandonada, noite, neblina e postes mortos.' },
  underground: { id: 'underground', name: 'Complexo Subterraneo', create: underground, groundY: 1450, description: 'Camara do artefato, arcos, tubulacao e marca no piso.' },
  orderbase: { id: 'orderbase', name: 'Base da ORDEM', create: orderbase, groundY: 1450, description: 'Sala de comando, emblema, telas e luz de emergencia.' },
  bridge: { id: 'bridge', name: 'Ponte Suspensa', create: bridge, groundY: 1430, description: 'Vao suspenso na neblina, cabos e luzes de sodio.' },
};

export const ENV_LIST = Object.values(ENVIRONMENTS);
export const getEnvironment = (id) => ENVIRONMENTS[id] || ENVIRONMENTS.city;

/** Cache de instancias: cada cenario pre-compila sua geometria uma unica vez. */
const cache = new Map();
export function getEnvironmentInstance(id, params = {}) {
  const key = id + ':' + JSON.stringify(params);
  if (!cache.has(key)) {
    const def = getEnvironment(id);
    cache.set(key, def.create(params));
  }
  return cache.get(key);
}
export function clearEnvironmentCache() {
  cache.clear();
}
