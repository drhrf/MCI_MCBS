/* cobertura-ic.js — Figura 7.3 de Metodologia Científica II.
 *
 * Cem amostras da pressão sistólica de uma população com μ = 120 mmHg e
 * σ = 15 mmHg. Para cada amostra, o intervalo de confiança da média pela t.
 * Os intervalos que não contêm μ ficam em destaque; um contador acumula os
 * lotes sorteados.
 */

import {
  criar,
  criarBotao,
  criarControle,
  criarOpcoes,
  criarControleSemente,
  criarLeitura,
  fmt,
  fmtInt,
  observarLargura,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { novoGerador, media, desvioPadraoAmostral } from '../core/rng.js';
import { tQuantil } from '../core/inferencia.js';

export const MU = 120;
export const SIGMA = 15;
export const AMOSTRAS = 100;

/** Um lote de intervalos: cada amostra tem n valores N(μ, σ). */
export function loteDeIntervalos({ n, confianca, semente, lote }) {
  const rng = novoGerador(`cobertura|${n}|${semente}|${lote}`);
  const t = tQuantil(1 - (1 - confianca / 100) / 2, n - 1);
  return Array.from({ length: AMOSTRAS }, () => {
    const valores = Array.from({ length: n }, () => rng.normal(MU, SIGMA));
    const m = media(valores);
    const meia = (t * desvioPadraoAmostral(valores)) / Math.sqrt(n);
    return { m, li: m - meia, ls: m + meia, cobre: m - meia <= MU && MU <= m + meia };
  });
}

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { n: 20, confianca: 95, semente: 2026, lote: 0 };
  const acumulado = { lotes: 0, cobrem: 0 };
  let larguraAtual = 0;
  let atual = [];

  const controles = criar('div', 'controles');
  const controleN = criarControle({
    id: 'cobertura-n',
    rotulo: 'Tamanho de cada amostra · n',
    min: 5,
    max: 100,
    passo: 5,
    valor: estado.n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} pessoas por amostra`,
    aoMudar: (v) => {
      estado.n = v;
      reiniciarAcumulado();
      sortear(false);
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  const confianca = criarOpcoes({
    rotulo: 'Nível de confiança',
    opcoes: [
      { valor: '90', texto: '90%' },
      { valor: '95', texto: '95%' },
      { valor: '99', texto: '99%' },
    ],
    valorInicial: '95',
    aoMudar: (v) => {
      estado.confianca = Number(v);
      reiniciarAcumulado();
      sortear(true);
    },
  });
  const acoes = criar('div', 'acoes');
  const novo = criarBotao('Sortear mais 100 amostras', { classe: 'botao botao--acento' });
  novo.addEventListener('click', () => {
    estado.lote += 1;
    sortear(true);
  });
  acoes.appendChild(novo);
  const semente = criarControleSemente({
    valor: estado.semente,
    aoMudar: (v) => {
      estado.semente = v;
      estado.lote = 0;
      reiniciarAcumulado();
      sortear(true);
    },
  });
  controles.append(controleN.el, confianca.el, acoes, semente.el);

  const grafico = criar('div', 'grafico cobertura');
  const leitura = criarLeitura(
    [
      { chave: 'cobrem', rotulo: 'Contêm a média verdadeira' },
      { chave: 'largura', rotulo: 'Largura média' },
      { chave: 'acumulado', rotulo: 'Acumulado' },
    ],
    { classe: 'leitura leitura--tres' },
  );
  const nota = criar('p', 'nota-controlo',
    'População simulada com μ = 120 mmHg e σ = 15 mmHg. Cada linha é o intervalo de confiança da média de uma amostra, calculado pela t; os que não alcançam μ ficam em destaque.');

  raiz.append(controles, grafico, leitura.el, nota);

  function reiniciarAcumulado() {
    acumulado.lotes = 0;
    acumulado.cobrem = 0;
  }

  function resumoFalado() {
    const cobrem = atual.filter((i) => i.cobre).length;
    return `${cobrem} de ${AMOSTRAS} intervalos contêm a média verdadeira.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';
    const passoY = largura < 420 ? 3.4 : 4;
    const margem = { topo: 18, direita: 12, base: 40, esquerda: 12 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = AMOSTRAS * passoY;
    const altura = margem.topo + alturaPlot + margem.base;

    const svg = d3.select(grafico).append('svg').attr('viewBox', `0 0 ${largura} ${altura}`).attr('role', 'img');
    const x = d3.scaleLinear().domain([90, 150]).range([0, larguraPlot]);
    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
    const limitar = (v) => Math.max(90, Math.min(150, v));

    atual.forEach((intervalo, i) => {
      const yv = i * passoY + passoY / 2;
      plot
        .append('line')
        .attr('class', intervalo.cobre ? 'cobertura-ic' : 'cobertura-ic cobertura-ic--erra')
        .attr('x1', x(limitar(intervalo.li)))
        .attr('x2', x(limitar(intervalo.ls)))
        .attr('y1', yv)
        .attr('y2', yv);
      if (!intervalo.cobre) {
        plot.append('circle').attr('class', 'cobertura-ponto--erra').attr('cx', x(limitar(intervalo.m))).attr('cy', yv).attr('r', 2.4);
      }
    });
    plot.append('line').attr('class', 'linha-referencia').attr('x1', x(MU)).attr('x2', x(MU)).attr('y1', -6).attr('y2', alturaPlot);
    plot.append('text').attr('class', 'rotulo-referencia halo').attr('x', x(MU) + 4).attr('y', -6).text('μ = 120');

    const eixo = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot + 4})`)
      .call(d3.axisBottom(x).ticks(largura < 420 ? 6 : 12).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');
    svg.append('text').attr('class', 'eixo-titulo').attr('x', margem.esquerda + larguraPlot / 2).attr('y', altura - 6).attr('text-anchor', 'middle').text('pressão sistólica média da amostra e seu intervalo (mmHg)');

    const cobrem = atual.filter((i) => i.cobre).length;
    svg.attr('aria-label', `${AMOSTRAS} intervalos de ${estado.confianca}% com n ${estado.n}; ${cobrem} contêm a média verdadeira de 120 mmHg.`);
  }

  function sortear(falar) {
    atual = loteDeIntervalos(estado);
    const cobrem = atual.filter((i) => i.cobre).length;
    acumulado.lotes += 1;
    acumulado.cobrem += cobrem;
    const larguraMedia = atual.reduce((s, i) => s + (i.ls - i.li), 0) / AMOSTRAS;
    construir(larguraAtual || grafico.clientWidth || 560);
    leitura.definir('cobrem', `${cobrem} de ${AMOSTRAS}`);
    leitura.definir('largura', `${fmt(larguraMedia, 1)} mmHg`);
    leitura.definir('acumulado', `${fmtInt(acumulado.cobrem)} de ${fmtInt(acumulado.lotes * AMOSTRAS)}`);
    if (falar) anunciar(resumoFalado());
  }

  sortear(false);
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
