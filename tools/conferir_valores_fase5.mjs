#!/usr/bin/env node
/* conferir_valores_fase5.mjs — confere a integridade da Aula 14.
 *
 * Verifica:
 *  - todos os quizzes abertos (uma correta por questão e explicações);
 *  - o glossário (termos únicos, links e âncoras existentes);
 *  - o mapa conceitual (páginas e âncoras existentes);
 *  - o cronograma (todas as aulas publicadas).
 *
 * Uso: node tools/conferir_valores_fase5.mjs
 */

import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const AULAS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '13'];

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

function lerJSON(relativo) {
  return JSON.parse(readFileSync(join(RAIZ, relativo), 'utf8'));
}

function existeAncora(arquivo, ancora) {
  if (!ancora) return existsSync(join(RAIZ, arquivo));
  if (!existsSync(join(RAIZ, arquivo))) return false;
  const html = readFileSync(join(RAIZ, arquivo), 'utf8');
  return html.includes(`id="${ancora}"`);
}

function conferirLink(href) {
  const [arquivo, ancora] = href.split('#');
  return existeAncora(join('aulas', arquivo), ancora);
}

console.log('Conferência de integridade — Aula 14\n');

/* ---------- Quizzes ---------- */

const quizzes = AULAS.map((numero) => ({
  numero,
  dados: lerJSON(`data/quizzes/aula-${numero}.json`),
}));
const totalQuestoes = quizzes.reduce((soma, q) => soma + q.dados.questoes.length, 0);

teste('os 13 quizzes das aulas abertas existem e têm a mesma estrutura', () => {
  assert.equal(quizzes.length, 13);
  quizzes.forEach(({ numero, dados }) => {
    assert.ok(Array.isArray(dados.questoes) && dados.questoes.length > 0, `aula-${numero} sem questões`);
    assert.equal(dados.aula, Number(numero), `aula-${numero}: campo aula divergente`);
  });
});

teste('cada questão tem exatamente uma alternativa correta', () => {
  quizzes.forEach(({ numero, dados }) => {
    dados.questoes.forEach((questao, indice) => {
      const corretas = questao.alternativas.filter((a) => a.correta).length;
      assert.equal(corretas, 1, `aula-${numero}, questão ${indice + 1}: ${corretas} corretas`);
    });
  });
});

teste('cada alternativa tem texto e explicação', () => {
  quizzes.forEach(({ numero, dados }) => {
    dados.questoes.forEach((questao, indice) => {
      questao.alternativas.forEach((alternativa, j) => {
        assert.ok(alternativa.texto?.trim(), `aula-${numero}, q${indice + 1}, alt ${j + 1}: texto vazio`);
        assert.ok(alternativa.explicacao?.trim(), `aula-${numero}, q${indice + 1}, alt ${j + 1}: explicação vazia`);
      });
    });
  });
});

teste('o banco reúne 75 questões de 13 aulas', () => {
  assert.equal(totalQuestoes, 75);
});

/* ---------- Glossário ---------- */

const glossario = lerJSON('data/glossario.json');
const termos = glossario.termos || [];

teste('o glossário tem 88 termos com definição e aula', () => {
  assert.equal(termos.length, 88);
  termos.forEach((termo) => {
    assert.ok(termo.termo?.trim(), 'termo vazio');
    assert.ok(termo.definicao?.trim(), `definição vazia: ${termo.termo}`);
    assert.ok(termo.aula?.trim(), `aula vazia: ${termo.termo}`);
  });
});

teste('os termos do glossário são únicos', () => {
  const vistos = new Set();
  termos.forEach((termo) => {
    const chave = termo.termo.toLowerCase();
    assert.ok(!vistos.has(chave), `termo duplicado: ${termo.termo}`);
    vistos.add(chave);
  });
});

teste('todos os links do glossário existem e apontam para âncoras reais', () => {
  termos.forEach((termo) => {
    assert.ok(termo.href, `sem link: ${termo.termo}`);
    assert.ok(conferirLink(termo.href), `${termo.termo}: link quebrado ${termo.href}`);
  });
});

/* ---------- Mapa conceitual ---------- */

const mapaJS = readFileSync(join(RAIZ, 'assets/js/widgets/mapa-conceitual.js'), 'utf8');
const linksMapa = [...mapaJS.matchAll(/href:\s*'([^']+)'/g)].map((m) => m[1]);

teste('o mapa conceitual tem 38 ligações e todas existem', () => {
  assert.equal(linksMapa.length, 38);
  linksMapa.forEach((link) => {
    assert.ok(conferirLink(link), `link quebrado no mapa: ${link}`);
  });
});

/* ---------- Cronograma ---------- */

const cronograma = lerJSON('data/cronograma.json');
const aulas = (cronograma.entradas || []).filter((e) => e.tipo === 'aula');
const publicadas = aulas.filter((a) => a.pagina);

teste('as 14 aulas estão publicadas no cronograma', () => {
  assert.equal(aulas.length, 14);
  assert.equal(publicadas.length, 14);
  publicadas.forEach((aula) => {
    assert.ok(existsSync(join(RAIZ, aula.pagina)), `${aula.id}: página ausente (${aula.pagina})`);
  });
});

teste('a Aula 14 existe e tem os três widgets da revisão', () => {
  const html = readFileSync(join(RAIZ, 'aulas/aula-14.html'), 'utf8');
  ['mapa-conceitual', 'banco-questoes', 'glossario'].forEach((nome) => {
    assert.ok(html.includes(`data-widget="${nome}"`), `widget ausente: ${nome}`);
  });
});

teste('a pasta data/quizzes tem exatamente os 13 quizzes esperados', () => {
  const arquivos = readdirSync(join(RAIZ, 'data/quizzes')).filter((f) => f.endsWith('.json')).sort();
  const esperados = AULAS.map((n) => `aula-${n}.json`);
  assert.deepEqual(arquivos, esperados);
});

console.log(`\n${passos} verificações concluídas.`);
if (falhas.length > 0) {
  console.error(`\n${falhas.length} falha(s).`);
  process.exit(1);
}
console.log('Todos os valores conferem.');
