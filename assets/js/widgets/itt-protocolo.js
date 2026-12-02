/* itt-protocolo.js — Figura 6.2 de Metodologia Científica II.
 *
 * Ensaio fictício grande: metade dos participantes tem risco alto (40%) e
 * metade risco baixo (15%) do evento; quem toma o tratamento tem o risco
 * multiplicado por 0,6. Parte do grupo tratado abandona o tratamento. A
 * figura compara o risco relativo verdadeiro (em quem toma), o da análise
 * por intenção de tratar e o da análise por protocolo.
 */

import { criar, criarControle, criarLeitura, fmt, fmtInt, fmtPct, observarLargura } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { ENSAIO_ADESAO, modeloAdesao } from './_dados-mc2.js';

const ALTURA = 170;

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { naoAdesao: 30, ligado: true };
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const controle = criarControle({
    id: 'itt-nao-adesao',
    rotulo: 'Abandono do tratamento no grupo tratado',
    min: 0,
    max: 50,
    passo: 5,
    valor: estado.naoAdesao,
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `${v} por cento abandonam`,
    aoMudar: (v) => {
      estado.naoAdesao = v;
      atualizar(false);
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  const rotuloLigado = criar('label', 'funil-check');
  const ligado = document.createElement('input');
  ligado.type = 'checkbox';
  ligado.checked = estado.ligado;
  rotuloLigado.append(ligado, criar('span', null, 'Quem tem pior prognóstico abandona mais'));
  ligado.addEventListener('change', () => {
    estado.ligado = ligado.checked;
    atualizar(true);
  });
  controles.append(controle.el, rotuloLigado);

  const grafico = criar('div', 'grafico itt');
  const leitura = criarLeitura(
    [
      { chave: 'controle', rotulo: 'Risco no controle' },
      { chave: 'itt', rotulo: 'Risco tratado · intenção de tratar' },
      { chave: 'pp', rotulo: 'Risco tratado · por protocolo' },
      { chave: 'eventos', rotulo: 'Eventos esperados em 200 (C × T)' },
    ],
    { classe: 'leitura leitura--quatro' },
  );
  const nota = criar('p', 'nota-controlo',
    'Ensaio fictício, com riscos esperados (sem acaso) para destacar o viés. Intenção de tratar compara os grupos como foram sorteados; por protocolo, só quem seguiu o tratamento no grupo tratado contra todo o controle.');

  raiz.append(controles, grafico, leitura.el, nota);

  const calcular = () => modeloAdesao({ naoAdesao: estado.naoAdesao / 100, ligadoAoPrognostico: estado.ligado });

  function resumoFalado() {
    const r = calcular();
    return `Risco relativo por intenção de tratar ${fmt(r.rrItt, 2)}; por protocolo ${fmt(r.rrProtocolo, 2)}; verdadeiro ${fmt(r.rrVerdadeiro, 2)}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';
    const r = calcular();
    const margem = { topo: 16, direita: 18, base: 40, esquerda: largura < 420 ? 112 : 150 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;

    const svg = d3.select(grafico).append('svg').attr('viewBox', `0 0 ${largura} ${ALTURA}`).attr('role', 'img');
    const x = d3.scaleLinear().domain([0.4, 1.1]).range([0, larguraPlot]);
    const eixo = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(x).ticks(7).tickFormat((v) => fmt(v, 1)).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');
    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 6)
      .attr('text-anchor', 'middle')
      .text('risco relativo (tratado ÷ controle)');

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
    plot.append('line').attr('class', 'linha-referencia').attr('x1', x(1)).attr('x2', x(1)).attr('y1', 0).attr('y2', alturaPlot);
    plot.append('text').attr('class', 'rotulo-referencia halo').attr('x', x(1) - 4).attr('y', 10).attr('text-anchor', 'end').text('sem efeito');

    const linhas = [
      { rotulo: 'Em quem toma', valor: r.rrVerdadeiro, classe: 'itt-marca itt-marca--verdade' },
      { rotulo: 'Intenção de tratar', valor: r.rrItt, classe: 'itt-marca itt-marca--itt' },
      { rotulo: 'Por protocolo', valor: r.rrProtocolo, classe: 'itt-marca itt-marca--pp' },
    ];
    const passo = alturaPlot / linhas.length;
    linhas.forEach((l, i) => {
      const y = passo * (i + 0.5);
      plot.append('line').attr('class', 'itt-guia').attr('x1', 0).attr('x2', larguraPlot).attr('y1', y).attr('y2', y);
      svg.append('text').attr('class', 'rotulo-serie').attr('x', 0).attr('y', margem.topo + y + 4).text(l.rotulo);
      if (Number.isFinite(l.valor)) {
        plot.append('circle').attr('class', l.classe).attr('cx', x(Math.max(0.4, Math.min(1.1, l.valor)))).attr('cy', y).attr('r', 6);
        plot.append('text').attr('class', 'rotulo-serie halo').attr('x', x(Math.max(0.4, Math.min(1.1, l.valor))) + 10).attr('y', y + 4).text(fmt(l.valor, 2));
      }
    });
    svg.attr('aria-label', `Risco relativo verdadeiro ${fmt(r.rrVerdadeiro, 2)}, por intenção de tratar ${fmt(r.rrItt, 2)}, por protocolo ${fmt(r.rrProtocolo, 2)}.`);

    const n = ENSAIO_ADESAO.porGrupo;
    leitura.definir('controle', fmtPct(100 * r.controle, 1));
    leitura.definir('itt', fmtPct(100 * r.itt, 1));
    leitura.definir('pp', Number.isFinite(r.protocolo) ? fmtPct(100 * r.protocolo, 1) : '—');
    leitura.definir('eventos', `${fmtInt(Math.round(n * r.controle))} × ${fmtInt(Math.round(n * r.itt))}`);
  }

  function atualizar(falar) {
    construir(larguraAtual || grafico.clientWidth || 560);
    if (falar) anunciar(resumoFalado());
  }

  construir(grafico.clientWidth || 560);
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
