/* por-que-n-menos-1.js — Figura 8.3.
 *
 * Simula amostras de uma população normal com média 100 e variância 100
 * (desvio-padrão 10). Para cada amostra, calcula a variância com divisor n
 * e com divisor n − 1. O gráfico mostra a média acumulada dos dois
 * estimadores: com n, ela tende a (n−1)/n × 100; com n−1, a 100.
 */

import {
  criar,
  criarControle,
  criarControleSemente,
  criarLeitura,
  criarBotao,
  fmt,
  fmtInt,
  observarLargura,
} from './_comum.js';
import { novoGerador } from '../core/rng.js';
import { anunciar } from '../core/a11y.js';

const MEDIA = 100;
const DESVIO = 10;
const VARIANCIA_VERDADEIRA = DESVIO * DESVIO;
const MAX_AMOSTRAS = 10000;
const MIN_PARATRAZ = 10; // a curva começa depois de 10 amostras

export function init(raiz) {
  raiz.innerHTML = '';

  let n = 10;
  let seed = 2026;
  let rng = novoGerador(`${seed}|nmenos1|${n}`);
  let total = 0;
  let somaN = 0;
  let somaN1 = 0;
  let historico = [];
  let larguraAtual = 0;

  const controles = criar('div', 'controles');

  const controleN = criarControle({
    id: 'nmenos1-n',
    rotulo: 'Tamanho de cada amostra · n',
    min: 5,
    max: 50,
    passo: 1,
    valor: n,
    formatar: (v) => `${fmtInt(v)}`,
    aria: (v) => `${v} pessoas por amostra`,
    aoMudar: (v) => {
      n = v;
      reiniciar();
    },
    aoConfirmar: () => anunciar(`n alterado para ${n}. Simulação zerada.`),
  });

  const botoes = criar('div', 'botoes-serie');
  [
    { qtd: 1, rotulo: '+ 1', aria: 'Simular mais uma amostra' },
    { qtd: 10, rotulo: '+ 10', aria: 'Simular mais 10 amostras' },
    { qtd: 100, rotulo: '+ 100', aria: 'Simular mais 100 amostras' },
    { qtd: 1000, rotulo: '+ 1.000', aria: 'Simular mais 1.000 amostras' },
  ].forEach(({ qtd, rotulo, aria }) => {
    const botao = criarBotao(rotulo, { classe: 'botao' });
    botao.setAttribute('aria-label', aria);
    botao.addEventListener('click', () => adicionar(qtd));
    botoes.appendChild(botao);
  });

  const botaoZerar = criarBotao('zerar', { classe: 'botao botao--texto' });
  botaoZerar.addEventListener('click', () => {
    reiniciar();
    anunciar('Simulação zerada.');
  });

  const acao = criar('div', 'acao-linha');
  acao.append(botoes, botaoZerar);

  const controleSemente = criarControleSemente({
    valor: seed,
    aoMudar: (nova) => {
      seed = nova;
      reiniciar();
      anunciar(`Nova semente: ${nova}. Simulação zerada.`);
    },
  });

  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent =
    'Cada amostra tem n observações de uma população normal com média 100 e variância 100. Mudar n ou a semente zera a simulação.';

  controles.append(controleN.el, acao, controleSemente.el, ajuda);

  const grafico = criar('div', 'grafico');

  const leitura = criarLeitura(
    [
      { chave: 'amostras', rotulo: 'Amostras simuladas', inicial: '0' },
      { chave: 'mediaN', rotulo: 'Média com divisor n' },
      { chave: 'mediaN1', rotulo: 'Média com divisor n−1' },
      { chave: 'verdadeira', rotulo: 'Variância real', inicial: fmt(VARIANCIA_VERDADEIRA, 0) },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A variância com divisor n subestima o parâmetro em média por um fator (n−1)/n. O divisor n−1 corrige esse viés. As primeiras amostras são instáveis; a curva começa depois de 10 delas.';

  raiz.append(controles, grafico, leitura.el, nota);

  function reiniciar() {
    total = 0;
    somaN = 0;
    somaN1 = 0;
    historico = [];
    rng = novoGerador(`${seed}|nmenos1|${n}`);
    atualizarInterface();
  }

  function adicionar(quantidade) {
    const disponivel = Math.min(quantidade, MAX_AMOSTRAS - total);
    if (disponivel <= 0) {
      anunciar('Limite de 10.000 amostras nesta figura.');
      return;
    }

    for (let k = 0; k < disponivel; k++) {
      const valores = Array.from({ length: n }, () => rng.normal(MEDIA, DESVIO));
      const mediaAmostra = valores.reduce((s, v) => s + v, 0) / n;
      const somaQuadrados = valores.reduce((s, v) => s + (v - mediaAmostra) ** 2, 0);
      somaN += somaQuadrados / n;
      somaN1 += somaQuadrados / (n - 1);
      total += 1;
      historico.push({
        i: total,
        estimativaN: somaN / total,
        estimativaN1: somaN1 / total,
      });
    }
    atualizarInterface();
    anunciar(resumoFalado());
  }

  function resumoFalado() {
    if (total === 0) return 'Simulação vazia.';
    return `${fmtInt(total)} amostras. Média das variâncias com n ${fmt(somaN / total, 1)}; com n−1 ${fmt(somaN1 / total, 1)}; variância real 100.`;
  }

  function atualizarInterface() {
    leitura.definir('amostras', fmtInt(total));
    leitura.definir('mediaN', total ? fmt(somaN / total, 1) : '—');
    leitura.definir('mediaN1', total ? fmt(somaN1 / total, 1) : '—');
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const margem = { topo: 24, direita: 96, base: 46, esquerda: 46 };
    const altura = 300;
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = altura - margem.topo - margem.base;
    const xMax = Math.max(100, total);
    const escalaX = d3.scaleLinear().domain([0, xMax]).range([0, larguraPlot]);
    const serie = historico.slice(MIN_PARATRAZ - 1);
    const valoresY = [VARIANCIA_VERDADEIRA, ...serie.map((p) => p.estimativaN), ...serie.map((p) => p.estimativaN1)];
    const minY = Math.min(70, ...valoresY) - 5;
    const maxY = Math.max(106, ...valoresY) + 5;
    const escalaY = d3.scaleLinear().domain([minY, maxY]).range([alturaPlot, 0]).nice();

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
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', altura - 8)
      .attr('text-anchor', 'middle')
      .text('amostras simuladas');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('transform', `translate(12,${margem.topo + alturaPlot / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .text('variância estimada');

    plot
      .append('line')
      .attr('class', 'linha-referencia')
      .attr('x1', 0)
      .attr('x2', larguraPlot)
      .attr('y1', escalaY(VARIANCIA_VERDADEIRA))
      .attr('y2', escalaY(VARIANCIA_VERDADEIRA));

    plot
      .append('text')
      .attr('class', 'rotulo-referencia halo')
      .attr('x', 4)
      .attr('y', escalaY(VARIANCIA_VERDADEIRA) - 5)
      .text('σ² = 100');

    if (serie.length === 0) {
      plot
        .append('text')
        .attr('class', 'pista eixo-texto')
        .attr('x', larguraPlot / 2)
        .attr('y', alturaPlot * 0.55)
        .attr('text-anchor', 'middle')
        .text('Adicione pelo menos 10 amostras para ver as curvas.');
    } else {
      const linhaN = d3
        .line()
        .x((d) => escalaX(d.i))
        .y((d) => escalaY(d.estimativaN));
      const linhaN1 = d3
        .line()
        .x((d) => escalaX(d.i))
        .y((d) => escalaY(d.estimativaN1));

      plot
        .append('path')
        .attr('class', 'traco-media traco-azul')
        .attr('d', linhaN(serie));

      plot
        .append('path')
        .attr('class', 'traco-media traco-verde')
        .attr('d', linhaN1(serie));

      const ultimo = serie[serie.length - 1];
      const rotuloN = plot
        .append('text')
        .attr('class', 'rotulo-serie halo')
        .attr('x', larguraPlot + 8)
        .attr('y', escalaY(ultimo.estimativaN) + 4)
        .attr('text-anchor', 'start')
        .text('com n');
      const rotuloN1 = plot
        .append('text')
        .attr('class', 'rotulo-serie halo')
        .attr('x', larguraPlot + 8)
        .attr('y', escalaY(ultimo.estimativaN1) + 4)
        .attr('text-anchor', 'start')
        .text('com n−1');

      if (Math.abs(escalaY(ultimo.estimativaN) - escalaY(ultimo.estimativaN1)) < 12) {
        rotuloN.attr('y', escalaY(ultimo.estimativaN) + 12);
        rotuloN1.attr('y', escalaY(ultimo.estimativaN1) - 4);
      }
    }

    svg.attr(
      'aria-label',
      total === 0
        ? 'Gráfico vazio. A linha da variância real fica em 100.'
        : `Gráfico de ${fmtInt(total)} amostras. Média com divisor n ${fmt(somaN / total, 1)}; com divisor n−1 ${fmt(somaN1 / total, 1)}; variância real 100.`,
    );
  }

  construir(grafico.clientWidth || 560);

  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
