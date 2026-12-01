/* rng.js — gerador de números aleatórios com semente e utilidades.
 *
 * Princípio: toda simulação do site usa uma semente explícita. O professor
 * pode compartilhar a semente usada em sala e o estudante reproduz exatamente
 * o mesmo sorteio em casa (com a mesma técnica e o mesmo n).
 *
 * Algoritmo: mulberry32, um PRNG pequeno e determinístico de 32 bits.
 * Exporta também utilidades estatísticas usadas pelas figuras.
 */

/**
 * Cria o gerador mulberry32 a partir de um inteiro de 32 bits.
 * Retorna uma função que produz números em [0, 1).
 */
export function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Converte um número ou texto em semente inteira de 32 bits (FNV-1a).
 */
export function semear(valor) {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return valor >>> 0 || 1;
  }
  let h = 2166136261;
  const s = String(valor);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) || 1;
}

/**
 * Semente aleatória de seis dígitos para o botão "nova semente".
 */
export function novaSemente() {
  try {
    const b = new Uint32Array(1);
    crypto.getRandomValues(b);
    return 100000 + (b[0] % 900000);
  } catch (e) {
    return 100000 + Math.floor(Math.random() * 900000);
  }
}

/**
 * Normaliza o que o usuário digitou no campo de semente.
 */
export function normalizarSemente(valor, padrao = 2026) {
  const n = Number(String(valor).trim());
  if (!Number.isFinite(n)) return padrao;
  const inteiro = Math.trunc(n);
  if (inteiro < 1) return 1;
  if (inteiro > 9999999) return 9999999;
  return inteiro;
}

/**
 * Gerador com utilidades de amostragem.
 *
 * @param {number|string} valor semente
 * @returns objeto com funções aleatórias
 */
export function novoGerador(valor = 2026) {
  const g = mulberry32(semear(valor));

  return {
    /** Número uniforme em [0, 1). */
    aleatorio: g,

    /** Uniforme contínuo em [min, max). */
    uniforme(min = 0, max = 1) {
      return min + (max - min) * g();
    },

    /** Inteiro uniforme em [min, max], inclusive. */
    inteiro(min, max) {
      return Math.floor(min + g() * (max - min + 1));
    },

    /** Normal(μ, σ) pelo método de Box–Muller. */
    normal(mu = 0, sigma = 1) {
      let u = 0;
      let v = 0;
      do {
        u = g();
      } while (u === 0);
      do {
        v = g();
      } while (v === 0);
      return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    },

    /** Binomial(n, p) por soma de Bernoulli. Adequado para n pequeno. */
    binomial(n, p) {
      let k = 0;
      for (let i = 0; i < n; i++) {
        if (g() < p) k++;
      }
      return k;
    },

    /** Um elemento sorteado uniformemente. */
    escolhe(lista) {
      return lista[Math.floor(g() * lista.length)];
    },

    /** Cópia embaralhada (Fisher–Yates). */
    embaralhar(lista) {
      const copia = lista.slice();
      for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(g() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
      }
      return copia;
    },

    /**
     * Amostra sem reposição de k elementos. Usa embaralhamento parcial
     * (não copia a lista inteira para cada amostra).
     */
    amostrar(lista, k) {
      const copia = lista.slice();
      const m = Math.max(0, Math.min(Math.trunc(k), copia.length));
      for (let i = 0; i < m; i++) {
        const j = i + Math.floor(g() * (copia.length - i));
        [copia[i], copia[j]] = [copia[j], copia[i]];
      }
      return copia.slice(0, m);
    },
  };
}

/* ---------- Funções de distribuição (para fórmulas e verificações) ---------- */

/**
 * Função erro complementar por série de Chebyshev (precisão ~1e-7).
 * Referência: Numerical Recipes, erfccheb.
 */
function erfc(x) {
  const z = Math.abs(x);
  const t = 2 / (2 + z);
  const ty = 4 * t - 2;
  const cof = [
    -1.3026537197817094, 6.4196979235649026e-1, 1.9476473204185836e-2,
    -9.561514786808631e-3, -9.46595344482036e-4, 3.66839497852761e-4,
    4.2523324806907e-5, -2.0278578112534e-5, -1.624290004647e-6,
    1.303655835580e-6, 1.5626441722e-8, -8.5238095915e-8,
    6.529054439e-9, 5.059343495e-9, -9.91364156e-10, -2.27365122e-10,
    9.6467911e-11, 2.394038e-12, -6.886027e-12, 8.94487e-13,
    3.13092e-13, -1.12708e-13, 3.81e-16, 7.106e-15,
  ];
  let d = 0;
  let dd = 0;
  for (let j = cof.length - 1; j > 0; j--) {
    const tmp = d;
    d = ty * d - dd + cof[j];
    dd = tmp;
  }
  const ans = t * Math.exp(-z * z + 0.5 * (cof[0] + ty * d) - dd);
  return x >= 0 ? ans : 2 - ans;
}

/** P(Z ≤ z) para a normal padrão. */
export function normalAcumulada(z) {
  return 0.5 * erfc(-z / Math.SQRT2);
}

/**
 * Quantil da normal padrão (inversa de Φ), pelo algoritmo de Peter Acklam.
 * Exemplo: zInverso(0.975) ≈ 1.959964.
 */
export function zInverso(p) {
  if (!(p > 0 && p < 1)) {
    throw new RangeError('zInverso: p deve estar entre 0 e 1 (exclusivo).');
  }
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2,
    1.38357751867269e2, -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2,
    6.680131188771972e1, -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838,
    -2.549732539343734, 4.374664141464968, 2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996,
    3.754408661907416,
  ];
  const plow = 0.02425;
  const phigh = 1 - plow;
  let q;
  let r;

  if (p < plow) {
    q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= phigh) {
    q = p - 0.5;
    r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  q = Math.sqrt(-2 * Math.log(1 - p));
  return (
    -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/* ---------- Estatísticas descritivas (usadas nas figuras) ---------- */

export function media(valores) {
  let s = 0;
  for (let i = 0; i < valores.length; i++) s += valores[i];
  return s / valores.length;
}

/** Variância amostral (divisor n − 1) de um vetor de números. */
export function varianciaAmostral(valores) {
  const m = media(valores);
  let s = 0;
  for (let i = 0; i < valores.length; i++) {
    const d = valores[i] - m;
    s += d * d;
  }
  return s / (valores.length - 1);
}

/** Desvio-padrão amostral (divisor n − 1). */
export function desvioPadraoAmostral(valores) {
  return Math.sqrt(varianciaAmostral(valores));
}
