#!/usr/bin/env node
/* conferir_valores_mc2.mjs — confere Metodologia Científica II.
 *
 * Verifica:
 *  - o módulo de inferência (t, qui-quadrado, testes, poder, kappa) contra
 *    valores de referência obtidos no R;
 *  - cada número citado no texto das nove aulas, recalculado com os módulos
 *    do site (Tabela 1, RR/RAR/NNT, população-alvo, kappa, randomização,
 *    adesão, poder, intervalos, duas médias e duas proporções);
 *  - os códigos da aula 9 (formato e dígito verificador do SNOMED CT);
 *  - quizzes, remissões ao livro, lista de aulas e páginas de mc2/;
 *  - a revisão (aula 10): configuração, banco, mapa, glossário, treino
 *    dissertativo e os números citados nas respostas-modelo.
 *
 * Uso: node tools/conferir_valores_mc2.mjs
 */

import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

/* Os módulos de figura importam a11y.js, que consulta window ao carregar. */
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {} }) };

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const inf = await import('../assets/js/core/inferencia.js');
const { populacaoPadrao } = await import('../assets/js/widgets/_populacao.js');
const dados = await import('../assets/js/widgets/_dados-mc2.js');
const { populacaoAlvo, perfil } = await import('../assets/js/widgets/funil-recrutamento.js');
const { montarTabela } = await import('../assets/js/widgets/concordancia-kappa.js');
const { simularEnsaios } = await import('../assets/js/widgets/randomizacao.js');
const nnt = await import('../assets/js/widgets/risco-absoluto.js');
const vp = await import('../assets/js/widgets/valor-p.js');

let passos = 0;
function verificar(nome, fn) {
  fn();
  passos += 1;
  console.log(`ok  ${nome}`);
}
const perto = (valor, ref, tol, rotulo) => assert.ok(Math.abs(valor - ref) <= tol, `${rotulo}: ${valor} (esperado ${ref} ± ${tol})`);
const ler = (rel) => readFileSync(join(RAIZ, rel), 'utf8');
const lerJson = (rel) => JSON.parse(ler(rel));

/* ---------- Módulo de inferência × R ---------- */

verificar('distribuições t e qui-quadrado conferem com o R', () => {
  perto(inf.tQuantil(0.975, 10), 2.228139, 1e-5, 'qt(0.975, 10)');
  perto(inf.tQuantil(0.975, 24), 2.063899, 1e-5, 'qt(0.975, 24)');
  perto(inf.tQuantil(0.975, 35), 2.030108, 1e-5, 'qt(0.975, 35)');
  perto(inf.tQuantil(0.975, 119), 1.9801, 1e-4, 'qt(0.975, 119)');
  perto(inf.tAcumulada(2, 10), 0.963306, 1e-5, 'pt(2, 10)');
  perto(inf.tAcumulada(-1, 3.5), 0.1906686, 1e-6, 'pt(-1, 3.5)');
  perto(inf.qui2Acumulada(3.841459, 1), 0.95, 1e-6, 'pchisq(3.841459, 1)');
  perto(inf.qui2Acumulada(10, 4), 0.9595723, 1e-6, 'pchisq(10, 4)');
});

const CAMINHADA = [128, 135, 122, 140, 131, 126, 138, 129, 133, 124, 136, 130];
const USUAL = [142, 136, 149, 131, 145, 139, 152, 137, 144, 133, 148, 140];

verificar('teste t (Welch e Student) confere com t.test() do R', () => {
  const w = inf.testeTAmostras(CAMINHADA, USUAL);
  perto(w.t, -4.1646, 1e-4, 't de Welch');
  perto(w.gl, 21.494, 1e-3, 'gl de Welch');
  perto(w.p, 0.0004206, 1e-7, 'p de Welch');
  perto(w.li, -15.486146, 1e-5, 'IC inferior');
  perto(w.ls, -5.180521, 1e-5, 'IC superior');
  const s = inf.testeTAmostras(CAMINHADA, USUAL, { welch: false });
  assert.equal(s.gl, 22);
  perto(s.p, 0.0004037, 1e-7, 'p de Student');
  perto(s.li, -15.479116, 1e-5, 'IC de Student');
});

