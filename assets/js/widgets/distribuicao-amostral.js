/* distribuicao-amostral.js — Figura 4.2.
 *
 * Repete amostragens aleatórias simples na mesma população e desenha o
 * histograma das médias amostrais. O slider n mostra o estreitamento da
 * distribuição amostral; a curva tracejada é a normal(μ, σ/√n) prevista
 * pelo teorema central do limite.
 *
 * D3 v7 é carregado pela página (window.d3).
 */

import { criar, criarControle, criarControleSemente, fmt, fmtInt, observarLargura } from './_comum.js';
import { novoGerador, media, desvioPadraoAmostral, normalizarSemente } from '../core/rng.js';
import { anunciar, movimentoReduzido } from '../core/a11y.js';
import { populacaoPadrao, sortearComGerador, mediaDaAmostra } from './_populacao.js';

const MAX_AMOSTRAS = 10000;
const MEIA_FAIXA = 30; // mmHg em torno de μ
const N_BINS = 60;

export function init(raiz, opcoes = {}) {
  const d3 = window.d3;
  if (!d3) {
    raiz.innerHTML = '<p class="widget-erro">A biblioteca D3 não foi carregada. Verifique a conexão e recarregue a página.</p>';
    return;
  }

  raiz.innerHTML = '';
  const { pessoas, resumo } = populacaoPadrao();
  const mu = resumo.media;
  const sigma = resumo.desvioPadrao;
  const nPedido = Number.parseInt(opcoes.n, 10);
  const nInicial =
    Number.isFinite(nPedido) && nPedido >= 10 && nPedido <= 200
      ? Math.round(nPedido / 10) * 10
      : 40;

  const estado = {
    n: nInicial,
    seed: normalizarSemente(opcoes.semente, 2026),
    medias: [],
    rng: null,
  };

  const controles = criar('div', 'controles');

  const controleN = criarControle({
    id: 'dist-n',
    rotulo: 'Tamanho de cada amostra · n',
    min: 10,
    max: 200,
    passo: 10,
    valor: estado.n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} pessoas por amostra`,
    aoMudar: (v) => {
      estado.n = v;
      reiniciar({ animar: false });
    },
    aoConfirmar: (v) => anunciar(`n = ${v}. Histograma zerado para comparar com a nova variabilidade.`),
  });

  const botoesSerie = criar('div', 'botoes-serie');
  [
    { qtd: 1, rotulo: '+ 1 amostra', aria: 'Sortear mais uma amostra' },
    { qtd: 10, rotulo: '+ 10', aria: 'Sortear mais 10 amostras' },
    { qtd: 100, rotulo: '+ 100', aria: 'Sortear mais 100 amostras' },
    { qtd: 1000, rotulo: '+ 1.000', aria: 'Sortear mais 1.000 amostras' },
  ].forEach(({ qtd, rotulo, aria }) => {
    const botao = criar('button', 'botao', rotulo);
    botao.type = 'button';
    botao.setAttribute('aria-label', aria);
    botao.addEventListener('click', () => adicionar(qtd));
    botoesSerie.appendChild(botao);
  });

  const botaoZerar = criar('button', 'botao botao--texto', 'zerar');
  botaoZerar.type = 'button';
  botaoZerar.addEventListener('click', () => {
    reiniciar();
    anunciar('Histograma zerado.');
  });

  const acao = criar('div', 'acao-linha');
  acao.append(botoesSerie, botaoZerar);

  const controleSemente = criarControleSemente({
    valor: estado.seed,
    aoMudar: (nova) => {
      estado.seed = nova;
      reiniciar();
      anunciar(`Semente ${nova}. Histograma zerado.`);
    },
  });

  controles.append(controleN.el, acao, controleSemente.el);

  const grafico = criar('div', 'grafico');

  const leitura = criar('div', 'leitura leitura--quatro');
  const itens = {};
  [
    { chave: 'amostras', rotulo: 'Amostras sorteadas' },
    { chave: 'media', rotulo: 'Média das médias (mmHg)' },
    { chave: 'desvio', rotulo: 'Desvio observado (mmHg)' },
    { chave: 'ep', rotulo: 'Erro padrão teórico (mmHg)' },
  ].forEach(({ chave, rotulo }) => {
    const item = criar('div', 'leitura-item');
    item.appendChild(criar('span', 'leitura-rotulo', rotulo));
    const valor = criar('span', 'leitura-valor', '—');
    item.appendChild(valor);
    leitura.appendChild(item);
    itens[chave] = valor;
  });

  const nota = criar('p', 'nota-controlo');
  nota.textContent = 'Mudar n ou a semente zera o histograma. Cada amostra é sorteada sem reposição na população de 1.024 adultos; por isso o erro padrão teórico inclui a correção de população finita e é um pouco menor que σ/√n.';

  raiz.append(controles, grafico, leitura, nota);

  let refs = null;

  function reiniciar({ animar = true } = {}) {
    estado.medias = [];
    estado.rng = novoGerador(`${estado.seed}|distribuicao|${estado.n}`);
    atualizar({ animar });
  }

  function adicionar(quantidade, { animar = true } = {}) {
    const restantes = MAX_AMOSTRAS - estado.medias.length;
    const lote = Math.min(quantidade, restantes);
    if (lote <= 0) {
      anunciar('Limite de 10.000 amostras nesta figura.');
      return;
    }
    for (let i = 0; i < lote; i++) {
      const indices = sortearComGerador(pessoas, 'aleatoria', estado.n, estado.rng);
      estado.medias.push(mediaDaAmostra(pessoas, indices));
    }
    atualizar({ animar });
    anunciar(resumoFalado());
  }

  function estatisticas() {
    const total = estado.medias.length;
    const fatorPopulacaoFinita = Math.sqrt(
      Math.max(0, (resumo.n - estado.n) / (resumo.n - 1)),
    );
    return {
      total,
      mediaMedias: total ? media(estado.medias) : null,
      desvioMedias: total > 1 ? desvioPadraoAmostral(estado.medias) : null,
      erroPadrao: (sigma / Math.sqrt(estado.n)) * fatorPopulacaoFinita,
    };
  }

  function resumoFalado() {
    const st = estatisticas();
    if (st.total === 0) return 'Histograma vazio.';
    let texto = `${fmtInt(st.total)} ${st.total === 1 ? 'amostra' : 'amostras'} de n = ${estado.n}. Média das médias ${fmt(st.mediaMedias, 1)} mmHg.`;
    if (st.desvioMedias !== null) texto += ` Desvio observado ${fmt(st.desvioMedias, 2)} mmHg.`;
    return texto;
  }

  function construir(largura) {
    grafico.innerHTML = '';
    const compacto = largura < 440;
    const altura = compacto ? 280 : 320;
    const margem = { topo: 32, direita: 14, base: 48, esquerda: 20 };
    const larguraPlot = Math.max(120, largura - margem.esquerda - margem.direita);
    const alturaPlot = altura - margem.topo - margem.base;

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('role', 'img');

    const escalaX = d3
      .scaleLinear()
      .domain([mu - MEIA_FAIXA, mu + MEIA_FAIXA])
      .range([0, larguraPlot]);

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(
        d3
          .axisBottom(escalaX)
          .tickValues(compacto ? [110, 130, 150] : [110, 120, 130, 140, 150, 160])
          .tickFormat(d3.format('d'))
          .tickSizeOuter(0),
      );
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda)
      .attr('y', 16)
      .text('densidade');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', altura - 8)
      .attr('text-anchor', 'middle')
      .text('pressão sistólica média (mmHg)');

    const grupoBarras = plot.append('g');
    const caminhoNormal = plot.append('path').attr('class', 'linha-normal');
    const rotuloNormal = plot
      .append('text')
      .attr('class', 'rotulo-serie halo')
      .text('normal teórica');

    const regua = plot
      .append('line')
      .attr('class', 'linha-referencia')
      .attr('x1', escalaX(mu))
      .attr('x2', escalaX(mu))
      .attr('y1', 0)
      .attr('y2', alturaPlot);

    svg
      .append('text')
      .attr('class', 'rotulo-referencia halo')
      .attr('x', margem.esquerda + escalaX(mu))
      .attr('y', 16)
      .attr('text-anchor', 'middle')
      .text(`μ = ${fmt(mu, 1)}`);

    const pista = plot
      .append('text')
      .attr('class', 'pista eixo-texto')
      .attr('x', larguraPlot / 2)
      .attr('y', alturaPlot * 0.58)
      .attr('text-anchor', 'middle')
      .text('Pressione “+ 1 amostra” para começar.');

    refs = {
      svg,
      escalaX,
      plot,
      grupoBarras,
      caminhoNormal,
      rotuloNormal,
      pista,
      larguraPlot,
      alturaPlot,
      largura,
      altura,
      margem,
      compacto,
    };
  }

  function atualizar({ animar = true } = {}) {
    if (!refs) return;
    const { escalaX, grupoBarras, caminhoNormal, rotuloNormal, pista, larguraPlot, alturaPlot } = refs;
    const st = estatisticas();
    const total = st.total;

    // bins fixos de 1 mmHg
    const larguraBin = (2 * MEIA_FAIXA) / N_BINS;
    const contagens = new Array(N_BINS).fill(0);
    estado.medias.forEach((m) => {
      let i = Math.floor((m - (mu - MEIA_FAIXA)) / larguraBin);
      if (i < 0) i = 0;
      if (i >= N_BINS) i = N_BINS - 1;
      contagens[i] += 1;
    });

    const densidades = contagens.map((c) =>
      total > 0 ? c / (total * larguraBin) : 0,
    );

    const erroPadrao = st.erroPadrao;
    const pdfNormal = (x) =>
      Math.exp(-0.5 * ((x - mu) / erroPadrao) ** 2) / (erroPadrao * Math.sqrt(2 * Math.PI));
    const picoNormal = pdfNormal(mu);

    const maxDensidade = Math.max(picoNormal, ...densidades) * 1.1;
    const escalaY = d3.scaleLinear().domain([0, maxDensidade]).range([alturaPlot, 0]);

    const dados = densidades.map((densidade, i) => {
      const x0 = mu - MEIA_FAIXA + i * larguraBin;
      return { i, x0, x1: x0 + larguraBin, densidade };
    });

    const duracao = movimentoReduzido() ? 0 : animar ? 240 : 0;

    grupoBarras
      .selectAll('rect.barra')
      .data(dados, (d) => d.i)
      .join(
        (enter) =>
          enter
            .append('rect')
            .attr('class', 'barra')
            .attr('y', alturaPlot)
            .attr('height', 0),
        (update) => update,
      )
      .attr('x', (d) => escalaX(d.x0) + 0.4)
      .attr('width', (d) => Math.max(1, escalaX(d.x1) - escalaX(d.x0) - 0.8))
      .transition()
      .duration(duracao)
      .attr('y', (d) => escalaY(d.densidade))
      .attr('height', (d) => Math.max(0, alturaPlot - escalaY(d.densidade)));

    // curva normal teórica
    const pontos = d3.range(mu - MEIA_FAIXA, mu + MEIA_FAIXA + 0.01, 0.4).map((x) => ({
      x,
      y: pdfNormal(x),
    }));
    if (total > 0) {
      caminhoNormal
        .attr(
          'd',
          d3
            .line()
            .x((d) => escalaX(d.x))
            .y((d) => escalaY(d.y))(pontos),
        )
        .attr('opacity', 1);
      const direcao = escalaX(mu + 2.8 * erroPadrao) < larguraPlot - 96 ? 1 : -1;
      const xRotulo = mu + direcao * 2.8 * erroPadrao;
      rotuloNormal
        .attr('text-anchor', direcao > 0 ? 'start' : 'end')
        .attr('x', escalaX(xRotulo) + direcao * 4)
        .attr('y', escalaY(pdfNormal(xRotulo)) - 7)
        .attr('opacity', 1);
      pista.attr('opacity', 0);
    } else {
      caminhoNormal.attr('opacity', 0);
      rotuloNormal.attr('opacity', 0);
      pista.attr('opacity', 1);
    }

    refs.svg.attr(
      'aria-label',
      total > 0
        ? `Histograma de ${fmtInt(total)} médias amostrais com n = ${estado.n}. Média das médias ${fmt(st.mediaMedias, 1)} mmHg; desvio ${st.desvioMedias === null ? 'indisponível' : `${fmt(st.desvioMedias, 2)} mmHg`}.`
        : 'Histograma vazio. Pressione o botão de sortear uma amostra.',
    );

    itens.amostras.textContent = fmtInt(total);
    itens.media.textContent = st.mediaMedias === null ? '—' : fmt(st.mediaMedias, 1);
    itens.desvio.textContent = st.desvioMedias === null ? '—' : fmt(st.desvioMedias, 2);
    itens.ep.textContent = fmt(st.erroPadrao, 2);
  }

  observarLargura(grafico, (largura) => {
    if (largura <= 0) return;
    construir(largura);
    atualizar({ animar: false });
  });

  // primeira montagem; a largura real é medida depois de anexar ao documento
  // O widget já está no documento; mede a largura disponível agora.
  const larguraInicial = Math.max(120, Math.floor(grafico.clientWidth));
  construir(larguraInicial);
  estado.rng = novoGerador(`${estado.seed}|distribuicao|${estado.n}`);
  atualizar({ animar: false });
}
