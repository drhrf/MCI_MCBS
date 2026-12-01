/* binomial.js — Figura 11.2.
 *
 * Distribuição binomial: n tentativas independentes, cada uma com
 * probabilidade p de sucesso. Sliders de n, p e do valor k destacado.
 * Mostra P(X = k), P(X ≤ k), média e desvio-padrão.
 */

import {
  criar,
  criarControle,
  criarLeitura,
  fmt,
  fmtInt,
  fmtPct,
  observarLargura,
} from './_comum.js';
import {
  probabilidadeBinomial,
  probabilidadeBinomialAcumulada,
  resumoBinomial,
} from '../core/probabilidade.js';
import { anunciar } from '../core/a11y.js';

const ALTURA = 330;

export function init(raiz) {
  raiz.innerHTML = '';

  let n = 20;
  let p = 0.6;
  let k = 12;
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const grade = criar('div', 'controles-linha');

  const controleN = criarControle({
    id: 'binomial-n',
    rotulo: 'Tentativas · n',
    min: 5,
    max: 40,
    valor: n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} tentativas`,
    aoMudar: (valor) => {
      n = valor;
      if (k > n) {
        k = n;
        controleK.input.value = String(k);
        controleK.input.max = String(n);
        controleK.atualizar();
      }
      controleK.input.max = String(n);
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controleP = criarControle({
    id: 'binomial-p',
    rotulo: 'Sucesso · p',
    min: 5,
    max: 95,
    passo: 5,
    valor: Math.round(p * 100),
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `${v} por cento`,
    aoMudar: (valor) => {
      p = valor / 100;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controleK = criarControle({
    id: 'binomial-k',
    rotulo: 'k destacado',
    min: 0,
    max: n,
    valor: k,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} sucessos`,
    aoMudar: (valor) => {
      k = valor;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  grade.append(controleN.el, controleP.el, controleK.el);
  controles.appendChild(grade);

  const leitura = criarLeitura(
    [
      { chave: 'pk', rotulo: 'P(X = k)' },
      { chave: 'cdf', rotulo: 'P(X ≤ k)' },
      { chave: 'media', rotulo: 'Média · n·p' },
      { chave: 'dp', rotulo: 'Desvio-padrão' },
    ],
    { classe: 'leitura leitura--quatro leitura--formulas' },
  );

  const grafico = criar('div', 'grafico binomial');
  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A binomial conta sucessos em n tentativas independentes com a mesma probabilidade p. A média é n·p e o desvio-padrão é √(n·p·(1−p)); a forma fica mais simétrica quando p se aproxima de 50%.';

  raiz.append(controles, grafico, leitura.el, nota);

  function resumoFalado() {
    const r = resumoBinomial(n, p);
    return `n ${n}, p ${fmtPct(p * 100, 0)}. P de ${k} sucessos ${fmtPct(probabilidadeBinomial(n, p, k) * 100, 1)}. Média ${fmt(r.media, 1)}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const r = resumoBinomial(n, p);
    const valores = Array.from({ length: n + 1 }, (_, i) => ({
      k: i,
      probabilidade: probabilidadeBinomial(n, p, i),
    }));
    const maior = Math.max(...valores.map((v) => v.probabilidade));
    const margem = { topo: 30, direita: 18, base: 46, esquerda: 52 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'img');

    const escalaX = d3
      .scaleBand()
      .domain(valores.map((v) => v.k))
      .range([0, larguraPlot])
      .padding(0.18);
    const escalaY = d3.scaleLinear().domain([0, maior * 1.12]).range([alturaPlot, 0]);

    const eixoY = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
      .call(d3.axisLeft(escalaY).ticks(4).tickFormat((v) => fmtPct(v * 100, 0)).tickSizeOuter(0));
    eixoY.selectAll('text').attr('class', 'eixo-texto');
    eixoY.selectAll('line').attr('class', 'eixo-linha');
    eixoY.select('.domain').attr('class', 'eixo-linha');

    const passoRotulo = Math.max(1, Math.ceil(n / 10));
    const marcas = valores.filter((v) => v.k === 0 || v.k === n || v.k % passoRotulo === 0).map((v) => v.k);
    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(escalaX).tickValues(marcas).tickSizeOuter(0));
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const xMedia = escalaX(0) + escalaX.step() * r.media + escalaX.bandwidth() / 2;
    plot
      .append('line')
      .attr('class', 'linha-referencia')
      .attr('x1', xMedia)
      .attr('x2', xMedia)
      .attr('y1', 0)
      .attr('y2', alturaPlot);
    plot
      .append('text')
      .attr('class', 'rotulo-referencia halo')
      .attr('x', xMedia + 5)
      .attr('y', 12)
      .text(`média ${fmt(r.media, 1)}`);

    valores.forEach((v) => {
      const x = escalaX(v.k);
      plot
        .append('rect')
        .attr('class', v.k === k ? 'barra-binomial barra-binomial--destaque' : 'barra-binomial')
        .attr('x', x)
        .attr('y', escalaY(v.probabilidade))
        .attr('width', escalaX.bandwidth())
        .attr('height', alturaPlot - escalaY(v.probabilidade));
    });

    const selecionado = valores[k];
    const alturaSelecionada = escalaY(selecionado.probabilidade);
    plot
      .append('text')
      .attr('class', 'rotulo-serie acento-cor halo')
      .attr('x', escalaX(k) + escalaX.bandwidth() / 2)
      .attr('y', Math.max(12, alturaSelecionada - 7))
      .attr('text-anchor', 'middle')
      .text(fmtPct(selecionado.probabilidade * 100, 1));

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 8)
      .attr('text-anchor', 'middle')
      .text('número de sucessos · k');

    svg.attr(
      'aria-label',
      `Binomial com n ${n} e p ${fmtPct(p * 100, 0)}. Média ${fmt(r.media, 1)}; desvio-padrão ${fmt(r.desvioPadrao, 2)}. Probabilidade de ${k} sucessos ${fmtPct(probabilidadeBinomial(n, p, k) * 100, 1)}; probabilidade acumulada ${fmtPct(probabilidadeBinomialAcumulada(n, p, k) * 100, 1)}.`,
    );

    leitura.definir('pk', fmtPct(probabilidadeBinomial(n, p, k) * 100, 1));
    leitura.definir('cdf', fmtPct(probabilidadeBinomialAcumulada(n, p, k) * 100, 1));
    leitura.definir('media', fmt(r.media, 1));
    leitura.definir('dp', fmt(r.desvioPadrao, 2));
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  construir(grafico.clientWidth || 560);
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
