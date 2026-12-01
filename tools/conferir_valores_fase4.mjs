#!/usr/bin/env node
/* conferir_valores_fase4.mjs — confere os números da Aula 2 (p-hacking).
 *
 * Uso: node tools/conferir_valores_fase4.mjs
 * Sai com código 1 se algum valor esperado mudar. Os valores de referência
 * estão documentados em tests/valores_esperados.md.
 */

import assert from 'node:assert/strict';
import {
  gerarPacientes,
  todasAnalises,
  analisar,
  chanceAoMenosUm,
  tAcumulada,
} from '../assets/js/core/phacking.js';
import {
  taxaPorBase,
  taxaMortalidadeInfantil,
} from '../assets/js/core/indicadores.js';

const TOL = 1e-10;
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

console.log('Conferência de valores — Aula 2 (p-hacking)\n');

const pacientes = gerarPacientes(2026);
const todas = todasAnalises(pacientes);

teste('amostra com semente 2026: 80 pacientes, 40 em cada grupo', () => {
  assert.equal(pacientes.length, 80);
  assert.equal(pacientes.filter((p) => p.grupo === 'tratamento').length, 40);
  assert.equal(pacientes.filter((p) => p.grupo === 'controle').length, 40);
});

teste('as 60 combinações de desfecho × subgrupo × extremos são calculadas', () => {
  assert.equal(todas.length, 60);
  todas.forEach((a) => assert.ok(a.resultado, `análise sem resultado: ${a.chave}`));
});

teste('exatamente 2 análises alcançam p < 0,05 na amostra padrão', () => {
  const significativas = todas.filter((a) => a.resultado.p < 0.05);
  assert.equal(significativas.length, 2);
});

teste('glicemia, menos de 60 anos, sem extremos: n 22/24, médias 88,4771/99,3440, p 0,0070057', () => {
  const r = analisar(pacientes, {
    desfecho: 'glicemia',
    subgrupo: 'abaixo60',
    excluirExtremos: true,
  });
  assert.equal(r.nA, 22);
  assert.equal(r.nB, 24);
  perto(r.mediaA, 88.47707502357876, TOL, 'média tratamento');
  perto(r.mediaB, 99.34400358666197, TOL, 'média controle');
  perto(r.diferenca, -10.866928563083206, TOL, 'diferença');
  perto(r.p, 0.0070057047745617496, 1e-12, 'p');
});

teste('pressão sistólica, menos de 60 anos, sem extremos: n 24/23, p 0,0198119', () => {
  const r = analisar(pacientes, {
    desfecho: 'pas',
    subgrupo: 'abaixo60',
    excluirExtremos: true,
  });
  assert.equal(r.nA, 24);
  assert.equal(r.nB, 23);
  perto(r.mediaA, 115.53925240717268, TOL, 'média tratamento');
  perto(r.mediaB, 107.47578265167273, TOL, 'média controle');
  perto(r.p, 0.019811917350879282, 1e-12, 'p');
});

teste('a distribuição t de Welch reproduz dois valores de referência', () => {
  perto(tAcumulada(2.086, 20), 0.9750018227712997, 1e-12, 't(2,086; 20)');
  perto(2 * (1 - tAcumulada(2.086, 20)), 0.049996354457400694, 1e-12, 'p bilateral');
  perto(tAcumulada(2, 10), 0.9633059826146467, 1e-12, 't(2; 10)');
  perto(2 * (1 - tAcumulada(2, 10)), 0.07338803477070655, 1e-12, 'p bilateral');
});

teste('chance de ao menos um p < 0,05 em 3 testes independentes = 0,142625', () => {
  perto(chanceAoMenosUm(3), 0.1426250000000001, 1e-15, 'chance');
  perto(chanceAoMenosUm(0), 0, TOL, 'zero testes');
  perto(chanceAoMenosUm(1), 0.05, TOL, 'um teste');
});

teste('todos os p calculados estão no intervalo [0, 1]', () => {
  todas.forEach((a) => {
    assert.ok(a.resultado.p >= 0 && a.resultado.p <= 1, `p inválido em ${a.chave}`);
  });
});

/* ---------- Indicadores de saúde (Aula 12) ---------- */

teste('mortalidade infantil: 18 óbitos e 3.000 nascidos vivos = 6,0 por mil', () => {
  perto(taxaMortalidadeInfantil(18, 3000), 6, TOL, 'taxa');
  perto(taxaMortalidadeInfantil(18, 6000), 3, TOL, 'denominador dobrado');
  perto(taxaMortalidadeInfantil(0, 3000), 0, TOL, 'zero óbitos');
});

teste('taxa por base: 1 em 3 com base 1.000 = 333,333…', () => {
  perto(taxaPorBase(1, 3, 1000), 333.3333333333333, 1e-12, 'taxa');
  perto(taxaPorBase(1, 3, 100), 33.33333333333333, 1e-12, 'por 100');
  assert.equal(taxaPorBase(1, 0), null);
  assert.equal(taxaPorBase(1, -5), null);
});

console.log(`\n${passos} verificações concluídas.`);
if (falhas.length > 0) {
  console.error(`\n${falhas.length} falha(s).`);
  process.exit(1);
}
console.log('Todos os valores conferem.');
