/* valor-p.js — Figura 7.1 de Metodologia Científica II.
 *
 * O valor p como área. Dois remédios para a pressão são comparados em dois
 * grupos de n pessoas, com desvio-padrão de 15 mmHg. Se não houvesse diferença
 * entre eles (H₀), a diferença entre as médias seguiria a curva centrada em
 * zero, com erro-padrão σ√(2/n). O valor p é a área da curva além da diferença
 * observada: nos dois lados, no teste bilateral; em um só, no unilateral.
 * Aproximação normal, a mesma da figura de poder (7.2).
 */

import { criar, criarControle, criarOpcoes, criarLeitura, fmt, fmtInt, observarLargura } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { normalAcumulada, zInverso } from '../core/rng.js';
import { densidadeNormal } from '../core/probabilidade.js';

export const SIGMA = 15;
export const ALFA = 0.05;
const LIMITE = 15;
const ALTURA = 270;

/** Erro-padrão, estatística z, valor p e linha de corte para α = 0,05. */
export function calcular({ diferenca, n, bilateral = true }) {
  const ep = SIGMA * Math.sqrt(2 / n);
  const z = diferenca / ep;
  const p = bilateral ? Math.min(1, 2 * (1 - normalAcumulada(Math.abs(z)))) : 1 - normalAcumulada(z);
  const corte = zInverso(1 - (bilateral ? ALFA / 2 : ALFA)) * ep;
  return { ep, z, p, corte, rejeita: p < ALFA };
}

/** p com duas casas (0,29), três abaixo de 0,1 (0,018) ou "< 0,001". */
export function formatarP(p) {
  if (p < 0.001) return '< 0,001';
  if (p < 0.1) return fmt(p, 3);
  return fmt(p, 2);
}

