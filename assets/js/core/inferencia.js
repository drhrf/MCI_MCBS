/* inferencia.js — distribuições e testes para Metodologia Científica II.
 *
 * Módulo puro, usado pelas figuras e por tools/conferir_valores_mc2.mjs:
 *   distribuição t de Student e qui-quadrado (acumulada e quantil),
 *   intervalo de confiança da média, teste t para duas médias (Welch ou
 *   variâncias iguais), comparação de duas proporções (diferença, RR, χ²),
 *   poder e tamanho de amostra para duas médias (aproximação normal) e kappa.
 *
 * Convenções: confiança em porcentagem (95), alfa e poder como proporções
 * (0,05; 0,80). Os valores conferem com R (pt, qt, pchisq, t.test,
 * prop.test com correct = FALSE); ver tests/valores_esperados.md.
 */

import { normalAcumulada, zInverso, media, desvioPadraoAmostral } from './rng.js';

/* ---------- Funções especiais ---------- */

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];

/** Logaritmo da função gama (aproximação de Lanczos, g = 7). */
export function lnGama(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.sin(Math.PI * x)) - lnGama(1 - x);
  const y = x - 1;
  let soma = LANCZOS[0];
  for (let i = 1; i < LANCZOS.length; i++) soma += LANCZOS[i] / (y + i);
  const t = y + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (y + 0.5) * Math.log(t) - t + Math.log(soma);
}

const MINUSCULO = 1e-300;

function fracaoBeta(x, a, b) {
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < MINUSCULO) d = MINUSCULO;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 500; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < MINUSCULO) d = MINUSCULO;
    c = 1 + aa / c;
    if (Math.abs(c) < MINUSCULO) c = MINUSCULO;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < MINUSCULO) d = MINUSCULO;
    c = 1 + aa / c;
    if (Math.abs(c) < MINUSCULO) c = MINUSCULO;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return h;
}

/** Beta incompleta regularizada I_x(a, b). */
export function betaIncompleta(x, a, b) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const frente = Math.exp(lnGama(a + b) - lnGama(a) - lnGama(b) + a * Math.log(x) + b * Math.log(1 - x));
  if (x < (a + 1) / (a + b + 2)) return (frente * fracaoBeta(x, a, b)) / a;
  return 1 - (frente * fracaoBeta(1 - x, b, a)) / b;
}

/** Gama incompleta inferior regularizada P(a, x). */
export function gamaIncompleta(a, x) {
  if (x <= 0) return 0;
  const frente = Math.exp(-x + a * Math.log(x) - lnGama(a));
  if (x < a + 1) {
    let termo = 1 / a;
    let soma = termo;
    let ap = a;
    for (let n = 0; n < 1000; n++) {
      ap += 1;
      termo *= x / ap;
      soma += termo;
      if (Math.abs(termo) < Math.abs(soma) * 1e-16) break;
    }
    return soma * frente;
  }
  let b = x + 1 - a;
  let c = 1 / MINUSCULO;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < MINUSCULO) d = MINUSCULO;
    c = b + an / c;
    if (Math.abs(c) < MINUSCULO) c = MINUSCULO;
    d = 1 / d;
    const delta = d * c;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-16) break;
  }
  return 1 - frente * h;
}

/* ---------- Distribuições ---------- */

/** P(T ≤ t) para a t de Student com gl graus de liberdade (gl pode ser fracionário). */
export function tAcumulada(t, gl) {
  if (!Number.isFinite(t)) return t > 0 ? 1 : 0;
  const cauda = 0.5 * betaIncompleta(gl / (gl + t * t), gl / 2, 0.5);
  return t >= 0 ? 1 - cauda : cauda;
}

/** P(|T| ≥ |t|): valor p bilateral, calculado direto na cauda (sem cancelamento). */
export function tBilateral(t, gl) {
  if (!Number.isFinite(t)) return 0;
  return betaIncompleta(gl / (gl + t * t), gl / 2, 0.5);
}