verificar('duas proporções conferem com prop.test() do R', () => {
  const r = inf.duasProporcoes({ x1: 66, n1: 120, x2: 47, n2: 118 });
  perto(r.qui2, 5.4903, 1e-4, 'qui-quadrado sem correção');
  perto(r.p, 0.01912, 1e-5, 'p sem correção');
  perto(r.qui2Yates, 4.8988, 1e-4, 'qui-quadrado com Yates');
  perto(r.pYates, 0.02688, 1e-5, 'p com Yates');
  perto(r.li, 0.02629549, 1e-6, 'IC (Wald) inferior');
  perto(r.ls, 0.27709434, 1e-6, 'IC (Wald) superior');
});

verificar('poder e tamanho de amostra (aproximação normal)', () => {
  perto(inf.poderDuasMedias({ delta: 10, sigma: 20, n: 64 }), 0.8074, 1e-4, 'poder δ10 σ20 n64');
  assert.equal(inf.nPorGrupo({ delta: 5, sigma: 15 }), 142);
  assert.equal(inf.kappa({ a: 40, b: 10, c: 5, d: 45 }).kappa, 0.7);
});

/* ---------- Aula 1 ---------- */

verificar('aula 1: percentuais da Tabela 1 e números do texto', () => {
  const { grupos, linhas } = dados.TABELA_UM;
  const um = (v) => Math.round(v * 10) / 10;
  const esperado = { mulheres: [55.0, 53.4], diabetes: [25.8, 23.7], fumo: [11.7, 13.6], escolaridade: [43.3, 41.5] };
  Object.entries(esperado).forEach(([id, pcts]) => {
    const linha = linhas.find((l) => l.id === id);
    pcts.forEach((pct, g) => assert.equal(um((100 * linha.valores[g]) / grupos[g].n), pct, `${id} grupo ${g}`));
  });
  const ic = inf.icMedia({ media: 148.2, dp: 12.5, n: 120 });
  assert.equal(um(ic.ep), 1.1);
  assert.equal(um(ic.li), 145.9);
  assert.equal(um(ic.ls), 150.5);
  assert.equal(um(4.2 - 2 * 5.1), -6.0);
  assert.equal(um(6.3 - 2 * 8.9), -11.5);
  assert.equal(32 / Math.sqrt(64), 4);
});

/* ---------- Aula 2 ---------- */

verificar('aula 2: RR, redução absoluta e NNT', () => {
  const efeito = (rc, rt) => ({ rr: rt / rc, rar: rc - rt, nnt: 1 / (rc - rt) });
  const a = efeito(0.1, 0.06);
  perto(a.rr, 0.6, 1e-12, 'RR');
  perto(a.nnt, 25, 1e-9, 'NNT');
  const b = efeito(0.005, 0.003);
  perto(b.rr, 0.6, 1e-12, 'RR');
  perto(b.nnt, 500, 1e-6, 'NNT');
  const q = efeito(0.08, 0.06);
  perto(1 - q.rr, 0.25, 1e-12, 'redução relativa');
  perto(q.nnt, 50, 1e-9, 'NNT do quiz');
  assert.equal(Math.round((100 * 30) / 150), 20);
  assert.equal(Math.round((1000 * 58) / 150) / 10, 38.7);
});

verificar('aula 2: figura 2.2 (NNT em 1.000 pessoas) repete os exemplos do texto', () => {
  const a = nnt.calcular(0.1, 0.6);
  perto(a.rt, 0.06, 1e-12, 'risco com tratamento');
  perto(a.rar, 0.04, 1e-12, 'redução absoluta');
  assert.equal(a.nntArredondado, 25);
  assert.deepEqual([a.comEvento, a.evitados, a.semEvento], [60, 40, 900]);
  const b = nnt.calcular(0.005, 0.6);
  perto(b.rt, 0.003, 1e-12, 'risco com tratamento');
  assert.equal(b.nntArredondado, 500);
  assert.deepEqual([b.comEvento, b.evitados, b.semEvento], [3, 2, 995]);
  /* NNT não inteiro sobe para o próximo inteiro: 1/0,06 = 16,7 → 17. */
  assert.equal(nnt.calcular(0.15, 0.6).nntArredondado, 17);
  assert.equal(nnt.calcular(0.1, 1).nntArredondado, Infinity);
  /* Em todo o alcance dos controles, as três categorias somam 1.000 pessoas. */
  for (let rc = 0.5; rc <= 40; rc += 0.5) {
    for (let rr = 0.2; rr <= 1.0001; rr += 0.05) {
      const r = nnt.calcular(rc / 100, rr);
      assert.ok(r.comEvento >= 0 && r.evitados >= 0 && r.comEvento + r.evitados + r.semEvento === 1000, `${rc} ${rr}`);
    }
  }
});

