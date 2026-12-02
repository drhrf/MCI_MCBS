/* comparar-proporcoes.js — Figura 8.2 de Metodologia Científica II.
 *
 * Duas proporções a partir de uma tabela 2 × 2 editável: diferença com
 * intervalo de confiança, risco relativo, qui-quadrado (com e sem a correção
 * de Yates, como no R) e o menor valor esperado, que indica quando usar o
 * teste exato de Fisher.
 */

import { criar, criarLeitura, fmt, fmtPct, fmtSinal, observarLargura } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { duasProporcoes } from '../core/inferencia.js';

const ALTURA = 180;
const formatarP = (p) => (p < 0.001 ? '< 0,001' : fmt(p, 3));

let contador = 0;

function campoNumero(rotulo, valor, aoMudar) {
  contador += 1;
  const id = `proporcoes-campo-${contador}`;
  const caixa = criar('div', 'proporcoes-campo');
  const label = criar('label', null, rotulo);
  label.htmlFor = id;
  const input = document.createElement('input');
  input.type = 'number';
  input.id = id;
  input.inputMode = 'numeric';
  input.min = '0';
  input.max = '5000';
  input.step = '1';
  input.value = String(valor);
  input.addEventListener('change', aoMudar);
  caixa.append(label, input);
  return { caixa, input };
}

