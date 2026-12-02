/* graficos-enganosos.js — Figura 10.3.
 *
 * O mesmo dado (adesão de 42% e 35% em dois grupos) em quatro formas:
 * barras com eixo em zero, barras com eixo truncado, pizza e barras em 3D.
 * As três últimas distorcem a leitura; o valor real fica sempre escrito.
 */

import { criar, criarOpcoes, fmt, fmtInt, observarLargura } from './_comum.js';
import { anunciar } from '../core/a11y.js';

const DADOS = [
  { rotulo: 'Intervenção', valor: 42, cor: 'azul' },
  { rotulo: 'Controle', valor: 35, cor: 'verde' },
];

const MODOS = [
  { id: 'zero', rotulo: 'Barras, eixo em 0' },
  { id: 'truncado', rotulo: 'Barras, eixo truncado' },
  { id: 'pizza', rotulo: 'Pizza' },
  { id: 'tresd', rotulo: 'Barras em 3D' },
];

const MENSAGENS = {
  zero: 'Eixo de 0 a 50: a diferença de 7 pontos aparece de forma modesta e comparável.',
  truncado:
    'O eixo começa em 30. A diferença real de 7 pontos parece muito maior porque as barras são comparadas a partir de uma base deslocada.',
  pizza:
    'A pizza transforma dois grupos em partes de um todo. Os grupos não são fatias de uma mesma população; o gráfico esconde essa diferença.',
  tresd:
    'A profundidade acrescenta área e volume ao comprimento. O olho lê uma diferença maior do que a diferença entre as barras.',
};

const ALTURA = 320;

