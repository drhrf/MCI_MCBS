#!/usr/bin/env node
/* conferir_valores_fase3.mjs — confere os números das Aulas 11 e 13.
 *
 * Uso: node tools/conferir_valores_fase3.mjs
 * Sai com código 1 se algum valor esperado mudar. Os valores de referência
 * estão documentados em tests/valores_esperados.md.
 */

import assert from 'node:assert/strict';
import {
  combinacoes,
  probabilidadeBinomial,
  probabilidadeBinomialAcumulada,
  resumoBinomial,
  densidadeNormal,
  probabilidadeNormalEntre,
  frequenciasTeste,
} from '../assets/js/core/probabilidade.js';
import {
  media,
  mediana,
  quartis,
  desvioPadraoAmostral,
} from '../assets/js/core/estatistica.js';

const TOL = 1e-9;
let passos = 0;
const falhas = [];

function teste(descricao, fn) {
  try {
    fn();
    passos += 1;
    console.log(`OK     ${descricao}`);
  } catch (erro) {
    falhas.push(descricao);
    console.error(`FALHA  ${descricao}`);
    console.error(`       ${erro.message}`);
  }
}

function perto(obtido, esperado, tolerancia, nome = '') {
  assert.ok(
    Math.abs(obtido - esperado) <= tolerancia,
    `${nome} obtido ${obtido}, esperado ${esperado} (tolerância ${tolerancia})`,
  );
}

console.log('Conferência de valores — Aulas 11 e 13\n');

/* ---------- Coeficientes e distribuição binomial ---------- */

teste('C(20, 6) = 38.760; C(8, 2) = 28', () => {
  assert.equal(combinacoes(20, 6), 38760);
  assert.equal(combinacoes(8, 2), 28);
  assert.equal(combinacoes(5, 6), 0);
});

teste('binomial(20; 0,3): P(X = 6) = 0,191639 e P(X = 10) = 0,030817', () => {
  perto(probabilidadeBinomial(20, 0.3, 6), 0.19163898275344238, TOL, 'P(6)');
  perto(probabilidadeBinomial(20, 0.3, 10), 0.030817080900085007, TOL, 'P(10)');
});

teste('binomial(20; 0,3): caudas P(X = 0) e P(X = 20)', () => {
  perto(probabilidadeBinomial(20, 0.3, 0), 0.0007979226629761189, TOL, 'P(0)');
  perto(probabilidadeBinomial(20, 0.3, 20), 3.4867844009999975e-11, 1e-18, 'P(20)');
});

teste('binomial(20; 0,3): P(X ≤ 4) = 0,237508 e P(X ≤ 6) = 0,608010', () => {
  perto(probabilidadeBinomialAcumulada(20, 0.3, 4), 0.23750777887760133, 1e-12, 'cdf 4');
  perto(probabilidadeBinomialAcumulada(20, 0.3, 6), 0.6080098122009232, 1e-12, 'cdf 6');
});

teste('binomial: a soma das probabilidades de k = 0…20 é 1', () => {
  let soma = 0;
  for (let k = 0; k <= 20; k++) soma += probabilidadeBinomial(20, 0.3, k);
  perto(soma, 1, 1e-12, 'soma');
});

teste('binomial(20; 0,3): média 6 · variância 4,2 · DP 2,04939', () => {
  const r = resumoBinomial(20, 0.3);
  perto(r.media, 6, TOL, 'média');
  perto(r.variancia, 4.2, 1e-12, 'variância');
  perto(r.desvioPadrao, 2.0493901531919194, 1e-12, 'DP');
});

teste('binomial(8; 0,5) é simétrica: P(X = 2) = P(X = 6) = 0,109375', () => {
  perto(probabilidadeBinomial(8, 0.5, 2), 0.109375, TOL, 'P(2)');
  perto(probabilidadeBinomial(8, 0.5, 6), 0.109375, TOL, 'P(6)');
  const r = resumoBinomial(8, 0.5);
  perto(r.media, 4, TOL, 'média');
  perto(r.desvioPadrao, 1.4142135623730951, 1e-12, 'DP');
});

/* ---------- Distribuição normal ---------- */

teste('densidade normal padrão: 0,398942 em z = 0 e 0,241971 em z = 1', () => {
  perto(densidadeNormal(0, 0, 1), 0.3989422804014327, 1e-12, 'z=0');
  perto(densidadeNormal(1, 0, 1), 0.24197072451914337, 1e-12, 'z=1');
});

