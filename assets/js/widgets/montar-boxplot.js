/* montar-boxplot.js — Figura 8.4.
 *
 * Construção passo a passo de um boxplot horizontal a partir dos tempos de
 * internação: pontos, mediana, quartis e caixa, cercas de 1,5 × IQR,
 * bigodes e outlier. Quartis pela interpolação linear tipo 7 (R/d3).
 */

import {
  criar,
  criarBotao,
  criarLeitura,
  fmt,
  fmtInt,
  observarLargura,
} from './_comum.js';
import { quartis, intervaloInterquartil } from '../core/estatistica.js';
import { DADOS_BOXPLOT } from './_dados-fase2.js';

const PASSOS = [
  {
    titulo: 'Os dados ordenados',
    corpo:
      'Doze tempos de internação, em dias. Antes de desenhar a caixa, os pontos são ordenados: 2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12 e 30. O 30 já chama atenção pela distância.',
  },
  {
    titulo: 'A mediana',
    corpo:
      'Com 12 valores, a mediana é a média dos dois centrais, 6 e 7: 6,5 dias. Metade dos pacientes fica até 6,5 dias; metade fica 6,5 dias ou mais.',
  },
  {
    titulo: 'Os quartis e a caixa',
    corpo:
      'O primeiro quartil (Q1) vale 4,75 e o terceiro (Q3), 9,25, pela interpolação tipo 7. A caixa vai de Q1 a Q3 e contém a metade central dos dados.',
  },
  {
    titulo: 'Cercas, bigodes e outliers',
    corpo:
      'IQR = 9,25 − 4,75 = 4,5. A cerca superior é 9,25 + 1,5 × 4,5 = 16,0; a inferior seria −2,0, fora da escala. O bigode vai até o maior valor dentro da cerca (12) e até o menor (2). O 30 fica isolado: é um outlier pela regra de 1,5 × IQR.',
  },
];

const ALTURA = 300;