export function init(raiz) {
  raiz.innerHTML = '';

  let modo = 'zero';
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const selecao = criarOpcoes({
    nome: 'engano-modo',
    rotulo: 'Forma do gráfico',
    opcoes: MODOS.map((m) => ({ valor: m.id, texto: m.rotulo })),
    valorInicial: modo,
    aoMudar: (valor) => {
      modo = valor;
      ajuda.textContent = MENSAGENS[modo];
      anunciar(MENSAGENS[modo]);
      atualizar();
    },
  });
  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent = MENSAGENS[modo];
  controles.append(selecao.el, ajuda);

  const grafico = criar('div', 'grafico');
  const verdade = criar('p', 'nota-controlo');
  verdade.textContent =
    'Valores reais: intervenção 42%; controle 35%; diferença de 7 pontos percentuais.';

  raiz.append(controles, grafico, verdade);

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const altura = ALTURA;
    const margem = { topo: 30, direita: 24, base: 50, esquerda: 46 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = altura - margem.topo - margem.base;

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('role', 'img');

    if (modo === 'pizza') {
      const raio = Math.min(largura, altura - 20) * 0.34;
      const centroX = largura / 2;
      const centroY = altura / 2;
      const pie = d3
        .pie()
        .sort(null)
        .value((d) => d.valor);
      const arco = d3.arc().innerRadius(0).outerRadius(raio);
      const grupo = svg.append('g').attr('transform', `translate(${centroX},${centroY})`);
      pie(DADOS).forEach((parte, i) => {
        const caminho = grupo.append('path').attr('class', `cor-${DADOS[i].cor}`).attr('d', arco(parte));
        caminho.attr('stroke', 'var(--cor-papel)').attr('stroke-width', 1.5);
        const [x, y] = arco.centroid(parte);
        grupo
          .append('text')
          .attr('class', 'rotulo-serie halo')
          .attr('x', x)
          .attr('y', y)
          .attr('text-anchor', 'middle')
          .text(`${DADOS[i].rotulo}`);
        grupo
          .append('text')
          .attr('class', 'rotulo-serie halo')
          .attr('x', x)
          .attr('y', y + 12)
          .attr('text-anchor', 'middle')
          .text(`${fmtInt(DADOS[i].valor)}%`);
      });
      svg
        .append('text')
        .attr('class', 'eixo-titulo')
        .attr('x', centroX)
        .attr('y', altura - 12)
        .attr('text-anchor', 'middle')
        .text('as fatias somam 100%, mas os grupos não formam um todo');
      svg.attr('aria-label', 'Gráfico de pizza que usa dois grupos como fatias de um mesmo todo; os valores reais são 42 e 35 por cento.');
      return;
    }

    const escalaY = d3.scaleLinear().domain(modo === 'truncado' ? [30, 50] : [0, 50]).range([alturaPlot, 0]);
    const eixoY = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
      .call(d3.axisLeft(escalaY).ticks(5).tickFormat(fmtInt).tickSizeOuter(0));
    eixoY.selectAll('text').attr('class', 'eixo-texto');
    eixoY.selectAll('line').attr('class', 'eixo-linha');
    eixoY.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('transform', `translate(12,${margem.topo + alturaPlot / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .text('adesão (%)');

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    if (modo === 'tresd') {
      const base = alturaPlot;
      DADOS.forEach((d, i) => {
        const x = larguraPlot * (0.22 + i * 0.42);
        const larguraBarra = Math.min(64, larguraPlot * 0.22);
        const profundidade = 13;
        const y = escalaY(d.valor);
        plot
          .append('rect')
          .attr('class', `cor-${d.cor}`)
          .attr('x', x)
          .attr('y', y)
          .attr('width', larguraBarra)
          .attr('height', base - y);
        plot
          .append('path')
          .attr('class', `cor-${d.cor} barra-3d-topo`)
          .attr(
            'd',
            `M${x} ${y} L${x + profundidade} ${y - profundidade} L${x + larguraBarra + profundidade} ${y - profundidade} L${x + larguraBarra} ${y} Z`,
          );
        plot
          .append('path')
          .attr('class', `cor-${d.cor} barra-3d-lado`)
          .attr(
            'd',
            `M${x + larguraBarra} ${y} L${x + larguraBarra + profundidade} ${y - profundidade} L${x + larguraBarra + profundidade} ${base - profundidade} L${x + larguraBarra} ${base} Z`,
          );
        plot
          .append('text')
          .attr('class', 'rotulo-serie halo')
          .attr('x', x + larguraBarra / 2)
          .attr('y', y - profundidade - 8)
          .attr('text-anchor', 'middle')
          .text(`${d.valor}%`);
        plot
          .append('text')
          .attr('class', 'eixo-texto')
          .attr('x', x + larguraBarra / 2)
          .attr('y', base + 18)
          .attr('text-anchor', 'middle')
          .text(d.rotulo);
      });
      plot.append('line').attr('class', 'eixo-linha').attr('x1', 0).attr('x2', larguraPlot).attr('y1', base).attr('y2', base);
      svg.attr('aria-label', 'Barras em 3D com adesão de 42 e 35 por cento. A profundidade exagera a percepção de diferença.');
      return;
    }

    const escalaX = d3.scaleBand().domain(DADOS.map((d) => d.rotulo)).range([0, larguraPlot]).padding(0.45);
    DADOS.forEach((d) => {
      const x = escalaX(d.rotulo);
      const y = escalaY(d.valor);
      plot
        .append('rect')
        .attr('class', `cor-${d.cor}`)
        .attr('x', x)
        .attr('y', y)
        .attr('width', escalaX.bandwidth())
        .attr('height', alturaPlot - y);
      plot
        .append('text')
        .attr('class', 'rotulo-serie halo')
        .attr('x', x + escalaX.bandwidth() / 2)
        .attr('y', y - 7)
        .attr('text-anchor', 'middle')
        .text(`${d.valor}%`);
      plot
        .append('text')
        .attr('class', 'eixo-texto')
        .attr('x', x + escalaX.bandwidth() / 2)
        .attr('y', alturaPlot + 18)
        .attr('text-anchor', 'middle')
        .text(d.rotulo);
    });

    svg.attr(
      'aria-label',
      `${modo === 'truncado' ? 'Barras com eixo truncado em 30 por cento' : 'Barras com eixo em zero'}: intervenção 42 por cento, controle 35 por cento.`,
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
