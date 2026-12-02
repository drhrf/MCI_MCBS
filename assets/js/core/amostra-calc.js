/* amostra-calc.js — fórmulas de tamanho de amostra (módulo puro).
 *
 * Usado pela calculadora da Aula 4 e pelos testes de tools/conferir_valores.mjs.
 * Convenções de entrada:
 *   confianca e perdas: valores em porcentagem (0 a 100)
 *   p, margem e poder: proporções (0 a 1)
 *   sigma e delta: na mesma unidade do desfecho
 *
 * As fórmulas supõem amostragem aleatória, população grande e, no caso das
 * médias, grupos de tamanhos iguais. O n final repõe perdas previstas:
 * n0 / (1 − perdas), arredondado para cima apenas no final.
 */

import { zInverso } from './rng.js';

/** Quantil z da normal padrão para um nível de confiança em %. */
export function zConfianca(confianca) {
  return zInverso(1 - (1 - confianca / 100) / 2);
}

/** Ajusta o n inicial para as perdas previstas (porcentagem). */
export function ajustarPerdas(n0, perdasPct) {
  const perdas = Math.min(99, Math.max(0, perdasPct)) / 100;
  return n0 / (1 - perdas);
}

/**
 * Estimativa de uma proporção.
 * @param {{confianca?:number, p:number, margem:number, perdas?:number}} opcoes
 */
export function nProporcao({ confianca = 95, p, margem, perdas = 0 }) {
  const z = zConfianca(confianca);
  const n0 = (z * z * p * (1 - p)) / (margem * margem);
  const nAjustado = ajustarPerdas(n0, perdas);
  return { z, n0, nAjustado, nFinal: Math.ceil(nAjustado) };
}

/**
 * Comparação de duas médias com grupos iguais.
 * @param {{confianca?:number, poder?:number, sigma:number, delta:number, perdas?:number}} opcoes
 */
export function nDuasMedias({
  confianca = 95,
  poder = 0.8,
  sigma,
  delta,
  perdas = 0,
}) {
  const zAlfa = zConfianca(confianca);
  const zBeta = zInverso(poder);
  const n0 = (2 * (zAlfa + zBeta) ** 2 * sigma ** 2) / delta ** 2;
  const nAjustado = ajustarPerdas(n0, perdas);
  const nGrupo = Math.ceil(nAjustado);
  return { zAlfa, zBeta, n0, nAjustado, nGrupo, total: nGrupo * 2 };
}
