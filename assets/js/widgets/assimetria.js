/* assimetria.js — Figura 7.3.
 *
 * Um slider muda a assimetria de uma amostra simulada de tempos de
 * internação; a média e a mediana são marcadas no histograma. A semente
 * mantém o mesmo conjunto de números enquanto só a assimetria muda.
 */

import {
  criar,
  criarControle,
  criarControleSemente,
  criarLeitura,
  fmt,
  fmtInt,
  fmtSinal,
  observarLargura,
} from './_comum.js';
import { media, mediana, moda } from '../core/estatistica.js';
import { anunciar } from '../core/a11y.js';
import { gerarValoresAssimetricos } from './_dados-fase2.js';

const N_AMOSTRA = 240;
const N_BINS = 30;

export function init(raiz) {
  raiz.innerHTML = '';

  let seed = 2026;
  let sigma = 0.6;
  let larguraAtual = 0;
  let refs = null;

  const controles = criar('div', 'controles');

  const controleSigma = criarControle({
    id: 'assimetria-sigma',
    rotulo: 'Assimetria',
    min: 0.15,
    max: 1.2,
    passo: 0.05,
    valor: sigma,
    formatar: (v) => fmt(v, 2),
    aria: (v) => `${fmt(v, 2)} de 1,2`,
    aoMudar: (v) => {
      sigma = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controleSemente = criarControleSemente({
    valor: seed,
    aoMudar: (nova) => {
      seed = nova;
      atualizar();
      anunciar(`Nova amostra com semente ${nova}. ${resumoFalado()}`);
    },
  });

  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent =
    'Quanto maior o valor, mais longa é a cauda à direita. A mediana fica perto do miolo; a média é puxada pelos valores altos.';

  controles.append(controleSigma.el, controleSemente.el, ajuda);

  const grafico = criar('div', 'grafico');
  const leitura = criarLeitura([
    { chave: 'media', rotulo: 'Média (dias)' },
    { chave: 'mediana', rotulo: 'Mediana (dias)' },
    { chave: 'diferenca', rotulo: 'Média − mediana' },
    { chave: 'n', rotulo: 'Amostra', inicial: fmtInt(N_AMOSTRA) },
  ]);
  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Amostra simulada de 240 tempos de internação. Com a mesma semente, mudar a assimetria deforma os mesmos valores; o botão “nova semente” sorteia outro conjunto.';

  raiz.append(controles, grafico, leitura.el, nota);

  function valores() {
    return gerarValoresAssimetricos({ semente: seed, sigma, n: N_AMOSTRA, escala: 10 });
  }

  function resumoFalado() {
    const v = valores();
    return `Média ${fmt(media(v), 1)} dias e mediana ${fmt(mediana(v), 1)} dias.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const v = valores();
    const m = media(v);
    const md = mediana(v);
    const mo = moda(v);
    const variacao = m - md;

    leitura.definir('media', fmt(m, 1));
    leitura.definir('mediana', fmt(md, 1));
    leitura.definir('diferenca', fmtSinal(variacao, 1));

    const maximo = Math.max(...v);
    const xMax = Math.max(15, Math.ceil((maximo * 1.08) / 5) * 5);
    const larguraBin = xMax / N_BINS;
    const bins = Array.from({ length: N_BINS }, (_, i) => ({
      x0: i * larguraBin,
      x1: (i + 1) * larguraBin,
      contagem: 0,
    }));
    v.forEach((valor) => {
      const indice = Math.min(N_BINS - 1, Math.floor(valor / larguraBin));
      bins[indice].contagem += 1;
    });

    const margem = { topo: 36, direita: 16, base: 48, esquerda: 42 };
    const altura = 300;
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = altura - margem.topo - margem.base;
    const escalaX = d3.scaleLinear().domain([0, xMax]).range([0, larguraPlot]);
    const maxContagem = Math.max(...bins.map((b) => b.contagem));
    const escalaY = d3.scaleLinear().domain([0, maxContagem * 1.1]).range([alturaPlot, 0]).nice();

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('role', 'img');

    const plot = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat(fmtInt).tickSizeOuter(0));
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    const eixoY = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
      .call(d3.axisLeft(escalaY).ticks(4).tickFormat(fmtInt).tickSizeOuter(0));
    eixoY.selectAll('text').attr('class', 'eixo-texto');
    eixoY.selectAll('line').attr('class', 'eixo-linha');
    eixoY.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda)
      .attr('y', 16)
      .text('frequência');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', altura - 8)
      .attr('text-anchor', 'middle')
      .text('tempo de internação (dias)');

    plot
      .append('g')
      .selectAll('rect')
      .data(bins)
      .join('rect')
      .attr('class', 'barra')
      .attr('x', (d) => escalaX(d.x0) + 0.3)
      .attr('width', (d) => Math.max(1, escalaX(d.x1) - escalaX(d.x0) - 0.6))
      .attr('y', (d) => escalaY(d.contagem))
      .attr('height', (d) => alturaPlot - escalaY(d.contagem));

    // linhas da média e da mediana
    plot
      .append('line')
      .attr('class', 'linha-media')
      .attr('x1', escalaX(m))
      .attr('x2', escalaX(m))
      .attr('y1', 0)
      .attr('y2', alturaPlot);

    plot
      .append('line')
      .attr('class', 'linha-mediana')
      .attr('x1', escalaX(md))
      .attr('x2', escalaX(md))
      .attr('y1', 0)
      .attr('y2', alturaPlot);

    const rotuloMedia = svg
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', margem.esquerda + escalaX(m) + 6)
      .attr('y', 15)
      .attr('text-anchor', 'start');
    rotuloMedia.text(`média ${fmt(m, 1)}`);

    const rotuloMediana = svg
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', margem.esquerda + escalaX(md) - 6)
      .attr('y', 28)
      .attr('text-anchor', 'end');
    rotuloMediana.text(`mediana ${fmt(md, 1)}`);

    const modoTexto = mo.length
      ? `moda ${mo.map((valor) => fmtInt(valor)).join(' e ')}`
      : 'sem moda';
    svg.attr(
      'aria-label',
      `Histograma de ${N_AMOSTRA} tempos de internação. Média ${fmt(m, 1)}, mediana ${fmt(md, 1)}, ${modoTexto}. A distribuição se alonga à direita e a média ultrapassa a mediana.`,
    );

    refs = { svg, escalaX, escalaY, largura, altura };
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  construir(grafico.clientWidth || 560);

  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
