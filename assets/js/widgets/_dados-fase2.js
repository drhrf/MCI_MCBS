/* _dados-fase2.js — dados de exemplo compartilhados pelas Aulas 6 a 10.
 *
 * Módulo puro (sem DOM). Alguns conjuntos são fixos e clássicos (Anscombe);
 * outros são gerados de forma determinística com semente, para que a mesma
 * figura apareça em qualquer navegador e possa ser conferida no Node.
 */

import { novoGerador, media } from '../core/rng.js';

/* ---------- Aula 7 ---------- */

export const DADOS_RETA = [3, 5, 5, 8, 12];
export const DADOS_RETA_OUTLIER = { valor: 120, rotulo: 'Paciente com internação longa' };

/* ---------- Aula 8 ---------- */

// Tempos de internação, em dias, usados na construção do boxplot.
export const DADOS_BOXPLOT = [2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12, 30];

// Pequeno conjunto de dias de internação para visualizar desvios ao quadrado.
export const DADOS_QUADRADOS = [2, 4, 4, 6, 9];

export const EXEMPLO_CV = {
  recemNascido: { rotulo: 'Recém-nascidos', media: 3.2, dp: 0.5, unidade: 'kg' },
  adulto: { rotulo: 'Adultos', media: 70, dp: 10, unidade: 'kg' },
};

/** Duas unidades com a mesma média (135 mmHg) e formas diferentes:
 * a unidade A é bimodal; a unidade B é unimodal e mais estreita. */
export function gerarDadosBimodais(semente = 'graficos-bimodais') {
  const rng = novoGerador(semente);
  const grupoA = [];
  const grupoB = [];
  for (let i = 0; i < 16; i++) {
    grupoA.push(rng.normal(118, 3));
    grupoA.push(rng.normal(152, 3));
  }
  for (let i = 0; i < 32; i++) {
    grupoB.push(rng.normal(135, 4.5));
  }
  const centralizar = (valores) => {
    const m = media(valores);
    return valores.map((v) => v + (135 - m));
  };
  return { grupoA: centralizar(grupoA), grupoB: centralizar(grupoB) };
}

/* ---------- Aula 9 ---------- */

// Café, tabagismo e infarto. Dentro de cada estrato, o risco é idêntico
// entre quem toma e quem não toma café; no bruto, o café parece aumentar o
// risco porque quem toma café também fuma mais. O slider muda a distribuição
// do hábito de fumar entre os que tomam café.
export const SIMPSON_MODELO = {
  totalNaoFumantes: 1000,
  totalFumantes: 500,
  totalCafe: 400,
  riscoNaoFumante: 0.05,
  riscoFumante: 0.3,
  fumantesEntreCafePadrao: 0.8,
};

function contagemCasos(risco, total) {
  return Math.round(risco * total);
}

/**
 * Contagens do exemplo de Simpson para uma dada fração de fumantes entre os
 * que tomam café. Os cafeicultores... os totais de café em cada estrato são
 * múltiplos de 20 para que os casos com risco de 5% e 30% sejam inteiros.
 */
export function contagensSimpson(fracaoFumantesEntreCafe = SIMPSON_MODELO.fumantesEntreCafePadrao) {
  const fracao = Math.min(0.95, Math.max(0.05, fracaoFumantesEntreCafe));
  const cafeFumantes = Math.round((fracao * SIMPSON_MODELO.totalCafe) / 20) * 20;
  const cafeNaoFumantes = SIMPSON_MODELO.totalCafe - cafeFumantes;

  const naoFumantes = {
    cafe: {
      total: cafeNaoFumantes,
      casos: contagemCasos(SIMPSON_MODELO.riscoNaoFumante, cafeNaoFumantes),
    },
    semCafe: {
      total: SIMPSON_MODELO.totalNaoFumantes - cafeNaoFumantes,
      casos: contagemCasos(
        SIMPSON_MODELO.riscoNaoFumante,
        SIMPSON_MODELO.totalNaoFumantes - cafeNaoFumantes,
      ),
    },
  };

  const fumantes = {
    cafe: {
      total: cafeFumantes,
      casos: contagemCasos(SIMPSON_MODELO.riscoFumante, cafeFumantes),
    },
    semCafe: {
      total: SIMPSON_MODELO.totalFumantes - cafeFumantes,
      casos: contagemCasos(
        SIMPSON_MODELO.riscoFumante,
        SIMPSON_MODELO.totalFumantes - cafeFumantes,
      ),
    },
  };

  return { naoFumantes, fumantes };
}

export const TABELA_2X2_PADRAO = { a: 20, b: 80, c: 10, d: 90 };

/* ---------- Aula 10 ---------- */

// Quarteto de Anscombe (1973). Os quatro conjuntos têm médias, variâncias,
// correlação e reta de regressão praticamente iguais.
export const ANSCOMBE = [
  {
    id: 'I',
    descricao: 'Relação linear simples',
    x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5],
    y: [8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68],
  },
  {
    id: 'II',
    descricao: 'Relação curva',
    x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5],
    y: [9.14, 8.14, 8.74, 8.77, 9.26, 8.1, 6.13, 3.1, 9.13, 7.26, 4.74],
  },
  {
    id: 'III',
    descricao: 'Reta com um ponto extremo',
    x: [10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5],
    y: [7.46, 6.77, 12.74, 7.11, 7.81, 8.84, 6.08, 5.39, 8.15, 6.42, 5.73],
  },
  {
    id: 'IV',
    descricao: 'Todos os pontos em uma coluna, menos um',
    x: [8, 8, 8, 8, 8, 8, 8, 19, 8, 8, 8],
    y: [6.58, 5.76, 7.71, 8.84, 8.47, 7.04, 5.25, 12.5, 5.56, 7.91, 6.89],
  },
];

/* ---------- Geração com semente para textos e figuras ---------- */

/**
 * Amostra com assimetria controlada. Com a mesma semente, variar sigma
 * deforma os mesmos valores; a mediana populacional fica em `escala`.
 */
export function gerarValoresAssimetricos({
  semente = 'assimetria',
  sigma = 0.6,
  n = 240,
  escala = 10,
} = {}) {
  const rng = novoGerador(semente);
  const z = Array.from({ length: n }, () => rng.normal(0, 1));
  return z.map((valor) => escala * Math.exp(sigma * valor));
}
