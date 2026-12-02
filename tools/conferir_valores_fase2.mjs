#!/usr/bin/env node
/* conferir_valores_fase2.mjs — confere os números das Aulas 6 a 10.
 *
 * Uso: node tools/conferir_valores_fase2.mjs
 * Sai com código 1 se algum valor esperado mudar. Os valores de referência
 * estão documentados em tests/valores_esperados.md.
 */

import assert from 'node:assert/strict';
import {
  mediana,
  moda,
  quartis,
  intervaloInterquartil,
  varianciaPopulacional,
  desvioPadraoPopulacional,
  varianciaAmostral,
  desvioPadraoAmostral,
  coeficienteVariacao,
  medidas2x2,
  correlacaoPearson,
  regressaoLinear,
  densidadeKDE,
  media,
} from '../assets/js/core/estatistica.js';
import {
  DADOS_RETA,
  DADOS_QUADRADOS,
  DADOS_BOXPLOT,
  EXEMPLO_CV,
  ANSCOMBE,
  contagensSimpson,
  TABELA_2X2_PADRAO,
  gerarDadosBimodais,
  gerarValoresAssimetricos,
} from '../assets/js/widgets/_dados-fase2.js';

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

console.log('Conferência de valores — Aulas 6 a 10\n');

/* ---------- Tendência central (Aula 7) ---------- */

teste('reta: média 6,6 · mediana 5 · moda 5', () => {
  perto(media(DADOS_RETA), 6.6, TOL, 'média');
  perto(mediana(DADOS_RETA), 5, TOL, 'mediana');
  assert.deepEqual(moda(DADOS_RETA), [5]);
});

teste('reta com paciente de 120 dias: média 25,5 · mediana 6,5 · moda 5', () => {
  const comOutlier = [...DADOS_RETA, 120];
  perto(media(comOutlier), 25.5, TOL, 'média');
  perto(mediana(comOutlier), 6.5, TOL, 'mediana');
  assert.deepEqual(moda(comOutlier), [5]);
});

teste('moda: sem repetição devolve lista vazia; empate devolve todas', () => {
  assert.deepEqual(moda([1, 2, 3, 4]), []);
  assert.deepEqual(moda([1, 1, 2, 2, 3]), [1, 2]);
});

/* ---------- Dispersão (Aula 8) ---------- */

teste('quartis tipo 7 do boxplot: Q1 4,75 · mediana 6,5 · Q3 9,25 · IQR 4,5', () => {
  const { q1, q2, q3 } = quartis(DADOS_BOXPLOT);
  perto(q1, 4.75, TOL, 'Q1');
  perto(q2, 6.5, TOL, 'mediana');
  perto(q3, 9.25, TOL, 'Q3');
  perto(intervaloInterquartil(DADOS_BOXPLOT), 4.5, TOL, 'IQR');
});

teste('cerca superior do boxplot: 16,0; o 30 é outlier', () => {
  const { q1, q3 } = quartis(DADOS_BOXPLOT);
  const cerca = q3 + 1.5 * (q3 - q1);
  perto(cerca, 16, TOL, 'cerca');
  assert.ok(30 > cerca);
});

teste('quadrados dos desvios: média 5 · variância com divisor n 5,6', () => {
  perto(media(DADOS_QUADRADOS), 5, TOL, 'média');
  perto(varianciaPopulacional(DADOS_QUADRADOS), 5.6, TOL, 'variância n');
  perto(desvioPadraoPopulacional(DADOS_QUADRADOS), 2.3664319132398464, 1e-12, 'DP n');
});

teste('quadrados dos desvios: variância com divisor n−1 7,0', () => {
  perto(varianciaAmostral(DADOS_QUADRADOS), 7, TOL, 'variância n−1');
  perto(desvioPadraoAmostral(DADOS_QUADRADOS), 2.6457513110645907, 1e-12, 'DP n−1');
});

teste('coeficiente de variação: recém-nascidos 15,625% · adultos 14,286%', () => {
  perto(coeficienteVariacao([2, 2, 2]), 0, TOL, 'sem variação');
  perto(coeficienteVariacao(DADOS_QUADRADOS), 2.6457513110645907 / 5, 1e-15, 'quadrados');
  perto(EXEMPLO_CV.recemNascido.dp / EXEMPLO_CV.recemNascido.media, 0.15625, TOL, 'CV RN');
  perto(EXEMPLO_CV.adulto.dp / EXEMPLO_CV.adulto.media, 0.14285714285714285, 1e-15, 'CV adulto');
});

