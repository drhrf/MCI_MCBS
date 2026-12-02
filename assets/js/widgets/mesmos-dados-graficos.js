/* mesmos-dados-graficos.js — Figura 10.1.
 *
 * Os mesmos dois grupos de pressão sistólica em cinco formas de gráfico.
 * A unidade A é bimodal; a B tem dispersão menor. As médias são iguais (135),
 * então as barras de média escondem a diferença de forma.
 */

import { criar, criarOpcoes, fmt, fmtInt, observarLargura } from './_comum.js';
import { novoGerador } from '../core/rng.js';
import { media, quartis, intervaloInterquartil, densidadeKDE } from '../core/estatistica.js';
import { gerarDadosBimodais } from './_dados-fase2.js';
import { anunciar } from '../core/a11y.js';

const MODOS = [
  { id: 'barras', rotulo: 'Barras de médias' },
  { id: 'pontos', rotulo: 'Pontos individuais' },
  { id: 'caixa', rotulo: 'Boxplot' },
  { id: 'violino', rotulo: 'Violino' },
  { id: 'histograma', rotulo: 'Histograma' },
];

const MENSAGENS = {
  barras:
    'As duas barras têm a mesma altura: as médias são iguais. A barra não mostra como os valores se distribuem.',
  pontos:
    'Cada ponto é um paciente. A unidade A se divide em duas concentrações; a B está mais próxima de um único centro.',
  caixa:
    'As caixas resumem quartis e mediana; a bimodalidade da unidade A fica escondida dentro de uma caixa larga.',
  violino:
    'A densidade mostra o formato. A unidade A tem dois bojos; a B se concentra em torno de um centro mais estreito.',
  histograma:
    'O histograma revela as duas concentrações da unidade A. A unidade B ocupa uma faixa mais estreita com médias iguais.',
};

const ALTURA = 330;

function quartilSeguro(valores) {
  return quartis(valores);
}