/* Em quantos estudos, de cada 100, uma diferença assim apareceria por acaso. */
function emPorcentagem(p) {
  const valor = 100 * p;
  if (valor < 0.1) return 'menos de 0,1%';
  if (valor < 10) return `${fmt(valor, 1)}%`;
  return `${fmtInt(valor)}%`;
}

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { diferenca: 5, n: 20, bilateral: true };
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const grade = criar('div', 'controles-linha');
  const falar = () => anunciar(resumoFalado());
  const controleDiferenca = criarControle({
    id: 'valor-p-diferenca',
    rotulo: 'Diferença observada entre as médias',
    min: 0,
    max: 12,
    passo: 0.5,
    valor: estado.diferenca,
    formatar: (v) => `${fmt(v, 1)} mmHg`,
    aria: (v) => `${fmt(v, 1)} milímetros de mercúrio`,
    aoMudar: (v) => {
      estado.diferenca = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  const controleN = criarControle({
    id: 'valor-p-n',
    rotulo: 'Pessoas por grupo · n',
    min: 10,
    max: 400,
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
  grade.append(controleDiferenca.el, controleN.el);
  const teste = criarOpcoes({
    nome: 'valor-p-teste',
    rotulo: 'Teste',
    opcoes: [
      { valor: 'bilateral', texto: 'bilateral' },
      { valor: 'unilateral', texto: 'unilateral' },
    ],
    valorInicial: 'bilateral',
    aoMudar: (v) => {
      estado.bilateral = v === 'bilateral';
      atualizar();
      falar();
    },
  });
  controles.append(grade, teste.el);

  const grafico = criar('div', 'grafico valor-p');
  const leitura = criarLeitura(
    [
      { chave: 'ep', rotulo: 'Erro-padrão da diferença' },
      { chave: 'z', rotulo: 'Estatística z' },
      { chave: 'p', rotulo: 'Valor p' },
      { chave: 'decisao', rotulo: 'Decisão com alfa de 0,05' },
    ],
    { classe: 'leitura leitura--quatro' },
  );
  const nota = criar('p', 'nota-controlo');

  raiz.append(controles, grafico, leitura.el, nota);

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';
    const r = calcular(estado);
    const d = estado.diferenca;
    const margem = { topo: 30, direita: 14, base: 42, esquerda: 14 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;

    const x = d3.scaleLinear().domain([-LIMITE, LIMITE]).range([0, larguraPlot]);
    const pico = densidadeNormal(0, 0, r.ep);
    const y = d3.scaleLinear().domain([0, pico * 1.12]).range([alturaPlot, 0]);

    const svg = d3.select(grafico).append('svg').attr('viewBox', `0 0 ${largura} ${ALTURA}`).attr('role', 'img');
    svg.attr(
      'aria-label',
      `Curva da diferença entre as médias se não houvesse efeito, centrada em zero, com erro-padrão de ${fmt(r.ep, 1)} mmHg. A diferença observada, ${fmt(d, 1)} mmHg, deixa ${estado.bilateral ? 'nas duas caudas' : 'na cauda direita'} uma área de ${formatarP(r.p)}.`,
    );
    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const pontos = 300;
    const passo = (2 * LIMITE) / pontos;
    const curva = Array.from({ length: pontos + 1 }, (_, i) => {
      const xv = -LIMITE + i * passo;
      return [xv, densidadeNormal(xv, 0, r.ep)];
    });
    const recorte = (a, b) => {
      const dentro = curva.filter(([xv]) => xv >= a && xv <= b);
      return [[a, densidadeNormal(a, 0, r.ep)], ...dentro, [b, densidadeNormal(b, 0, r.ep)]];
    };
    const area = d3
      .area()
      .x((p) => x(p[0]))
      .y0(alturaPlot)
      .y1((p) => y(p[1]));
    const linha = d3
      .line()
      .x((p) => x(p[0]))
      .y((p) => y(p[1]));

    if (d < LIMITE) {
      plot.append('path').attr('class', 'vp-cauda').attr('d', area(recorte(d, LIMITE)));
      if (estado.bilateral) plot.append('path').attr('class', 'vp-cauda').attr('d', area(recorte(-LIMITE, -d)));
    }
    plot.append('path').attr('class', 'vp-curva').attr('d', linha(curva));

    /* Linhas de corte de α = 0,05: o p fica abaixo de 0,05 quando a diferença passa delas. */
    const cortes = estado.bilateral ? [-r.corte, r.corte] : [r.corte];
    cortes
      .filter((c) => Math.abs(c) <= LIMITE)
      .forEach((c) => {
        plot
          .append('line')
          .attr('class', 'linha-referencia linha-referencia--suave')
          .attr('x1', x(c))
          .attr('x2', x(c))
          .attr('y1', 14)
          .attr('y2', alturaPlot);
      });
    if (r.corte <= LIMITE) {
      plot
        .append('text')
        .attr('class', 'rotulo-referencia halo')
        .attr('x', x(r.corte) + 4)
        .attr('y', 24)
        .text(`corte (α = 0,05): ${fmt(r.corte, 1)}`);
    }

    const observadas = estado.bilateral && d > 0 ? [d, -d] : [d];
    observadas.forEach((valor, i) => {
      plot
        .append('line')
        .attr('class', i === 0 ? 'vp-observado' : 'vp-observado vp-observado--espelho')
        .attr('x1', x(valor))
        .attr('x2', x(valor))
        .attr('y1', -6)
        .attr('y2', alturaPlot);
    });
    plot
      .append('text')
      .attr('class', 'vp-rotulo-observado halo')
      .attr('x', x(d))
      .attr('y', -12)
      .attr('text-anchor', d > 9 ? 'end' : 'middle')
      .text(`observado: ${fmt(d, 1)}`);

    const eixo = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(
        d3
          .axisBottom(x)
          .tickValues([-15, -10, -5, 0, 5, 10, 15])
          .tickFormat((v) => fmt(v, 0))
          .tickSizeOuter(0),
      );
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');
    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 6)
      .attr('text-anchor', 'middle')
      .text('diferença entre as médias se H₀ fosse verdadeira (mmHg)');
  }

  function atualizar() {
    const r = calcular(estado);
    leitura.definir('ep', `${fmt(r.ep, 2)} mmHg`);
    leitura.definir('z', fmt(r.z, 2));
    leitura.definir('p', formatarP(r.p));
    leitura.definir('decisao', r.rejeita ? 'rejeita H₀' : 'não rejeita H₀');

    const d = estado.diferenca;
    if (d === 0) {
      nota.textContent = estado.bilateral
        ? 'Com diferença observada zero, p = 1: os dados não dão nenhum sinal contra H₀.'
        : 'Com diferença observada zero, p = 0,5: metade da curva fica acima de zero, e os dados não dão nenhum sinal contra H₀.';
    } else {
      const sentido = estado.bilateral ? ', em qualquer sentido,' : ' a favor do remédio novo';
      const conclusao = r.rejeita
        ? 'Como p < 0,05, H₀ é rejeitada.'
        : 'Como p ≥ 0,05, os dados não bastam para rejeitar H₀, o que não prova que os remédios sejam iguais.';
      nota.textContent = `Se os remédios fossem equivalentes, uma diferença de ${fmt(d, 1)} mmHg ou maior${sentido} apareceria em ${emPorcentagem(r.p)} dos estudos com ${fmtInt(estado.n)} pessoas por grupo. ${conclusao}`;
    }
    construir(larguraAtual || grafico.clientWidth);
  }

  function resumoFalado() {
    const r = calcular(estado);
    return `Diferença ${fmt(estado.diferenca, 1)} mmHg, ${estado.n} por grupo, teste ${estado.bilateral ? 'bilateral' : 'unilateral'}: p ${formatarP(r.p)}, ${r.rejeita ? 'rejeita' : 'não rejeita'} H₀.`;
  }

  atualizar();
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