teste('regra 68–95–99,7: 0,682689 · 0,954500 · 0,997300', () => {
  perto(probabilidadeNormalEntre(-1, 1), 0.6826894921370854, 1e-9, '1σ');
  perto(probabilidadeNormalEntre(-2, 2), 0.9544997361036416, 1e-9, '2σ');
  perto(probabilidadeNormalEntre(-3, 3), 0.9973002039367398, 1e-9, '3σ');
});

teste('N(135; 15): P(120 ≤ X ≤ 150) = P(μ − 1σ ≤ X ≤ μ + 1σ)', () => {
  perto(probabilidadeNormalEntre(120, 150, 135, 15), 0.6826894921370854, 1e-9, 'intervalo');
  perto(probabilidadeNormalEntre(150, 120, 135, 15), 0.6826894921370854, 1e-9, 'ordem invertida');
});

teste('as caudas de 1σ somam 1 − 0,682689', () => {
  perto(probabilidadeNormalEntre(-10, -1) + probabilidadeNormalEntre(1, 10), 1 - 0.6826894921370854, 1e-9, 'caudas');
});

teste('desvio inválido devolve null', () => {
  assert.equal(densidadeNormal(0, 0, 0), null);
  assert.equal(probabilidadeNormalEntre(-1, 1, 0, 0), null);
});

/* ---------- Testes diagnósticos (Bayes) ---------- */

teste('teste 90/95 com prevalência de 1% em 1.000 pessoas: PPV 15,5%', () => {
  const f = frequenciasTeste({ sensibilidade: 0.9, especificidade: 0.95, prevalencia: 0.01 });
  assert.deepEqual(
    {
      doentes: f.doentes,
      saudaveis: f.saudaveis,
      tp: f.verdadeirosPositivos,
      fn: f.falsosNegativos,
      tn: f.verdadeirosNegativos,
      fp: f.falsosPositivos,
      positivos: f.positivos,
    },
    { doentes: 10, saudaveis: 990, tp: 9, fn: 1, tn: 941, fp: 49, positivos: 58 },
  );
  perto(f.ppv, 0.15517241379310345, 1e-12, 'PPV');
  perto(f.npv, 0.9989384288747346, 1e-12, 'NPV');
  perto(f.acuracia, 0.95, TOL, 'acurácia');
});

teste('o mesmo teste com prevalência de 10% tem PPV 66,7%', () => {
  const f = frequenciasTeste({ sensibilidade: 0.9, especificidade: 0.95, prevalencia: 0.1 });
  assert.equal(f.doentes, 100);
  assert.equal(f.verdadeirosPositivos, 90);
  assert.equal(f.falsosPositivos, 45);
  perto(f.ppv, 2 / 3, 1e-12, 'PPV');
  perto(f.npv, 0.9884393063583815, 1e-12, 'NPV');
});

teste('teste 80/90 com prevalência de 2%: PPV 14,0%', () => {
  const f = frequenciasTeste({ sensibilidade: 0.8, especificidade: 0.9, prevalencia: 0.02 });
  assert.deepEqual(
    [f.doentes, f.verdadeirosPositivos, f.falsosNegativos, f.verdadeirosNegativos, f.falsosPositivos],
    [20, 16, 4, 882, 98],
  );
  perto(f.ppv, 0.14035087719298245, 1e-12, 'PPV');
  perto(f.npv, 0.9954853273137697, 1e-12, 'NPV');
});

/* ---------- Exercícios de R (Aula 13) ---------- */

const TEMPOS = [2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12, 30];

teste('R: mean(tempos) = 8,41667 · median = 6,5 · sd = 7,40342', () => {
  perto(media(TEMPOS), 8.416666666666666, TOL, 'média');
  perto(mediana(TEMPOS), 6.5, TOL, 'mediana');
  perto(desvioPadraoAmostral(TEMPOS), 7.4034185387972, 1e-9, 'DP amostral');
});

teste('R: summary(tempos) usa os quartis 4,75 · 6,5 · 9,25', () => {
  const { q1, q2, q3 } = quartis(TEMPOS);
  perto(q1, 4.75, TOL, 'Q1');
  perto(q2, 6.5, TOL, 'mediana');
  perto(q3, 9.25, TOL, 'Q3');
});

teste('R: table(tempos > 7) → FALSE 7, TRUE 5', () => {
  const acima = TEMPOS.filter((v) => v > 7).length;
  assert.equal(acima, 5);
  assert.equal(TEMPOS.length - acima, 7);
});

/* ---------- Resumo ---------- */

console.log(`\n${passos} verificações passaram.`);
if (falhas.length > 0) {
  console.error(`${falhas.length} falha(s):`);
  falhas.forEach((f) => console.error(` - ${f}`));
  process.exit(1);
}
console.log('Todos os valores documentados estão corretos.');
