/* mesma-media-dispersao.js — Figura 8.1.
 *
 * Duas unidades com a mesma média de pressão (135 mmHg), mas com desvios-
 * padrão diferentes. O slider do DP da unidade B mostra que a média sozinha
 * não informa o quanto os pacientes variam.
 *
 * Os valores são padronizados para que a média amostral seja exatamente 135
 * e o desvio-padrão amostral seja exatamente o valor escolhido.
 */

import {
  criar,
  criarControle,
  criarControleSemente,
  criarLeitura,
  fmt,
  observarLargura,
} from './_comum.js';
import { novoGerador, media, desvioPadraoAmostral } from '../core/rng.js';
import { anunciar } from '../core/a11y.js';

const N = 60;
const MEDIA = 135;
const ALTURA = 280;

function serieNormal(seed, n, desvio) {
  const rng = novoGerador(seed);
  const z = Array.from({ length: n }, () => rng.normal(0, 1));
  const m = media(z);
  const s = desvioPadraoAmostral(z);
  return z.map((valor) => MEDIA + ((valor - m) / s) * desvio);
}

function jitter(seed, n) {
  const rng = novoGerador(seed);
  return Array.from({ length: n }, () => rng.uniforme(-14, 14));
}

export function init(raiz) {
  raiz.innerHTML = '';

  let seed = 2026;
  let desvioB = 12;
  let larguraAtual = 0;

  const controles = criar('div', 'controles');

  const controleDesvio = criarControle({
    id: 'dispersao-dpb',
    rotulo: 'Desvio-padrão da unidade B',
    min: 1,
    max: 25,
    passo: 1,
    valor: desvioB,
    formatar: (v) => `${fmt(v, 0)} mmHg`,
    aria: (v) => `${v} milímetros de mercúrio`,
    aoMudar: (v) => {
      desvioB = v;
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
    'As duas unidades têm média 135 mmHg por construção. A unidade A tem DP fixo de 4 mmHg; a unidade B tem o DP que você escolher.';

  controles.append(controleDesvio.el, controleSemente.el, ajuda);

  const grafico = criar('div', 'grafico');

  const leitura = criarLeitura(
    [
      { chave: 'mediaA', rotulo: 'Média A (mmHg)', inicial: fmt(MEDIA, 1) },
      { chave: 'dpA', rotulo: 'DP A (mmHg)', inicial: '4,0' },
      { chave: 'mediaB', rotulo: 'Média B (mmHg)', inicial: fmt(MEDIA, 1) },
      { chave: 'dpB', rotulo: 'DP B (mmHg)' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Amostras simuladas de 60 pacientes em cada unidade. A média é fixada em 135 para isolar a diferença de dispersão.';

  raiz.append(controles, grafico, leitura.el, nota);

  function resumoFalado() {
    return `Unidade A com média 135 e DP 4; unidade B com média 135 e DP ${desvioB}. A unidade B é mais dispersa quando o DP é maior, mas as médias são iguais.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const dadosA = serieNormal(`${seed}|A`, N, 4);
    const dadosB = serieNormal(`${seed}|B`, N, desvioB);
    const jitA = jitter(`${seed}|jA`, N);
    const jitB = jitter(`${seed}|jB`, N);
    const dpA = desvioPadraoAmostral(dadosA);
    const dpB = desvioPadraoAmostral(dadosB);

    leitura.definir('mediaA', fmt(media(dadosA), 1));
    leitura.definir('dpA', fmt(dpA, 1));
    leitura.definir('mediaB', fmt(media(dadosB), 1));
    leitura.definir('dpB', fmt(dpB, 1));

    const margem = { topo: 34, direita: 18, base: 48, esquerda: 112 };
    const altura = ALTURA;
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = altura - margem.topo - margem.base;
    const escalaX = d3.scaleLinear().domain([40, 230]).range([0, larguraPlot]);
    const yA = 70;
    const yB = 160;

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
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat(d3.format('d')).tickSizeOuter(0));
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', altura - 8)
      .attr('text-anchor', 'middle')
      .text('pressão sistólica (mmHg)');

    // rótulos das unidades na margem esquerda
    const rotuloA = plot.append('text').attr('class', 'rotulo-serie').attr('x', -10).attr('y', yA - 5).attr('text-anchor', 'end');
    rotuloA.append('tspan').attr('x', -10).text('Unidade A');
    rotuloA.append('tspan').attr('x', -10).attr('dy', 13).text(`DP ${fmt(dpA, 1)}`);

    const rotuloB = plot.append('text').attr('class', 'rotulo-serie').attr('x', -10).attr('y', yB - 5).attr('text-anchor', 'end');
    rotuloB.append('tspan').attr('x', -10).text('Unidade B');
    rotuloB.append('tspan').attr('x', -10).attr('dy', 13).text(`DP ${fmt(dpB, 1)}`);

    // linha da média comum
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
      .attr('x', escalaX(MEDIA) + 6)
      .attr('y', 14)
      .text(`média ${fmt(MEDIA, 1)}`);

    const grupoA = plot.append('g');
    const grupoB = plot.append('g');

    dadosA.forEach((valor, i) => {
      grupoA
        .append('circle')
        .attr('class', 'nuvem-ponto cor-azul')
        .attr('cx', escalaX(valor))
        .attr('cy', yA + jitA[i])
        .attr('r', 2.7);
    });

    dadosB.forEach((valor, i) => {
      grupoB
        .append('rect')
        .attr('class', 'nuvem-ponto cor-verde')
        .attr('x', escalaX(valor) - 2.2)
        .attr('y', yB + jitB[i] - 2.2)
        .attr('width', 4.4)
        .attr('height', 4.4);
    });

    svg.attr(
      'aria-label',
      `Gráfico de pontos de duas unidades com média 135. Unidade A, desvio-padrão ${fmt(dpA, 1)}. Unidade B, desvio-padrão ${fmt(dpB, 1)}. A unidade B é mais dispersa; a média é a mesma.`,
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
