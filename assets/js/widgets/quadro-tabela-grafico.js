/* quadro-tabela-grafico.js — Figura 10.4.
 *
 * A mesma informação sobre adesão por faixa etária em três formatos: um
 * parágrafo, uma tabela e um gráfico de barras. O estudante alterna entre
 * eles e lê quando cada formato é mais adequado.
 */

import { criar, criarOpcoes, fmtInt, observarLargura } from './_comum.js';
import { anunciar } from '../core/a11y.js';

const DADOS = [
  { faixa: '18–39 anos', adesao: 68 },
  { faixa: '40–59 anos', adesao: 75 },
  { faixa: '60 anos ou mais', adesao: 82 },
];

const ALTURA = 270;

export function init(raiz) {
  raiz.innerHTML = '';

  let modo = 'texto';
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const selecao = criarOpcoes({
    nome: 'formato-modo',
    rotulo: 'Formato',
    opcoes: [
      { valor: 'texto', texto: 'Texto' },
      { valor: 'tabela', texto: 'Tabela' },
      { valor: 'grafico', texto: 'Gráfico' },
    ],
    valorInicial: modo,
    aoMudar: (valor) => {
      modo = valor;
      refletirModo();
      anunciar(`Formato: ${valor}.`);
    },
  });
  controles.appendChild(selecao.el);

  const painelTexto = criar('div', 'formatos-painel');
  painelTexto.appendChild(
    criar(
      'p',
      null,
      'Entre os adultos acompanhados, a adesão ao tratamento cresceu com a idade: foi de 68% na faixa de 18 a 39 anos, passou a 75% entre 40 e 59 anos e chegou a 82% entre as pessoas de 60 anos ou mais.',
    ),
  );

  const painelTabela = criar('div', 'formatos-painel');
  const tabela = document.createElement('table');
  tabela.className = 'tabela';
  const thead = document.createElement('thead');
  const trCab = document.createElement('tr');
  ['Faixa etária', 'Adesão'].forEach((texto, i) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = texto;
    if (i === 1) th.className = 'num';
    trCab.appendChild(th);
  });
  thead.appendChild(trCab);
  tabela.appendChild(thead);
  const tbody = document.createElement('tbody');
  DADOS.forEach(({ faixa, adesao }) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = faixa;
    const td = document.createElement('td');
    td.className = 'num';
    td.textContent = `${fmtInt(adesao)}%`;
    tr.append(th, td);
    tbody.appendChild(tr);
  });
  tabela.appendChild(tbody);
  painelTabela.appendChild(tabela);

  const painelGrafico = criar('div', 'formatos-painel');
  const grafico = criar('div', 'grafico');
  painelGrafico.appendChild(grafico);

  const guia = criar('dl', 'definicoes');
  [
    ['Texto', 'Acompanha o raciocínio, destaca o que importa e conecta os números à história. Bom para um ponto principal e poucos valores.'],
    ['Tabela', 'Permite comparar números exatos e voltar a eles; boa para vários valores ou unidades.'],
    ['Gráfico', 'Mostra padrões, diferenças e tendências de forma rápida; melhor quando a forma da comparação é o argumento.'],
  ].forEach(([rotulo, texto]) => {
    guia.appendChild(criar('dt', null, rotulo));
    guia.appendChild(criar('dd', null, texto));
  });

  raiz.append(controles, painelTexto, painelTabela, painelGrafico, guia);

  function refletirModo() {
    painelTexto.hidden = modo !== 'texto';
    painelTabela.hidden = modo !== 'tabela';
    painelGrafico.hidden = modo !== 'grafico';
    if (modo === 'grafico') {
      construir(0);
    }
  }

  function construir(larguraInformada) {
    const largura = Math.max(260, Math.round(larguraInformada || grafico.clientWidth || 520));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const margem = { topo: 24, direita: 20, base: 44, esquerda: 110 };
    const alturaPlot = ALTURA - margem.topo - margem.base;
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const escalaX = d3.scaleLinear().domain([0, 100]).range([0, larguraPlot]);
    const escalaY = d3.scaleBand().domain(DADOS.map((d) => d.faixa)).range([0, alturaPlot]).padding(0.35);
    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'img');

    const eixo = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat((v) => `${v}%`).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 8)
      .attr('text-anchor', 'middle')
      .text('adesão ao tratamento (%)');

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
    DADOS.forEach(({ faixa, adesao }) => {
      const y = escalaY(faixa);
      plot
        .append('rect')
        .attr('class', 'cor-azul')
        .attr('x', 0)
        .attr('y', y)
        .attr('width', escalaX(adesao))
        .attr('height', escalaY.bandwidth());
      plot
        .append('text')
        .attr('class', 'rotulo-serie halo')
        .attr('x', escalaX(adesao) + 5)
        .attr('y', y + escalaY.bandwidth() / 2 + 4)
        .text(`${fmtInt(adesao)}%`);
      plot
        .append('text')
        .attr('class', 'eixo-texto')
        .attr('x', -8)
        .attr('y', y + escalaY.bandwidth() / 2 + 4)
        .attr('text-anchor', 'end')
        .text(faixa);
    });

    svg.attr(
      'aria-label',
      `Barras de adesão por faixa etária: ${DADOS.map((d) => `${d.faixa}, ${d.adesao}%`).join('; ')}.`,
    );
  }

  refletirModo();
  construir(grafico.clientWidth || 520);
  observarLargura(grafico, (largura) => {
    if (largura > 0) {
      larguraAtual = largura;
      construir(largura);
    }
  });
}
