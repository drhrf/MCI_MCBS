/* phacking.js — dados e cálculos do simulador de p-hacking (Aula 2).
 *
 * Gera 80 pacientes fictícios, 40 em cada grupo, sem diferença verdadeira
 * entre os grupos. O simulador permite variar o desfecho, o subgrupo e a regra
 * de exclusão de extremos; como há muitas análises possíveis, alguma pode
 * alcançar p < 0,05 por variação aleatória. As contas usam o teste t de Welch.
 *
 * O módulo é puro (sem DOM) para poder ser conferido pelo Node nos testes.
 */

import { novoGerador, normalAcumulada } from './rng.js';
import { media, desvioPadraoAmostral, quartis } from './estatistica.js';

export const DESFECHOS = [
  { id: 'dor', nome: 'Dor (0–10)', casas: 1 },
  { id: 'glicemia', nome: 'Glicemia (mg/dL)', casas: 0 },
  { id: 'pas', nome: 'Pressão sistólica (mmHg)', casas: 0 },
  { id: 'internacao', nome: 'Internação (dias)', casas: 1 },
  { id: 'adesao', nome: 'Adesão ao tratamento (%)', casas: 1 },
  { id: 'qualidade', nome: 'Qualidade de vida (0–100)', casas: 1 },
];

export const SUBGRUPOS = [
  { id: 'todos', nome: 'Todos os participantes' },
  { id: 'mulheres', nome: 'Mulheres' },
  { id: 'homens', nome: 'Homens' },
  { id: 'abaixo60', nome: 'Menos de 60 anos' },
  { id: 'acima60', nome: '60 anos ou mais' },
];

export const TOTAL_ANALISES = DESFECHOS.length * SUBGRUPOS.length * 2;

function limitar(valor, minimo, maximo) {
  return Math.min(maximo, Math.max(minimo, valor));
}

/**
 * Gera a amostra fictícia. A semente fixa reproduz o mesmo conjunto.
 * Os grupos tratamento e controle são sorteados sem qualquer efeito médio
 * diferencial; idade e sexo influenciam os desfechos, mas estão distribuídos
 * de forma independente entre os grupos.
 */
export function gerarPacientes(semente = 2026) {
  const g = novoGerador(`phacking|${semente}`);
  const pacientes = [];

  for (let i = 0; i < 80; i++) {
    const grupo = i < 40 ? 'tratamento' : 'controle';
    const sexo = g.aleatorio() < 0.5 ? 'F' : 'M';
    const idade = Math.round(g.uniforme(30, 80));
    const efeitoIdade = idade - 55;
    const efeitoSexo = sexo === 'M' ? 5 : 0;

    pacientes.push({
      id: i + 1,
      grupo,
      sexo,
      idade,
      dor: limitar(g.normal(4.8 + 0.02 * efeitoIdade + (sexo === 'F' ? 0.4 : 0), 1.5), 0, 10),
      glicemia: limitar(g.normal(100 + 0.45 * efeitoIdade + efeitoSexo, 15), 55, 230),
      pas: limitar(g.normal(115 + 0.45 * efeitoIdade + efeitoSexo, 15), 80, 210),
      internacao: limitar(g.normal(5.5 + 0.03 * efeitoIdade, 2), 1, 22),
      adesao: limitar(g.normal(76 - 0.18 * efeitoIdade, 12), 10, 100),
      qualidade: limitar(g.normal(62 - 0.12 * efeitoIdade, 12), 0, 100),
    });
  }

  return pacientes;
}

/** Filtra pelo subgrupo escolhido. */
export function filtrarSubgrupo(pacientes, subgrupo) {
  if (subgrupo === 'mulheres') return pacientes.filter((p) => p.sexo === 'F');
  if (subgrupo === 'homens') return pacientes.filter((p) => p.sexo === 'M');
  if (subgrupo === 'abaixo60') return pacientes.filter((p) => p.idade < 60);
  if (subgrupo === 'acima60') return pacientes.filter((p) => p.idade >= 60);
  return pacientes.slice();
}

function semExtremos(valores) {
  const { q1, q3 } = quartis(valores);
  const amplitude = q3 - q1;
  const limiteInferior = q1 - 1.5 * amplitude;
  const limiteSuperior = q3 + 1.5 * amplitude;
  return valores.filter((v) => v >= limiteInferior && v <= limiteSuperior);
}

/* ---------- Distribuição t de Student ---------- */

function logGamma(x) {
  const cof = [
    76.18009172947146, -86.50532032941677, 24.01409824083091,
    -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5,
  ];
  let y = x;
  const tmp = x + 5.5 - (x + 0.5) * Math.log(x + 5.5);
  let ser = 1.000000000190015;
  for (let j = 0; j < 6; j++) {
    y += 1;
    ser += cof[j] / y;
  }
  return -tmp + Math.log((2.5066282746310005 * ser) / x);
}