export function init(raiz) {
  raiz.innerHTML = '';

  const valores = [...DADOS_BOXPLOT].sort((a, b) => a - b);
  const { q1, q2, q3 } = quartis(valores);
  const iqr = intervaloInterquartil(valores);
  const cercaSuperior = q3 + 1.5 * iqr;
  const cercaInferior = q1 - 1.5 * iqr;
  const dentro = valores.filter((v) => v >= cercaInferior && v <= cercaSuperior);
  const bigodeInferior = Math.min(...dentro);
  const bigodeSuperior = Math.max(...dentro);
  const outliers = valores.filter((v) => v < cercaInferior || v > cercaSuperior);

  let passo = 0;
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const passoRotulo = criar('p', 'rotulo');
  const passoTexto = criar('div', 'passo-boxplot');
  passoTexto.setAttribute('aria-live', 'polite');
  const passoTitulo = criar('p', 'piramide-titulo');
  const passoCorpo = criar('p', 'piramide-corpo');
  passoTexto.append(passoTitulo, passoCorpo);

  const acoes = criar('div', 'acao-linha');
  const anterior = criarBotao('Passo anterior', { classe: 'botao' });
  const proximo = criarBotao('Próximo passo', { classe: 'botao botao--acento' });
  const reiniciar = criarBotao('Reiniciar', { classe: 'botao botao--texto' });
  acoes.append(anterior, proximo, reiniciar);
  controles.append(passoRotulo, passoTexto, acoes);

  const grafico = criar('div', 'grafico');

  const leitura = criarLeitura(
    [
      { chave: 'n', rotulo: 'Observações', inicial: fmtInt(valores.length) },
      { chave: 'mediana', rotulo: 'Mediana (dias)' },
      { chave: 'q1', rotulo: 'Q1 (dias)' },
      { chave: 'q3', rotulo: 'Q3 (dias)' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const legenda = criar('p', 'boxplot-legenda');

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Quartis com interpolação linear tipo 7, a mesma convenção do R e do d3.quantile. A regra de 1,5 × IQR é uma convenção para sinalizar valores extremos, não uma lei da natureza.';

  raiz.append(controles, grafico, leitura.el, legenda, nota);

  function atualizar() {
    const p = PASSOS[passo];
    passoRotulo.textContent = `Passo ${passo + 1} de ${PASSOS.length}`;
    passoTitulo.textContent = p.titulo;
    passoCorpo.textContent = p.corpo;

    leitura.definir('mediana', passo >= 1 ? fmt(q2, 2) : '—');
    leitura.definir('q1', passo >= 2 ? fmt(q1, 2) : '—');
    leitura.definir('q3', passo >= 2 ? fmt(q3, 2) : '—');

    if (passo >= 3) {
      legenda.textContent = `IQR = ${fmt(iqr, 1)} · cerca superior = ${fmt(cercaSuperior, 1)} · bigodes de ${fmt(bigodeInferior, 0)} a ${fmt(bigodeSuperior, 0)} · outlier: ${outliers.map((v) => fmt(v, 0)).join(', ')}.`;
    } else {
      legenda.textContent = '';
    }

    anterior.disabled = passo === 0;
    proximo.disabled = passo === PASSOS.length - 1;
    proximo.textContent = passo === PASSOS.length - 1 ? 'Fim' : 'Próximo passo';

    construir(larguraAtual || grafico.clientWidth || 560);
  }

  anterior.addEventListener('click', () => {
    passo = Math.max(0, passo - 1);
    atualizar();
  });

  proximo.addEventListener('click', () => {
    passo = Math.min(PASSOS.length - 1, passo + 1);
    atualizar();
  });

  reiniciar.addEventListener('click', () => {
    passo = 0;
    atualizar();
  });

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const margem = { esquerda: 24, direita: 24 };
    const escalaX = d3.scaleLinear().domain([0, 32]).range([margem.esquerda, largura - margem.direita]);
    const axisY = 200;
    const pontosY = 60;
    const boxTop = 110;
    const boxBottom = 140;
    const bigodeY = 125;
    const x = (valor) => escalaX(valor);

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'img');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda)
      .attr('y', 16)
      .text('tempos de internação (dias)');

    const eixo = svg
      .append('g')
      .attr('transform', `translate(0,${axisY})`)
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat(fmtInt).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');

    // pontos
    const grupoPontos = svg.append('g');
    valores.forEach((valor) => {
      grupoPontos
        .append('circle')
        .attr('class', 'ponto-boxplot')
        .attr('cx', x(valor))
        .attr('cy', pontosY)
        .attr('r', 3.2);
    });

    // mediana
    if (passo >= 1) {
      const grupoMediana = svg.append('g');
      grupoMediana
        .append('line')
        .attr('class', 'mediana-boxplot')
        .attr('x1', x(q2))
        .attr('x2', x(q2))
        .attr('y1', passo >= 2 ? boxTop : 90)
        .attr('y2', passo >= 2 ? boxBottom : 160);
      grupoMediana
        .append('text')
        .attr('class', 'rotulo-quartil')
        .attr('x', x(q2))
        .attr('y', 86)
        .attr('text-anchor', 'middle')
        .text('mediana');
    }

    // caixa e quartis
    if (passo >= 2) {
      svg
        .append('rect')
        .attr('class', 'caixa-boxplot')
        .attr('x', x(q1))
        .attr('y', boxTop)
        .attr('width', x(q3) - x(q1))
        .attr('height', boxBottom - boxTop);

      svg
        .append('text')
        .attr('class', 'rotulo-quartil')
        .attr('x', x(q1))
        .attr('y', boxTop - 6)
        .attr('text-anchor', 'middle')
        .text('Q1');
      svg
        .append('text')
        .attr('class', 'rotulo-quartil')
        .attr('x', x(q3))
        .attr('y', boxTop - 6)
        .attr('text-anchor', 'middle')
        .text('Q3');
    }

    // bigodes, cercas e outliers
    if (passo >= 3) {
      const g = svg.append('g');
      g.append('line')
        .attr('class', 'bigode-boxplot')
        .attr('x1', x(bigodeInferior))
        .attr('x2', x(q1))
        .attr('y1', bigodeY)
        .attr('y2', bigodeY);
      g.append('line')
        .attr('class', 'bigode-boxplot')
        .attr('x1', x(q3))
        .attr('x2', x(bigodeSuperior))
        .attr('y1', bigodeY)
        .attr('y2', bigodeY);
      [bigodeInferior, bigodeSuperior].forEach((valor) => {
        g.append('line')
          .attr('class', 'bigode-boxplot')
          .attr('x1', x(valor))
          .attr('x2', x(valor))
          .attr('y1', bigodeY - 9)
          .attr('y2', bigodeY + 9);
      });

      if (cercaSuperior <= 32) {
        svg
          .append('line')
          .attr('class', 'cerca-boxplot')
          .attr('x1', x(cercaSuperior))
          .attr('x2', x(cercaSuperior))
          .attr('y1', 88)
          .attr('y2', 158);
        svg
          .append('text')
          .attr('class', 'rotulo-quartil')
          .attr('x', x(cercaSuperior))
          .attr('y', 82)
          .attr('text-anchor', 'middle')
          .text(`cerca ${fmt(cercaSuperior, 1)}`);
      }

      outliers.forEach((valor) => {
        svg
          .append('circle')
          .attr('class', 'outlier-boxplot')
          .attr('cx', x(valor))
          .attr('cy', bigodeY)
          .attr('r', 5);
        svg
          .append('text')
          .attr('class', 'rotulo-quartil')
          .attr('x', x(valor))
          .attr('y', bigodeY + 18)
          .attr('text-anchor', 'middle')
          .text(`outlier ${fmtInt(valor)}`);
      });
    }

    svg.attr(
      'aria-label',
      `Boxplot construído até o passo ${passo + 1}. Valores: ${valores.join(', ')}. Mediana ${fmt(q2, 2)}, Q1 ${fmt(q1, 2)}, Q3 ${fmt(q3, 2)}, IQR ${fmt(iqr, 1)}, cerca superior ${fmt(cercaSuperior, 1)}, outlier ${outliers.join(', ')}.`,
    );
  }

  atualizar();

  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
