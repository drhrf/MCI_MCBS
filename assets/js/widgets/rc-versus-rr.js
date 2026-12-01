/* rc-versus-rr.js — Figura 9.3.
 *
 * Com uma razão de riscos fixa de 2, a razão de chances (OR) se aproxima do
 * RR quando o desfecho é raro e se afasta quando o desfecho é comum. O slider
 * muda o risco no grupo não exposto.
 */

import {
  criar,
  criarControle,
  criarLeitura,
  fmt,
  fmtPct,
  observarLargura,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';

const RR = 2;
const ALTURA = 290;

export function init(raiz) {
  raiz.innerHTML = '';

  let riscoNaoExposto = 0.1;
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const controleRisco = criarControle({
    id: 'rcrr-risco',
    rotulo: 'Risco no grupo não exposto',
    min: 1,
    max: 40,
    passo: 1,
    valor: Math.round(riscoNaoExposto * 100),
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `${v} por cento`,
    aoMudar: (v) => {
      riscoNaoExposto = v / 100;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent =
    'A razão de riscos está fixa em 2,00. O que muda é o risco basal: quanto mais comum o desfecho, mais a razão de chances se afasta da razão de riscos.';

  controles.append(controleRisco.el, ajuda);

  const grafico = criar('div', 'grafico');
  const leitura = criarLeitura(
    [
      { chave: 'riscoNao', rotulo: 'Risco não exposto' },
      { chave: 'riscoExp', rotulo: 'Risco exposto' },
      { chave: 'rr', rotulo: 'Razão de riscos (RR)', inicial: fmt(RR, 2) },
      { chave: 'or', rotulo: 'Razão de chances (OR)' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Com desfechos raros (abaixo de 10%), OR e RR ficam próximos. Com desfechos comuns, a OR pode exagerar a associação. O caso-controle estima OR porque não mede a incidência na população.';

  raiz.append(controles, grafico, leitura.el, nota);

  function medidas(p0) {
    const p1 = Math.min(1, RR * p0);
    const or = (p1 / (1 - p1)) / (p0 / (1 - p0));
    return { p0, p1, or };
  }

  function resumoFalado() {
    const m = medidas(riscoNaoExposto);
    return `Risco não exposto ${fmtPct(m.p0 * 100, 0)}; risco exposto ${fmtPct(m.p1 * 100, 0)}; RR ${fmt(RR, 2)}; OR ${fmt(m.or, 2)}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const atual = medidas(riscoNaoExposto);
    leitura.definir('riscoNao', fmtPct(atual.p0 * 100, 0));
    leitura.definir('riscoExp', fmtPct(atual.p1 * 100, 0));
    leitura.definir('or', fmt(atual.or, 2));

    const margem = { topo: 30, direita: 70, base: 46, esquerda: 42 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;
    const escalaX = d3.scaleLinear().domain([0, 0.4]).range([0, larguraPlot]);
    const escalaY = d3.scaleLinear().domain([1, 7]).range([alturaPlot, 0]);
    const pontos = d3.range(0.01, 0.4005, 0.005).map((p0) => medidas(p0));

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
      .call(
        d3
          .axisBottom(escalaX)
          .tickValues([0, 0.1, 0.2, 0.3, 0.4])
          .tickFormat((v) => fmtPct(v * 100, 0))
          .tickSizeOuter(0),
      );
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    const eixoY = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
      .call(d3.axisLeft(escalaY).ticks(6).tickFormat((v) => fmt(v, 0)).tickSizeOuter(0));
    eixoY.selectAll('text').attr('class', 'eixo-texto');
    eixoY.selectAll('line').attr('class', 'eixo-linha');
    eixoY.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 8)
      .attr('text-anchor', 'middle')
      .text('risco no grupo não exposto');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('transform', `translate(12,${margem.topo + alturaPlot / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .text('razão (OR ou RR)');

    plot
      .append('line')
      .attr('class', 'linha-referencia')
      .attr('x1', 0)
      .attr('x2', larguraPlot)
      .attr('y1', escalaY(RR))
      .attr('y2', escalaY(RR));
    plot
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', 4)
      .attr('y', escalaY(RR) - 5)
      .text('RR = 2,00 (fixo)');

    plot
      .append('path')
      .attr('class', 'traco-media traco-azul')
      .attr(
        'd',
        d3
          .line()
          .x((d) => escalaX(d.p0))
          .y((d) => escalaY(d.or))(pontos),
      );

    plot
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', larguraPlot + 8)
      .attr('y', escalaY(medidas(0.4).or) + 4)
      .text('OR');

    // guia e ponto atual
    plot
      .append('line')
      .attr('class', 'linha-referencia--suave')
      .attr('x1', escalaX(atual.p0))
      .attr('x2', escalaX(atual.p0))
      .attr('y1', 0)
      .attr('y2', alturaPlot);

    plot
      .append('circle')
      .attr('class', 'acento-cor')
      .attr('cx', escalaX(atual.p0))
      .attr('cy', escalaY(atual.or))
      .attr('r', 4.5);

    const ancorarFim = escalaX(atual.p0) > larguraPlot * 0.7;
    plot
      .append('text')
      .attr('class', 'rotulo-serie acento-cor halo')
      .attr('x', escalaX(atual.p0) + (ancorarFim ? -8 : 8))
      .attr('y', Math.max(12, escalaY(atual.or) - 10))
      .attr('text-anchor', ancorarFim ? 'end' : 'start')
      .text(`OR = ${fmt(atual.or, 2)}`);

    svg.attr(
      'aria-label',
      `Risco no não exposto ${fmtPct(atual.p0 * 100, 0)}. Risco no exposto ${fmtPct(atual.p1 * 100, 0)}. RR fixo ${fmt(RR, 2)}; OR ${fmt(atual.or, 2)}.`,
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