function betaContinuada(a, b, x) {
  const maxIteracoes = 200;
  const epsilon = 3e-12;
  const fpmin = 1e-30;
  let qab = a + b;
  let qap = a + 1;
  let qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < fpmin) d = fpmin;
  d = 1 / d;
  let h = d;

  for (let m = 1; m <= maxIteracoes; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    h *= d * c;

    aa = -((a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < fpmin) d = fpmin;
    c = 1 + aa / c;
    if (Math.abs(c) < fpmin) c = fpmin;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < epsilon) break;
  }

  return h;
}

/** Função beta incompleta regularizada I_x(a, b). */
export function betaIncompleta(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    logGamma(a + b) - logGamma(a) - logGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  if (x < (a + 1) / (a + b + 2)) {
    return (bt * betaContinuada(a, b, x)) / a;
  }
  return 1 - (bt * betaContinuada(b, a, 1 - x)) / b;
}

/** P(T ≤ t) para uma t de Student com df graus de liberdade. */
export function tAcumulada(t, df) {
  if (!(df > 0) || !Number.isFinite(t)) return null;
  if (t === 0) return 0.5;
  const cauda = 0.5 * betaIncompleta(df / 2, 0.5, df / (df + t * t));
  return t > 0 ? 1 - cauda : cauda;
}

/**
 * Teste t de Welch para dois grupos independentes.
 * Devolve n, médias, diferança, t, df e p bilateral.
 */
export function testeWelch(valoresA, valoresB) {
  const nA = valoresA.length;
  const nB = valoresB.length;
  if (nA < 2 || nB < 2) return null;

  const mediaA = media(valoresA);
  const mediaB = media(valoresB);
  const desvioA = desvioPadraoAmostral(valoresA);
  const desvioB = desvioPadraoAmostral(valoresB);
  const varA = desvioA ** 2;
  const varB = desvioB ** 2;
  const erroA = varA / nA;
  const erroB = varB / nB;
  const erroPadrao = Math.sqrt(erroA + erroB);
  if (!(erroPadrao > 0)) return null;

  const diferenca = mediaA - mediaB;
  const t = diferenca / erroPadrao;
  const df =
    (erroA + erroB) ** 2 /
    ((erroA ** 2) / (nA - 1) + (erroB ** 2) / (nB - 1));
  if (!(df > 0)) return null;

  const p = 2 * (1 - tAcumulada(Math.abs(t), df));
  return { nA, nB, mediaA, mediaB, desvioA, desvioB, diferenca, t, df, p };
}

/**
 * Analisa uma combinação de desfecho, subgrupo e exclusão de extremos.
 * `excluirExtremos` remove valores fora de 1,5 × IQR em cada grupo.
 */
export function analisar(pacientes, { desfecho, subgrupo, excluirExtremos }) {
  const grupo = filtrarSubgrupo(pacientes, subgrupo);
  let tratamento = grupo.filter((p) => p.grupo === 'tratamento').map((p) => p[desfecho]);
  let controle = grupo.filter((p) => p.grupo === 'controle').map((p) => p[desfecho]);

  if (excluirExtremos) {
    tratamento = semExtremos(tratamento);
    controle = semExtremos(controle);
  }

  const resultado = testeWelch(tratamento, controle);
  if (!resultado) return null;
  return { ...resultado, nTotal: tratamento.length + controle.length };
}

/** Chave única de uma análise. */
export function chaveAnalise({ desfecho, subgrupo, excluirExtremos }) {
  return `${desfecho}|${subgrupo}|${excluirExtremos ? 'sem-extremos' : 'completos'}`;
}

/** Calcula as 60 análises possíveis para a amostra. */
export function todasAnalises(pacientes) {
  const resultados = [];
  DESFECHOS.forEach((desfecho) => {
    SUBGRUPOS.forEach((subgrupo) => {
      [false, true].forEach((excluirExtremos) => {
        const opcoes = { desfecho: desfecho.id, subgrupo: subgrupo.id, excluirExtremos };
        const resultado = analisar(pacientes, opcoes);
        resultados.push({
          ...opcoes,
          desfechoNome: desfecho.nome,
          subgrupoNome: subgrupo.nome,
          resultado,
          chave: chaveAnalise(opcoes),
        });
      });
    });
  });
  return resultados;
}

/**
 * Probabilidade de ao menos um p < 0,05 em k testes independentes,
 * cada um com nível 0,05. Serve como ilustração didática; as análises do
 * simulador compartilham os mesmos dados e não são independentes.
 */
export function chanceAoMenosUm(k, alfa = 0.05) {
  return 1 - (1 - alfa) ** k;
}

/** Atalho para a normal padrão, reexportado para conveniência dos testes. */
export { normalAcumulada };
