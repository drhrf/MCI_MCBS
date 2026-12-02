#!/usr/bin/env node
/* conferir_valores_fase5.mjs — confere a integridade da Aula 14.
 *
 * Verifica:
 *  - todos os quizzes abertos (uma correta por questão e explicações);
 *  - o banco: identificadores estáveis, sorteio reproduzível, filtros pelo
 *    histórico, correção do modo prova e resumo do histórico;
 *  - o treino dissertativo (estrutura, links e os números citados nas
 *    respostas-modelo, recalculados com os módulos do site);
 *  - o glossário (termos únicos, links e âncoras existentes);
 *  - o mapa conceitual (páginas e âncoras existentes);
 *  - a lista de aulas (todas publicadas) e a configuração da revisão.
 *
 * Uso: node tools/conferir_valores_fase5.mjs
 */

import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  idQuestao,
  filtrarPorCriterio,
  sortearQuestoes,
  corrigirProva,
  aplicarRespostas,
  aplicarSessao,
  resumirHistorico,
  historicoVazio,
} from '../assets/js/core/banco.js';
import { novoGerador } from '../assets/js/core/rng.js';
import { media, mediana, moda, quartis, medidas2x2 } from '../assets/js/core/estatistica.js';
import { frequenciasTeste } from '../assets/js/core/probabilidade.js';
import { taxaMortalidadeInfantil } from '../assets/js/core/indicadores.js';
import { nProporcao } from '../assets/js/core/amostra-calc.js';
import { REVISOES } from '../assets/js/core/revisao.js';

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

/* ---------- Banco: histórico, sorteio e prova ---------- */

const pool = quizzes.flatMap(({ dados }) =>
  dados.questoes.map((q) => ({ ...q, aula: dados.aula, id: idQuestao(dados.aula, q.enunciado) })),
);
const corretaDe = (q) => q.alternativas.findIndex((a) => a.correta);

teste('cada questão do banco tem identificador estável e único', () => {
  const ids = new Set(pool.map((q) => q.id));
  assert.equal(ids.size, pool.length, 'identificadores repetidos');
  pool.forEach((q) => assert.match(q.id, /^a\d{2}-[0-9a-z]+$/, q.id));
  const q = pool[0];
  assert.equal(idQuestao(q.aula, `  ${q.enunciado.replace(/ /g, '  ')} `), q.id, 'espaços extras mudaram o id');
  assert.notEqual(idQuestao(q.aula, `${q.enunciado}!`), q.id, 'enunciado novo deveria ter id novo');
});

teste('o sorteio repete a seleção da versão anterior com a mesma semente', () => {
  const novo = sortearQuestoes(pool, { quantidade: 10, semente: 2026 }).map((q) => q.id);
  const antigo = novoGerador('banco|2026').embaralhar(pool).slice(0, 10).map((q) => q.id);
  assert.deepEqual(novo, antigo);
  assert.deepEqual(sortearQuestoes(pool, { quantidade: 10, semente: 2026 }).map((q) => q.id), novo);
  assert.notDeepEqual(sortearQuestoes(pool, { quantidade: 10, semente: 2027 }).map((q) => q.id), novo);
  assert.equal(sortearQuestoes(pool.slice(0, 3), { quantidade: 10, semente: 1 }).length, 3);
});

teste('os filtros pelo histórico separam erradas e não respondidas', () => {
  let historico = aplicarRespostas(historicoVazio(), [
    { id: pool[0].id, acertou: false },
    { id: pool[1].id, acertou: true },
    { id: pool[2].id, acertou: false },
  ], '2026-12-01');
  historico = aplicarRespostas(historico, [{ id: pool[2].id, acertou: true }], '2026-12-02');
  assert.deepEqual(filtrarPorCriterio(pool, 'erradas', historico).map((q) => q.id), [pool[0].id]);
  assert.equal(filtrarPorCriterio(pool, 'novas', historico).length, pool.length - 3);
  assert.equal(filtrarPorCriterio(pool, 'todas', historico).length, pool.length);
  assert.deepEqual(historico.questoes[pool[2].id], { tentativas: 2, acertos: 1, ultima: true, data: '2026-12-02' });
});