export function init(raiz) {
  raiz.innerHTML = '';
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  controles.appendChild(criar('p', 'proporcoes-contexto', 'Desfecho: pressão controlada (abaixo de 140/90 mmHg) após 12 semanas.'));
  const grade = criar('div', 'proporcoes-grade');
  const atualizarDeCampo = () => atualizar(true);
  const campos = {
    x1: campoNumero('Caminhada: com pressão controlada', 66, atualizarDeCampo),
    n1: campoNumero('Caminhada: total', 120, atualizarDeCampo),
    x2: campoNumero('Usual: com pressão controlada', 47, atualizarDeCampo),
    n2: campoNumero('Usual: total', 118, atualizarDeCampo),
  };
  Object.values(campos).forEach((c) => grade.appendChild(c.caixa));
  controles.appendChild(grade);
  const aviso = criar('p', 'nota-controlo');
  aviso.setAttribute('aria-live', 'polite');
  controles.appendChild(aviso);

  const grafico = criar('div', 'grafico proporcoes');
  const leitura = criarLeitura(
    [
      { chave: 'p', rotulo: 'Proporções: caminhada × usual' },
      { chave: 'dif', rotulo: 'Diferença (IC 95%)' },
      { chave: 'rr', rotulo: 'Risco relativo (IC 95%)' },
      { chave: 'qui', rotulo: 'Qui-quadrado sem correção' },
      { chave: 'yates', rotulo: 'Com correção de Yates' },
      { chave: 'esperado', rotulo: 'Menor valor esperado' },
    ],
    { classe: 'leitura leitura--quatro' },
  );
  const nota = criar('p', 'nota-controlo',
    'Intervalo da diferença pelo método de Wald; risco relativo com intervalo na escala logarítmica. O prop.test() do R aplica a correção de Yates por padrão; com correct = FALSE, dá o qui-quadrado sem correção.');

  raiz.append(controles, grafico, leitura.el, nota);

  function lerCampos() {
    const v = Object.fromEntries(Object.entries(campos).map(([k, c]) => [k, Math.round(Number(c.input.value))]));
    const problemas = [];
    if (![v.x1, v.n1, v.x2, v.n2].every((x) => Number.isFinite(x) && x >= 0)) problemas.push('use números inteiros não negativos');
    if (v.n1 < 1 || v.n2 < 1) problemas.push('cada grupo precisa de pelo menos um participante');
    if (v.x1 > v.n1 || v.x2 > v.n2) problemas.push('o número com o desfecho não pode passar do total do grupo');
    return { v, problemas };
  }

  let ultimo = null;

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';
    if (!ultimo) return;
    const { r } = ultimo;
    const margem = { topo: 10, direita: 16, esquerda: largura < 420 ? 82 : 96, base: 34 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const svg = d3.select(grafico).append('svg').attr('viewBox', `0 0 ${largura} ${ALTURA}`).attr('role', 'img');

    const x = d3.scaleLinear().domain([0, 1]).range([0, larguraPlot]);
    const barras = [
      { rotulo: 'Caminhada', p: r.p1, y: 6 },
      { rotulo: 'Usual', p: r.p2, y: 36 },
    ];
    const g = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
    barras.forEach((b) => {
      svg.append('text').attr('class', 'rotulo-serie').attr('x', 0).attr('y', margem.topo + b.y + 15).text(b.rotulo);
      g.append('rect').attr('class', 'proporcoes-fundo').attr('x', 0).attr('y', b.y).attr('width', larguraPlot).attr('height', 20);
      g.append('rect').attr('class', 'proporcoes-barra').attr('x', 0).attr('y', b.y).attr('width', x(b.p)).attr('height', 20);
      g.append('text').attr('class', 'rotulo-serie halo').attr('x', Math.min(x(b.p) + 6, larguraPlot - 40)).attr('y', b.y + 15).text(fmtPct(100 * b.p, 1));
    });

    const topo2 = margem.topo + 82;
    const xd = d3.scaleLinear().domain([-0.5, 0.5]).range([0, larguraPlot]);
    const p2 = svg.append('g').attr('transform', `translate(${margem.esquerda},${topo2})`);
    svg.append('text').attr('class', 'rotulo-serie').attr('x', 0).attr('y', topo2 + 24).text('Diferença');
    p2.append('line').attr('class', 'linha-referencia').attr('x1', xd(0)).attr('x2', xd(0)).attr('y1', 0).attr('y2', 40);
    const lim = (v) => Math.max(-0.5, Math.min(0.5, v));
    p2.append('line').attr('class', 'medias-ic').attr('x1', xd(lim(r.li))).attr('x2', xd(lim(r.ls))).attr('y1', 20).attr('y2', 20);
    p2.append('circle').attr('class', 'medias-dif').attr('cx', xd(lim(r.dif))).attr('cy', 20).attr('r', 5);
    const eixo = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${topo2 + 44})`)
      .call(d3.axisBottom(xd).ticks(5).tickFormat((v) => `${fmt(100 * v, 0)}`).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');
    svg.append('text').attr('class', 'eixo-titulo').attr('x', margem.esquerda + larguraPlot / 2).attr('y', ALTURA - 4).attr('text-anchor', 'middle').text('diferença entre as proporções (pontos percentuais)');

    svg.attr('aria-label', `Proporção com pressão controlada: caminhada ${fmtPct(100 * r.p1, 1)}, usual ${fmtPct(100 * r.p2, 1)}. Diferença ${fmt(100 * r.dif, 1)} pontos, intervalo de ${fmt(100 * r.li, 1)} a ${fmt(100 * r.ls, 1)}.`);
  }

  function atualizar(falar) {
    const { v, problemas } = lerCampos();
    if (problemas.length) {
      aviso.textContent = `Confira os valores: ${problemas.join('; ')}.`;
      return;
    }
    const r = duasProporcoes({ x1: v.x1, n1: v.n1, x2: v.x2, n2: v.n2 });
    ultimo = { v, r };
    aviso.textContent = r.menorEsperado < 5
      ? `Há valor esperado menor que 5 (${fmt(r.menorEsperado, 1)}): prefira o teste exato de Fisher, fisher.test() no R.`
      : '';
    construir(larguraAtual || grafico.clientWidth || 560);
    leitura.definir('p', `${fmtPct(100 * r.p1, 1)} × ${fmtPct(100 * r.p2, 1)}`);
    leitura.definir('dif', `${fmtSinal(100 * r.dif, 1)} (${fmt(100 * r.li, 1)} a ${fmt(100 * r.ls, 1)})`);
    leitura.definir('rr', Number.isFinite(r.rr) ? `${fmt(r.rr, 2)} (${Number.isFinite(r.rrLi) ? `${fmt(r.rrLi, 2)} a ${fmt(r.rrLs, 2)}` : '—'})` : '—');
    leitura.definir('qui', `${fmt(r.qui2, 2)}; p ${formatarP(r.p)}`);
    leitura.definir('yates', `${fmt(r.qui2Yates, 2)}; p ${formatarP(r.pYates)}`);
    leitura.definir('esperado', fmt(r.menorEsperado, 1));
    if (falar) anunciar(`Diferença ${fmt(100 * r.dif, 1)} pontos percentuais; p ${formatarP(r.p)}.`);
  }

  atualizar(false);
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
