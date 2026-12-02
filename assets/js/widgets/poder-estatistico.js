/* poder-estatistico.js — Figura 7.1 de Metodologia Científica II.
 *
 * Distribuição da diferença observada entre duas médias sob a hipótese nula
 * (centro em 0) e sob a alternativa (centro em δ), com erro-padrão σ√(2/n).
 * As áreas mostram α (erro tipo I), β (erro tipo II) e o poder. Aproximação
 * normal, a mesma do cálculo de tamanho de amostra da aula.
 */

import { criar, criarControle, criarOpcoes, criarLeitura, fmt, fmtInt, fmtPct, observarLargura } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { zInverso, normalAcumulada } from '../core/rng.js';
import { poderDuasMedias, nPorGrupo } from '../core/inferencia.js';
import { densidadeNormal } from '../core/probabilidade.js';

const ALTURA = 280;

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { delta: 5, sigma: 15, n: 50, alfa: 0.05 };
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const grade = criar('div', 'controles-linha');
  const falar = () => anunciar(resumoFalado());
  const controleDelta = criarControle({
    id: 'poder-delta',
    rotulo: 'Diferença verdadeira · δ',
    min: 0,
    max: 15,
    passo: 0.5,
    valor: estado.delta,
    formatar: (v) => `${fmt(v, 1)} mmHg`,
    aria: (v) => `${fmt(v, 1)} milímetros de mercúrio`,
    aoMudar: (v) => {
      estado.delta = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  const controleSigma = criarControle({
    id: 'poder-sigma',
    rotulo: 'Desvio-padrão · σ',
    min: 5,
    max: 30,
    valor: estado.sigma,
    formatar: (v) => `${fmtInt(v)} mmHg`,
    aria: (v) => `${v} milímetros de mercúrio`,
    aoMudar: (v) => {
      estado.sigma = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  const controleN = criarControle({
    id: 'poder-n',
    rotulo: 'Participantes por grupo · n',
    min: 5,
    max: 300,
    passo: 5,
    valor: estado.n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} por grupo`,
    aoMudar: (v) => {
      estado.n = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  grade.append(controleDelta.el, controleSigma.el, controleN.el);
  const alfa = criarOpcoes({
    rotulo: 'Nível de significância · α',
    opcoes: [
      { valor: '0.01', texto: '0,01' },
      { valor: '0.05', texto: '0,05' },
      { valor: '0.1', texto: '0,10' },
    ],
    valorInicial: '0.05',
    aoMudar: (v) => {
      estado.alfa = Number(v);
      atualizar();
      falar();
    },
  });
  controles.append(grade, alfa.el);

  const grafico = criar('div', 'grafico poder');
  const leitura = criarLeitura(
    [
      { chave: 'ep', rotulo: 'Erro-padrão da diferença' },
      { chave: 'poder', rotulo: 'Poder' },
      { chave: 'beta', rotulo: 'Erro tipo II (beta)' },
      { chave: 'n80', rotulo: 'n por grupo para 80% de poder' },
    ],
    { classe: 'leitura leitura--quatro' },
  );
  const nota = criar('p', 'nota-controlo',
    'Teste bilateral para a diferença de duas médias, com grupos de mesmo tamanho e aproximação normal. As áreas sob a curva da hipótese nula fora das linhas de corte somam α; sob a curva da alternativa, a área entre as linhas é β e o resto é o poder.');

  raiz.append(controles, grafico, leitura.el, nota);

  function calcular() {
    const ep = estado.sigma * Math.sqrt(2 / estado.n);
    const corte = zInverso(1 - estado.alfa / 2) * ep;
    const poder = poderDuasMedias({ delta: estado.delta, sigma: estado.sigma, n: estado.n, alfa: estado.alfa });
    const n80 = estado.delta > 0 ? nPorGrupo({ delta: estado.delta, sigma: estado.sigma, alfa: estado.alfa, poder: 0.8 }) : Infinity;
    return { ep, corte, poder, n80 };
  }

  function resumoFalado() {
    const r = calcular();
    return `Poder ${fmtPct(100 * r.poder, 0)}. Erro-padrão ${fmt(r.ep, 2)} mmHg. Para 80% de poder, ${Number.isFinite(r.n80) ? `${r.n80} por grupo` : 'não há tamanho possível com diferença zero'}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';
    const r = calcular();
    const { ep, corte } = r;
    const d = estado.delta;
    const margem = { topo: 24, direita: 14, base: 40, esquerda: 14 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;

    const minimo = Math.min(-4 * ep, d - 4 * ep);
    const maximo = Math.max(4 * ep, d + 4 * ep);
    const x = d3.scaleLinear().domain([minimo, maximo]).range([0, larguraPlot]);
    const pico = densidadeNormal(0, 0, ep);
    const y = d3.scaleLinear().domain([0, pico * 1.15]).range([alturaPlot, 0]);

    const svg = d3.select(grafico).append('svg').attr('viewBox', `0 0 ${largura} ${ALTURA}`).attr('role', 'img');
    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const pontos = 240;
    const passo = (maximo - minimo) / pontos;
    const curva = (centro) => Array.from({ length: pontos + 1 }, (_, i) => {
      const xv = minimo + i * passo;
      return [xv, densidadeNormal(xv, centro, ep)];
    });
    const area = d3.area().x((p) => x(p[0])).y0(alturaPlot).y1((p) => y(p[1]));
    const linha = d3.line().x((p) => x(p[0])).y((p) => y(p[1]));
    const recorte = (pts, a, b) => pts.filter((p) => p[0] >= a && p[0] <= b);

    const h0 = curva(0);
    const h1 = curva(d);
    plot.append('path').attr('class', 'poder-area poder-area--poder').attr('d', area(recorte(h1, corte, maximo)));
    plot.append('path').attr('class', 'poder-area poder-area--poder').attr('d', area(recorte(h1, minimo, -corte)));
    plot.append('path').attr('class', 'poder-area poder-area--beta').attr('d', area(recorte(h1, -corte, corte)));
    plot.append('path').attr('class', 'poder-area poder-area--alfa').attr('d', area(recorte(h0, corte, maximo)));
    plot.append('path').attr('class', 'poder-area poder-area--alfa').attr('d', area(recorte(h0, minimo, -corte)));
    plot.append('path').attr('class', 'poder-curva poder-curva--h0').attr('d', linha(h0));
    plot.append('path').attr('class', 'poder-curva poder-curva--h1').attr('d', linha(h1));

    [-corte, corte].forEach((c) => {
      if (c < minimo || c > maximo) return;
      plot.append('line').attr('class', 'linha-referencia').attr('x1', x(c)).attr('x2', x(c)).attr('y1', 0).attr('y2', alturaPlot);
    });
    plot.append('text').attr('class', 'rotulo-referencia halo').attr('x', x(corte) + 4).attr('y', 10).text(`corte ${fmt(corte, 1)}`);

    plot.append('text').attr('class', 'rotulo-serie halo').attr('x', x(0)).attr('y', y(pico) - 6).attr('text-anchor', 'middle').text('H₀: δ = 0');
    if (d > 0.6 * ep) {
      plot.append('text').attr('class', 'rotulo-serie poder-rotulo-h1 halo').attr('x', x(d)).attr('y', y(pico) - 6).attr('text-anchor', 'middle').text(`H₁: δ = ${fmt(d, 1)}`);
    }

    const eixo = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(x).ticks(largura < 420 ? 5 : 9).tickFormat((v) => fmt(v, 0)).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');
    svg.append('text').attr('class', 'eixo-titulo').attr('x', margem.esquerda + larguraPlot / 2).attr('y', ALTURA - 6).attr('text-anchor', 'middle').text('diferença observada entre as médias (mmHg)');

    svg.attr('aria-label', `Curvas da diferença observada sob a hipótese nula e sob a alternativa com δ de ${fmt(d, 1)} mmHg. Erro-padrão ${fmt(ep, 2)}; linhas de corte em ±${fmt(corte, 1)}; poder ${fmtPct(100 * r.poder, 0)}.`);

    leitura.definir('ep', `${fmt(ep, 2)} mmHg`);
    leitura.definir('poder', fmtPct(100 * r.poder, 1));
    leitura.definir('beta', fmtPct(100 * (1 - r.poder), 1));
    leitura.definir('n80', Number.isFinite(r.n80) ? fmtInt(r.n80) : '—');
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  construir(grafico.clientWidth || 560);
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}

/* Exposto para o validador: poder bilateral pela aproximação normal. */
export function poderAproximado({ delta, sigma, n, alfa }) {
  const ep = sigma * Math.sqrt(2 / n);
  const z = zInverso(1 - alfa / 2);
  return normalAcumulada(delta / ep - z) + normalAcumulada(-delta / ep - z);
}