teste('a prova conta acertos, erros e brancos (branco não é acerto)', () => {
  const cinco = pool.slice(0, 5);
  const respostas = [
    corretaDe(cinco[0]),
    corretaDe(cinco[1]),
    (corretaDe(cinco[2]) + 1) % cinco[2].alternativas.length,
    null,
    undefined,
  ];
  const correcao = corrigirProva(cinco, respostas);
  assert.equal(correcao.total, 5);
  assert.equal(correcao.acertos, 2);
  assert.equal(correcao.erradas, 1);
  assert.equal(correcao.brancos, 2);
  assert.deepEqual(correcao.itens.map((i) => i.situacao), ['certa', 'certa', 'errada', 'branco', 'branco']);
});

teste('o resumo do histórico ignora questões removidas e escolhe o melhor resultado', () => {
  let historico = aplicarRespostas(historicoVazio(), [
    { id: pool[0].id, acertou: false },
    { id: 'a99-removida', acertou: false },
  ], '2026-12-01');
  historico = aplicarSessao(historico, { modo: 'simulado', acertos: 7, total: 10, data: '2026-12-01' });
  historico = aplicarSessao(historico, { modo: 'prova', acertos: 4, total: 5, data: '2026-12-01' });
  historico = aplicarSessao(historico, { modo: 'prova', acertos: 8, total: 10, data: '2026-12-02' });
  historico = aplicarSessao(historico, { modo: 'flashcards', acertos: 5, total: 5, data: '2026-12-03' });
  const resumo = resumirHistorico(historico, pool);
  assert.equal(resumo.respondidas, 1);
  assert.equal(resumo.paraRevisar, 1);
  assert.equal(resumo.ultima.acertos, 8, 'flashcards não entram como último resultado');
  assert.equal(resumo.melhor.total, 10, 'em empate de aproveitamento, vale a sessão maior');
  let longo = historicoVazio();
  for (let i = 0; i < 25; i += 1) longo = aplicarSessao(longo, { modo: 'simulado', acertos: i, total: 30 });
  assert.equal(longo.sessoes.length, 20, 'o histórico guarda só as 20 sessões mais recentes');
});

/* ---------- Treino dissertativo ---------- */

