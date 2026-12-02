/* probabilidade.js — funções puras de probabilidade e de testes diagnósticos.
 *
 * Usado pelos widgets da Aula 11 e por tools/conferir_valores_fase3.mjs.
 * Sem DOM. Convenções: probabilidades em [0, 1]; a normal usa a função de
 * distribuição acumulada de rng.js.
 */

import { normalAcumulada } from './rng.js';

/** Coeficiente binomial C(n, k), com k inteiro em [0, n]. */
export function combinacoes(n, k) {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0 || k < 0 || k > n) {
    return 0;
  }
  const m = Math.min(k, n - k);
  let resultado = 1;
  for (let i = 1; i <= m; i++) {
    resultado = (resultado * (n - m + i)) / i;
  }
  return Math.round(resultado);
}

/** P(X = k) para X ~ Binomial(n, p). */
export function probabilidadeBinomial(n, p, k) {
  if (!Number.isInteger(n) || n < 0 || p < 0 || p > 1) return null;
  if (!Number.isInteger(k) || k < 0 || k > n) return 0;
  if (p === 0) return k === 0 ? 1 : 0;
  if (p === 1) return k === n ? 1 : 0;
  return combinacoes(n, k) * p ** k * (1 - p) ** (n - k);
}

/** P(X ≤ k) para X ~ Binomial(n, p). */
export function probabilidadeBinomialAcumulada(n, p, k) {
  if (!Number.isInteger(n) || n < 0 || p < 0 || p > 1) return null;
  const limite = Math.max(0, Math.min(n, Math.trunc(k)));
  let soma = 0;
  for (let i = 0; i <= limite; i++) soma += probabilidadeBinomial(n, p, i);
  return soma;
}

/** Média e desvio-padrão de uma binomial. */
export function resumoBinomial(n, p) {
  const media = n * p;
  const variancia = n * p * (1 - p);
  return { media, variancia, desvioPadrao: Math.sqrt(variancia) };
}

/** Densidade da normal N(média, desvio). */
export function densidadeNormal(x, media = 0, desvio = 1) {
  if (!(desvio > 0)) return null;
  const z = (x - media) / desvio;
  return Math.exp(-0.5 * z * z) / (desvio * Math.sqrt(2 * Math.PI));
}

/** P(a ≤ X ≤ b) para X ~ N(média, desvio). */
export function probabilidadeNormalEntre(a, b, media = 0, desvio = 1) {
  if (!(desvio > 0)) return null;
  const inferior = Math.min(a, b);
  const superior = Math.max(a, b);
  return normalAcumulada((superior - media) / desvio) -
    normalAcumulada((inferior - media) / desvio);
}

/**
 * Contagens esperadas de um teste diagnóstico em uma população de `total`
 * pessoas, arredondadas para inteiros. O teste é aplicado a todos.
 *
 * sensibilidade: P(teste positivo | doente)
 * especificidade: P(teste negativo | saudável)
 * prevalência: P(doente) antes do teste
 */
export function frequenciasTeste({
  sensibilidade = 0.9,
  especificidade = 0.95,
  prevalencia = 0.01,
  total = 1000,
} = {}) {
  const sens = Math.min(1, Math.max(0, sensibilidade));
  const esp = Math.min(1, Math.max(0, especificidade));
  const prev = Math.min(1, Math.max(0, prevalencia));
  const N = Math.max(0, Math.trunc(total));

  const doentes = Math.round(N * prev);
  const saudaveis = N - doentes;
  const verdadeirosPositivos = Math.round(doentes * sens);
  const falsosNegativos = doentes - verdadeirosPositivos;
  const verdadeirosNegativos = Math.round(saudaveis * esp);
  const falsosPositivos = saudaveis - verdadeirosNegativos;

  const positivos = verdadeirosPositivos + falsosPositivos;
  const negativos = verdadeirosNegativos + falsosNegativos;
  const ppv = positivos > 0 ? verdadeirosPositivos / positivos : null;
  const npv = negativos > 0 ? verdadeirosNegativos / negativos : null;
  const acuracia = N > 0 ? (verdadeirosPositivos + verdadeirosNegativos) / N : null;

  return {
    total: N,
    doentes,
    saudaveis,
    verdadeirosPositivos,
    falsosNegativos,
    verdadeirosNegativos,
    falsosPositivos,
    positivos,
    negativos,
    ppv,
    npv,
    acuracia,
  };
}