/** Quantil da t: o valor q com P(T ≤ q) = p. Ex.: tQuantil(0.975, 10) ≈ 2,228. */
export function tQuantil(p, gl) {
  if (!(p > 0 && p < 1)) throw new RangeError('tQuantil: p deve estar entre 0 e 1.');
  if (p === 0.5) return 0;
  let baixo = -1e4;
  let alto = 1e4;
  for (let i = 0; i < 200; i++) {
    const meio = (baixo + alto) / 2;
    if (tAcumulada(meio, gl) < p) baixo = meio;
    else alto = meio;
  }
  return (baixo + alto) / 2;
}

/** P(X ≤ x) para a qui-quadrado com gl graus de liberdade. */
export function qui2Acumulada(x, gl) {
  return gamaIncompleta(gl / 2, x / 2);
}

/** Valor crítico bilateral: confiança em % → quantil 1 − α/2. */
function nivel(confianca) {
  return 1 - (1 - confianca / 100) / 2;
}

/* ---------- Estimação ---------- */

/** Média, desvio-padrão amostral e n de uma lista de valores. */
export function resumir(valores) {
  return { n: valores.length, media: media(valores), dp: desvioPadraoAmostral(valores) };
}

/** IC da média pela t: média ± t × DP/√n. */
export function icMedia({ media: m, dp, n, confianca = 95 }) {
  const gl = n - 1;
  const ep = dp / Math.sqrt(n);
  const t = tQuantil(nivel(confianca), gl);
  return { media: m, ep, gl, t, li: m - t * ep, ls: m + t * ep };
}

/** IC de uma proporção pelo método de Wilson (bom também com n pequeno). */
export function icProporcaoWilson({ x, n, confianca = 95 }) {
  const z = zInverso(nivel(confianca));
  const p = x / n;
  const z2 = z * z;
  const centro = (p + z2 / (2 * n)) / (1 + z2 / n);
  const meia = (z * Math.sqrt((p * (1 - p)) / n + z2 / (4 * n * n))) / (1 + z2 / n);
  return { p, li: centro - meia, ls: centro + meia };
}

/* ---------- Duas médias ---------- */

/**
 * Teste t para duas médias independentes a partir de resumos.
 * welch = true (padrão do R) não supõe variâncias iguais.
 * Devolve diferença (grupo 1 − grupo 2), EP, gl, t, p bilateral e IC.
 */
export function testeTDuasMedias({ m1, s1, n1, m2, s2, n2, confianca = 95, welch = true }) {
  const dif = m1 - m2;
  let ep;
  let gl;
  if (welch) {
    const v1 = (s1 * s1) / n1;
    const v2 = (s2 * s2) / n2;
    ep = Math.sqrt(v1 + v2);
    gl = (v1 + v2) ** 2 / ((v1 * v1) / (n1 - 1) + (v2 * v2) / (n2 - 1));
  } else {
    const combinada = ((n1 - 1) * s1 * s1 + (n2 - 1) * s2 * s2) / (n1 + n2 - 2);
    ep = Math.sqrt(combinada * (1 / n1 + 1 / n2));
    gl = n1 + n2 - 2;
  }
  const t = dif / ep;
  const q = tQuantil(nivel(confianca), gl);
  return { dif, ep, gl, t, p: tBilateral(t, gl), li: dif - q * ep, ls: dif + q * ep };
}

/** O mesmo teste a partir dos valores brutos de cada grupo. */
export function testeTAmostras(grupo1, grupo2, opcoes = {}) {
  const a = resumir(grupo1);
  const b = resumir(grupo2);
  return {
    grupo1: a,
    grupo2: b,
    ...testeTDuasMedias({ m1: a.media, s1: a.dp, n1: a.n, m2: b.media, s2: b.dp, n2: b.n, ...opcoes }),
  };
}

/* ---------- Duas proporções ---------- */