/* ---------- Aula 4 ---------- */

verificar('aula 4: população-alvo e ajuste para perdas', () => {
  const alvo = populacaoAlvo(populacaoPadrao().pessoas);
  const p = perfil(alvo);
  assert.equal(p.n, 221);
  assert.equal(Math.round(p.pas * 10) / 10, 149.1);
  assert.equal(Math.round(p.idosos * 10) / 10, 23.5);
  assert.equal(120 / (1 - 0.2), 150);
  assert.equal(200 / (1 - 0.2), 250);
});

/* ---------- Aula 5 ---------- */

verificar('aula 5: kappa com 90% de concordância e CV', () => {
  const k50 = inf.kappa(montarTabela(50, 90));
  const k10 = inf.kappa(montarTabela(10, 90));
  assert.equal(Math.round(k50.kappa * 100) / 100, 0.8);
  assert.equal(Math.round(k10.esperada * 100), 82);
  assert.equal(Math.round(k10.kappa * 100) / 100, 0.44);
  perto((0.85 - 0.5) / (1 - 0.5), 0.7, 1e-12, 'kappa do quiz');
  assert.equal((100 * 10) / 200, 5);
});

/* ---------- Aula 6 ---------- */

verificar('aula 6: randomização com N = 40', () => {
  let c = 1;
  let soma = 0;
  for (let k = 0; k <= 40; k++) {
    if (Math.abs(2 * k - 40) >= 4) soma += c;
    c = (c * (40 - k)) / (k + 1);
  }
  const exata = soma / 2 ** 40;
  perto(exata, 0.6358, 1e-3, 'P(diferença de tamanho ≥ 4) na randomização simples');
  const simples = simularEnsaios(40, 'simples', 2026);
  const blocos = simularEnsaios(40, 'blocos', 2026);
  const estrat = simularEnsaios(40, 'estratificada', 2026);
  perto(simples.pctTamanho / 100, exata, 0.04, 'simulação × binomial');
  assert.equal(blocos.mediaTamanho, 0);
  assert.ok(blocos.mediaIdosos > 10 && blocos.mediaIdosos < 14, `idosos nos blocos ${blocos.mediaIdosos}`);
  assert.ok(simples.mediaIdosos > 10 && simples.mediaIdosos < 14, `idosos na simples ${simples.mediaIdosos}`);
  assert.ok(estrat.mediaIdosos < 3.5, `idosos na estratificada ${estrat.mediaIdosos}`);
});

verificar('aula 6: intenção de tratar × por protocolo', () => {
  const ligado = dados.modeloAdesao({ naoAdesao: 0.3, ligadoAoPrognostico: true });
  assert.equal(Math.round(ligado.rrItt * 100) / 100, 0.75);
  assert.equal(Math.round(ligado.rrProtocolo * 100) / 100, 0.54);
  const solto = dados.modeloAdesao({ naoAdesao: 0.3, ligadoAoPrognostico: false });
  perto(solto.rrProtocolo, 0.6, 1e-12, 'por protocolo sem ligação com o prognóstico');
  assert.equal(Math.round(solto.rrItt * 100) / 100, 0.72);
});

/* ---------- Aula 7 ---------- */

verificar('aula 7: poder, tamanho de amostra e intervalos', () => {
  const poder = (n, alfa = 0.05) => inf.poderDuasMedias({ delta: 5, sigma: 15, n, alfa });
  assert.equal(Math.round(poder(50) * 100), 38);
  assert.ok(1 - poder(20) > 0.78 && 1 - poder(20) < 0.84, 'cerca de 4 em cada 5 estudos com n = 20 erram');
  assert.ok(poder(142) >= 0.8);
  assert.equal(inf.nPorGrupo({ delta: 5, sigma: 15, poder: 0.9 }), 190);
  assert.equal(inf.nPorGrupo({ delta: 2.5, sigma: 15 }), 566);
  const ic95 = inf.icMedia({ media: 128, dp: 15, n: 36 });
  const ic99 = inf.icMedia({ media: 128, dp: 15, n: 36, confianca: 99 });
  assert.equal(ic95.ep, 2.5);
  assert.deepEqual([ic95.li, ic95.ls].map((v) => Math.round(v * 10) / 10), [122.9, 133.1]);
  assert.deepEqual([ic99.li, ic99.ls].map((v) => Math.round(v * 10) / 10), [121.2, 134.8]);
  assert.equal(64 * 4, 256);
});

