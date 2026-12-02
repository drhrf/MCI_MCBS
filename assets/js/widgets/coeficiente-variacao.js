/* coeficiente-variacao.js — Figura 8.5.
 *
 * Compara a variabilidade relativa de duas grandezas em escalas diferentes:
 * peso de recém-nascidos (média 3,2 kg) e peso de adultos (média 70 kg).
 * As curvas são normais com média 1 e desvio-padrão igual ao CV de cada
 * grupo, colocando as duas na mesma escala relativa.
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
import { EXEMPLO_CV } from './_dados-fase2.js';

const ALTURA = 290;

function densidadeNormal(x, media, dp) {
  return Math.exp(-0.5 * ((x - media) / dp) ** 2) / (dp * Math.sqrt(2 * Math.PI));
}

export function init(raiz) {
  raiz.innerHTML = '';

  let dpRecem = EXEMPLO_CV.recemNascido.dp;
  let dpAdulto = EXEMPLO_CV.adulto.dp;
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const controleRecem = criarControle({
    id: 'cv-recem',
    rotulo: 'DP dos recém-nascidos',
    min: 0.1,
    max: 1,
    passo: 0.05,
    valor: dpRecem,
    formatar: (v) => `${fmt(v, 2)} kg`,
    aria: (v) => `${fmt(v, 2)} quilogramas`,
    aoMudar: (v) => {
      dpRecem = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controleAdulto = criarControle({
    id: 'cv-adulto',
    rotulo: 'DP dos adultos',
    min: 1,
    max: 20,
    passo: 0.5,
    valor: dpAdulto,
    formatar: (v) => `${fmt(v, 1)} kg`,
    aria: (v) => `${fmt(v, 1)} quilogramas`,
    aoMudar: (v) => {
      dpAdulto = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent =
    'Médias fixas: 3,2 kg para recém-nascidos e 70 kg para adultos. O CV é o desvio-padrão dividido pela média; ele não tem unidade, então pode ser comparado entre as duas escalas.';

  controles.append(controleRecem.el, controleAdulto.el, ajuda);

  const grafico = criar('div', 'grafico');

  const leitura = criarLeitura(
    [
      { chave: 'cvRecem', rotulo: 'CV recém-nascidos' },
      { chave: 'cvAdulto', rotulo: 'CV adultos' },
      { chave: 'dpRecem', rotulo: 'DP recém-nascidos' },
      { chave: 'dpAdulto', rotulo: 'DP adultos' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'O CV é útil para comparar variabilidade relativa entre grandezas positivas de escalas diferentes. Ele não substitui o desvio-padrão quando a pergunta é sobre a magnitude absoluta.';

  raiz.append(controles, grafico, leitura.el, nota);

  function resumoFalado() {
    return `CV dos recém-nascidos ${fmtPct((dpRecem / EXEMPLO_CV.recemNascido.media) * 100, 1)}; CV dos adultos ${fmtPct((dpAdulto / EXEMPLO_CV.adulto.media) * 100, 1)}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const cvRecem = dpRecem / EXEMPLO_CV.recemNascido.media;
    const cvAdulto = dpAdulto / EXEMPLO_CV.adulto.media;

    leitura.definir('cvRecem', fmtPct(cvRecem * 100, 1));
    leitura.definir('cvAdulto', fmtPct(cvAdulto * 100, 1));
    leitura.definir('dpRecem', `${fmt(dpRecem, 2)} kg`);
    leitura.definir('dpAdulto', `${fmt(dpAdulto, 1)} kg`);

    const margem = { topo: 30, direita: 18, base: 46, esquerda: 20 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;
    const xMin = 0.4;
    const xMax = 1.6;
    const pontos = d3.range(xMin, xMax + 0.005, 0.005);
    const densRecem = pontos.map((x) => densidadeNormal(x, 1, cvRecem));
    const densAdulto = pontos.map((x) => densidadeNormal(x, 1, cvAdulto));
    const maxDens = Math.max(...densRecem, ...densAdulto) * 1.1;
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
      .call(
        d3
          .axisBottom(escalaX)
          .tickValues([0.4, 0.6, 0.8, 1, 1.2, 1.4, 1.6])
          .tickFormat((v) => fmt(v, 1))
          .tickSizeOuter(0),
      );
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 8)
      .attr('text-anchor', 'middle')
      .text('valor ÷ média');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda)
      .attr('y', 16)
      .text('densidade relativa');

    plot
      .append('line')
      .attr('class', 'linha-referencia')
      .attr('x1', escalaX(1))
      .attr('x2', escalaX(1))
      .attr('y1', 0)
      .attr('y2', alturaPlot);

    plot
      .append('text')
      .attr('class', 'rotulo-referencia halo')
      .attr('x', escalaX(1) + 5)
      .attr('y', alturaPlot - 6)
      .text('média = 1');

    plot
      .append('path')
      .attr('class', 'linha-normal linha-normal--azul')
      .attr(
        'd',
        d3
          .line()
          .x((d, i) => escalaX(pontos[i]))
          .y((d) => escalaY(d))(densRecem),
      );

    plot
      .append('path')
      .attr('class', 'linha-normal linha-normal--verde')
      .attr(
        'd',
        d3
          .line()
          .x((d, i) => escalaX(pontos[i]))
          .y((d) => escalaY(d))(densAdulto),
      );

    const yRecem = escalaY(densidadeNormal(1, 1, cvRecem));
    const yAdulto = escalaY(densidadeNormal(1, 1, cvAdulto));

    const rotuloRecem = plot
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', escalaX(1) + 10)
      .attr('y', Math.max(14, yRecem - 20));
    rotuloRecem.append('tspan').attr('x', escalaX(1) + 10).text('recém-nascidos');
    rotuloRecem
      .append('tspan')
      .attr('x', escalaX(1) + 10)
      .attr('dy', 12)
      .text(`contínua · CV ${fmtPct(cvRecem * 100, 1)}`);

    const rotuloAdulto = plot
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .attr('x', escalaX(1) - 10)
      .attr('y', Math.max(14, yAdulto - 20))
      .attr('text-anchor', 'end');
    rotuloAdulto.append('tspan').attr('x', escalaX(1) - 10).text('adultos');
    rotuloAdulto
      .append('tspan')
      .attr('x', escalaX(1) - 10)
      .attr('dy', 12)
      .text(`tracejada · CV ${fmtPct(cvAdulto * 100, 1)}`);

    svg.attr(
      'aria-label',
      `Curvas de variabilidade relativa. Recém-nascidos: CV ${fmtPct(cvRecem * 100, 1)}. Adultos: CV ${fmtPct(cvAdulto * 100, 1)}. Ambas as médias foram normalizadas para 1.`,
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
