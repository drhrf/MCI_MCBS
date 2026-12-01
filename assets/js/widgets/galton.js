/* galton.js — Figura 11.1.
 *
 * Tabuleiro de Galton: cada bolinha desce por fileiras de pinos e escolhe
 * direita com probabilidade p. O histograma de bolinhas por coluna se aproxima
 * da distribuição binomial. A linha tracejada mostra a proporção esperada.
 */

import {
  criar,
  criarBotao,
  criarControle,
  criarControleSemente,
  criarLeitura,
  fmt,
  fmtInt,
  fmtPct,
  observarLargura,
} from './_comum.js';
import { novoGerador } from '../core/rng.js';
import { probabilidadeBinomial } from '../core/probabilidade.js';
import { anunciar, movimentoReduzido } from '../core/a11y.js';

const ALTURA = 390;

export function init(raiz) {
  raiz.innerHTML = '';

  let fileiras = 10;
  let p = 0.5;
  let semente = 2026;
  let gerador = novoGerador(semente);
  let contagens = Array(fileiras + 1).fill(0);
  let total = 0;
  let animando = false;
  let tokenAnimacao = 0;
  let svg = null;
  let bolaCamada = null;
  let geo = null;

  const controles = criar('div', 'controles');
  const gradeControles = criar('div', 'controles-linha');

  const controleFileiras = criarControle({
    id: 'galton-fileiras',
    rotulo: 'Fileiras',
    min: 6,
    max: 12,
    valor: fileiras,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} fileiras`,
    aoMudar: (valor) => {
      if (valor === fileiras) return;
      fileiras = valor;
      cancelarAnimacao();
      zerarContagens();
      construir();
      anunciar(`Tabuleiro com ${fileiras} fileiras; bolinhas zeradas.`);
    },
  });

  const controleP = criarControle({
    id: 'galton-p',
    rotulo: 'Probabilidade à direita',
    min: 20,
    max: 80,
    passo: 5,
    valor: Math.round(p * 100),
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `${v} por cento de chance de desvio à direita`,
    aoMudar: (valor) => {
      const novo = valor / 100;
      if (novo === p) return;
      p = novo;
      cancelarAnimacao();
      zerarContagens();
      construir();
    },
  });

  gradeControles.append(controleFileiras.el, controleP.el);

  const controleSemente = criarControleSemente({
    valor: semente,
    aoMudar: (valor) => {
      semente = valor;
      cancelarAnimacao();
      zerarContagens();
      construir();
    },
  });

  const acoes = criar('div', 'acoes');
  const botaoUm = criarBotao('soltar 1');
  const botaoVinteCinco = criarBotao('soltar 25');
  const botaoZerar = criarBotao('zerar', { classe: 'botao botao--texto' });
  botaoUm.addEventListener('click', () => soltar(1));
  botaoVinteCinco.addEventListener('click', () => soltar(25));
  botaoZerar.addEventListener('click', () => {
    cancelarAnimacao();
    zerarContagens();
    construir();
    anunciar('Tabuleiro zerado.');
  });
  acoes.append(botaoUm, botaoVinteCinco, botaoZerar);

  controles.append(gradeControles, controleSemente.el, acoes);

  const leitura = criarLeitura(
    [
      { chave: 'bolinhas', rotulo: 'Bolinhas soltas', inicial: '0' },
      { chave: 'alvo', rotulo: 'p escolhido', inicial: fmtPct(p * 100, 0) },
      { chave: 'observado', rotulo: 'Fração observada à direita', inicial: '—' },
    ],
    { classe: 'leitura leitura--tres' },
  );

  const grafico = criar('div', 'grafico galton');
  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Cada bolinha passa por uma fileira de pinos e desvia à direita com probabilidade p. O histograma de colunas deve se aproximar da distribuição binomial; a linha tracejada marca a proporção esperada.';
  const legenda = criar('p', 'legenda-widget');
  legenda.textContent =
    'Coluna = número de desvios à direita. A linha tracejada é a binomial com o mesmo número de bolinhas.';

  raiz.append(controles, grafico, leitura.el, legenda, nota);

  function zerarContagens() {
    contagens = Array(fileiras + 1).fill(0);
    total = 0;
    gerador = novoGerador(semente);
    atualizarLeituras();
  }

  function atualizarLeituras() {
    leitura.definir('bolinhas', fmtInt(total));
    leitura.definir('alvo', fmtPct(p * 100, 0));
    if (total === 0) {
      leitura.definir('observado', '—');
      return;
    }
    const direitas = contagens.reduce((soma, c, k) => soma + c * k, 0);
    leitura.definir('observado', fmtPct((direitas / (total * fileiras)) * 100, 1));
  }

  function cancelarAnimacao() {
    tokenAnimacao += 1;
    animando = false;
    botaoUm.disabled = false;
    botaoVinteCinco.disabled = false;
    if (bolaCamada) bolaCamada.selectAll('*').remove();
  }

  function medirLargura() {
    return Math.max(300, Math.floor(grafico.clientWidth || 576));
  }

  function construir() {
    const largura = medirLargura();
    const margem = { topo: 18, direita: 14, base: 40, esquerda: 14 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const espaco = larguraPlot / (fileiras + 2);
    const centro = margem.esquerda + larguraPlot / 2;
    const boardAltura = 205;
    const rowGap = boardAltura / (fileiras + 1);
    const binTopo = margem.topo + boardAltura + 16;
    const binAltura = 92;
    const binBase = binTopo + binAltura;
    const maxPmf = Math.max(...contagens.map((_, k) => probabilidadeBinomial(fileiras, p, k)));
    const escala = Math.max(1, ...contagens, total * maxPmf);

    geo = { largura, margem, espaco, centro, rowGap, binTopo, binBase, binAltura, escala };

    grafico.innerHTML = '';
    svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'img');

    svg
      .append('line')
      .attr('class', 'galton-base')
      .attr('x1', centro - fileiras / 2 * espaco)
      .attr('x2', centro + fileiras / 2 * espaco)
      .attr('y1', binBase)
      .attr('y2', binBase);

    // pinos
    const pinos = svg.append('g').attr('class', 'galton-pinos');
    for (let r = 0; r < fileiras; r++) {
      for (let j = 0; j <= r; j++) {
        pinos
          .append('circle')
          .attr('class', 'galton-pino')
          .attr('cx', centro + (j - r / 2) * espaco)
          .attr('cy', margem.topo + (r + 0.5) * rowGap)
          .attr('r', Math.max(1.4, Math.min(2.6, espaco * 0.09)));
      }
    }

    // colunas e contagens
    const bins = svg.append('g').attr('class', 'galton-bins');
    contagens.forEach((quantidade, k) => {
      const x = centro + (k - fileiras / 2) * espaco - espaco * 0.34;
      const larguraBarra = espaco * 0.68;
      const alturaBarra = (quantidade / escala) * binAltura;
      bins
        .append('rect')
        .attr('class', 'galton-barra')
        .attr('x', x)
        .attr('y', binBase - alturaBarra)
        .attr('width', larguraBarra)
        .attr('height', alturaBarra);
      if (quantidade > 0) {
        bins
          .append('text')
          .attr('class', 'galton-contagem halo')
          .attr('x', x + larguraBarra / 2)
          .attr('y', binBase - alturaBarra - 5)
          .attr('text-anchor', 'middle')
          .text(fmtInt(quantidade));
      }
      bins
        .append('text')
        .attr('class', 'galton-rotulo')
        .attr('x', x + larguraBarra / 2)
        .attr('y', binBase + 14)
        .attr('text-anchor', 'middle')
        .text(String(k));
    });

    // linha da binomial esperada
    if (total > 0) {
      const pontos = contagens.map((_, k) => ({
        x: centro + (k - fileiras / 2) * espaco,
        y: binBase - (total * probabilidadeBinomial(fileiras, p, k) / escala) * binAltura,
      }));
      svg
        .append('path')
        .attr('class', 'traco-esperado')
        .attr(
          'd',
          d3
            .line()
            .x((ponto) => ponto.x)
            .y((ponto) => ponto.y)
            .curve(d3.curveMonotoneX)(pontos),
        );
    }

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', centro)
      .attr('y', ALTURA - 6)
      .attr('text-anchor', 'middle')
      .text('desvios à direita');

    bolaCamada = svg.append('g').attr('class', 'galton-bolas');

    const resumoColunas = contagens
      .map((c, k) => `${k}: ${c}`)
      .join(', ');
    svg.attr(
      'aria-label',
      `Tabuleiro de Galton com ${fileiras} fileiras e p = ${fmtPct(p * 100, 0)}. ` +
        `Bolinhas por coluna: ${resumoColunas}.`,
    );

    atualizarLeituras();
  }

  function pontoFinal(k) {
    return {
      x: geo.centro + (k - fileiras / 2) * geo.espaco,
      y: geo.binBase - 4,
    };
  }

  function soltar(quantidade) {
    if (animando) return;

    const jogadas = [];
    for (let i = 0; i < quantidade; i++) {
      let posicao = 0;
      const passos = [];
      for (let r = 0; r < fileiras; r++) {
        posicao += gerador.aleatorio() < p ? 1 : 0;
        passos.push(posicao);
      }
      jogadas.push({ passos, posicaoFinal: posicao });
    }

    if (movimentoReduzido()) {
      jogadas.forEach((j) => {
        contagens[j.posicaoFinal] += 1;
        total += 1;
      });
      construir();
      anunciar(`${quantidade} bolinha(s) soltada(s). Total: ${total}.`);
      return;
    }

    if (!geo || !bolaCamada) construir();
    animando = true;
    tokenAnimacao += 1;
    const meuToken = tokenAnimacao;
    botaoUm.disabled = true;
    botaoVinteCinco.disabled = true;

    const inicio = performance.now();
    const duracao = fileiras * 55 + 330;
    const atrasoEntre = 32;

    const bolinhas = jogadas.map((jogada, indice) => {
      const pontos = [{ x: geo.centro, y: geo.margem.topo - 12 }];
      for (let r = 0; r < fileiras; r++) {
        pontos.push({
          x: geo.centro + (jogada.passos[r] - (r + 1) / 2) * geo.espaco,
          y: geo.margem.topo + (r + 1) * geo.rowGap,
        });
      }
      pontos.push(pontoFinal(jogada.posicaoFinal));
      const no = bolaCamada
        .append('circle')
        .attr('class', 'galton-bola')
        .attr('cx', pontos[0].x)
        .attr('cy', pontos[0].y)
        .attr('r', 3)
        .attr('opacity', 0)
        .node();
      return { no, pontos, jogada, atraso: indice * atrasoEntre, terminou: false };
    });

    function posicionar(bolinha, progresso) {
      const trechos = bolinha.pontos.length - 1;
      const posicao = Math.min(trechos, progresso * trechos);
      const trecho = Math.min(trechos - 1, Math.floor(posicao));
      const fracao = posicao - trecho;
      const a = bolinha.pontos[trecho];
      const b = bolinha.pontos[trecho + 1];
      d3.select(bolinha.no)
        .attr('cx', a.x + (b.x - a.x) * fracao)
        .attr('cy', a.y + (b.y - a.y) * fracao);
    }

    function animar(agora) {
      if (meuToken !== tokenAnimacao) return;
      let restantes = 0;
      bolinhas.forEach((bolinha) => {
        if (bolinha.terminou) return;
        restantes += 1;
        const decorrido = agora - inicio - bolinha.atraso;
        if (decorrido < 0) return;
        d3.select(bolinha.no).attr('opacity', 1);
        const progresso = decorrido / duracao;
        if (progresso >= 1) {
          bolinha.terminou = true;
          contagens[bolinha.jogada.posicaoFinal] += 1;
          total += 1;
          d3.select(bolinha.no).remove();
          return;
        }
        posicionar(bolinha, progresso);
      });

      if (restantes > 0) {
        requestAnimationFrame(animar);
        return;
      }

      animando = false;
      botaoUm.disabled = false;
      botaoVinteCinco.disabled = false;
      construir();
      anunciar(`${quantidade} bolinha(s) soltada(s). Total: ${total}.`);
    }

    requestAnimationFrame(animar);
  }

  construir();
  observarLargura(grafico, () => {
    if (!animando) construir();
  });
}