const dissertativas = lerJSON('data/dissertativas.json').questoes || [];
const aulaDoLink = (href) => Number(href.match(/^aula-(\d{2})\.html#sec-/)?.[1]);
const palavras = (texto) => texto.trim().split(/\s+/).length;

teste('o treino dissertativo tem 30 questões: duas por aula e quatro integradoras', () => {
  assert.equal(dissertativas.length, 30);
  const integradoras = dissertativas.filter((q) => q.aulas.length > 1);
  assert.equal(integradoras.length, 4);
  for (let aula = 1; aula <= 13; aula += 1) {
    const proprias = dissertativas.filter((q) => q.aulas.length === 1 && q.aulas[0] === aula);
    assert.equal(proprias.length, 2, `Aula ${aula}: ${proprias.length} questões próprias`);
  }
});

teste('cada questão dissertativa tem id único, enunciado, 3 a 5 pontos e resposta-modelo', () => {
  const ids = new Set();
  dissertativas.forEach((q) => {
    assert.match(q.id, /^[a-z0-9-]+$/, `id inválido: ${q.id}`);
    assert.ok(!ids.has(q.id), `id repetido: ${q.id}`);
    ids.add(q.id);
    assert.ok(q.tema?.trim(), `${q.id}: sem tema`);
    assert.ok(q.enunciado?.trim(), `${q.id}: sem enunciado`);
    assert.ok(q.pontos.length >= 3 && q.pontos.length <= 5, `${q.id}: ${q.pontos.length} pontos`);
    q.pontos.forEach((p, i) => assert.ok(p?.trim(), `${q.id}: ponto ${i + 1} vazio`));
    const n = palavras(q.modelo);
    assert.ok(n >= 80 && n <= 200, `${q.id}: resposta-modelo com ${n} palavras`);
    q.aulas.forEach((a) => assert.ok(Number.isInteger(a) && a >= 1 && a <= 13, `${q.id}: aula ${a}`));
    [q.enunciado, q.modelo, ...q.pontos].forEach((texto) => {
      assert.equal((texto.match(/`/g) || []).length % 2, 0, `${q.id}: crase sem par`);
    });
  });
});

teste('os links de revisão existem e cobrem as aulas de cada questão', () => {
  dissertativas.forEach((q) => {
    assert.ok(Array.isArray(q.secoes) && q.secoes.length > 0, `${q.id}: sem seções`);
    q.secoes.forEach((href) => {
      assert.ok(conferirLink(href), `${q.id}: link quebrado ${href}`);
      assert.ok(q.aulas.includes(aulaDoLink(href)), `${q.id}: ${href} fora das aulas da questão`);
    });
    q.aulas.forEach((aula) => {
      assert.ok(q.secoes.some((href) => aulaDoLink(href) === aula), `${q.id}: nenhuma seção da Aula ${aula}`);
    });
  });
});

const porId = Object.fromEntries(dissertativas.map((q) => [q.id, q]));
const fmt = (valor, casas) => valor.toFixed(casas).replace('.', ',');
function citado(id, ...trechos) {
  const q = porId[id];
  assert.ok(q, `questão ausente: ${id}`);
  const texto = [q.enunciado, q.modelo, ...q.pontos].join(' ');
  trechos.forEach((trecho) => assert.ok(texto.includes(trecho), `${id}: não cita "${trecho}"`));
}

teste('os números das respostas-modelo conferem com os módulos do site', () => {
  /* Aula 2: chance de ao menos um p < 0,05 em 10 testes independentes. */
  const chance = 1 - 0.95 ** 10;
  assert.ok(Math.abs(chance - 0.40) < 0.005, String(chance));
  citado('a02-p-hacking', '1 − 0,95¹⁰', 'perto de 40%');

  /* Aula 4: tamanho de amostra para proporção, com e sem perdas. */
  const sem = nProporcao({ p: 0.5, margem: 0.05 });
  const com = nProporcao({ p: 0.5, margem: 0.05, perdas: 10 });
  assert.equal(fmt(sem.n0, 1), '384,1');
  assert.equal(sem.nFinal, 385);
  assert.equal(com.nFinal, 427);
  citado('a04-tamanho-amostra', '384,1', '385 pessoas', '427');

  /* Aula 7: média, mediana e moda antes e depois do paciente de 120 dias. */
  const antes = [3, 5, 5, 8, 12];
  const depois = [...antes, 120];
  assert.equal(fmt(media(antes), 1), '6,6');
  assert.equal(mediana(antes), 5);
  assert.deepEqual(moda(antes), [5]);
  assert.equal(fmt(media(depois), 1), '25,5');
  assert.equal(fmt(mediana(depois), 1), '6,5');
  assert.deepEqual(moda(depois), [5]);
  citado('a07-outlier', '6,6', '25,5', '6,5');

  /* Aula 8: erro-padrão e coeficientes de variação. */
  assert.equal(fmt(15 / Math.sqrt(100), 1), '1,5');
  assert.equal(fmt((100 * 0.5) / 3.2, 1), '15,6');
  assert.equal(fmt((100 * 10) / 70, 1), '14,3');
  citado('a08-dp-ep', '15/√100 = 1,5');
  citado('a08-variancia-cv', '15,6%', '14,3%');

  /* Aula 9: risco relativo e razão de chances da coorte. */
  const tabela = medidas2x2({ a: 40, b: 60, c: 20, d: 80 });
  assert.equal(fmt(tabela.rr, 1), '2,0');
  assert.equal(fmt(tabela.or, 2), '2,67');
  citado('a09-rr-or', 'RR = 2,0', '2,67');

  /* Aula 10: aumento relativo de 35% para 42%. */
  assert.equal(fmt(42 / 35, 1), '1,2');
  citado('a10-eixo', '42/35 = 1,2', '7 pontos percentuais');

  /* Aula 11: frequências naturais do rastreamento. */
  const rastreio = frequenciasTeste({ sensibilidade: 0.9, especificidade: 0.95, prevalencia: 0.01, total: 1000 });
  assert.equal(rastreio.verdadeirosPositivos, 9);
  assert.equal(rastreio.falsosPositivos, 49);
  assert.equal(rastreio.positivos, 58);
  assert.equal(fmt(100 * rastreio.ppv, 1), '15,5');
  citado('a11-vpp', '9/58', '15,5%', '49');

  /* Aula 12: taxa de mortalidade infantil. */
  assert.equal(taxaMortalidadeInfantil(18, 1500), 12);
  citado('a12-tmi', '12 óbitos por 1.000 nascidos vivos');

  /* Aula 13: resumos do vetor de tempos (quartis tipo 7, como no R). */
  const tempos = [2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12, 30];
  const q = quartis(tempos);
  assert.equal(fmt(media(tempos), 2), '8,42');
  assert.equal(fmt(mediana(tempos), 1), '6,5');
  assert.equal(fmt(q.q1, 2), '4,75');
  assert.equal(fmt(q.q3, 2), '9,25');
  assert.equal(tempos.filter((t) => t > 7).length, 5);
  citado('a13-resumos-r', '8,42', '4,75', '9,25', '7 FALSE e 5 TRUE');

  /* Integração: erro padrão com n = 64 e n = 256. */
  assert.equal(16 / Math.sqrt(64), 2);
  assert.equal(16 / Math.sqrt(256), 1);
  citado('int-erro-padrao', '16/√64 = 2', '16/16 = 1');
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

const linksMapa = REVISOES.mc1.mapa.flatMap((ramo) => ramo.links.map((l) => l.href));

teste('o mapa conceitual tem 38 ligações e todas existem', () => {
  assert.equal(linksMapa.length, 38);
  linksMapa.forEach((link) => {
    assert.ok(conferirLink(link), `link quebrado no mapa: ${link}`);
  });
});

/* ---------- Lista de aulas e configuração da revisão ---------- */

const aulas = lerJSON('data/aulas.json').aulas || [];
const publicadas = aulas.filter((a) => a.pagina);

teste('a revisão de MC I lê os 13 quizzes e usa as próprias chaves e arquivos', () => {
  const r = REVISOES.mc1;
  assert.deepEqual(r.quizzes, AULAS.map((n) => `aula-${n}`));
  assert.equal(r.glossario, 'data/glossario.json');
  assert.equal(r.dissertativas, 'data/dissertativas.json');
  assert.equal(r.chaveBanco, 'mci.banco.v1');
  assert.equal(r.chaveDissertativas, 'mci.dissertativas.v1');
});

teste('as 14 aulas estão publicadas na lista de aulas', () => {
  assert.equal(aulas.length, 14);
  assert.equal(publicadas.length, 14);
  publicadas.forEach((aula) => {
    assert.ok(existsSync(join(RAIZ, aula.pagina)), `${aula.id}: página ausente (${aula.pagina})`);
  });
});

teste('a Aula 14 existe e tem os quatro widgets da revisão', () => {
  const html = readFileSync(join(RAIZ, 'aulas/aula-14.html'), 'utf8');
  ['mapa-conceitual', 'banco-questoes', 'glossario', 'treino-dissertativo'].forEach((nome) => {
    assert.ok(html.includes(`data-widget="${nome}"`), `widget ausente: ${nome}`);
    assert.ok(existsSync(join(RAIZ, `assets/js/widgets/${nome}.js`)), `arquivo ausente: ${nome}.js`);
  });
});

teste('a pasta data/quizzes tem exatamente os 13 quizzes esperados de MC I', () => {
  /* Os quizzes de Metodologia Científica II (mc2-aula-XX.json) ficam na mesma
   * pasta e são conferidos por tools/conferir_valores_mc2.mjs. */
  const arquivos = readdirSync(join(RAIZ, 'data/quizzes'))
    .filter((f) => f.endsWith('.json') && !f.startsWith('mc2-'))
    .sort();
  const esperados = AULAS.map((n) => `aula-${n}.json`);
  assert.deepEqual(arquivos, esperados);
});

console.log(`\n${passos} verificações concluídas.`);
if (falhas.length > 0) {
  console.error(`\n${falhas.length} falha(s).`);
  process.exit(1);
}
console.log('Todos os valores conferem.');
