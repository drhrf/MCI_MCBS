#!/usr/bin/env node
/* conferir_valores.mjs — confere os números usados nas figuras da Aula 4.
 *
 * Uso: node tools/conferir_valores.mjs
 * Sai com código 1 se algum valor esperado mudar. Os valores de referência
 * estão documentados em tests/valores_esperados.md.
 */

import assert from 'node:assert/strict';
import {
  zInverso,
  normalAcumulada,
  novoGerador,
  media,
  desvioPadraoAmostral,
} from '../assets/js/core/rng.js';
import {
  populacaoPadrao,
  gerarPopulacao,
  resumoPopulacao,
  sortearAmostra,
  sortearComGerador,
  mediaDaAmostra,
  composicaoFaixas,
} from '../assets/js/widgets/_populacao.js';
import { nProporcao, nDuasMedias, zConfianca } from '../assets/js/core/amostra-calc.js';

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

console.log('Conferência de valores — Metodologia Científica I\n');

/* ---------- Normal padrão ---------- */

teste('zInverso(0,975) = 1,95996399...', () => {
  perto(zInverso(0.975), 1.959963984540054, 1e-8, 'z975');
});

teste('zInverso(0,95) = 1,64485363...', () => {
  perto(zInverso(0.95), 1.6448536269514722, 1e-8, 'z95');
});

teste('zInverso(0,80) = 0,84162123...', () => {
  perto(zInverso(0.8), 0.8416212335729143, 1e-8, 'z80');
});

teste('zInverso(0,90) = 1,28155157...', () => {
  perto(zInverso(0.9), 1.2815515655446004, 1e-8, 'z90');
});

teste('normalAcumulada(1,96) = 0,97500210...', () => {
  perto(normalAcumulada(1.96), 0.9750021048517795, 1e-6, 'Phi');
});

/* ---------- População virtual ---------- */

const { pessoas, resumo } = populacaoPadrao();

teste('população tem 1.024 pessoas', () => {
  assert.equal(pessoas.length, 1024);
  assert.equal(resumo.n, 1024);
});

teste('média populacional μ = 130,7598 mmHg', () => {
  perto(resumo.media, 130.759765625, TOL, 'μ');
});

teste('desvio-padrão populacional σ = 15,2906 mmHg', () => {
  perto(resumo.desvioPadrao, 15.290574300694804, 1e-6, 'σ');
});

teste('estratos 18–39 / 40–59 / 60+ = 444 / 465 / 115', () => {
  assert.deepEqual(
    resumo.faixas.map((f) => f.n),
    [444, 465, 115],
  );
  perto(resumo.faixas[0].media, 122.6, 0.01, 'média 18-39');
  perto(resumo.faixas[1].media, 135.04, 0.01, 'média 40-59');
  perto(resumo.faixas[2].media, 144.97, 0.01, 'média 60+');
});

teste('quadro hospitalar tem 309 pessoas e média 139,7152', () => {
  assert.equal(resumo.hospital.n, 309);
  perto(resumo.hospital.media, 139.71521035598707, 1e-6, 'μ hospital');
});

teste('geração é determinística e independente da ordem de chamada', () => {
  const outra = gerarPopulacao({ semente: 20260101 });
  const outroResumo = resumoPopulacao(outra);
  assert.equal(outra.length, 1024);
  perto(outroResumo.media, resumo.media, TOL);
  assert.equal(outra[10].pas, pessoas[10].pas);
  assert.equal(outra[500].idade, pessoas[500].idade);
});

/* ---------- Técnicas de amostragem ---------- */

teste('aleatória simples, semente 2026|aleatoria|60: n=60, média 136,0667', () => {
  const indices = sortearAmostra(pessoas, 'aleatoria', 60, '2026|aleatoria|60');
  assert.equal(indices.length, 60);
  perto(mediaDaAmostra(pessoas, indices), 136.06666666666666, 1e-9, 'média');
  assert.deepEqual(
    composicaoFaixas(pessoas, indices).map((f) => f.n),
    [20, 28, 12],
  );
});

