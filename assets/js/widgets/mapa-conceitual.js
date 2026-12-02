/* mapa-conceitual.js — Figura 14.1.
 *
 * Mapa navegável da disciplina. Cada ramo reúne um tema e liga para a seção
 * correspondente de uma aula, para revisar por conceito e não por ordem de
 * apresentação.
 */

import { criar } from './_comum.js';

const RAMOS = [
  {
    titulo: 'Conhecer e perguntar',
    descricao: 'O que torna uma afirmação científica e como transformar curiosidade em pergunta.',
    links: [
      { aula: 'Aula 1', texto: 'Formas de conhecimento', href: 'aula-01.html#sec-1-1' },
      { aula: 'Aula 1', texto: 'Ciclo hipotético-dedutivo', href: 'aula-01.html#sec-1-2' },
      { aula: 'Aula 1', texto: 'Falseabilidade e jogo 2-4-6', href: 'aula-01.html#sec-1-3' },
      { aula: 'Aula 1', texto: 'Indução, dedução e abdução', href: 'aula-01.html#sec-1-4' },
      { aula: 'Aula 3', texto: 'Abordagens quantitativa e qualitativa', href: 'aula-03.html#sec-3-1' },
      { aula: 'Aula 3', texto: 'Da pergunta ao desenho', href: 'aula-03.html#sec-3-2' },
      { aula: 'Aula 3', texto: 'PICO', href: 'aula-03.html#sec-3-6' },
    ],
  },
  {
    titulo: 'Ética e integridade',
    descricao: 'Como a pesquisa protege participantes e mantém o registro do que foi feito.',
    links: [
      { aula: 'Aula 2', texto: 'História dos marcos éticos', href: 'aula-02.html#sec-2-1' },
      { aula: 'Aula 2', texto: 'CEP, INAEP e CEUA', href: 'aula-02.html#sec-2-2' },
      { aula: 'Aula 2', texto: 'Consentimento e dados pessoais', href: 'aula-02.html#sec-2-3' },
      { aula: 'Aula 2', texto: 'Más condutas e más práticas', href: 'aula-02.html#sec-2-4' },
      { aula: 'Aula 2', texto: 'P-hacking e HARKing', href: 'aula-02.html#sec-2-5' },
      { aula: 'Aula 5', texto: 'Ética da coleta', href: 'aula-05.html#sec-5-4' },
    ],
  },
  {
    titulo: 'Dados e descrição',
    descricao: 'De onde vêm os dados, como classificá-los e como resumi-los sem perder a forma.',
    links: [
      { aula: 'Aula 5', texto: 'Fontes primárias e secundárias', href: 'aula-05.html#sec-5-1' },
      { aula: 'Aula 5', texto: 'Dimensões da qualidade', href: 'aula-05.html#sec-5-2' },
      { aula: 'Aula 5', texto: 'Limpeza e erros comuns', href: 'aula-05.html#sec-5-3' },
      { aula: 'Aula 6', texto: 'Tipos de variáveis', href: 'aula-06.html#sec-6-2' },
      { aula: 'Aula 6', texto: 'Viés e confusão', href: 'aula-06.html#sec-6-3' },
      { aula: 'Aula 7', texto: 'Média, mediana e moda', href: 'aula-07.html#sec-7-1' },
      { aula: 'Aula 8', texto: 'Dispersão e desvio-padrão', href: 'aula-08.html#sec-8-1' },
      { aula: 'Aula 10', texto: 'Escolha de gráficos', href: 'aula-10.html#sec-10-1' },
    ],
  },
  {
    titulo: 'Amostragem, frequência e probabilidade',
    descricao: 'Como estimar, comparar e lidar com a incerteza.',
    links: [
      { aula: 'Aula 4', texto: 'População, amostra e amostragem', href: 'aula-04.html#sec-4-1' },
      { aula: 'Aula 4', texto: 'Distribuição amostral', href: 'aula-04.html#sec-4-2' },
      { aula: 'Aula 4', texto: 'Viés de seleção', href: 'aula-04.html#sec-4-3' },
      { aula: 'Aula 4', texto: 'Tamanho amostral', href: 'aula-04.html#sec-4-4' },
      { aula: 'Aula 9', texto: 'Prevalência e incidência', href: 'aula-09.html#sec-9-1' },
      { aula: 'Aula 9', texto: 'RR, RC e RP', href: 'aula-09.html#sec-9-2' },
      { aula: 'Aula 11', texto: 'Binomial e normal', href: 'aula-11.html#sec-11-2' },
      { aula: 'Aula 11', texto: 'Teorema central do limite', href: 'aula-11.html#sec-11-4' },
      { aula: 'Aula 11', texto: 'Bayes e testes diagnósticos', href: 'aula-11.html#sec-11-5' },
    ],
  },
  {
    titulo: 'Informação em saúde e ferramentas',
    descricao: 'Os sistemas que produzem os dados do SUS e o ambiente para analisá-los.',
    links: [
      { aula: 'Aula 12', texto: 'Sistemas do SUS', href: 'aula-12.html#sec-12-1' },
      { aula: 'Aula 12', texto: 'Jornada do paciente', href: 'aula-12.html#sec-12-2' },
      { aula: 'Aula 12', texto: 'Do registro ao indicador', href: 'aula-12.html#sec-12-3' },
      { aula: 'Aula 12', texto: 'Prontuário e sigilo', href: 'aula-12.html#sec-12-4' },
      { aula: 'Aula 12', texto: 'Anonimização', href: 'aula-12.html#sec-12-5' },
      { aula: 'Aula 13', texto: 'Lógica de programação', href: 'aula-13.html#sec-13-1' },
      { aula: 'Aula 13', texto: 'R para descrever dados', href: 'aula-13.html#sec-13-3' },
      { aula: 'Aula 13', texto: 'Tabelas e gráficos no R', href: 'aula-13.html#sec-13-4' },
    ],
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  const wrap = criar('div', 'mapa');

  const centro = criar('div', 'mapa-centro');
  centro.appendChild(criar('p', 'rotulo', 'Metodologia Científica I'));
  centro.appendChild(criar('p', 'mapa-titulo', 'Um mapa para revisar por conceito'));
  const descricao = criar('p', 'mapa-descricao');
  descricao.textContent =
    'Cada ligação leva à seção de uma aula. Use o mapa quando quiser retomar um conceito, comparar definições ou seguir uma sequência que não é a ordem do semestre.';
  centro.appendChild(descricao);

  const ramos = criar('div', 'mapa-ramos');
  RAMOS.forEach((ramo) => {
    const bloco = criar('section', 'mapa-ramo');
    bloco.appendChild(criar('h3', 'mapa-ramo-titulo', ramo.titulo));
    bloco.appendChild(criar('p', 'mapa-ramo-descricao', ramo.descricao));
    const lista = document.createElement('ul');
    lista.className = 'mapa-lista';
    ramo.links.forEach((link) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = link.href;
      a.textContent = link.texto;
      const rotulo = criar('span', 'mapa-aula', link.aula);
      li.append(a, rotulo);
      lista.appendChild(li);
    });
    bloco.appendChild(lista);
    ramos.appendChild(bloco);
  });

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'O mapa é uma entrada; o estudo rende mais quando você fecha a página e tenta explicar o conceito com suas palavras antes de voltar à seção.';

  wrap.append(centro, ramos, nota);
  raiz.appendChild(wrap);
}