verificar('aula 7: figura 7.1 (valor p como área) confere com pnorm() do R', () => {
  /* Referências do R: 2*pnorm(-5/(15*sqrt(2/n))) e qnorm(0.975)*15*sqrt(2/n). */
  const n20 = vp.calcular({ diferenca: 5, n: 20 });
  perto(n20.p, 0.2918405451, 1e-6, 'p bilateral, n = 20');
  perto(n20.z, 1.054092553, 1e-6, 'z, n = 20');
  perto(n20.corte, 9.296925485, 1e-5, 'corte, n = 20');
  assert.equal(vp.formatarP(n20.p), '0,29');
  const n100 = vp.calcular({ diferenca: 5, n: 100 });
  perto(n100.p, 0.01842212545, 1e-6, 'p bilateral, n = 100');
  perto(n100.corte, 4.157711473, 1e-5, 'corte, n = 100');
  assert.equal(vp.formatarP(n100.p), '0,018');
  assert.ok(!n20.rejeita && n100.rejeita);
  const unilateral = vp.calcular({ diferenca: 5, n: 20, bilateral: false });
  perto(unilateral.p, 0.1459202726, 1e-6, 'p unilateral, n = 20');
  perto(unilateral.p, n20.p / 2, 1e-12, 'metade do bilateral');
  perto(vp.calcular({ diferenca: 0, n: 20 }).p, 1, 1e-12, 'p com diferença zero');
  perto(vp.calcular({ diferenca: 0, n: 20, bilateral: false }).p, 0.5, 1e-12, 'p unilateral com diferença zero');
  assert.equal(vp.formatarP(0.0004), '< 0,001');
});

/* ---------- Aula 8 ---------- */

verificar('aula 8: números do texto e dos exercícios', () => {
  const w = inf.testeTAmostras(CAMINHADA, USUAL);
  assert.equal(w.grupo1.media, 131);
  assert.equal(Math.round(w.grupo2.media * 10) / 10, 141.3);
  assert.deepEqual([w.dif, w.li, w.ls].map((v) => Math.round(v * 10) / 10), [-10.3, -15.5, -5.2]);
  assert.equal(Math.round(w.gl * 10) / 10, 21.5);
  assert.ok(w.p < 0.001);
  const r = inf.duasProporcoes({ x1: 66, n1: 120, x2: 47, n2: 118 });
  assert.deepEqual([r.p1, r.p2, r.dif, r.li, r.ls].map((v) => Math.round(v * 1000) / 10), [55.0, 39.8, 15.2, 2.6, 27.7]);
  assert.deepEqual([r.rr, r.rrLi, r.rrLs].map((v) => Math.round(v * 100) / 100), [1.38, 1.05, 1.82]);
  assert.equal(Math.round(r.qui2 * 100) / 100, 5.49);
  assert.equal(Math.round(r.qui2Yates * 100) / 100, 4.9);
  assert.equal(Math.round((1 / r.dif) * 10) / 10, 6.6);
  const pequeno = inf.duasProporcoes({ x1: 6, n1: 12, x2: 2, n2: 12 });
  assert.ok(pequeno.menorEsperado < 5, 'o exemplo pequeno precisa disparar o aviso de Fisher');
  perto(0.3 / 0.45, 0.6667, 1e-4, 'RR do quiz');
});

/* ---------- Aula 9 ---------- */

/* Dígito verificador de Verhoeff, usado pelos identificadores do SNOMED CT. */
const D = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 2, 3, 4, 0, 6, 7, 8, 9, 5], [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7], [4, 0, 1, 2, 3, 9, 5, 6, 7, 8], [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2], [7, 6, 5, 9, 8, 2, 1, 0, 4, 3], [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
];
const P = [
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 5, 7, 6, 2, 8, 3, 0, 9, 4], [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7], [9, 4, 5, 3, 1, 2, 6, 8, 7, 0], [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5], [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
];
const verhoeffValido = (numero) => [...numero].reverse().reduce((c, d, i) => D[c][P[i % 8][Number(d)]], 0) === 0;

