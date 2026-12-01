/* dp-versus-ep.js — Figura 8.6.
 *
 * Curva dos indivíduos (normal com média 100 e DP 15) contra a curva das
 * médias de amostras de tamanho n (média 100, erro padrão 15/√n). O slider
 * varia n: a curva das médias estreita, a dos indivíduos não muda.
 */

import {
  criar,
  criarControle,
  criarLeitura,
  fmt,
  fmtInt,
  observarLargura,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';

const MEDIA = 100;
const DP = 15;
const ALTURA = 290;

function pdf(x, media, dp) {
  return Math.exp(-0.5 * ((x - media) / dp) ** 2) / (dp * Math.sqrt(2 * Math.PI));
}

export function init(raiz) {
  raiz.innerHTML = '';

  let n = 9;
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const controleN = criarControle({
    id: 'dpep-n',
    rotulo: 'Tamanho da amostra · n',
    min: 2,
    max: 100,
    passo: 1,
    valor: n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} pessoas por amostra`,
    aoMudar: (v) => {
      n = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent =
    'O desvio-padrão dos indivíduos é fixo em 15 mmHg. O erro padrão da média é 15/√n; aumentar n estreita a curva das médias, mas não muda a dos indivíduos.';

  controles.append(controleN.el, ajuda);

  const grafico = criar('div', 'grafico');

  const leitura = criarLeitura(
    [
      { chave: 'n', rotulo: 'n por amostra' },
      { chave: 'dp', rotulo: 'Desvio-padrão (DP)', inicial: fmt(DP, 1) },
      { chave: 'ep', rotulo: 'Erro padrão (EP)' },
    ],
    { classe: 'leitura' },
  );

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'O DP descreve quanto os pacientes variam entre si. O EP descreve quanto a média da amostra varia de um sorteio para outro. São medidas de coisas diferentes.';

  raiz.append(controles, grafico, leitura.el, nota);

  function resumoFalado() {
    return `n ${n}, desvio-padrão 15, erro padrão ${fmt(DP / Math.sqrt(n), 2)}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const ep = DP / Math.sqrt(n);
    leitura.definir('n', fmtInt(n));
    leitura.definir('ep', fmt(ep, 2));

    const margem = { topo: 30, direita: 18, base: 46, esquerda: 20 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;
    const xMin = 40;
    const xMax = 160;
    const pontos = d3.range(xMin, xMax + 0.25, 0.25);
    const densIndividuos = pontos.map((x) => pdf(x, MEDIA, DP));
    const densMedias = pontos.map((x) => pdf(x, MEDIA, ep));
    const maxDens = Math.max(...densIndividuos, ...densMedias) * 1.1;
    const escalaX = d3.scaleLinear().domain([xMin, xMax]).range([0, larguraPlot]);
    const escalaY = d3.scaleLinear().domain([0, maxDens]).range([alturaPlot, 0]);

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'img');

    const plot = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat(d3.format('d')).tickSizeOuter(0));
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda)
      .attr('y', 16)
      .text('densidade');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 8)
      .attr('text-anchor', 'middle')
      .text('pressão sistólica (mmHg)');

    plot
      .append('path')
      .attr('class', 'linha-normal linha-normal--azul')
      .attr(
        'd',
        d3
          .line()
          .x((d, i) => escalaX(pontos[i]))
          .y((d) => escalaY(d))(densIndividuos),
      );

    plot
      .append('path')
      .attr('class', 'linha-normal linha-normal--verde')
      .attr(
        'd',
        d3
          .line()
          .x((d, i) => escalaX(pontos[i]))
          .y((d) => escalaY(d))(densMedias),
      );

    plot
      .append('line')
      .attr('class', 'linha-referencia')
      .attr('x1', escalaX(MEDIA))
      .attr('x2', escalaX(MEDIA))
      .attr('y1', 0)
      .attr('y2', alturaPlot);

    plot
      .append('text')
      .attr('class', 'rotulo-referencia halo')
      .attr('x', escalaX(MEDIA) + 5)
      .attr('y', alturaPlot - 6)
      .text('média = 100');

    const xIndividuos = MEDIA + 2 * DP;
    const yIndividuos = escalaY(pdf(xIndividuos, MEDIA, DP));
    const rotuloIndiv = plot
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', escalaX(xIndividuos) + 4)
      .attr('y', Math.max(14, yIndividuos - 20));
    rotuloIndiv.append('tspan').attr('x', escalaX(xIndividuos) + 4).text('indivíduos');
    rotuloIndiv
      .append('tspan')
      .attr('x', escalaX(xIndividuos) + 4)
      .attr('dy', 12)
      .text(`DP ${fmt(DP, 1)}`);

    const xMedias = MEDIA - 2 * ep;
    const yMedias = escalaY(pdf(xMedias, MEDIA, ep));
    const rotuloMedias = plot
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', escalaX(xMedias) - 4)
      .attr('y', Math.max(14, yMedias - 20))
      .attr('text-anchor', 'end');
    rotuloMedias.append('tspan').attr('x', escalaX(xMedias) - 4).text(`médias de n = ${fmtInt(n)}`);
    rotuloMedias
      .append('tspan')
      .attr('x', escalaX(xMedias) - 4)
      .attr('dy', 12)
      .text(`EP ${fmt(ep, 2)}`);

    svg.attr(
      'aria-label',
      `Duas curvas normais com média 100: indivíduos com desvio-padrão 15 e médias de amostras de n ${n} com erro padrão ${fmt(ep, 2)}. A curva das médias é mais estreita.`,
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