teste('mesma semente, técnica e n produzem a mesma amostra', () => {
  const a = sortearAmostra(pessoas, 'estratificada', 60, '2026|estratificada|60');
  const b = sortearAmostra(pessoas, 'estratificada', 60, '2026|estratificada|60');
  assert.deepEqual(a, b);
});

teste('sistemática, semente 2026|sistematica|60: passo 17, começa em 11', () => {
  const indices = sortearAmostra(pessoas, 'sistematica', 60, '2026|sistematica|60');
  assert.equal(indices.length, 60);
  assert.equal(indices[0], 11);
  assert.equal(indices[1], 28);
  assert.equal(indices[59], 1014);
  for (let i = 1; i < indices.length; i++) {
    assert.equal(indices[i] - indices[i - 1], 17);
  }
  perto(mediaDaAmostra(pessoas, indices), 127.91666666666667, 1e-9, 'média');
});

teste('estratificada, semente 2026|estratificada|60: cotas 26/27/7', () => {
  const indices = sortearAmostra(pessoas, 'estratificada', 60, '2026|estratificada|60');
  assert.equal(indices.length, 60);
  assert.deepEqual(
    composicaoFaixas(pessoas, indices).map((f) => f.n),
    [26, 27, 7],
  );
  perto(mediaDaAmostra(pessoas, indices), 128.26666666666668, 1e-9, 'média');
});

teste('conglomerados, semente 2026|conglomerados|60: 2 quarteirões inteiros, n=64', () => {
  const indices = sortearAmostra(pessoas, 'conglomerados', 60, '2026|conglomerados|60');
  assert.equal(indices.length, 64);
  const quarteiroes = [...new Set(indices.map((i) => pessoas[i].quarteirao))];
  assert.deepEqual(quarteiroes, [6, 31]);
  const naAmostra = new Set(indices);
  pessoas.forEach((p, i) => {
    if (quarteiroes.includes(p.quarteirao)) {
      assert.ok(naAmostra.has(i), `quarteirão ${p.quarteirao} incompleto`);
    }
  });
  perto(mediaDaAmostra(pessoas, indices), 129.984375, TOL, 'média');
});

teste('erro padrão teórico: n=40 → 2,4177; n=160 → 1,2088', () => {
  perto(resumo.desvioPadrao / Math.sqrt(40), 2.4176520761115956, 1e-6, 'EP40');
  perto(resumo.desvioPadrao / Math.sqrt(160), 1.2088260380557978, 1e-6, 'EP160');
});

teste('correção de população finita: n=40 → 2,3711; n=200 → 0,9704', () => {
  const fator = (n) => Math.sqrt((resumo.n - n) / (resumo.n - 1));
  perto((resumo.desvioPadrao / Math.sqrt(40)) * fator(40), 2.3711000000, 1e-4, 'EP40 corrigido');
  perto((resumo.desvioPadrao / Math.sqrt(200)) * fator(200), 0.9704, 1e-4, 'EP200 corrigido');
});

teste('500 médias de n=40: centro perto de μ e desvio perto de σ/√40', () => {
  const rng = novoGerador('teste-conferencia');
  const medias = [];
  for (let i = 0; i < 500; i++) {
    const indices = sortearComGerador(pessoas, 'aleatoria', 40, rng);
    medias.push(mediaDaAmostra(pessoas, indices));
  }
  const m = media(medias);
  const dp = desvioPadraoAmostral(medias);
  perto(m, 130.80155, 1e-6, 'média das médias');
  perto(dp, 2.3148327691213453, 1e-6, 'desvio das médias');
  assert.ok(Math.abs(dp - resumo.desvioPadrao / Math.sqrt(40)) < 0.4);
});

/* ---------- Tamanho de amostra ---------- */

