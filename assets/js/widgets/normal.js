/* normal.js — Figura 11.3.
 *
 * Curva normal com média e desvio ajustáveis; dois limites delimitam a área
 * sombreada e as probabilidades. Também exibe a regra 68–95–99,7.
 */

import {
  criar,
  criarControle,
  criarLeitura,
  fmt,
  fmtPct,
  observarLargura,
} from './_comum.js';
import { probabilidadeNormalEntre, densidadeNormal } from '../core/probabilidade.js';
import { anunciar } from '../core/a11y.js';

const ALTURA = 330;

export function init(raiz) {
  raiz.innerHTML = '';

  let mu = 100;
  let sigma = 15;
  let limiteA = 85;
  let limiteB = 115;
  let larguraAtual = 0;
  let arrastando = null;
  let escalaXAtual = null;
  const margemPlot = { topo: 26, direita: 18, base: 42, esquerda: 44 };

  const controles = criar('div', 'controles');
  const gradeMedia = criar('div', 'controles-linha');

  const controleMu = criarControle({
    id: 'normal-mu',
    rotulo: 'Média μ',
    min: 60,
    max: 140,
    valor: mu,
    formatar: (v) => fmt(v, 0),
    aria: (v) => `média ${v}`,
    aoMudar: (valor) => {
      mu = valor;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controleSigma = criarControle({
    id: 'normal-sigma',
    rotulo: 'Desvio σ',
    min: 5,
    max: 25,
    valor: sigma,
    formatar: (v) => fmt(v, 0),
    aria: (v) => `desvio-padrão ${v}`,
    aoMudar: (valor) => {
      sigma = valor;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  gradeMedia.append(controleMu.el, controleSigma.el);

  const gradeLimites = criar('div', 'controles-linha');
  const controleA = criarControle({
    id: 'normal-a',
    rotulo: 'Limite a',
    min: 0,
    max: 200,
    valor: limiteA,
    formatar: (v) => fmt(v, 0),
    aria: (v) => `limite a em ${v}`,
    aoMudar: (valor) => {
      limiteA = valor;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  const controleB = criarControle({
    id: 'normal-b',
    rotulo: 'Limite b',
    min: 0,
    max: 200,
    valor: limiteB,
    formatar: (v) => fmt(v, 0),
    aria: (v) => `limite b em ${v}`,
    aoMudar: (valor) => {
      limiteB = valor;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  gradeLimites.append(controleA.el, controleB.el);

  controles.append(gradeMedia, gradeLimites);

  const leitura = criarLeitura(
    [
      { chave: 'entre', rotulo: 'P(a ≤ X ≤ b)' },
      { chave: 'abaixo', rotulo: 'P(X < a)' },
      { chave: 'acima', rotulo: 'P(X > b)' },
    ],
    { classe: 'leitura leitura--tres leitura--formulas' },
  );

  const regra = criar('dl', 'normal-regra');
  const grafico = criar('div', 'grafico normal');
  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A área sob a curva corresponde à probabilidade. Arraste os dois limites na figura ou use os controles; a regra 68–95–99,7 vale para qualquer normal, mas depende de μ e σ.';

  raiz.append(controles, grafico, leitura.el, regra, nota);

  function ordemLimites() {
    return limiteA <= limiteB
      ? { menor: limiteA, maior: limiteB }
      : { menor: limiteB, maior: limiteA };
  }

  function resumoFalado() {
    const { menor, maior } = ordemLimites();
    const p = probabilidadeNormalEntre(menor, maior, mu, sigma);
    return `Entre ${fmt(menor, 0)} e ${fmt(maior, 0)}, probabilidade ${fmtPct(p * 100, 1)}.`;
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const { menor, maior } = ordemLimites();
    const dominio = [mu - 4 * sigma, mu + 4 * sigma];
    const margem = margemPlot;
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;
    const valoresX = d3.range(dominio[0], dominio[1] + (dominio[1] - dominio[0]) / 200, (dominio[1] - dominio[0]) / 200);
    const densidades = valoresX.map((x) => densidadeNormal(x, mu, sigma));
    const maxDensidade = Math.max(...densidades);

    const escalaX = d3.scaleLinear().domain(dominio).range([0, larguraPlot]);
    const escalaY = d3.scaleLinear().domain([0, maxDensidade * 1.08]).range([alturaPlot, 0]);
    escalaXAtual = escalaX;

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'img');

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const inferiorLimitado = Math.max(dominio[0], Math.min(dominio[1], menor));
    const superiorLimitado = Math.max(dominio[0], Math.min(dominio[1], maior));

    const area = d3
      .area()
      .x((d) => escalaX(d.x))
      .y0(alturaPlot)
      .y1((d) => escalaY(d.densidade));
    const pontosArea = valoresX
      .map((x, i) => ({ x, densidade: densidades[i] }))
      .filter((p) => p.x >= inferiorLimitado && p.x <= superiorLimitado);
    plot
      .append('path')
      .attr('class', 'area-normal')
      .attr('d', area(pontosArea));

    plot
      .append('path')
      .attr('class', 'curva-normal')
      .attr(
        'd',
        d3
          .line()
          .x((d, i) => escalaX(valoresX[i]))
          .y((d) => escalaY(d))(densidades),
      );

    const linhaLimite = (valor, classe) => {
      if (valor < dominio[0] || valor > dominio[1]) return;
      plot.append('line').attr('class', classe).attr('x1', escalaX(valor)).attr('x2', escalaX(valor)).attr('y1', 0).attr('y2', alturaPlot);
    };
    linhaLimite(menor, 'linha-limite-normal');
    linhaLimite(maior, 'linha-limite-normal');

    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat((v) => fmt(v, 0)).tickSizeOuter(0));
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 6)
      .attr('text-anchor', 'middle')
      .text('valor');

    const xA = escalaX(Math.max(dominio[0], Math.min(dominio[1], limiteA)));
    const xB = escalaX(Math.max(dominio[0], Math.min(dominio[1], limiteB)));
    const yAlca = margem.topo + alturaPlot + 1;
    const alca = (x, rotulo, valor) => {
      const yRotulo = rotulo === 'a' ? 16 : 30;
      plot
        .append('rect')
        .attr('class', 'normal-alca-area')
        .attr('x', x - 12)
        .attr('y', margem.topo)
        .attr('width', 24)
        .attr('height', alturaPlot)
        .attr('data-alca', rotulo);
      plot
        .append('circle')
        .attr('class', 'normal-alca')
        .attr('cx', x)
        .attr('cy', yAlca)
        .attr('r', 4.5)
        .attr('pointer-events', 'none');
      plot
        .append('text')
        .attr('class', 'normal-rotulo-limite halo')
        .attr('x', x)
        .attr('y', yRotulo)
        .attr('text-anchor', 'middle')
        .attr('pointer-events', 'none')
        .text(`${rotulo} = ${fmt(valor, 0)}`);
    };
    alca(xA, 'a', limiteA);
    alca(xB, 'b', limiteB);

    const pEntre = probabilidadeNormalEntre(menor, maior, mu, sigma);
    const pAbaixo = probabilidadeNormalEntre(-Infinity, menor, mu, sigma);
    const pAcima = probabilidadeNormalEntre(maior, Infinity, mu, sigma);

    svg.attr(
      'aria-label',
      `Curva normal com média ${fmt(mu, 0)} e desvio ${fmt(sigma, 0)}. ` +
        `Probabilidade entre ${fmt(menor, 0)} e ${fmt(maior, 0)}: ${fmtPct(pEntre * 100, 1)}.`,
    );

    leitura.definir('entre', fmtPct(pEntre * 100, 1));
    leitura.definir('abaixo', fmtPct(pAbaixo * 100, 1));
    leitura.definir('acima', fmtPct(pAcima * 100, 1));

    regra.innerHTML = '';
    [
      { fator: 1, titulo: 'μ ± 1σ', p: 0.6826894921370854 },
      { fator: 2, titulo: 'μ ± 2σ', p: 0.9544997361036416 },
      { fator: 3, titulo: 'μ ± 3σ', p: 0.9973002039367398 },
    ].forEach(({ fator, titulo, p }) => {
      const dt = document.createElement('dt');
      dt.textContent = titulo;
      const dd = document.createElement('dd');
      dd.textContent = `${fmt(mu - fator * sigma, 0)} a ${fmt(mu + fator * sigma, 0)} · ${fmtPct(p * 100, 2)}`;
      regra.append(dt, dd);
    });

    const svgNo = svg.node();
    svgNo.querySelectorAll('.normal-alca-area').forEach((el) => {
      el.addEventListener('pointerdown', (evento) => {
        arrastando = el.dataset.alca;
        evento.preventDefault();
      });
    });
  }

  window.addEventListener('pointermove', (evento) => {
    if (!arrastando || !escalaXAtual) return;
    const retangulo = grafico.getBoundingClientRect();
    const x = evento.clientX - retangulo.left - margemPlot.esquerda;
    const valor = Math.round(escalaXAtual.invert(x));
    const limitado = Math.max(0, Math.min(200, valor));
    if (arrastando === 'a') {
      limiteA = limitado;
      controleA.input.value = String(limiteA);
      controleA.atualizar();
    } else {
      limiteB = limitado;
      controleB.input.value = String(limiteB);
      controleB.atualizar();
    }
    construir(larguraAtual || grafico.clientWidth || 560);
  });

  window.addEventListener('pointerup', () => {
    if (!arrastando) return;
    arrastando = null;
    anunciar(resumoFalado());
  });

  construir(grafico.clientWidth || 560);
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
