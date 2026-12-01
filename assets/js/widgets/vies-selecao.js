/* vies-selecao.js — Figura 4.3.
 *
 * Mostra que aumentar n estreita a estimativa em torno de um centro, mas não
 * corrige o centro. Compara sorteios da população inteira com sorteios de um
 * quadro hospitalar enviesado (pessoas com mais idade e pressão mais alta,
 * portanto com média de PAS maior).
 *
 * O gráfico de funil usa 120 repetições por n em cada quadro, com semente
 * própria exibida abaixo da figura.
 */

import {
  criar,
  criarControle,
  criarOpcoes,
  criarControleSemente,
  fmt,
  fmtInt,
  fmtSinal,
  observarLargura,
} from './_comum.js';
import { novoGerador, media, novaSemente, normalizarSemente } from '../core/rng.js';
import { anunciar } from '../core/a11y.js';
import { populacaoPadrao, sortearComGerador, mediaDaAmostra } from './_populacao.js';

const NS_X = [10, 20, 40, 80, 160, 200];
const REPETICOES = 120;
const SEMENTE_SIMULACAO_INICIAL = 2026;

export function init(raiz, opcoes = {}) {
  const d3 = window.d3;
  if (!d3) {
    raiz.innerHTML = '<p class="widget-erro">A biblioteca D3 não foi carregada. Verifique a conexão e recarregue a página.</p>';
    return;
  }

  raiz.innerHTML = '';
  const { pessoas, resumo } = populacaoPadrao();
  const pessoasHospital = pessoas.filter((p) => p.usaHospital);
  const nPedido = Number.parseInt(opcoes.n, 10);
  const nInicial =
    Number.isFinite(nPedido) && nPedido >= 10 && nPedido <= 200
      ? Math.round(nPedido / 10) * 10
      : 60;

  const quadros = [
    {
      id: 'populacao',
      rotulo: 'População inteira',
      pessoas,
      mu: resumo.media,
      classe: 'azul',
      forma: 'circulo',
    },
    {
      id: 'hospital',
      rotulo: 'Só quem foi ao hospital',
      pessoas: pessoasHospital,
      mu: resumo.hospital.media,
      classe: 'vermelho',
      forma: 'quadrado',
    },
  ];

  const estado = {
    quadro: opcoes.quadro === 'hospital' ? 'hospital' : 'populacao',
    n: nInicial,
    seed: normalizarSemente(opcoes.semente, 2026),
    simulacaoSeed: SEMENTE_SIMULACAO_INICIAL,
    simulacao: [],
  };

  const controles = criar('div', 'controles');

  const controleQuadro = criarOpcoes({
    nome: 'quadro-amostragem',
    rotulo: 'De onde sorteio',
    opcoes: quadros.map((q) => ({ valor: q.id, texto: q.rotulo })),
    valorInicial: estado.quadro,
    aoMudar: (valor) => {
      estado.quadro = valor;
      atualizarAjudaQuadro();
      sortear({ falar: true });
    },
  });

  const controleN = criarControle({
    id: 'vies-n',
    rotulo: 'Tamanho da amostra · n',
    min: 10,
    max: 200,
    passo: 10,
    valor: estado.n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} pessoas`,
    aoMudar: (v) => {
      estado.n = v;
      sortear({ falar: false });
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const ajudaQuadro = criar('p', 'ajuda-tecnica');

  const botaoNovo = criar('button', 'botao botao--acento', 'Novo sorteio');
  botaoNovo.type = 'button';
  const acao = criar('div', 'acao-linha');
  acao.appendChild(botaoNovo);

  const controleSemente = criarControleSemente({
    valor: estado.seed,
    aoMudar: (nova) => {
      estado.seed = nova;
      sortear({ falar: true });
    },
  });

  const fixar = controleSemente.el.querySelector('input[type="checkbox"]');
  const refletirRotuloBotao = () => {
    botaoNovo.textContent = fixar.checked ? 'Repetir sorteio' : 'Novo sorteio';
  };
  fixar.addEventListener('change', refletirRotuloBotao);

  botaoNovo.addEventListener('click', () => {
    if (controleSemente.fixada()) {
      sortear({ falar: true });
      return;
    }
    controleSemente.definir(novaSemente());
  });

  controles.append(controleQuadro.el, controleN.el, acao, controleSemente.el, ajudaQuadro);

  const leitura = criar('div', 'leitura leitura--quatro');
  const itemEstimativa = criar('div', 'leitura-item');
  itemEstimativa.appendChild(criar('span', 'leitura-rotulo', 'Média da amostra (mmHg)'));
  const valorEstimativa = criar('span', 'leitura-valor');
  itemEstimativa.appendChild(valorEstimativa);

  const itemPopulacao = criar('div', 'leitura-item');
  itemPopulacao.appendChild(criar('span', 'leitura-rotulo', 'Média da população (mmHg)'));
  itemPopulacao.appendChild(criar('span', 'leitura-valor', fmt(resumo.media, 1)));

  const itemDiferenca = criar('div', 'leitura-item');
  itemDiferenca.appendChild(criar('span', 'leitura-rotulo', 'Diferença amostra − população (mmHg)'));
  const valorDiferenca = criar('span', 'leitura-valor');
  itemDiferenca.appendChild(valorDiferenca);

  const itemN = criar('div', 'leitura-item');
  itemN.appendChild(criar('span', 'leitura-rotulo', 'Pessoas na amostra'));
  const valorN = criar('span', 'leitura-valor');
  const notaN = criar('span', 'leitura-nota');
  itemN.append(valorN, notaN);

  leitura.append(itemEstimativa, itemPopulacao, itemDiferenca, itemN);

  const grafico = criar('div', 'grafico');

  const rodapeGrafico = criar('div', 'acao-linha');
  const notaSimulacao = criar('p', 'nota-controlo');
  const botaoSimulacao = criar('button', 'botao botao--texto', 'refazer simulação');
  botaoSimulacao.type = 'button';
  rodapeGrafico.append(notaSimulacao, botaoSimulacao);

  const nota = criar('p', 'nota-controlo');
  nota.textContent = 'Pressão arterial, idades e uso do hospital são simulados. O quadro hospitalar reúne pessoas mais velhas e com pressão mais alta: por isso a média dele difere da população.';

  raiz.append(controles, leitura, grafico, rodapeGrafico, nota);

  let refs = null;

  function quadroAtual() {
    return quadros.find((q) => q.id === estado.quadro);
  }

  function atualizarAjudaQuadro() {
    const quadro = quadroAtual();
    if (quadro.id === 'populacao') {
      ajudaQuadro.textContent = `Você está sorteando da população inteira: ${fmtInt(resumo.n)} adultos, média ${fmt(resumo.media, 1)} mmHg.`;
    } else {
      ajudaQuadro.textContent = `Você está sorteando apenas de quem passou pelo hospital: ${fmtInt(resumo.hospital.n)} pessoas, média ${fmt(resumo.hospital.media, 1)} mmHg. A média da população continua sendo ${fmt(resumo.media, 1)}.`;
    }
  }

  function sortear({ falar = true } = {}) {
    const quadro = quadroAtual();
    const rng = novoGerador(`${estado.seed}|vies|${estado.quadro}|${estado.n}`);
    const indices = sortearComGerador(quadro.pessoas, 'aleatoria', estado.n, rng);
    const mediaAmostra = mediaDaAmostra(quadro.pessoas, indices);
    estado.ultimo = { mediaAmostra, n: indices.length, quadro: estado.quadro };

    valorEstimativa.textContent = fmt(mediaAmostra, 1);
    valorDiferenca.textContent = fmtSinal(mediaAmostra - resumo.media);
    valorN.textContent = fmtInt(indices.length);
    notaN.textContent = quadro.id === 'hospital' ? 'do quadro hospitalar' : 'da população';

    if (refs) atualizarMarcador();
    if (falar) anunciar(resumoFalado());
  }

  function resumoFalado() {
    const ultimo = estado.ultimo;
    const quadro = quadros.find((q) => q.id === ultimo.quadro);
    const origem = quadro.id === 'hospital' ? 'de pessoas atendidas no hospital' : 'da população';
    return `Amostra ${origem}: ${fmtInt(ultimo.n)} pessoas, média ${fmt(ultimo.mediaAmostra, 1)} mmHg. Diferença de ${fmtSinal(ultimo.mediaAmostra - resumo.media)} em relação à população.`;
  }

  function simular(semente) {
    const rng = novoGerador(semente);
    const rngJitter = novoGerador(`${semente}|jitter`);
    const dados = [];

    quadros.forEach((quadro) => {
      NS_X.forEach((n) => {
        const medias = [];
        for (let repeticao = 0; repeticao < REPETICOES; repeticao++) {
          const indices = sortearComGerador(quadro.pessoas, 'aleatoria', n, rng);
          medias.push(mediaDaAmostra(quadro.pessoas, indices));
        }
        const jitters = Array.from({ length: REPETICOES }, () => rngJitter.uniforme(-1, 1));
        dados.push({ quadro: quadro.id, n, medias, jitter: jitters, media: media(medias) });
      });
    });

    return dados;
  }

  function construir(largura) {
    grafico.innerHTML = '';
    const compacto = largura < 440;
    const altura = compacto ? 290 : 330;
    const margem = {
      topo: 20,
      direita: compacto ? 88 : 112,
      base: 48,
      esquerda: 42,
    };
    const larguraPlot = Math.max(140, largura - margem.esquerda - margem.direita);
    const alturaPlot = altura - margem.topo - margem.base;

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('role', 'img')
      .attr(
        'aria-label',
        'Gráfico de funil comparando amostras da população com amostras de um quadro hospitalar. Cada ponto é a média de uma amostra; com n maior, os pontos se aproximam do centro do próprio quadro, mas o centro do hospital permanece mais alto que a média da população.',
      );

    const escalaX = d3.scaleLog().domain([8, 240]).range([0, larguraPlot]);

    const todasMedias = estado.simulacao.flatMap((d) => d.medias);
    let min = d3.min(todasMedias);
    let max = d3.max(todasMedias);
    const folga = Math.max(2, (max - min) * 0.08);
    min = Math.floor(min - folga);
    max = Math.ceil(max + folga);
    const escalaY = d3.scaleLinear().domain([min, max]).range([alturaPlot, 0]).nice();

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

    const eixoX = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(
        d3
          .axisBottom(escalaX)
          .tickValues(compacto ? [10, 40, 200] : [10, 20, 40, 80, 160, 200])
          .tickFormat(d3.format('d'))
          .tickSizeOuter(0),
      );
    eixoX.selectAll('text').attr('class', 'eixo-texto');
    eixoX.selectAll('line').attr('class', 'eixo-linha');
    eixoX.select('.domain').attr('class', 'eixo-linha');

    const eixoY = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
      .call(d3.axisLeft(escalaY).ticks(compacto ? 4 : 5).tickSizeOuter(0));
    eixoY.selectAll('text').attr('class', 'eixo-texto');
    eixoY.selectAll('line').attr('class', 'eixo-linha');
    eixoY.select('.domain').attr('class', 'eixo-linha');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('transform', `translate(12,${margem.topo + alturaPlot / 2}) rotate(-90)`)
      .attr('text-anchor', 'middle')
      .text('média da PAS (mmHg)');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', altura - 8)
      .attr('text-anchor', 'middle')
      .text('n (escala logarítmica)');

    // Referências: médias verdadeiras de cada quadro
    quadros.forEach((quadro, indice) => {
      const yRef = escalaY(quadro.mu);
      plot
        .append('line')
        .attr('class', `linha-referencia ${indice === 0 ? '' : 'linha-referencia--pontilhada '}traco-${quadro.classe}`)
        .attr('x1', 0)
        .attr('x2', larguraPlot)
        .attr('y1', yRef)
        .attr('y2', yRef)
        

    });

    // Pontos: cada um é a média de uma amostra
    const pontos = plot.append('g');
    estado.simulacao.forEach((serie) => {
      const quadro = quadros.find((q) => q.id === serie.quadro);
      serie.medias.forEach((m, k) => {
        const x = escalaX(serie.n) + serie.jitter[k] * 5;
        const y = escalaY(m);
        if (quadro.forma === 'quadrado') {
          pontos
            .append('rect')
            .attr('class', `ponto cor-${quadro.classe}`)
            .attr('x', x - 1.7)
            .attr('y', y - 1.7)
            .attr('width', 3.4)
            .attr('height', 3.4);
        } else {
          pontos
            .append('circle')
            .attr('class', `ponto cor-${quadro.classe}`)
            .attr('cx', x)
            .attr('cy', y)
            .attr('r', 1.7);
        }
      });
    });

    // Linhas das médias por quadro, com rótulo direto na ponta
    quadros.forEach((quadro) => {
      const series = estado.simulacao
        .filter((d) => d.quadro === quadro.id)
        .map((d) => ({ n: d.n, media: d.media }));

      const caminho = d3
        .line()
        .x((d) => escalaX(d.n))
        .y((d) => escalaY(d.media))(series);

      plot
        .append('path')
        .attr('class', `traco-media traco-${quadro.classe}`)
        .attr('d', caminho);

      series.forEach((d) => {
        plot
          .append('circle')
          .attr('class', `cor-${quadro.classe}`)
          .attr('cx', escalaX(d.n))
          .attr('cy', escalaY(d.media))
          .attr('r', 2.3);
      });

      const ultimo = series[series.length - 1];
      const rotulo = plot
        .append('text')
        .attr('class', 'rotulo-serie halo')
        .attr('x', larguraPlot + 8)
        .attr('text-anchor', 'start')
        .attr('y', escalaY(ultimo.media) - 8);
      rotulo
        .append('tspan')
        .attr('x', larguraPlot + 8)
        .text(quadro.id === 'populacao' ? 'sorteio da' : 'sorteio do');
      rotulo
        .append('tspan')
        .attr('x', larguraPlot + 8)
        .attr('dy', 11)
        .text(quadro.id === 'populacao' ? 'população' : 'hospital');
      rotulo
        .append('tspan')
        .attr('x', larguraPlot + 8)
        .attr('dy', 11)
        .attr('class', 'rotulo-referencia')
        .text(`μ = ${fmt(quadro.mu, 1)}`);
    });

    // Marcador do sorteio atual
    const marcador = plot.append('g').style('display', 'none');
    marcador
      .append('circle')
      .attr('class', 'marca-contorno acento-traco')
      .attr('r', 7);
    const marcadorTexto = marcador
      .append('text')
      .attr('class', 'rotulo-serie acento-cor halo')
      .text('este sorteio');

    refs = {
      svg,
      plot,
      escalaX,
      escalaY,
      larguraPlot,
      alturaPlot,
      marcador,
      marcadorTexto,
    };

    atualizarMarcador();
  }

  function atualizarMarcador() {
    if (!refs || !estado.ultimo) return;
    const { escalaX, escalaY, larguraPlot, marcador, marcadorTexto } = refs;
    const x = escalaX(estado.n);
    const y = escalaY(estado.ultimo.mediaAmostra);
    marcador.attr('transform', `translate(${x},${y})`).style('display', null);
    const ancorarFim = x > larguraPlot * 0.72;
    marcadorTexto
      .attr('x', ancorarFim ? -10 : 10)
      .attr('y', -9)
      .attr('text-anchor', ancorarFim ? 'end' : 'start');
  }

  function redesenhar() {
    const largura = Math.max(120, Math.floor(grafico.clientWidth));
    construir(largura);
  }

  function atualizarNotaSimulacao() {
    notaSimulacao.textContent = `Cada ponto é a média de uma amostra: ${REPETICOES} repetições para cada n, em cada quadro. Simulação com semente ${estado.simulacaoSeed}.`;
  }

  botaoSimulacao.addEventListener('click', () => {
    estado.simulacaoSeed = novaSemente();
    estado.simulacao = simular(estado.simulacaoSeed);
    redesenhar();
    atualizarNotaSimulacao();
    anunciar('Nova simulação calculada.');
  });

  observarLargura(grafico, (largura) => {
    if (largura <= 0) return;
    construir(largura);
  });

  // Primeiro desenho depois de anexar ao documento, para medir a largura.
  estado.simulacao = simular(estado.simulacaoSeed);
  atualizarNotaSimulacao();
  atualizarAjudaQuadro();
  construir(Math.max(120, Math.floor(grafico.clientWidth)));
  sortear({ falar: false });
}
