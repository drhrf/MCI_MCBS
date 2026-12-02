/* _populacao.js — população virtual compartilhada pelos widgets da Aula 4.
 *
 * População fictícia de 1.024 adultos, organizada em 8 bairros de 4
 * quarteirões de 32 pessoas. Nenhum dado real de pacientes: tudo é gerado
 * por um gerador com semente fixa, de modo que a mesma população aparece
 * em todas as figuras e em todos os navegadores.
 *
 * Módulo puro (sem DOM), para poder ser conferido também no Node.
 */

import { media, desvioPadraoAmostral, novoGerador } from '../core/rng.js';

export const SEMENTE_POPULACAO = 20260101;
export const PESSOAS_POR_QUARTEIRAO = 32;
export const N_POPULACAO = 1024;

export const FAIXAS = [
  { id: '18-39', rotulo: '18–39 anos', min: 18, max: 39 },
  { id: '40-59', rotulo: '40–59 anos', min: 40, max: 59 },
  { id: '60+', rotulo: '60 anos ou mais', min: 60, max: 120 },
];

const BAIRROS = [
  { nome: 'Centro', idadeMedia: 48, idadeDp: 17, efeitoPas: 1 },
  { nome: 'Braga', idadeMedia: 45, idadeDp: 16, efeitoPas: 0 },
  { nome: 'Passagem', idadeMedia: 41, idadeDp: 15, efeitoPas: 1 },
  { nome: 'Ogiva', idadeMedia: 39, idadeDp: 14, efeitoPas: 2 },
  { nome: 'Jardim Esperança', idadeMedia: 33, idadeDp: 12, efeitoPas: -2 },
  { nome: 'São Cristóvão', idadeMedia: 36, idadeDp: 14, efeitoPas: -1 },
  { nome: 'Parque Burle', idadeMedia: 43, idadeDp: 16, efeitoPas: 0 },
  { nome: 'Foguete', idadeMedia: 37, idadeDp: 14, efeitoPas: 1 },
];

function desvioPadraoPopulacional(valores) {
  const m = media(valores);
  let soma = 0;
  for (let i = 0; i < valores.length; i++) {
    const d = valores[i] - m;
    soma += d * d;
  }
  return Math.sqrt(soma / valores.length);
}

/**
 * Gera a população fictícia. Determinística para a semente padrão.
 *
 * Cada pessoa tem: bairro, quarteirao (0–31), idade, sexo, pas e usaHospital.
 * A renda ou o bairro não entram na pressão diretamente; o perfil etário e o
 * efeito do bairro criam diferenças entre quarteirões.
 */
export function gerarPopulacao({ semente = SEMENTE_POPULACAO } = {}) {
  const rng = novoGerador(semente);
  const pessoas = [];
  const porBairro = N_POPULACAO / BAIRROS.length;
  const quarteiroesPorBairro = porBairro / PESSOAS_POR_QUARTEIRAO;

  for (let b = 0; b < BAIRROS.length; b++) {
    const perfil = BAIRROS[b];
    for (let q = 0; q < quarteiroesPorBairro; q++) {
      const quarteirao = b * quarteiroesPorBairro + q;
      for (let i = 0; i < PESSOAS_POR_QUARTEIRAO; i++) {
        let idade;
        do {
          idade = Math.round(rng.normal(perfil.idadeMedia, perfil.idadeDp));
        } while (idade < 18 || idade > 90);

        const sexo = rng.aleatorio() < 0.52 ? 'F' : 'M';
        const ruido = rng.normal(0, 12);
        let pas = Math.round(104 + 0.55 * idade + (sexo === 'M' ? 7 : 0) + perfil.efeitoPas + ruido);
        pas = Math.max(85, Math.min(220, pas));

        // Quadro de amostragem hospitalar: pessoas que passaram por
        // atendimento hospitalar no último ano. Mais velhas e com pressão
        // mais alta têm chance maior — é essa associação que produz o viés.
        const logit = -1.2 + 0.06 * (idade - 40) + 0.045 * (pas - 130);
        const usaHospital = rng.aleatorio() < 1 / (1 + Math.exp(-logit));

        pessoas.push({
          i: pessoas.length,
          bairro: perfil.nome,
          quarteirao,
          idade,
          sexo,
          pas,
          usaHospital,
        });
      }
    }
  }
  return pessoas;
}

function resumoFaixas(pessoas) {
  const total = pessoas.length;
  return FAIXAS.map((faixa) => {
    const dentro = pessoas.filter((p) => p.idade >= faixa.min && p.idade <= faixa.max);
    return {
      ...faixa,
      n: dentro.length,
      fracao: dentro.length / total,
      media: media(dentro.map((p) => p.pas)),
    };
  });
}