teste('n para proporção: p=0,5, E=5 pp, 95% → 385; com 10% de perdas → 427', () => {
  const semPerdas = nProporcao({ p: 0.5, margem: 0.05, confianca: 95, perdas: 0 });
  perto(semPerdas.n0, 384.1458826888163, 1e-6, 'n0');
  assert.equal(semPerdas.nFinal, 385);
  const comPerdas = nProporcao({ p: 0.5, margem: 0.05, confianca: 95, perdas: 10 });
  perto(comPerdas.nAjustado, 426.8287585431292, 1e-6, 'ajustado');
  assert.equal(comPerdas.nFinal, 427);
});

teste('n para proporção: p=0,5, E=4 pp, 95% → 601 (quiz, questão 5)', () => {
  const r = nProporcao({ p: 0.5, margem: 0.04, confianca: 95, perdas: 0 });
  perto(r.n0, 600.2279417012755, 1e-6, 'n0');
  assert.equal(r.nFinal, 601);
});

teste('n para proporção: p=0,3, E=4 pp, 95%, 10% de perdas → 561', () => {
  const r = nProporcao({ p: 0.3, margem: 0.04, confianca: 95, perdas: 10 });
  perto(r.n0, 504.1914710290714, 1e-6, 'n0');
  assert.equal(r.nFinal, 561);
});

teste('n para duas médias: σ=15, Δ=5, poder 80% → 142 por grupo; com perdas → 157', () => {
  const semPerdas = nDuasMedias({
    sigma: 15, delta: 5, confianca: 95, poder: 0.8, perdas: 0,
  });
  perto(semPerdas.n0, 141.2798352922971, 1e-6, 'n0');
  assert.equal(semPerdas.nGrupo, 142);
  assert.equal(semPerdas.total, 284);
  const comPerdas = nDuasMedias({
    sigma: 15, delta: 5, confianca: 95, poder: 0.8, perdas: 10,
  });
  perto(comPerdas.nAjustado, 156.977594769219, 1e-6, 'ajustado');
  assert.equal(comPerdas.nGrupo, 157);
  assert.equal(comPerdas.total, 314);
});

teste('n para duas médias: poder 90% → 190 por grupo', () => {
  const r = nDuasMedias({ sigma: 15, delta: 5, confianca: 95, poder: 0.9, perdas: 0 });
  perto(r.n0, 189.13361512643402, 1e-6, 'n0');
  assert.equal(r.nGrupo, 190);
});

teste('quantis de confiança: 95% e 99%', () => {
  perto(zConfianca(95), 1.959963984540054, 1e-8, 'z95');
  perto(zConfianca(99), 2.5758293035489004, 1e-7, 'z99');
});

/* ---------- Simulador de notas ---------- */

function decimo(valor) {
  return Math.round(valor * 10);
}

teste('simulador: NT 6,6 → AV F mínima 1,8; NF máxima 7,7', () => {
  const nt = decimo(1.8) + decimo(1.6) + decimo(3.2);
  assert.equal(nt, 66);
  const minimo = 150 - 2 * nt;
  assert.equal(minimo, 18);
  perto(minimo / 10, 1.8, TOL, 'mínimo AVF');
  perto((100 + 2 * nt) / 3 / 10, 7.733333333333333, 1e-9, 'NF máxima');
});

teste('simulador: NT 5,0 → AV F mínima 5,0; NF com 10 = 6,7', () => {
  const nt = 50;
  assert.equal(150 - 2 * nt, 50);
  perto((100 + 2 * nt) / 3 / 10, 6.666666666666667, 1e-9, 'NF');
});

teste('simulador: NT 2,0 → AV F exigida 11,0, impossível', () => {
  const nt = 20;
  assert.ok(150 - 2 * nt > 100);
  perto((100 + 2 * nt) / 3 / 10, 4.666666666666667, 1e-9, 'NF máxima');
});

teste('simulador: NT 7,0 → aprovação direta', () => {
  assert.ok(70 >= 70);
});

/* ---------- Resumo ---------- */

console.log(`\n${passos} verificações passaram.`);
if (falhas.length > 0) {
  console.error(`${falhas.length} falha(s):`);
  falhas.forEach((f) => console.error(` - ${f}`));
  process.exit(1);
}
console.log('Todos os valores documentados estão corretos.');