verificar('aula 9: formato dos códigos e dígito verificador do SNOMED CT', () => {
  const formatos = { mesh: /^D\d{6}$/, cid10: /^[A-Z]\d{2}$/, cid11: /^[0-9A-Z]{4}$/, snomed: /^\d{6,18}$/, loinc: /^\d{1,7}-\d$/ };
  dados.CONCEITOS.forEach((conceito) => {
    Object.entries(conceito.codigos).forEach(([sistema, dado]) => {
      if (!dado.codigo) {
        assert.ok(dado.nota, `${conceito.id}/${sistema} sem código precisa de nota`);
        return;
      }
      assert.match(dado.codigo, formatos[sistema], `${conceito.id}/${sistema}`);
      if (sistema === 'snomed') assert.ok(verhoeffValido(dado.codigo), `Verhoeff ${dado.codigo}`);
    });
  });
  ['38341003', '49601007', '271649006'].forEach((c) => assert.ok(verhoeffValido(c), `Verhoeff ${c}`));
  const html = ler('mc2/aulas/aula-09.html');
  ['I10', 'BA00', '5A11', '38341003', '49601007', '271649006', '1558-6', '4548-4', '8480-6'].forEach((codigo) =>
    assert.ok(html.includes(codigo), `código ${codigo} citado na aula 9`));
  assert.ok(dados.SITUACOES_TERMINOLOGIA.every((s) => dados.OPCOES_TERMINOLOGIA.some((o) => o.valor === s.esperado)));
});

/* ---------- Estrutura ---------- */

verificar('figuras: gabaritos das listas usam opções existentes', () => {
  const valores = dados.RESUMO_CRITICO.opcoes.map((o) => o.valor);
  assert.ok(dados.RESUMO_CRITICO.itens.every((i) => valores.includes(i.esperado)));
  const criterios = dados.CRITERIOS_FINER.map((c) => c.valor);
  assert.ok(dados.PERGUNTAS_FINER.every((p) => criterios.includes(p.esperado)));
  dados.TABELA_UM.perguntas.forEach((p) => assert.equal(p.alternativas.filter((a) => a.correta).length, 1));
});

verificar('figuras novas no lugar e renumeradas (aulas 2 e 7)', () => {
  const ordem = (html) => [...html.matchAll(/<figure class="figura" id="fig-(\d+-\d+)">\s*<div data-widget="([a-z0-9-]+)"/g)].map((m) => `${m[1]}:${m[2]}`);
  const aula2 = ler('mc2/aulas/aula-02.html');
  assert.deepEqual(ordem(aula2), ['2-1:galeria-vieses', '2-2:risco-absoluto', '2-3:phacking', '2-4:leitura-critica']);
  assert.ok(aula2.includes('O resumo da figura 2.4'));
  const aula7 = ler('mc2/aulas/aula-07.html');
  assert.deepEqual(ordem(aula7), ['7-1:valor-p', '7-2:poder-estatistico', '7-3:cobertura-ic']);
  assert.ok(aula7.includes('A figura 7.2 mostra a distribuição'));
  [aula2, aula7].forEach((html) => {
    const etiquetas = [...html.matchAll(/<span class="fig-etiqueta">Figura (\d+)\.(\d+)<\/span>/g)].map((m) => Number(m[2]));
    assert.deepEqual(etiquetas, etiquetas.map((_, i) => i + 1), 'etiquetas em sequência');
  });
});

/* ---------- Lista de aulas, páginas, quizzes e livro ---------- */

const listaAulas = lerJson('data/mc2/aulas.json');
const aulasMc2 = listaAulas.aulas;
const livro = lerJson('data/livro.json');