/** Estatísticas da população inteira e do quadro hospitalar. */
export function resumoPopulacao(pessoas) {
  const valores = pessoas.map((p) => p.pas);
  const hospital = pessoas.filter((p) => p.usaHospital);
  return {
    n: pessoas.length,
    media: media(valores),
    desvioPadrao: desvioPadraoPopulacional(valores),
    faixas: resumoFaixas(pessoas),
    hospital: {
      n: hospital.length,
      media: media(hospital.map((p) => p.pas)),
    },
  };
}

let cache = null;

/** População padrão do site, gerada uma vez por carregamento de página. */
export function populacaoPadrao() {
  if (!cache) {
    const pessoas = gerarPopulacao();
    cache = { pessoas, resumo: resumoPopulacao(pessoas) };
  }
  return cache;
}

/* ---------- Técnicas de amostragem (sem reposição) ---------- */

function indicesPorQuarteirao(pessoas) {
  const mapa = new Map();
  pessoas.forEach((p, indice) => {
    if (!mapa.has(p.quarteirao)) mapa.set(p.quarteirao, []);
    mapa.get(p.quarteirao).push(indice);
  });
  return mapa;
}

function sortearAleatoriaSimples(pessoas, n, rng) {
  const indices = pessoas.map((_, i) => i);
  return rng.amostrar(indices, n);
}

function sortearSistematica(pessoas, n, rng) {
  const total = pessoas.length;
  const passo = Math.floor(total / n);
  if (passo < 1) return sortearAleatoriaSimples(pessoas, n, rng);
  const ultimoInicio = total - 1 - (n - 1) * passo;
  const inicio = rng.inteiro(0, Math.max(0, Math.min(passo - 1, ultimoInicio)));
  const indices = [];
  for (let j = 0; j < n; j++) {
    indices.push(inicio + j * passo);
  }
  return indices;
}

function sortearEstratificada(pessoas, n, rng) {
  const total = pessoas.length;
  const estratos = FAIXAS.map((faixa) =>
    pessoas
      .map((p, indice) => ({ p, indice }))
      .filter(({ p }) => p.idade >= faixa.min && p.idade <= faixa.max)
      .map(({ indice }) => indice),
  );

  const cotasExatas = estratos.map((estrato) => (estrato.length / total) * n);
  const cotas = cotasExatas.map((c) => Math.floor(c));
  let restante = n - cotas.reduce((soma, c) => soma + c, 0);
  const ordem = cotasExatas
    .map((c, i) => ({ i, resto: c - Math.floor(c) }))
    .sort((a, b) => b.resto - a.resto || a.i - b.i);

  let k = 0;
  while (restante > 0) {
    cotas[ordem[k % ordem.length].i] += 1;
    restante -= 1;
    k += 1;
  }

  const indices = [];
  estratos.forEach((estrato, i) => {
    indices.push(...rng.amostrar(estrato, cotas[i]));
  });
  return indices;
}

function sortearConglomerados(pessoas, n, rng) {
  const mapa = indicesPorQuarteirao(pessoas);
  const quarteiroes = [...mapa.keys()];
  const ordem = rng.embaralhar(quarteiroes);
  const indices = [];
  for (const q of ordem) {
    indices.push(...mapa.get(q));
    if (indices.length >= n) break;
  }
  return indices;
}

/**
 * Sorteia uma amostra usando um rng já criado.
 * Em conglomerados, o n efetivo pode passar do alvo (quarteirões inteiros).
 */
export function sortearComGerador(pessoas, metodo, n, rng) {
  switch (metodo) {
    case 'sistematica':
      return sortearSistematica(pessoas, n, rng);
    case 'estratificada':
      return sortearEstratificada(pessoas, n, rng);
    case 'conglomerados':
      return sortearConglomerados(pessoas, n, rng);
    case 'aleatoria':
    default:
      return sortearAleatoriaSimples(pessoas, n, rng);
  }
}

/** Versão que cria o gerador a partir de uma semente qualquer. */
export function sortearAmostra(pessoas, metodo, n, semente) {
  return sortearComGerador(pessoas, metodo, n, novoGerador(semente));
}

/** Média de pressão arterial de uma amostra de índices. */
export function mediaDaAmostra(pessoas, indices) {
  return media(indices.map((i) => pessoas[i].pas));
}

/** Composição etária da amostra, em proporções. */
export function composicaoFaixas(pessoas, indices) {
  return FAIXAS.map((faixa) => {
    const dentro = indices.filter((i) => {
      const p = pessoas[i];
      return p.idade >= faixa.min && p.idade <= faixa.max;
    });
    return { ...faixa, n: dentro.length, fracao: dentro.length / indices.length };
  });
}

/** Estatísticas de uma amostra no espírito do script R do capítulo 8. */
export function estatisticasDaAmostra(pessoas, indices) {
  const valores = indices.map((i) => pessoas[i].pas);
  return {
    n: indices.length,
    media: media(valores),
    desvioPadrao: indices.length > 1 ? desvioPadraoAmostral(valores) : null,
  };
}