teste('quase n: DP dos indivíduos fixo em 15; EP cai com √n', () => {
  perto(15 / Math.sqrt(9), 5, TOL, 'EP n=9');
  perto(15 / Math.sqrt(36), 2.5, TOL, 'EP n=36');
  perto(15 / Math.sqrt(100), 1.5, TOL, 'EP n=100');
});

/* ---------- Confusão de Simpson (Aula 6) ---------- */

teste('Simpson com 80% de fumantes entre os que tomam café: contagens exatas', () => {
  const c = contagensSimpson(0.8);
  assert.deepEqual(
    {
      naoFumantesCafe: c.naoFumantes.cafe,
      naoFumantesSemCafe: c.naoFumantes.semCafe,
      fumantesCafe: c.fumantes.cafe,
      fumantesSemCafe: c.fumantes.semCafe,
    },
    {
      naoFumantesCafe: { total: 80, casos: 4 },
      naoFumantesSemCafe: { total: 920, casos: 46 },
      fumantesCafe: { total: 320, casos: 96 },
      fumantesSemCafe: { total: 180, casos: 54 },
    },
  );
});

teste('Simpson: bruto RR 2,75; dentro de cada estrato RR 1,00', () => {
  const c = contagensSimpson(0.8);
  const brutoCafe = (c.naoFumantes.cafe.casos + c.fumantes.cafe.casos) /
    (c.naoFumantes.cafe.total + c.fumantes.cafe.total);
  const brutoSem = (c.naoFumantes.semCafe.casos + c.fumantes.semCafe.casos) /
    (c.naoFumantes.semCafe.total + c.fumantes.semCafe.total);
  perto(brutoCafe, 0.25, TOL, 'risco café');
  perto(brutoSem, 100 / 1100, TOL, 'risco sem café');
  perto(brutoCafe / brutoSem, 2.75, TOL, 'RR bruto');
  perto(
    (c.naoFumantes.cafe.casos / c.naoFumantes.cafe.total) /
      (c.naoFumantes.semCafe.casos / c.naoFumantes.semCafe.total),
    1,
    TOL,
    'RR não fumantes',
  );
  perto(
    (c.fumantes.cafe.casos / c.fumantes.cafe.total) /
      (c.fumantes.semCafe.casos / c.fumantes.semCafe.total),
    1,
    TOL,
    'RR fumantes',
  );
});

teste('Simpson com 50% de fumantes entre os que tomam café: bruto RR ≈ 1,48', () => {
  const c = contagensSimpson(0.5);
  assert.deepEqual(
    {
      naoFumantesCafe: c.naoFumantes.cafe,
      fumantesCafe: c.fumantes.cafe,
    },
    {
      naoFumantesCafe: { total: 200, casos: 10 },
      fumantesCafe: { total: 200, casos: 60 },
    },
  );
  const brutoCafe = 70 / 400;
  const brutoSem = 130 / 1100;
  perto(brutoCafe / brutoSem, 1.4807692307692308, 1e-12, 'RR bruto');
});

/* ---------- Tabela 2×2 e medidas de associação (Aula 9) ---------- */

teste('tabela 2×2 padrão: riscos 20% e 10% · RR 2,00 · OR 2,25', () => {
  const m = medidas2x2(TABELA_2X2_PADRAO);
  perto(m.riscoExp, 0.2, TOL, 'risco expostos');
  perto(m.riscoNaoExp, 0.1, TOL, 'risco não expostos');
  perto(m.rr, 2, TOL, 'RR');
  perto(m.or, 2.25, TOL, 'OR');
});

teste('tabela 2×2: com c = 0, RR é infinito e OR não é definida', () => {
  const m = medidas2x2({ a: 5, b: 95, c: 0, d: 100 });
  assert.equal(m.rr, Infinity);
  assert.equal(m.or, null);
});

teste('OR × RR: com RR = 2, OR = 2,25 no risco basal de 10%', () => {
  const p0 = 0.1;
  const p1 = 0.2;
  perto((p1 / (1 - p1)) / (p0 / (1 - p0)), 2.25, 1e-12, 'OR');
});

teste('OR × RR: com risco basal de 40%, OR = 6,00', () => {
  const p0 = 0.4;
  const p1 = 0.8;
  perto((p1 / (1 - p1)) / (p0 / (1 - p0)), 6, 1e-12, 'OR');
});