export function init(raiz) {
  raiz.innerHTML = '';

  const { grupoA, grupoB } = gerarDadosBimodais();
  const jitterRng = novoGerador('graficos-jitter');
  const jitterA = grupoA.map(() => jitterRng.uniforme(-15, 15));
  const jitterB = grupoB.map(() => jitterRng.uniforme(-15, 15));

  let modo = 'barras';
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const selecao = criarOpcoes({
    nome: 'grafico-modo',
    rotulo: 'Forma de mostrar os mesmos dados',
    opcoes: MODOS.map((m) => ({ valor: m.id, texto: m.rotulo })),
    valorInicial: modo,
    aoMudar: (valor) => {
      modo = valor;
      ajuda.textContent = MENSAGENS[modo];
      anunciar(MENSAGENS[modo]);
      atualizar();
    },
  });
  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent = MENSAGENS[modo];
  ajuda.setAttribute('aria-live', 'polite');
  controles.append(selecao.el, ajuda);

  const grafico = criar('div', 'grafico');
  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Amostra simulada com 32 pacientes em cada unidade. As duas unidades têm média 135 mmHg por construção; a forma e a dispersão são diferentes.';

  raiz.append(controles, grafico, nota);

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const altura = ALTURA;
    const margem = modo === 'barras' ? { topo: 30, direita: 22, base: 46, esquerda: 46 } : { topo: 30, direita: 22, base: 46, esquerda: 96 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = altura - margem.topo - margem.base;

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('role', 'img');

    const eixo = (host, escala, titulo) => {
      const g = svg
        .append('g')
        .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
        .call(escala);
      g.selectAll('text').attr('class', 'eixo-texto');
      g.selectAll('line').attr('class', 'eixo-linha');
      g.select('.domain').attr('class', 'eixo-linha');
      return g;
    };

    if (modo === 'barras') {
      const escalaX = d3.scaleBand().domain(['A', 'B']).range([0, larguraPlot]).padding(0.5);
      const escalaY = d3.scaleLinear().domain([0, 160]).range([alturaPlot, 0]);
      const eixoY = svg
        .append('g')
        .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
        .call(d3.axisLeft(escalaY).ticks(4).tickSizeOuter(0));
      eixoY.selectAll('text').attr('class', 'eixo-texto');
      eixoY.selectAll('line').attr('class', 'eixo-linha');
      eixoY.select('.domain').attr('class', 'eixo-linha');

      svg
        .append('text')
        .attr('class', 'eixo-titulo')
        .attr('x', margem.esquerda + larguraPlot / 2)
        .attr('y', altura - 8)
        .attr('text-anchor', 'middle')
        .text('unidade');
      svg
        .append('text')
        .attr('class', 'eixo-titulo')
        .attr('transform', `translate(12,${margem.topo + alturaPlot / 2}) rotate(-90)`)
        .attr('text-anchor', 'middle')
        .text('média da PAS (mmHg)');

      const dados = [
        { grupo: 'A', valor: media(grupoA), cor: 'azul' },
        { grupo: 'B', valor: media(grupoB), cor: 'verde' },
      ];
      const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
      dados.forEach((d) => {
        const x = escalaX(d.grupo);
        plot
          .append('rect')
          .attr('class', `cor-${d.cor}`)
          .attr('x', x)
          .attr('y', escalaY(d.valor))
          .attr('width', escalaX.bandwidth())
          .attr('height', alturaPlot - escalaY(d.valor));
        plot
          .append('text')
          .attr('class', 'rotulo-serie halo')
          .attr('x', x + escalaX.bandwidth() / 2)
          .attr('y', escalaY(d.valor) - 7)
          .attr('text-anchor', 'middle')
          .text(fmt(d.valor, 1));
        plot
          .append('text')
          .attr('class', 'eixo-texto')
          .attr('x', x + escalaX.bandwidth() / 2)
          .attr('y', alturaPlot + 16)
          .attr('text-anchor', 'middle')
          .text(`Unidade ${d.grupo}`);
      });

      svg.attr(
        'aria-label',
        `Barras de médias. Unidade A: ${fmt(media(grupoA), 1)}; unidade B: ${fmt(media(grupoB), 1)}. As médias são iguais e as barras escondem a distribuição.`,
      );
      return;
    }

    const escalaX = d3.scaleLinear().domain([105, 165]).range([0, larguraPlot]);
    const eixoX = eixo(
      null,
      d3.axisBottom(escalaX).ticks(5).tickFormat(fmtInt).tickSizeOuter(0),
    );
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', altura - 8)
      .attr('text-anchor', 'middle')
      .text('pressão sistólica (mmHg)');

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
    const mediaComum = (media(grupoA) + media(grupoB)) / 2;

    const linhaMedia = plot
      .append('line')
      .attr('class', 'linha-referencia')
      .attr('x1', escalaX(mediaComum))
      .attr('x2', escalaX(mediaComum))
      .attr('y1', 0)
      .attr('y2', alturaPlot);
    plot
      .append('text')
      .attr('class', 'rotulo-referencia halo')
      .attr('x', escalaX(mediaComum) - 5)
      .attr('y', 12)
      .attr('text-anchor', 'end')
      .text('média 135,0');

    const rotuloGrupo = (texto, y) => {
      const t = plot.append('text').attr('class', 'rotulo-serie').attr('x', -10).attr('y', y + 4).attr('text-anchor', 'end');
      t.append('tspan').attr('x', -10).text(`Unidade ${texto}`);
    };

    if (modo === 'pontos') {
      const yA = alturaPlot * 0.35;
      const yB = alturaPlot * 0.7;
      rotuloGrupo('A', yA);
      rotuloGrupo('B', yB);
      grupoA.forEach((valor, i) => {
        plot.append('circle').attr('class', 'nuvem-ponto cor-azul').attr('cx', escalaX(valor)).attr('cy', yA + jitterA[i]).attr('r', 2.7);
      });
      grupoB.forEach((valor, i) => {
        plot.append('rect').attr('class', 'nuvem-ponto cor-verde').attr('x', escalaX(valor) - 2.2).attr('y', yB + jitterB[i] - 2.2).attr('width', 4.4).attr('height', 4.4);
      });
    } else if (modo === 'caixa') {
      const yA = alturaPlot * 0.35;
      const yB = alturaPlot * 0.7;
      rotuloGrupo('A', yA);
      rotuloGrupo('B', yB);
      const desenharCaixa = (valores, y) => {
        const { q1, q2, q3 } = quartilSeguro(valores);
        const iqr = intervaloInterquartil(valores);
        const dentro = valores.filter((v) => v >= q1 - 1.5 * iqr && v <= q3 + 1.5 * iqr);
        const min = Math.min(...dentro);
        const max = Math.max(...dentro);
        plot.append('line').attr('class', 'bigode-boxplot').attr('x1', escalaX(min)).attr('x2', escalaX(max)).attr('y1', y).attr('y2', y);
        [min, max].forEach((v) => plot.append('line').attr('class', 'bigode-boxplot').attr('x1', escalaX(v)).attr('x2', escalaX(v)).attr('y1', y - 8).attr('y2', y + 8));
        plot.append('rect').attr('class', 'caixa-boxplot').attr('x', escalaX(q1)).attr('y', y - 15).attr('width', escalaX(q3) - escalaX(q1)).attr('height', 30);
        plot.append('line').attr('class', 'mediana-boxplot').attr('x1', escalaX(q2)).attr('x2', escalaX(q2)).attr('y1', y - 15).attr('y2', y + 15);
      };
      desenharCaixa(grupoA, yA);
      desenharCaixa(grupoB, yB);
    } else if (modo === 'violino') {
      const yA = alturaPlot * 0.35;
      const yB = alturaPlot * 0.7;
      rotuloGrupo('A', yA);
      rotuloGrupo('B', yB);
      const pontos = d3.range(105, 165.1, 1);
      const densA = densidadeKDE(grupoA, pontos, 3.5);
      const densB = densidadeKDE(grupoB, pontos, 3.5);
      const maxD = Math.max(...densA, ...densB);
      const desenharViolino = (densidade, y, classe) => {
        const area = d3
          .area()
          .x((d, i) => escalaX(pontos[i]))
          .y0((d) => y - (d / maxD) * 42)
          .y1((d) => y + (d / maxD) * 42);
        plot
          .append('path')
          .attr('class', `violino ${classe}`)
          .attr('d', area(densidade));
      };
      desenharViolino(densA, yA, 'violino--azul');
      desenharViolino(densB, yB, 'violino--verde');
    } else if (modo === 'histograma') {
      const bins = [];
      const larguraBin = 5;
      for (let inicio = 105; inicio < 165; inicio += larguraBin) {
        bins.push({ x0: inicio, x1: inicio + larguraBin, a: 0, b: 0 });
      }
      const contar = (valores, chave) => {
        valores.forEach((v) => {
          const i = Math.min(bins.length - 1, Math.max(0, Math.floor((v - 105) / larguraBin)));
          bins[i][chave] += 1;
        });
      };
      contar(grupoA, 'a');
      contar(grupoB, 'b');
      const maxC = Math.max(...bins.map((b) => Math.max(b.a, b.b)));
      const escalaY = d3.scaleLinear().domain([0, maxC]).range([alturaPlot, 0]);
      const pontosA = bins.map((b) => ({ x: (b.x0 + b.x1) / 2, y: b.a }));
      const pontosB = bins.map((b) => ({ x: (b.x0 + b.x1) / 2, y: b.b }));
      const area = d3
        .area()
        .x((d) => escalaX(d.x))
        .y0(alturaPlot)
        .y1((d) => escalaY(d.y))
        .curve(d3.curveStepAfter);
      plot
        .append('path')
        .attr('class', 'historico-area historico-area--azul')
        .attr('d', area(pontosA));
      plot
        .append('path')
        .attr('class', 'historico-area historico-area--verde')
        .attr('d', area(pontosB));
      const linha = d3
        .line()
        .x((d) => escalaX(d.x))
        .y((d) => escalaY(d.y))
        .curve(d3.curveStepAfter);
      plot.append('path').attr('class', 'traco-azul historico-contorno').attr('d', linha(pontosA));
      plot.append('path').attr('class', 'traco-verde historico-contorno').attr('d', linha(pontosB));
      const picoA = bins.reduce((m, b) => (b.a > m.a ? b : m), bins[0]);
      const picoB = bins.reduce((m, b) => (b.b > m.b ? b : m), bins[0]);
      plot.append('text').attr('class', 'rotulo-serie halo').attr('x', escalaX((picoA.x0 + picoA.x1) / 2)).attr('y', escalaY(picoA.a) - 6).attr('text-anchor', 'middle').text('A');
      plot.append('text').attr('class', 'rotulo-serie halo').attr('x', escalaX((picoB.x0 + picoB.x1) / 2)).attr('y', escalaY(picoB.b) - 18).attr('text-anchor', 'middle').text('B');
    }

    svg.attr('aria-label', `${MODOS.find((m) => m.id === modo).rotulo}. ${MENSAGENS[modo]}`);
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  construir(grafico.clientWidth || 560);

  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
