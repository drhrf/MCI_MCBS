/* quadrados-desvios.js — Figura 8.2.
 *
 * Mostra a variância como área: cada observação ganha um quadrado cujo lado
 * é o módulo do desvio em relação à média. A média das áreas é a variância
 * com divisor n. O slider move o último paciente para mostrar o crescimento
 * quadrático das áreas.
 */

import {
  criar,
  criarControle,
  criarLeitura,
  fmt,
  fmtInt,
  observarLargura,
} from './_comum.js';
import {
  media,
  varianciaPopulacional,
  desvioPadraoPopulacional,
} from '../core/estatistica.js';
import { anunciar } from '../core/a11y.js';
import { DADOS_QUADRADOS } from './_dados-fase2.js';

const ALTURA = 340;

export function init(raiz) {
  raiz.innerHTML = '';

  let ultimo = DADOS_QUADRADOS[DADOS_QUADRADOS.length - 1];
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const controleUltimo = criarControle({
    id: 'quadrados-ultimo',
    rotulo: 'Valor do último paciente',
    min: 1,
    max: 20,
    passo: 1,
    valor: ultimo,
    formatar: (v) => `${fmtInt(v)} dias`,
    aria: (v) => `${v} dias`,
    aoMudar: (v) => {
      ultimo = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent =
    'Os desvios são medidos em relação à média que se move com os dados. Um desvio duas vezes maior produz um quadrado de área quatro vezes maior.';
  controles.append(controleUltimo.el, ajuda);

  const grafico = criar('div', 'grafico');
  const leitura = criarLeitura(
    [
      { chave: 'media', rotulo: 'Média (dias)' },
      { chave: 'variancia', rotulo: 'Variância (divisor n)' },
      { chave: 'dp', rotulo: 'Desvio-padrão' },
      { chave: 'n', rotulo: 'Observações', inicial: fmtInt(DADOS_QUADRADOS.length) },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A média das áreas é a variância populacional (divisor n). A variância amostral, que divide por n − 1, aparece na próxima figura.';

  raiz.append(controles, grafico, leitura.el, nota);

  function valores() {
    return [...DADOS_QUADRADOS.slice(0, -1), ultimo];
  }

  function resumoFalado() {
    const v = valores();
    return `Média ${fmt(media(v), 1)}; média das áreas ${fmt(varianciaPopulacional(v), 1)}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const v = valores();
    const m = media(v);
    const varN = varianciaPopulacional(v);
    const dp = desvioPadraoPopulacional(v);
    const desvios = v.map((valor) => valor - m);
    const quadrados = desvios.map((d) => d * d);
    const maxAbs = Math.max(...desvios.map((d) => Math.abs(d)), 0.0001);

    leitura.definir('media', fmt(m, 1));
    leitura.definir('variancia', fmt(varN, 1));
    leitura.definir('dp', fmt(dp, 1));

    const margem = { esquerda: 24, direita: 24 };
    const escalaX = d3.scaleLinear().domain([0, 20]).range([margem.esquerda, largura - margem.direita]);
    const axisY = 64;
    const pointsY = 42;
    const baseline = 272;
    const slot = (largura - margem.esquerda - margem.direita) / v.length;
    const maxLado = Math.min(62, slot - 10);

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
      .text('valores observados');

    const eixo = svg
      .append('g')
      .attr('transform', `translate(0,${axisY})`)
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat(fmtInt).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');

    // pontos
    const pontos = svg.append('g');
    v.forEach((valor) => {
      pontos
        .append('circle')
        .attr('class', 'ponto-quadrado')
        .attr('cx', escalaX(valor))
        .attr('cy', pointsY)
        .attr('r', 4)
        .attr('fill', 'var(--cor-tinta)');
    });

    // média
    svg
      .append('line')
      .attr('class', 'linha-media')
      .attr('x1', escalaX(m))
      .attr('x2', escalaX(m))
      .attr('y1', 30)
      .attr('y2', 84);
    svg
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', escalaX(m) + 6)
      .attr('y', 32)
      .text(`média ${fmt(m, 1)}`);

    // quadrados
    const grupoQuadrados = svg.append('g');
    svg
      .append('line')
      .attr('class', 'eixo-linha')
      .attr('x1', margem.esquerda)
      .attr('x2', largura - margem.direita)
      .attr('y1', baseline)
      .attr('y2', baseline);

    v.forEach((valor, i) => {
      const lado = (Math.abs(desvios[i]) / maxAbs) * maxLado;
      const centro = margem.esquerda + slot * (i + 0.5);
      if (lado > 0.5) {
        grupoQuadrados
          .append('rect')
          .attr('class', 'quadrado-desvio')
          .attr('x', centro - lado / 2)
          .attr('y', baseline - lado)
          .attr('width', lado)
          .attr('height', lado);
      } else {
        grupoQuadrados
          .append('line')
          .attr('class', 'eixo-linha')
          .attr('x1', centro - 4)
          .attr('x2', centro + 4)
          .attr('y1', baseline)
          .attr('y2', baseline);
      }
      grupoQuadrados
        .append('text')
        .attr('class', 'quadrado-rotulo')
        .attr('x', centro)
        .attr('y', baseline + 16)
        .attr('text-anchor', 'middle')
        .text(`x = ${fmtInt(valor)}`);
      grupoQuadrados
        .append('text')
        .attr('class', 'quadrado-rotulo')
        .attr('x', centro)
        .attr('y', baseline + 29)
        .attr('text-anchor', 'middle')
        .text(`d² = ${fmt(quadrados[i], 1)}`);
    });

    svg.attr(
      'aria-label',
      `Valores ${v.map(fmtInt).join(', ')}; média ${fmt(m, 1)}. Quadrados dos desvios: ${quadrados.map((q) => fmt(q, 1)).join(', ')}. Média das áreas: ${fmt(varN, 1)}.`,
    );
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  construir(grafico.clientWidth || 560);

  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
