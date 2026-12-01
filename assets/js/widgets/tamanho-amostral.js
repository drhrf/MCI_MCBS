/* tamanho-amostral.js — Figura 4.4.
 *
 * Calculadora de n para duas situações:
 *   1) estimar uma proporção:  n0 = z² · p(1 − p) / E²
 *   2) comparar duas médias (grupos iguais):
 *      n0 por grupo = 2 · (zα/2 + zβ)² · σ² / Δ²
 *
 * Nos dois casos, o n final repõe perdas previstas: n0 (1 − L)⁻¹.
 * Arredondamos para cima só no final, depois de repor as perdas.
 */

import { criar, criarControle, criarOpcoes, fmt, fmtInt, observarLargura } from './_comum.js';
import { nProporcao, nDuasMedias } from '../core/amostra-calc.js';
import { anunciar } from '../core/a11y.js';

export function init(raiz, opcoes = {}) {
  const d3 = window.d3;
  if (!d3) {
    raiz.innerHTML = '<p class="widget-erro">A biblioteca D3 não foi carregada. Verifique a conexão e recarregue a página.</p>';
    return;
  }

  raiz.innerHTML = '';
  const estado = { modo: opcoes.modo === 'medias' ? 'medias' : 'proporcao' };
  const prop = { confianca: 95, p: 50, e: 5, perdas: 10 };
  const medias = { confianca: 95, poder: 80, sigma: 15, delta: 5, perdas: 10 };

  const selecaoModo = criarOpcoes({
    nome: 'modo-calculadora',
    rotulo: 'O que você quer estimar',
    opcoes: [
      { valor: 'proporcao', texto: 'Uma proporção' },
      { valor: 'medias', texto: 'Diferença entre médias' },
    ],
    valorInicial: estado.modo,
    aoMudar: (valor) => {
      estado.modo = valor;
      refletirModo();
      agendarGrafico();
      anunciar(
        valor === 'proporcao'
          ? 'Calculadora de proporção.'
          : 'Calculadora de comparação de duas médias.',
      );
    },
  });

  const painelProporcao = criar('div', 'painel-modo');
  const painelMedias = criar('div', 'painel-modo');

  // --- Controles da proporção ---
  const controlesProp = criar('div', 'controles');
  const confProp = criarControle({
    id: 'prop-conf',
    rotulo: 'Nível de confiança',
    min: 80,
    max: 99,
    passo: 1,
    valor: prop.confianca,
    formatar: (v) => `${v}%`,
    aria: (v) => `${v} por cento de confiança`,
    aoMudar: (v) => {
      prop.confianca = v;
      atualizarProporcao();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoProporcao()),
  });
  const pProp = criarControle({
    id: 'prop-p',
    rotulo: 'Proporção esperada · p',
    min: 1,
    max: 99,
    passo: 1,
    valor: prop.p,
    formatar: (v) => `${v}%`,
    aria: (v) => `${v} por cento`,
    aoMudar: (v) => {
      prop.p = v;
      atualizarProporcao();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoProporcao()),
  });
  const eProp = criarControle({
    id: 'prop-e',
    rotulo: 'Margem de erro · E',
    min: 1,
    max: 10,
    passo: 0.5,
    valor: prop.e,
    formatar: (v) => `${fmt(v, 1)} pp`,
    aria: (v) => `${fmt(v, 1)} pontos percentuais`,
    aoMudar: (v) => {
      prop.e = v;
      atualizarProporcao();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoProporcao()),
  });
  const perdasProp = criarControle({
    id: 'prop-perdas',
    rotulo: 'Perdas previstas',
    min: 0,
    max: 30,
    passo: 1,
    valor: prop.perdas,
    formatar: (v) => `${v}%`,
    aria: (v) => `${v} por cento de perdas`,
    aoMudar: (v) => {
      prop.perdas = v;
      atualizarProporcao();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoProporcao()),
  });
  controlesProp.append(confProp.el, pProp.el, eProp.el, perdasProp.el);

  const calculoProp = criarBlocoCalculo('Pessoas necessárias');

  // --- Controles das médias ---
  const controlesMedias = criar('div', 'controles');
  const confMed = criarControle({
    id: 'med-conf',
    rotulo: 'Nível de confiança',
    min: 80,
    max: 99,
    passo: 1,
    valor: medias.confianca,
    formatar: (v) => `${v}%`,
    aria: (v) => `${v} por cento de confiança`,
    aoMudar: (v) => {
      medias.confianca = v;
      atualizarMedias();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoMedias()),
  });
  const poderMed = criarControle({
    id: 'med-poder',
    rotulo: 'Poder do estudo',
    min: 50,
    max: 99,
    passo: 1,
    valor: medias.poder,
    formatar: (v) => `${v}%`,
    aria: (v) => `${v} por cento de poder`,
    aoMudar: (v) => {
      medias.poder = v;
      atualizarMedias();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoMedias()),
  });
  const sigmaMed = criarControle({
    id: 'med-sigma',
    rotulo: 'Desvio-padrão esperado · σ',
    min: 1,
    max: 30,
    passo: 1,
    valor: medias.sigma,
    formatar: (v) => `${v} mmHg`,
    aria: (v) => `${v} milímetros de mercúrio`,
    aoMudar: (v) => {
      medias.sigma = v;
      atualizarMedias();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoMedias()),
  });
  const deltaMed = criarControle({
    id: 'med-delta',
    rotulo: 'Diferença mínima · Δ',
    min: 1,
    max: 20,
    passo: 0.5,
    valor: medias.delta,
    formatar: (v) => `${fmt(v, 1)} mmHg`,
    aria: (v) => `${fmt(v, 1)} milímetros de mercúrio de diferença`,
    aoMudar: (v) => {
      medias.delta = v;
      atualizarMedias();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoMedias()),
  });
  const perdasMed = criarControle({
    id: 'med-perdas',
    rotulo: 'Perdas previstas',
    min: 0,
    max: 30,
    passo: 1,
    valor: medias.perdas,
    formatar: (v) => `${v}%`,
    aria: (v) => `${v} por cento de perdas`,
    aoMudar: (v) => {
      medias.perdas = v;
      atualizarMedias();
      agendarGrafico();
    },
    aoConfirmar: () => anunciar(resumoMedias()),
  });
  controlesMedias.append(confMed.el, poderMed.el, sigmaMed.el, deltaMed.el, perdasMed.el);

  const calculoMedias = criarBlocoCalculo('Pessoas por grupo');

  painelProporcao.append(controlesProp, calculoProp.bloco);
  painelMedias.append(controlesMedias, calculoMedias.bloco);
  painelProporcao.hidden = estado.modo !== 'proporcao';
  painelMedias.hidden = estado.modo !== 'medias';

  const grafico = criar('div', 'grafico');

  const nota = criar('p', 'nota-controlo');
  nota.textContent = 'Aproximações: amostragem aleatória, população grande e, na comparação de médias, dois grupos de tamanhos iguais. Sem correção para população finita. Arredondamos para cima depois de repor as perdas.';

  raiz.append(selecaoModo.el, painelProporcao, painelMedias, grafico, nota);

  let resultadoProp = null;
  let resultadoMedias = null;

  function calcularProporcao() {
    const p = prop.p / 100;
    const e = prop.e / 100;
    const r = nProporcao({
      confianca: prop.confianca,
      p,
      margem: e,
      perdas: prop.perdas,
    });
    return { ...r, p, e };
  }

  function calcularMedias() {
    return nDuasMedias({
      confianca: medias.confianca,
      poder: medias.poder / 100,
      sigma: medias.sigma,
      delta: medias.delta,
      perdas: medias.perdas,
    });
  }

  function atualizarProporcao() {
    resultadoProp = calcularProporcao();
    const r = resultadoProp;
    preencherNumero(calculoProp.numero, r.nFinal, 'pessoas');
    calculoProp.detalhe.textContent =
      `n0 ≈ ${fmt(r.n0, 1)} pessoas sem perdas; com ${prop.perdas}% de perdas, ${fmt(r.nAjustado, 1)} → ${fmtInt(r.nFinal)}.`;
    calculoProp.formula.textContent =
      `n0 = z² · p(1 − p) / E², com z = ${fmt(r.z, 2)}, p = ${fmt(r.p, 2)} e E = ${fmt(r.e, 3)}.`;
  }

  function atualizarMedias() {
    resultadoMedias = calcularMedias();
    const r = resultadoMedias;
    preencherNumero(calculoMedias.numero, r.nGrupo, 'por grupo');
    calculoMedias.detalhe.textContent =
      `n0 ≈ ${fmt(r.n0, 1)} por grupo sem perdas; com ${medias.perdas}% de perdas: ${fmtInt(r.nGrupo)} por grupo, ${fmtInt(r.total)} no total.`;
    calculoMedias.formula.textContent =
      `n0 = 2 · (zα/2 + zβ)² · σ² / Δ², com zα/2 = ${fmt(r.zAlfa, 2)}, zβ = ${fmt(r.zBeta, 2)}, σ = ${medias.sigma} mmHg e Δ = ${fmt(medias.delta, 1)} mmHg.`;
  }

  function resumoProporcao() {
    const r = resultadoProp || calcularProporcao();
    return `São necessárias ${fmtInt(r.nFinal)} pessoas, com ${fmt(prop.e, 1)} pontos percentuais de margem de erro e ${prop.perdas} por cento de perdas previstas.`;
  }

  function resumoMedias() {
    const r = resultadoMedias || calcularMedias();
    return `${fmtInt(r.nGrupo)} pessoas por grupo, ${fmtInt(r.total)} no total, com poder de ${medias.poder} por cento.`;
  }

  function refletirModo() {
    painelProporcao.hidden = estado.modo !== 'proporcao';
    painelMedias.hidden = estado.modo !== 'medias';
  }

  function agendarGrafico() {
    window.requestAnimationFrame(() => desenharGrafico());
  }

  function desenharGrafico() {
    const largura = Math.max(120, Math.floor(grafico.clientWidth));
    const compacto = largura < 440;
    const altura = compacto ? 280 : 300;
    const margem = { topo: 20, direita: 16, base: 46, esquerda: compacto ? 46 : 54 };
    const larguraPlot = Math.max(110, largura - margem.esquerda - margem.direita);
    const alturaPlot = altura - margem.topo - margem.base;

    const ehProporcao = estado.modo === 'proporcao';
    const dominioX = ehProporcao ? [1, 10] : [1, 20];
    const passo = ehProporcao ? 0.25 : 0.5;
    const rotuloAtual = ehProporcao ? prop.e : medias.delta;
    const pontos = [];
    for (let x = dominioX[0]; x <= dominioX[1] + 1e-9; x += passo) {
      const n = ehProporcao ? nDaProporcaoEm(x) : nDasMediasEm(x);
      pontos.push({ x, n });
    }
    let nAtual;
    if (ehProporcao) {
      const r = resultadoProp || calcularProporcao();
      nAtual = r.nAjustado;
    } else {
      const r = resultadoMedias || calcularMedias();
      nAtual = r.nAjustado;
    }
    pontos.push({ x: rotuloAtual, n: nAtual, atual: true });

    const maxN = d3.max(pontos, (d) => d.n);
    const escalaX = d3.scaleLinear().domain(dominioX).range([0, larguraPlot]);
    const escalaY = d3.scaleLinear().domain([0, maxN * 1.07]).range([alturaPlot, 0]).nice();

    grafico.innerHTML = '';
    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('role', 'img')
      .attr(
        'aria-label',
        `Curva do tamanho de amostra necessário. No ponto atual, ${ehProporcao ? `${fmt(prop.e, 1)} pontos percentuais de margem de erro` : `${fmt(medias.delta, 1)} mmHg de diferença mínima`} exigem ${fmtInt(Math.ceil(nAtual))} ${ehProporcao ? 'pessoas' : 'por grupo'}.`,
      );

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(
        d3
          .axisBottom(escalaX)
          .ticks(compacto ? 4 : 5)
          .tickFormat((v) => fmt(v, Number.isInteger(v) ? 0 : 1))
          .tickSizeOuter(0),
      );
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    const eixoY = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
      .call(
        d3
          .axisLeft(escalaY)
          .ticks(compacto ? 4 : 5)
          .tickFormat((v) => fmtInt(v))
          .tickSizeOuter(0),
      );
    eixoY.selectAll('text').attr('class', 'eixo-texto');
    eixoY.selectAll('line').attr('class', 'eixo-linha');
    eixoY.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', altura - 8)
      .attr('text-anchor', 'middle')
      .text(
        ehProporcao
          ? 'margem de erro (pontos percentuais)'
          : 'diferença mínima detectável Δ (mmHg)',
      );

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('transform', `translate(12,${margem.topo + alturaPlot / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .text(ehProporcao ? 'n de pessoas' : 'n por grupo');

    // guia vertical do valor atual
    plot
      .append('line')
      .attr('class', 'linha-referencia--suave')
      .attr('x1', escalaX(rotuloAtual))
      .attr('x2', escalaX(rotuloAtual))
      .attr('y1', 0)
      .attr('y2', alturaPlot);

    const caminho = d3
      .line()
      .x((d) => escalaX(d.x))
      .y((d) => escalaY(d.n))(pontos.filter((p) => !p.atual));
    plot.append('path').attr('class', 'traco-tinta').attr('d', caminho).attr('fill', 'none').attr('stroke-width', 1.7);

    plot
      .append('circle')
      .attr('class', 'acento-cor')
      .attr('cx', escalaX(rotuloAtual))
      .attr('cy', escalaY(nAtual))
      .attr('r', 4.5);

    const ancorarFim = escalaX(rotuloAtual) > larguraPlot * 0.7;
    plot
      .append('text')
      .attr('class', 'rotulo-serie acento-cor halo')
      .attr('x', escalaX(rotuloAtual) + (ancorarFim ? -8 : 8))
      .attr('y', Math.max(12, escalaY(nAtual) - 10))
      .attr('text-anchor', ancorarFim ? 'end' : 'start')
      .text(ehProporcao ? `n = ${fmtInt(Math.ceil(nAtual))}` : `n = ${fmtInt(Math.ceil(nAtual))} por grupo`);
  }

  function nDaProporcaoEm(margemPp) {
    return nProporcao({
      confianca: prop.confianca,
      p: prop.p / 100,
      margem: margemPp / 100,
      perdas: prop.perdas,
    }).nAjustado;
  }

  function nDasMediasEm(deltaMmHg) {
    return nDuasMedias({
      confianca: medias.confianca,
      poder: medias.poder / 100,
      sigma: medias.sigma,
      delta: deltaMmHg,
      perdas: medias.perdas,
    }).nAjustado;
  }

  atualizarProporcao();
  atualizarMedias();
  refletirModo();

  observarLargura(grafico, () => agendarGrafico());
  // O widget já está no documento; o primeiro desenho usa a largura real.
  agendarGrafico();
}

function criarBlocoCalculo(rotulo) {
  const bloco = criar('div', 'calculo');
  const rotuloEl = criar('p', 'calculo-rotulo', rotulo);
  const numero = criar('p', 'calculo-numero');
  const detalhe = criar('p', 'calculo-detalhe');
  const formula = criar('p', 'calculo-formula');
  bloco.append(rotuloEl, numero, detalhe, formula);
  return { bloco, numero, detalhe, formula };
}

function preencherNumero(elemento, valor, unidade) {
  elemento.textContent = '';
  elemento.appendChild(document.createTextNode(fmtInt(valor)));
  const pequeno = document.createElement('small');
  pequeno.textContent = unidade;
  elemento.appendChild(pequeno);
}
