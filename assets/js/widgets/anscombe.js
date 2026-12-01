/* anscombe.js — Figura 10.2.
 *
 * Quarteto de Anscombe (1973): quatro conjuntos com médias, variâncias e
 * correlações praticamente iguais, mas formas completamente diferentes. A
 * caixa mostra ou esconde as retas e as estatísticas idênticas.
 */

import { criar, fmt, observarLargura } from './_comum.js';
import { ANSCOMBE } from './_dados-fase2.js';
import { media, correlacaoPearson, regressaoLinear } from '../core/estatistica.js';

export function init(raiz) {
  raiz.innerHTML = '';

  let mostrar = true;

  const label = criar('label', 'caixa-marcar');
  const caixa = document.createElement('input');
  caixa.type = 'checkbox';
  caixa.checked = true;
  label.append(caixa, document.createTextNode('Mostrar retas e estatísticas'));
  raiz.appendChild(label);

  const grid = criar('div', 'quarteto');
  const cartoes = ANSCOMBE.map((dados) => {
    const item = criar('div', 'quarteto-item');
    item.appendChild(criar('p', 'quarteto-titulo', `Conjunto ${dados.id}`));
    item.appendChild(criar('p', 'quarteto-descricao', dados.descricao));
    const host = criar('div', 'quarteto-grafico');
    const stats = criar('p', 'quarteto-stats');
    item.append(host, stats);
    grid.appendChild(item);

    const reg = regressaoLinear(dados.x, dados.y);
    const r = correlacaoPearson(dados.x, dados.y);
    const statsTexto = `x̄ ${fmt(media(dados.x), 2)} · ȳ ${fmt(media(dados.y), 2)} · r ${fmt(r, 2)}`;
    return { dados, host, stats, reg, statsTexto };
  });

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Quarteto de Anscombe (1973). Os quatro conjuntos têm médias e correlação praticamente iguais, mas o gráfico conta outra história em cada um. As estatísticas resumem, não descrevem a forma.';
  raiz.append(grid, nota);

  function desenharCartao(cartao) {
    const dados = cartao.dados;
    const largura = Math.max(170, Math.floor(cartao.host.clientWidth || 230));
    const altura = 200;
    const margem = { topo: 12, direita: 10, base: 26, esquerda: 28 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = altura - margem.topo - margem.base;

    cartao.host.innerHTML = '';
    const svg = d3
      .select(cartao.host)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('role', 'img');

    const escalaX = d3.scaleLinear().domain([2, 20]).range([0, larguraPlot]);
    const escalaY = d3.scaleLinear().domain([2, 14]).range([alturaPlot, 0]);
    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(escalaX).ticks(3).tickFormat(d3.format('d')).tickSizeOuter(0));
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    const eixoY = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
      .call(d3.axisLeft(escalaY).ticks(3).tickFormat(d3.format('d')).tickSizeOuter(0));
    eixoY.selectAll('text').attr('class', 'eixo-texto');
    eixoY.selectAll('line').attr('class', 'eixo-linha');
    eixoY.select('.domain').attr('class', 'eixo-linha');

    dados.x.forEach((xv, i) => {
      plot
        .append('circle')
        .attr('class', 'ponto-quadrado')
        .attr('cx', escalaX(xv))
        .attr('cy', escalaY(dados.y[i]))
        .attr('r', 2.4);
    });

    if (mostrar && cartao.reg) {
      const x1 = 4;
      const x2 = 14;
      plot
        .append('line')
        .attr('class', 'linha-regressao')
        .attr('x1', escalaX(x1))
        .attr('y1', escalaY(cartao.reg.intercepto + cartao.reg.inclinacao * x1))
        .attr('x2', escalaX(x2))
        .attr('y2', escalaY(cartao.reg.intercepto + cartao.reg.inclinacao * x2));
    }

    cartao.stats.textContent = mostrar ? cartao.statsTexto : '';
    svg.attr(
      'aria-label',
      mostrar
        ? `Conjunto ${dados.id}, ${dados.descricao}. ${cartao.statsTexto}.`
        : `Conjunto ${dados.id}, ${dados.descricao}, sem a reta de regressão.`,
    );
  }

  function desenhar() {
    cartoes.forEach(desenharCartao);
  }

  caixa.addEventListener('change', () => {
    mostrar = caixa.checked;
    desenhar();
  });

  desenhar();
  observarLargura(grid, desenhar);
}
