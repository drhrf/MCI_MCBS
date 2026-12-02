/* indicadores.js — fórmulas de indicadores de saúde usadas nas figuras.
 *
 * Módulo puro (sem DOM), conferido por tools/conferir_valores_fase4.mjs.
 */

/**
 * Taxa por base (óbitos por 1.000 nascidos vivos, por exemplo).
 * Devolve null quando o denominador não é positivo ou os valores não são finitos.
 */
export function taxaPorBase(numerador, denominador, base = 1000) {
  if (!Number.isFinite(numerador) || !Number.isFinite(denominador) || denominador <= 0) {
    return null;
  }
  return (numerador / denominador) * base;
}

/** Atalho para a taxa de mortalidade infantil por 1.000 nascidos vivos. */
export function taxaMortalidadeInfantil(obitosMenoresDeUmAno, nascidosVivos) {
  return taxaPorBase(obitosMenoresDeUmAno, nascidosVivos, 1000);
}
