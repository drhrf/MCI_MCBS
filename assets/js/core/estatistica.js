/* estatistica.js — medidas descritivas e de associação (módulo puro).
 *
 * Usado pelos widgets das Aulas 6 a 10 e pelos testes de
 * tools/conferir_valores_fase2.mjs. Sem DOM, para poder rodar no Node.
 *
 * Convenções:
 * - funções recebem vetores de números e devolvem números (ou null quando
 *   a conta não está definida);
 * - quantis usam a interpolação linear do tipo 7 do R, a mesma do d3.quantile;
 * - o coeficiente de variação é devolvido como fração (multiplique por 100
 *   para exibir em %).
 */

import { media, varianciaAmostral, desvioPadraoAmostral } from './rng.js';

export { media, varianciaAmostral, desvioPadraoAmostral };

export function mediana(valores) {
  return quantil(valores, 0.5);
}

/**
 * Quantil com interpolação linear (tipo 7 do R).
 * p = 0 devolve o mínimo; p = 1, o máximo.
 */
export function quantil(valores, p) {
  if (!Array.isArray(valores) || valores.length === 0) return null;
  if (!(p >= 0 && p <= 1)) throw new RangeError('quantil: p deve estar entre 0 e 1.');
  const ordenados = [...valores].sort((a, b) => a - b);
  if (ordenados.length === 1) return ordenados[0];
  const h = (ordenados.length - 1) * p;
  const base = Math.floor(h);
  const resto = h - base;
  if (base + 1 >= ordenados.length) return ordenados[ordenados.length - 1];
  return ordenados[base] + resto * (ordenados[base + 1] - ordenados[base]);
}

/** Quartis com a mesma convenção do quantil tipo 7. */
export function quartis(valores) {
  return {
    q1: quantil(valores, 0.25),
    q2: quantil(valores, 0.5),
    q3: quantil(valores, 0.75),
  };
}

export function intervaloInterquartil(valores) {
  const { q1, q3 } = quartis(valores);
  return q3 - q1;
}

export function amplitude(valores) {
  if (!valores.length) return null;
  return Math.max(...valores) - Math.min(...valores);
}

/**
 * Moda exata: pode haver mais de uma, e valores todos distintos não têm moda.
 * Devolve uma lista ordenada (vazia quando não há repetição).
 */
export function moda(valores) {
  const contagem = new Map();
  let maxima = 0;
  for (const valor of valores) {
    const c = (contagem.get(valor) || 0) + 1;
    contagem.set(valor, c);
    if (c > maxima) maxima = c;
  }
  if (maxima <= 1) return [];
  return [...contagem.entries()]
    .filter(([, c]) => c === maxima)
    .map(([valor]) => valor)
    .sort((a, b) => a - b);
}

/** Variância populacional: média dos desvios ao quadrado (divisor n). */
export function varianciaPopulacional(valores) {
  if (!Array.isArray(valores) || valores.length === 0) return null;
  const m = media(valores);
  let soma = 0;
  for (const valor of valores) {
    const d = valor - m;
    soma += d * d;
  }
  return soma / valores.length;
}

export function desvioPadraoPopulacional(valores) {
  const v = varianciaPopulacional(valores);
  return v === null ? null : Math.sqrt(v);
}

/** Coeficiente de variação: desvio-padrão / |média|; devolve fração. */
export function coeficienteVariacao(valores, { amostral = true } = {}) {
  if (!Array.isArray(valores) || valores.length === 0) return null;
  const m = media(valores);
  if (!Number.isFinite(m) || m === 0) return null;
  const dp = amostral ? desvioPadraoAmostral(valores) : desvioPadraoPopulacional(valores);
  return dp / Math.abs(m);
}

/** Risco (proporção) de uma linha da tabela 2×2. */
export function risco(casos, total) {
  if (!(total > 0)) return null;
  return casos / total;
}

/**
 * Medidas de uma tabela 2×2.
 * Linhas: expostos (a casos, b não casos) e não expostos (c, d).
 * RR e RP têm a mesma aritmética; o nome depende do desenho e do desfecho.
 */
export function medidas2x2({ a, b, c, d }) {
  const totalExp = a + b;
  const totalNaoExp = c + d;
  const riscoExp = risco(a, totalExp);
  const riscoNaoExp = risco(c, totalNaoExp);

  let rr = null;
  if (riscoExp !== null && riscoNaoExp !== null) {
    if (riscoNaoExp > 0) rr = riscoExp / riscoNaoExp;
    else if (riscoExp > 0) rr = Infinity;
    else rr = null;
  }

  const or = b > 0 && c > 0 ? (a * d) / (b * c) : null;

  return {
    a,
    b,
    c,
    d,
    totalExp,
    totalNaoExp,
    riscoExp,
    riscoNaoExp,
    rr,
    or,
    rp: rr, // razão de prevalências para desfechos medidos no mesmo instante
  };
}

/** Correlação de Pearson entre dois vetores. */
export function correlacaoPearson(xs, ys) {
  if (!Array.isArray(xs) || !Array.isArray(ys) || xs.length !== ys.length || xs.length < 3) {
    return null;
  }
  const n = xs.length;
  const mx = media(xs);
  const my = media(ys);
  let sxy = 0;
  let sxx = 0;
  let syy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxy += dx * dy;
    sxx += dx * dx;
    syy += dy * dy;
  }
  if (sxx === 0 || syy === 0) return null;
  return sxy / Math.sqrt(sxx * syy);
}

/** Reta de mínimos quadrados e coeficiente de determinação. */
export function regressaoLinear(xs, ys) {
  if (!Array.isArray(xs) || !Array.isArray(ys) || xs.length !== ys.length || xs.length < 3) {
    return null;
  }
  const n = xs.length;
  const mx = media(xs);
  const my = media(ys);
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    sxy += dx * (ys[i] - my);
    sxx += dx * dx;
  }
  if (sxx === 0) return null;
  const inclinacao = sxy / sxx;
  const intercepto = my - inclinacao * mx;
  const r = correlacaoPearson(xs, ys);
  return {
    inclinacao,
    intercepto,
    r,
    r2: r === null ? null : r * r,
  };
}

/**
 * Densidade estimada por núcleo gaussiano, avaliada em `pontos`.
 * Se `largura` não for informada, usa a regra de Silverman.
 */
export function densidadeKDE(valores, pontos, largura) {
  if (!Array.isArray(valores) || valores.length < 2 || !Array.isArray(pontos)) return [];
  const n = valores.length;
  const dp = desvioPadraoAmostral(valores);
  if (!(dp > 0)) return pontos.map(() => 0);
  const h = largura && largura > 0 ? largura : 1.06 * dp * n ** (-1 / 5);
  return pontos.map((x) => {
    let soma = 0;
    for (const valor of valores) {
      const z = (x - valor) / h;
      soma += Math.exp(-0.5 * z * z);
    }
    return soma / (n * h * Math.sqrt(2 * Math.PI));
  });
}