teste('OR × RR: desfecho raro (1%) deixa OR ≈ RR (2,02)', () => {
  const p0 = 0.01;
  const p1 = 0.02;
  perto((p1 / (1 - p1)) / (p0 / (1 - p0)), 2.020408163265306, 1e-12, 'OR');
});

/* ---------- Quarteto de Anscombe (Aula 10) ---------- */

const ANSCOMBE_ESPERADO = {
  I: { mediaY: 7.500909090909093, r: 0.81642051634484 },
  II: { mediaY: 7.500909090909091, r: 0.8162365060002428 },
  III: { mediaY: 7.5, r: 0.8162867394895981 },
  IV: { mediaY: 7.50090909090909, r: 0.8165214368885028 },
};

for (const dados of ANSCOMBE) {
  const esperado = ANSCOMBE_ESPERADO[dados.id];
  teste(`Anscombe ${dados.id}: média x 9 · média y ≈ 7,5 · r ≈ 0,816`, () => {
    perto(media(dados.x), 9, TOL, 'média x');
    perto(media(dados.y), esperado.mediaY, 1e-9, 'média y');
    perto(correlacaoPearson(dados.x, dados.y), esperado.r, 1e-12, 'r');
    const reg = regressaoLinear(dados.x, dados.y);
    perto(reg.inclinacao, 0.5, 1e-3, 'inclinação');
  });
}

teste('Anscombe: as quatro retas têm intercepto ≈ 3', () => {
  for (const dados of ANSCOMBE) {
    const reg = regressaoLinear(dados.x, dados.y);
    perto(reg.intercepto, 3, 5e-3, `intercepto ${dados.id}`);
  }
});

/* ---------- Mesmos dados, gráficos diferentes (Aula 10) ---------- */

teste('unidades A e B têm 32 pacientes e média 135 mmHg', () => {
  const { grupoA, grupoB } = gerarDadosBimodais();
  assert.equal(grupoA.length, 32);
  assert.equal(grupoB.length, 32);
  perto(media(grupoA), 135, 1e-9, 'média A');
  perto(media(grupoB), 135, 1e-9, 'média B');
});

teste('unidade A é mais dispersa que B: DP 17,9 contra 5,4', () => {
  const { grupoA, grupoB } = gerarDadosBimodais();
  perto(desvioPadraoAmostral(grupoA), 17.92444785112257, 1e-9, 'DP A');
  perto(desvioPadraoAmostral(grupoB), 5.416374367351197, 1e-9, 'DP B');
});

teste('dados bimodais são determinísticos para a mesma semente', () => {
  const a = gerarDadosBimodais();
  const b = gerarDadosBimodais();
  assert.deepEqual(a.grupoA, b.grupoA);
  assert.deepEqual(a.grupoB, b.grupoB);
});

/* ---------- Assimetria com semente ---------- */

teste('assimetria: 240 valores reprodutíveis, média 11,76 e mediana 10,14', () => {
  const valores = gerarValoresAssimetricos();
  const outros = gerarValoresAssimetricos();
  assert.equal(valores.length, 240);
  assert.equal(valores[0], outros[0]);
  assert.equal(valores[239], outros[239]);
  perto(media(valores), 11.759151032605185, 1e-9, 'média');
  perto(mediana(valores), 10.14140497106929, 1e-9, 'mediana');
  assert.ok(media(valores) > mediana(valores), 'cauda à direita deve puxar a média');
});

teste('mais assimetria alonga a cauda: sigma 1,2 leva a média de 11,8 para 19,5', () => {
  const normal = gerarValoresAssimetricos();
  const alongada = gerarValoresAssimetricos({ sigma: 1.2 });
  perto(media(alongada), 19.532858247013007, 1e-9, 'média com sigma 1,2');
  assert.ok(media(alongada) > media(normal));
  perto(mediana(alongada), 10.284869222309165, 1e-9, 'mediana com sigma 1,2');
});

/* ---------- Densidade estimada ---------- */

teste('KDE da amostra assimétrica integra ≈ 1 e não é negativa', () => {
  const valores = gerarValoresAssimetricos();
  const passo = 0.05;
  const pontos = [];
  for (let x = 0.01; x <= 300; x += passo) pontos.push(x);
  const densidade = densidadeKDE(valores, pontos);
  assert.ok(densidade.every((d) => d >= 0));
  let area = 0;
  for (let i = 1; i < pontos.length; i++) {
    area += ((densidade[i] + densidade[i - 1]) / 2) * passo;
  }
  perto(area, 1, 0.02, 'área');
});