verificar('lista de aulas, páginas, quizzes e remissões ao livro', () => {
  assert.equal(aulasMc2.length, 10);
  const bibIds = new Set(listaAulas.bibliografia.map((b) => b.id));
  aulasMc2.forEach((aula, i) => {
    const n = String(i + 1).padStart(2, '0');
    assert.equal(aula.numero, i + 1);
    assert.equal(aula.id, `mc2-aula-${n}`);
    assert.equal(aula.pagina, `mc2/aulas/aula-${n}.html`);
    assert.ok(existsSync(join(RAIZ, aula.pagina)), aula.pagina);
    aula.bibliografia.forEach((id) => assert.ok(bibIds.has(id), `${aula.id}: bibliografia ${id}`));
    const html = ler(aula.pagina);
    assert.ok(html.includes(`data-aula="${aula.id}"`) && html.includes('data-disciplina="mc2"'), `${aula.id}: atributos do body`);
    assert.ok(html.includes(`data-livro="${aula.id}"`), `${aula.id}: livro`);
    assert.ok(!html.includes('data-data-aula'), `${aula.id}: a página não mostra data de aula`);
    [...html.matchAll(/data-widget="([a-z0-9-]+)"/g)].forEach(([, nome]) =>
      assert.ok(existsSync(join(RAIZ, 'assets/js/widgets', `${nome}.js`)), `${aula.id}: widget ${nome}`));
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, `${aula.id}: ids repetidos`);
    assert.ok(Array.isArray(livro[aula.id]) && livro[aula.id].length >= 1, `${aula.id}: remissões ao livro`);
    if (aula.numero === 10) return; /* a revisão não tem quiz próprio */
    assert.ok(livro[aula.id].length >= 3, `${aula.id}: três remissões ao livro`);
    assert.ok(html.includes(`data-quiz="${aula.id}"`), `${aula.id}: quiz`);
    const quiz = lerJson(`data/quizzes/${aula.id}.json`);
    assert.ok(quiz.questoes.length >= 6, `${aula.id}: seis questões`);
    quiz.questoes.forEach((q, k) => {
      assert.equal(q.alternativas.filter((a) => a.correta).length, 1, `${aula.id} questão ${k + 1}`);
      assert.ok(q.alternativas.every((a) => a.explicacao && a.explicacao.length > 20), `${aula.id} questão ${k + 1}: explicações`);
    });
  });
});

/* ---------- Aula 10: revisão ---------- */

