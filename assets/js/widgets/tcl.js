/* tcl.js — Figura 11.4.
 *
 * Teorema central do limite: uma população assimétrica gera amostras; a
 * distribuição das médias fica cada vez mais estreita e simétrica quando n
 * cresce. Semente e tamanho da amostra são controláveis.
 */

import {
  criar,
  criarBotao,
  criarControle,
  criarControleSemente,
  criarLeitura,
  criarOpcoes,
  fmt,
  fmtInt,
  observarLargura,
} from './_comum.js';
import { novoGerador } from '../core/rng.js';
import { media, desvioPadraoAmostral, quantil } from '../core/estatistica.js';
import { densidadeNormal } from '../core/probabilidade.js';
import { anunciar } from '../core/a11y.js';

const ALTURA = 250;
const TAMANHO_POPULACAO = 4000;

export function init(raiz) {
  raiz.innerHTML = '';

  let tipo = 'exponencial';
  let n = 30;
  let semente = 2026;
  let populacao = [];
  let medias = [];
  let geradorAmostras = null;

  const controles = criar('div', 'controles');
  const selecao = criarOpcoes({
    nome: 'tcl-populacao',
    rotulo: 'População de onde vêm as amostras',
    opcoes: [
      { valor: 'exponencial', texto: 'Tempos de espera (exponencial)' },
      { valor: 'lognormal', texto: 'Renda (lognormal)' },
    ],
    valorInicial: tipo,
    aoMudar: (valor) => {
      tipo = valor;
      gerarPopulacao();
      zerarMedias();
      anunciar(`População ${valor === 'exponencial' ? 'exponencial' : 'lognormal'} selecionada.`);
    },
  });

  const controleN = criarControle({
    id: 'tcl-n',
    rotulo: 'Tamanho de cada amostra · n',
    min: 1,
    max: 100,
    valor: n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `amostras de ${v}`,
    aoMudar: (valor) => {
      n = valor;
      zerarMedias();
    },
    aoConfirmar: () => anunciar(`Amostras de tamanho ${n}. Distribuições de médias zeradas.`),
  });

  const controleSemente = criarControleSemente({
    valor: semente,
    aoMudar: (valor) => {
      semente = valor;
      gerarPopulacao();
      zerarMedias();
    },
  });

  const acoes = criar('div', 'acoes');
  const botaoAdicionar = criarBotao('adicionar 200 médias');
  const botaoZerar = criarBotao('zerar', { classe: 'botao botao--texto' });
  botaoAdicionar.addEventListener('click', adicionarMedias);
  botaoZerar.addEventListener('click', () => {
    zerarMedias();
    anunciar('Médias zeradas.');
  });
  acoes.append(botaoAdicionar, botaoZerar);

  controles.append(selecao.el, controleN.el, controleSemente.el, acoes);

  const leitura = criarLeitura(
    [
      { chave: 'n', rotulo: 'n por amostra', inicial: fmtInt(n) },
      { chave: 'quantas', rotulo: 'Médias simuladas', inicial: '0' },
      { chave: 'mediaMedias', rotulo: 'Média das médias', inicial: '—' },
      { chave: 'erro', rotulo: 'EP teórico · σ/√n', inicial: '—' },
    ],
    { classe: 'leitura leitura--quatro leitura--formulas' },
  );

  const grafico = criar('div', 'grafico tcl');
  const painelPopulacao = criar('div', 'tcl-painel');
  const tituloPopulacao = criar('h3', null, 'População');
  const hostPopulacao = criar('div', 'tcl-grafico');
  painelPopulacao.append(tituloPopulacao, hostPopulacao);

  const painelMedias = criar('div', 'tcl-painel');
  const tituloMedias = criar('h3', null, 'Médias das amostras');
  const hostMedias = criar('div', 'tcl-grafico');
  painelMedias.append(tituloMedias, hostMedias);

  grafico.append(painelPopulacao, painelMedias);

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A população pode ser bem assimétrica. O teorema central do limite garante que a distribuição das médias tende à normal quando n cresce; o centro continua na média populacional e a largura da curva é o erro padrão σ/√n.';

  raiz.append(controles, grafico, leitura.el, nota);

  function gerarPopulacao() {
    const rng = novoGerador(`tcl|${tipo}|${semente}`);
    populacao = [];
    if (tipo === 'exponencial') {
      for (let i = 0; i < TAMANHO_POPULACAO; i++) {
        const u = Math.max(1e-12, rng.aleatorio());
        populacao.push(-Math.log(u) * 10);
      }
    } else {
      for (let i = 0; i < TAMANHO_POPULACAO; i++) {
        populacao.push(5 * Math.exp(0.8 * rng.normal(0, 1)));
      }
    }
    zerarMedias();
  }

  function zerarMedias() {
    medias = [];
    geradorAmostras = novoGerador(`tcl-amostras|${tipo}|${n}|${semente}`);
    construir();
  }

  function adicionarMedias() {
    if (!populacao.length) gerarPopulacao();
    if (medias.length >= 4000) {
      anunciar('Limite de 4.000 médias simulado nesta figura.');
      return;
    }
    if (!geradorAmostras) geradorAmostras = novoGerador(`tcl-amostras|${tipo}|${n}|${semente}`);
    const lote = Math.min(200, 4000 - medias.length);
    for (let i = 0; i < lote; i++) {
      let soma = 0;
      for (let j = 0; j < n; j++) {
        soma += populacao[geradorAmostras.inteiro(0, populacao.length - 1)];
      }
      medias.push(soma / n);
    }
    construir();
    anunciar(`${fmtInt(medias.length)} médias simuladas.`);

  }

  function histograma(valores, dominio, bins) {
    const larguraBin = (dominio[1] - dominio[0]) / bins || 1;
    const contagens = Array(bins).fill(0);
    valores.forEach((valor) => {
      const indice = Math.min(bins - 1, Math.max(0, Math.floor((valor - dominio[0]) / larguraBin)));
      contagens[indice] += 1;
    });
    const densidades = contagens.map((c) => c / (Math.max(1, valores.length) * larguraBin));
    return { contagens, larguraBin, densidades };
  }

  function eixoBasico(svg, escalaX, largura, margem, alturaPlot) {
    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(escalaX).ticks(4).tickFormat((v) => fmt(v, valoresPequenos(escalaX.domain()) ? 1 : 0)).tickSizeOuter(0));
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');
    return eixoX;
  }

  function valoresPequenos(dominio) {
    return Math.abs(dominio[1] - dominio[0]) < 20;
  }

  function desenharPainel(host, { valores, dominio, normal }) {
    host.innerHTML = '';
    const largura = Math.max(260, Math.floor(host.clientWidth || 520));
    const margem = { topo: 18, direita: 14, base: 38, esquerda: 44 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;
    const svg = d3
      .select(host)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'img');

    if (!valores.length) {
      svg
        .append('text')
        .attr('class', 'grafico-vazio')
        .attr('x', largura / 2)
        .attr('y', ALTURA / 2)
        .attr('text-anchor', 'middle')
        .text('Adicione 200 médias para ver a distribuição.');
      svg.attr('aria-label', 'Ainda não há médias simuladas.');
      return;
    }

    const bins = 22;
    const hist = histograma(valores, dominio, bins);
    const escalaX = d3.scaleLinear().domain(dominio).range([0, larguraPlot]);
    const maxDensidade = Math.max(...hist.densidades);
    const escalaY = d3.scaleLinear().domain([0, maxDensidade * 1.12]).range([alturaPlot, 0]);

    const eixoY = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
      .call(d3.axisLeft(escalaY).ticks(3).tickSizeOuter(0));
    eixoY.selectAll('text').attr('class', 'eixo-texto');
    eixoY.selectAll('line').attr('class', 'eixo-linha');
    eixoY.select('.domain').attr('class', 'eixo-linha');

    eixoBasico(svg, escalaX, largura, margem, alturaPlot);

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
    hist.densidades.forEach((densidade, i) => {
      const x = escalaX(dominio[0] + i * hist.larguraBin);
      plot
        .append('rect')
        .attr('class', 'barra-tcl')
        .attr('x', x)
        .attr('y', escalaY(densidade))
        .attr('width', Math.max(1, escalaX(dominio[0] + (i + 1) * hist.larguraBin) - x - 1))
        .attr('height', alturaPlot - escalaY(densidade));
    });

    if (normal) {
      const pontos = d3.range(dominio[0], dominio[1], (dominio[1] - dominio[0]) / 160);
      plot
        .append('path')
        .attr('class', 'curva-tcl')
        .attr(
          'd',
          d3
            .line()
            .x((x) => escalaX(x))
            .y((x) => escalaY(normal.densidade(x)))(pontos),
        );
    }

    host.setAttribute(
      'data-resumo',
      normal
        ? `Médias: centro ${fmt(normal.media, 2)}, desvio teórico ${fmt(normal.desvio, 2)}.`
        : `População com média ${fmt(media(valores), 2)}.`,
    );
    svg.attr(
      'aria-label',
      normal
        ? `Histograma das médias de ${valores.length} amostras de tamanho ${n}. Média das médias ${fmt(normal.media, 2)}; erro padrão teórico ${fmt(normal.desvio, 2)}.`
        : `Histograma da população simulada com ${valores.length} valores; média ${fmt(media(valores), 2)}.`,
    );
  }

  function construir() {
    const desvioPopulacional = populacao.length ? desvioPadraoAmostral(populacao) : null;
    const maxPopulacao = populacao.length ? quantil(populacao, 0.998) * 1.05 : 1;
    const dominioPopulacao = [0, Math.max(1, maxPopulacao)];
    desenharPainel(hostPopulacao, { valores: populacao, dominio: dominioPopulacao });

    tituloPopulacao.textContent = tipo === 'exponencial' ? 'População: tempos de espera' : 'População: renda';
    tituloMedias.textContent = `Médias de amostras de n = ${n}`;

    if (medias.length) {
      const mediaDasMedias = media(medias);
      const desvioDasMedias = desvioPadraoAmostral(medias);
      const erroTeorico = desvioPopulacional / Math.sqrt(n);
      const dominioMedias = [
        Math.min(mediaDasMedias - 4 * erroTeorico, ...medias),
        Math.max(mediaDasMedias + 4 * erroTeorico, ...medias),
      ];
      const densidade = (x) => densidadeNormal(x, mediaDasMedias, Math.max(erroTeorico, 1e-9));
      desenharPainel(hostMedias, {
        valores: medias,
        dominio: dominioMedias,
        normal: { media: mediaDasMedias, desvio: erroTeorico, densidade },
      });
      leitura.definir('mediaMedias', fmt(mediaDasMedias, 2));
      leitura.definir('erro', fmt(erroTeorico, 2));
      painelMedias.setAttribute(
        'data-resumo',
        `Médias com desvio observado ${fmt(desvioDasMedias, 2)} e erro padrão teórico ${fmt(erroTeorico, 2)}.`,
      );
    } else {
      desenharPainel(hostMedias, { valores: [], dominio: [0, 1] });
      leitura.definir('mediaMedias', '—');
      leitura.definir('erro', desvioPopulacional ? fmt(desvioPopulacional / Math.sqrt(n), 2) : '—');
      painelMedias.removeAttribute('data-resumo');
    }

    leitura.definir('n', fmtInt(n));
    leitura.definir('quantas', fmtInt(medias.length));
  }

  if (!populacao.length) gerarPopulacao();
  construir();
  observarLargura(grafico, () => construir());
}