/**
 * Compara x1/n1 com x2/n2: diferença com IC (Wald), risco relativo com IC
 * (escala log), teste z com proporção combinada, χ² de Pearson sem e com a
 * correção de Yates e o menor valor esperado da tabela 2 × 2.
 */
export function duasProporcoes({ x1, n1, x2, n2, confianca = 95 }) {
  const p1 = x1 / n1;
  const p2 = x2 / n2;
  const dif = p1 - p2;
  const z = zInverso(nivel(confianca));
  const epDif = Math.sqrt((p1 * (1 - p1)) / n1 + (p2 * (1 - p2)) / n2);

  const combinada = (x1 + x2) / (n1 + n2);
  const epNula = Math.sqrt(combinada * (1 - combinada) * (1 / n1 + 1 / n2));
  const zTeste = epNula > 0 ? dif / epNula : 0;

  const observados = [x1, n1 - x1, x2, n2 - x2];
  const total = n1 + n2;
  const linhas = [n1, n1, n2, n2];
  const colunas = [x1 + x2, total - x1 - x2, x1 + x2, total - x1 - x2];
  const esperados = observados.map((_, i) => (linhas[i] * colunas[i]) / total);
  let qui2 = 0;
  let qui2Yates = 0;
  observados.forEach((o, i) => {
    const e = esperados[i];
    if (e > 0) {
      qui2 += (o - e) ** 2 / e;
      qui2Yates += Math.max(0, Math.abs(o - e) - 0.5) ** 2 / e;
    }
  });

  const rr = p2 > 0 ? p1 / p2 : Infinity;
  let rrLi = NaN;
  let rrLs = NaN;
  if (x1 > 0 && x2 > 0) {
    const epLog = Math.sqrt(1 / x1 - 1 / n1 + 1 / x2 - 1 / n2);
    rrLi = Math.exp(Math.log(rr) - z * epLog);
    rrLs = Math.exp(Math.log(rr) + z * epLog);
  }

  return {
    p1,
    p2,
    dif,
    epDif,
    li: dif - z * epDif,
    ls: dif + z * epDif,
    z: zTeste,
    qui2,
    p: 2 * normalAcumulada(-Math.abs(zTeste)),
    qui2Yates,
    pYates: 1 - qui2Acumulada(qui2Yates, 1),
    rr,
    rrLi,
    rrLs,
    menorEsperado: Math.min(...esperados),
  };
}

/* ---------- Poder e tamanho de amostra ---------- */

/**
 * Poder de um teste bilateral para a diferença de duas médias, com n por
 * grupo, pela aproximação normal: Φ(δ/EP − z) + Φ(−δ/EP − z), EP = σ√(2/n).
 */
export function poderDuasMedias({ delta, sigma, n, alfa = 0.05 }) {
  const ep = sigma * Math.sqrt(2 / n);
  const zCritico = zInverso(1 - alfa / 2);
  const deslocamento = Math.abs(delta) / ep;
  return normalAcumulada(deslocamento - zCritico) + normalAcumulada(-deslocamento - zCritico);
}

/** n por grupo para atingir o poder pedido: 2σ²(z₁₋α/₂ + z_poder)²/δ², para cima. */
export function nPorGrupo({ delta, sigma, alfa = 0.05, poder = 0.8 }) {
  const soma = zInverso(1 - alfa / 2) + zInverso(poder);
  return Math.ceil((2 * sigma * sigma * soma * soma) / (delta * delta));
}

/* ---------- Concordância ---------- */

/**
 * Kappa de Cohen para dois observadores e duas categorias.
 * a: ambos positivos; b: só o observador A positivo; c: só o B; d: ambos negativos.
 */
export function kappa({ a, b, c, d }) {
  const n = a + b + c + d;
  const observada = (a + d) / n;
  const esperada = ((a + b) * (a + c) + (c + d) * (b + d)) / (n * n);
  const k = esperada < 1 ? (observada - esperada) / (1 - esperada) : 1;
  return { n, observada, esperada, kappa: k };
}