const { REVISOES } = await import('../assets/js/core/revisao.js');
const { idQuestao } = await import('../assets/js/core/banco.js');
const revisao = REVISOES.mc2;
const regulares = aulasMc2.filter((a) => a.numero <= 9);
const aulaDoLink = (href) => Number(String(href).match(/^aula-(\d{2})\.html#sec-/)?.[1]);
const ancoraExiste = (href) => {
  const [arquivo, ancora] = String(href).split('#');
  const caminho = join(RAIZ, 'mc2/aulas', arquivo);
  return existsSync(caminho) && (!ancora || readFileSync(caminho, 'utf8').includes(`id="${ancora}"`));
};

verificar('aula 10: página da revisão com os quatro widgets e sem quiz próprio', () => {
  const html = ler('mc2/aulas/aula-10.html');
  ['mapa-conceitual', 'banco-questoes', 'glossario', 'treino-dissertativo'].forEach((nome, i) => {
    assert.ok(html.includes(`<figure class="figura" id="fig-10-${i + 1}">\n        <div data-widget="${nome}"`), `figura 10.${i + 1}: ${nome}`);
    assert.ok(html.includes(`id="sec-10-${i + 1}"`), `seção 10.${i + 1}`);
  });
  assert.ok(!html.includes('data-quiz='), 'a revisão não tem quiz próprio');
  assert.ok(html.includes('O treino abaixo tem 22 questões'), 'contagem do treino no texto');
});

verificar('aula 10: configuração da revisão de MC II', () => {
  assert.deepEqual(revisao.quizzes, regulares.map((a) => a.id));
  regulares.forEach((a) => assert.equal(revisao.nomes[a.numero], a.titulo_curto, `nome da aula ${a.numero} no banco`));
  [revisao.glossario, revisao.dissertativas].forEach((rel) => assert.ok(existsSync(join(RAIZ, rel)), rel));
  assert.notEqual(revisao.chaveBanco, REVISOES.mc1.chaveBanco, 'histórico do banco separado do de MC I');
  assert.notEqual(revisao.chaveDissertativas, REVISOES.mc1.chaveDissertativas, 'rascunhos separados dos de MC I');
});

verificar('aula 10: o banco reúne 54 questões com identificadores únicos', () => {
  const ids = revisao.quizzes.flatMap((id) => {
    const quiz = lerJson(`data/quizzes/${id}.json`);
    return quiz.questoes.map((q) => idQuestao(quiz.aula, q.enunciado));
  });
  assert.equal(ids.length, 54);
  assert.equal(new Set(ids).size, 54);
});

verificar('aula 10: mapa com 7 ramos e 45 ligações para seções reais das nove aulas', () => {
  assert.equal(revisao.mapa.length, 7);
  const links = revisao.mapa.flatMap((ramo) => ramo.links);
  assert.equal(links.length, 45);
  assert.equal(new Set(links.map((l) => l.href)).size, 45, 'ligações repetidas');
  links.forEach((l) => {
    assert.ok(ancoraExiste(l.href), `link quebrado no mapa: ${l.href}`);
    assert.equal(l.aula, `Aula ${aulaDoLink(l.href)}`, `rótulo de aula: ${l.href}`);
  });
  for (let n = 1; n <= 9; n += 1) assert.ok(links.some((l) => aulaDoLink(l.href) === n), `Aula ${n} fora do mapa`);
});

verificar('aula 10: glossário com 90 termos únicos e links para seções reais', () => {
  const glossario = lerJson(revisao.glossario);
  assert.equal(glossario.termos.length, 90);
  const vistos = new Set();
  glossario.termos.forEach((t) => {
    assert.ok(t.termo?.trim() && t.definicao?.trim(), `termo incompleto: ${t.termo}`);
    const chave = t.termo.toLowerCase();
    assert.ok(!vistos.has(chave), `termo duplicado: ${t.termo}`);
    vistos.add(chave);
    assert.ok(ancoraExiste(t.href), `${t.termo}: link quebrado ${t.href}`);
    assert.equal(t.aula, `Aula ${aulaDoLink(t.href)}`, `${t.termo}: aula divergente`);
  });
  assert.ok(glossario.fonte?.url?.startsWith('https://drhrf.github.io/MCBS/'), 'link para o glossário do livro');
});

const dissertativas = lerJson(revisao.dissertativas).questoes;
const porId = Object.fromEntries(dissertativas.map((q) => [q.id, q]));
function citado(id, ...trechos) {
  const q = porId[id];
  assert.ok(q, `questão ausente: ${id}`);
  const texto = [q.enunciado, q.modelo, ...q.pontos].join(' ');
  trechos.forEach((trecho) => assert.ok(texto.includes(trecho), `${id}: não cita "${trecho}"`));
}

verificar('aula 10: treino dissertativo com 22 questões, estrutura e seções', () => {
  assert.equal(dissertativas.length, 22);
  assert.equal(dissertativas.filter((q) => q.aulas.length > 1).length, 4);
  for (let aula = 1; aula <= 9; aula += 1) {
    const proprias = dissertativas.filter((q) => q.aulas.length === 1 && q.aulas[0] === aula);
    assert.equal(proprias.length, 2, `Aula ${aula}: ${proprias.length} questões próprias`);
  }
  const ids = new Set();
  dissertativas.forEach((q) => {
    assert.match(q.id, /^[a-z0-9-]+$/, `id inválido: ${q.id}`);
    assert.ok(!ids.has(q.id), `id repetido: ${q.id}`);
    ids.add(q.id);
    assert.ok(q.tema?.trim() && q.enunciado?.trim(), `${q.id}: tema ou enunciado vazio`);
    assert.ok(q.pontos.length >= 3 && q.pontos.length <= 5, `${q.id}: ${q.pontos.length} pontos`);
    const palavras = q.modelo.trim().split(/\s+/).length;
    assert.ok(palavras >= 80 && palavras <= 200, `${q.id}: resposta-modelo com ${palavras} palavras`);
    q.aulas.forEach((a) => assert.ok(Number.isInteger(a) && a >= 1 && a <= 9, `${q.id}: aula ${a}`));
    [q.enunciado, q.modelo, ...q.pontos].forEach((texto) =>
      assert.equal((texto.match(/`/g) || []).length % 2, 0, `${q.id}: crase sem par`));
    assert.ok(Array.isArray(q.secoes) && q.secoes.length > 0, `${q.id}: sem seções`);
    q.secoes.forEach((href) => {
      assert.ok(ancoraExiste(href), `${q.id}: link quebrado ${href}`);
      assert.ok(q.aulas.includes(aulaDoLink(href)), `${q.id}: ${href} fora das aulas da questão`);
    });
    q.aulas.forEach((aula) =>
      assert.ok(q.secoes.some((href) => aulaDoLink(href) === aula), `${q.id}: nenhuma seção da Aula ${aula}`));
  });
});

verificar('aula 10: números das respostas-modelo conferem com os módulos do site', () => {
  const um = (v) => (Math.round(v * 10) / 10).toFixed(1).replace('.', ',').replace('-', '−');
  const dois = (v) => (Math.round(v * 100) / 100).toFixed(2).replace('.', ',').replace('-', '−');

  const ic = inf.icMedia({ media: 148.2, dp: 12.5, n: 120 });
  citado('m01-dp-ep', `${um(ic.ep)} mmHg`, `${um(ic.li)} a ${um(ic.ls)} mmHg`,
    `${Math.round(148.2 - 2 * 12.5)} a ${Math.round(148.2 + 2 * 12.5)} mmHg`);
  citado('m01-tabela1', `${um(4.2 - 2 * 5.1).replace(',0', '')} dias`);

  perto(1 / (0.1 - 0.06), 25, 1e-9, 'NNT com risco de 10%');
  perto(1 / (0.005 - 0.003), 500, 1e-6, 'NNT com risco de 0,5%');
  citado('m02-nnt', '1/0,04, é 25', 'sobe para 500', 'vale 0,6');

  assert.equal(Math.round(120 / (1 - 0.2)), 150);
  citado('m04-recrutamento', '120/(1 − 0,20) = 150');

  const k50 = inf.kappa(montarTabela(50, 90));
  const k10 = inf.kappa(montarTabela(10, 90));
  perto(0.1 * 0.1 + 0.9 * 0.9, 0.82, 1e-12, 'concordância esperada com 10% de positivos');
  citado('m05-kappa', `= ${dois(k50.kappa)}`, `≈ ${dois(k10.kappa)}`, 'em 82% dos exames');

  const ligado = dados.modeloAdesao({ naoAdesao: 0.3, ligadoAoPrognostico: true });
  citado('m06-itt', `de ${dois(ligado.rrItt)}`, `${dois(ligado.rrProtocolo)}.`, 'verdadeiro é 0,60');

  const poder20 = inf.poderDuasMedias({ delta: 5, sigma: 15, n: 20 });
  assert.equal(Math.round(poder20 * 100), 18);
  citado('m07-valor-p', `cerca de ${Math.round(poder20 * 100)}%`,
    `p = ${vp.formatarP(vp.calcular({ diferenca: 5, n: 20 }).p)}`,
    `p ≈ ${vp.formatarP(vp.calcular({ diferenca: 5, n: 100 }).p)}`);

  const w = inf.testeTAmostras(CAMINHADA, USUAL);
  citado('m08-teste-t', `${um(w.grupo1.media)} mmHg`, `${um(w.grupo2.media)} mmHg`, `${um(w.dif)} mmHg`,
    `de ${um(w.li)} a ${um(w.ls)} mmHg`, `t = ${dois(w.t)} com ${um(w.gl)} graus`);

  const r = inf.duasProporcoes({ x1: 66, n1: 120, x2: 47, n2: 118 });
  citado('m08-proporcoes', `${um(100 * r.p1)}%`, `${um(100 * r.p2)}%`, `${um(100 * r.dif)} pontos percentuais`,
    `${um(100 * r.li)} a ${um(100 * r.ls)} pontos`, `${dois(r.rr)} (${dois(r.rrLi)} a ${dois(r.rrLs)})`,
    `vale ${dois(r.qui2)}, com p = ${vp.formatarP(r.p)}`, `${dois(r.qui2Yates)} e p = ${vp.formatarP(r.pYates)}`,
    `≈ ${um(1 / r.dif)}`);

  const n = inf.nPorGrupo({ delta: 5, sigma: 15 });
  citado('int-projeto', `são ${n} participantes por grupo`, `cerca de ${Math.ceil(n / (1 - 0.2))}`);

  assert.ok(verhoeffValido('38341003'), 'Verhoeff 38341003');
  citado('m09-sistemas', 'I10', '38341003', '8480-6');
  citado('int-dados-secundarios', '1558-6');
});

console.log(`\n${passos} verificações concluídas.`);
console.log('Todos os valores de Metodologia Científica II conferem.');