teste('KDE de valores constantes devolve zero', () => {
  const densidade = densidadeKDE([4, 4, 4], [0, 4, 8]);
  assert.deepEqual(densidade, [0, 0, 0]);
});

/* ---------- Construtor de gráfico (Aula 10, figura 10.6) ---------- */

/* O módulo da figura importa a11y.js, que consulta window ao carregar. */
globalThis.window ??= { matchMedia: () => ({ matches: false, addEventListener() {} }) };
const cg = await import('../assets/js/widgets/construtor-grafico.js');
const conjunto = (id) => cg.CONJUNTOS.find((c) => c.id === id);

teste('construtor: dengue sobe de fevereiro a abril e cai de maio a setembro', () => {
  const v = conjunto('dengue').itens.map((i) => i.valor);
  for (let i = 1; i <= 3; i++) assert.ok(v[i] > v[i - 1], `mês ${i + 1}`);
  for (let i = 4; i <= 8; i++) assert.ok(v[i] < v[i - 1], `mês ${i + 1}`);
  assert.equal(v.indexOf(Math.max(...v)), 3);
});

teste('construtor: três bairros abaixo da meta de 95%; com base 70%, Sítio Novo parece um décimo de Vila Nova', () => {
  const c = conjunto('vacinacao');
  assert.equal(c.itens.filter((i) => i.valor < cg.META_COBERTURA).length, 3);
  const valor = (nome) => c.itens.find((i) => i.rotulo === nome).valor;
  assert.equal(c.baseTruncada('barras'), 70);
  perto((valor('Sítio Novo') - 70) / (valor('Vila Nova') - 70), 0.1, 0.01, 'razão aparente');
});

teste('construtor: internações somam 100%, as duas maiores 48% e “Outras” fica no fim', () => {
  const c = conjunto('internacoes');
  assert.equal(c.itens.reduce((soma, i) => soma + i.valor, 0), 100);
  const ordem = cg.itensOrdenados(c, true);
  assert.equal(ordem[ordem.length - 1].rotulo, 'Outras');
  assert.equal(ordem[0].valor + ordem[1].valor, 48);
  perto((8 - 5) / (27 - 5), 1 / 7, 0.01, 'um sétimo com base 5%');
  perto(8 / 27, 0.3, 0.01, 'quase um terço');
});

teste('construtor: a unidade C tem a maior média e as três unidades se sobrepõem', () => {
  const [a, b, c] = conjunto('unidades').itens;
  assert.ok([a, b, c].every((g) => g.valores.length === 20));
  assert.ok(c.valor > a.valor && c.valor > b.valor);
  assert.ok(Math.min(...c.valores) < Math.max(...a.valores) && Math.min(...c.valores) < Math.max(...b.valores));
});

teste('construtor: +5 mmHg a cada 10 anos; com base 100, a barra dos mais velhos parece quase o triplo', () => {
  const reta = cg.tendenciaIdade();
  assert.equal(Math.round(reta.inclinacao * 10), 5);
  const c = conjunto('idade');
  assert.equal(c.baseTruncada('barras'), 100);
  const v = c.itens.map((i) => i.valor);
  const aparente = (v[2] - 100) / (v[0] - 100);
  assert.ok(aparente > 2.6 && aparente < 3, `aparente ${aparente}`);
  perto(v[2] / v[0], 1.2, 0.03, 'cerca de 20% maior');
});

teste('construtor: 640 combinações avaliadas; cada conjunto tem uma configuração toda adequada', () => {
  for (const c of cg.CONJUNTOS) {
    let adequada = false;
    for (const tipo of cg.TIPOS) {
      for (let k = 0; k < 32; k++) {
        const ajustes = Object.fromEntries(cg.AJUSTES.map((a, i) => [a.id, Boolean(k & (1 << i))]));
        const itens = cg.avaliar(c, tipo.id, ajustes);
        assert.equal(itens.length, 6);
        assert.ok(itens.every((i) => i.texto && i.estado in cg.ESTADOS));
        if (cg.resumir(itens).startsWith('Tudo')) adequada = true;
      }
    }
    assert.ok(adequada, c.id);
  }
});

/* ---------- Resumo ---------- */

console.log(`\n${passos} verificações passaram.`);
if (falhas.length > 0) {
  console.error(`${falhas.length} falha(s):`);
  falhas.forEach((f) => console.error(` - ${f}`));
  process.exit(1);
}
console.log('Todos os valores documentados estão corretos.');
