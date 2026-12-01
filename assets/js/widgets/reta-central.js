/* reta-central.js — Figura 7.1.
 *
 * Reta numérica com pontos arrastáveis. Média, mediana e moda se atualizam
 * em tempo real. O botão de outlier acrescenta um paciente com 120 dias e
 * mostra que a média se desloca muito mais que a mediana.
 *
 * Cada ponto é um <g role="slider"> operável por ponteiro e teclado.
 */

import {
  criar,
  criarBotao,
  criarLeitura,
  fmt,
  fmtInt,
  observarLargura,
} from './_comum.js';
import { media, mediana, moda } from '../core/estatistica.js';
import { anunciar } from '../core/a11y.js';
import { DADOS_RETA } from './_dados-fase2.js';

const BASE_Y = 118;
const ALTURA = 300;

function contarValores(valores) {
  const contagem = new Map();
  valores.forEach((v) => contagem.set(v, (contagem.get(v) || 0) + 1));
  return contagem;
}

export function init(raiz) {
  raiz.innerHTML = '';

  let refs = null;
  let larguraAtual = 0;
  let arrastando = null;
  let extraId = null;
  let temporizadorFala = null;

  const estado = { pontos: [], proximoId: 0 };

  const grafico = criar('div', 'grafico reta-grafico');

  const acoes = criar('div', 'acao-linha');
  const botaoExtra = criarBotao('Adicionar paciente com 120 dias', {
    classe: 'botao botao--acento',
  });
  const botaoReiniciar = criarBotao('Reiniciar dados', { classe: 'botao botao--texto' });
  acoes.append(botaoExtra, botaoReiniciar);

  const leitura = criarLeitura(
    [
      { chave: 'media', rotulo: 'Média (dias)' },
      { chave: 'mediana', rotulo: 'Mediana (dias)' },
      { chave: 'moda', rotulo: 'Moda (dias)' },
      { chave: 'n', rotulo: 'Pessoas' },
    ],
    { classe: 'leitura leitura--quatro' },
  );
  leitura.valores.moda.classList.add('leitura-valor--texto');

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Arraste os pontos com o mouse ou o dedo. Com o teclado, foque um ponto e use as setas; Home e End vão aos extremos. A moda pode ser múltipla ou não existir.';

  raiz.append(grafico, acoes, leitura.el, nota);

  function reiniciarDados() {
    estado.pontos = DADOS_RETA.map((valor, indice) => ({
      id: indice,
      valor,
      rotulo: `Paciente ${indice + 1}`,
      extra: false,
    }));
    estado.proximoId = DADOS_RETA.length;
    extraId = null;
    botaoExtra.textContent = 'Adicionar paciente com 120 dias';
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  function adicionarOuRemoverExtra() {
    if (extraId === null) {
      const id = estado.proximoId;
      estado.proximoId += 1;
      estado.pontos.push({
        id,
        valor: 120,
        rotulo: 'Paciente com internação longa',
        extra: true,
      });
      extraId = id;
      botaoExtra.textContent = 'Remover o paciente extra';
      construir(larguraAtual);
      anunciar(`Paciente com 120 dias adicionado. ${resumoFalado()}`);
    } else {
      estado.pontos = estado.pontos.filter((p) => p.id !== extraId);
      extraId = null;
      botaoExtra.textContent = 'Adicionar paciente com 120 dias';
      construir(larguraAtual);
      anunciar(`Paciente extra removido. ${resumoFalado()}`);
    }
  }

  botaoExtra.addEventListener('click', adicionarOuRemoverExtra);
  botaoReiniciar.addEventListener('click', () => {
    reiniciarDados();
    anunciar(`Dados reiniciados. ${resumoFalado()}`);
  });

  function dominioMaximo() {
    const maximo = Math.max(20, ...estado.pontos.map((p) => p.valor));
    return Math.max(20, Math.ceil((maximo * 1.08) / 10) * 10);
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const margem = { esquerda: 26, direita: 26 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const domMax = dominioMaximo();
    const escalaX = d3.scaleLinear().domain([0, domMax]).range([margem.esquerda, largura - margem.direita]);

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'group')
      .attr('aria-label', 'Reta numérica interativa de dias de internação');

    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda)
      .attr('y', 16)
      .text('dias de internação');

    const eixo = svg
      .append('g')
      .attr('class', 'eixo')
      .attr('transform', `translate(0,155)`)
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat(fmtInt).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');

    const grupoPontos = svg.append('g').attr('class', 'grupo-pontos');
    const pecas = new Map();

    estado.pontos.forEach((ponto, ordem) => {
      const g = grupoPontos
        .append('g')
        .attr('class', 'ponto-reta')
        .attr('tabindex', '0')
        .attr('role', 'slider')
        .attr('aria-valuemin', '0')
        .attr('aria-valuemax', String(domMax));

      g.append('rect')
        .attr('class', 'ponto-alvo')
        .attr('x', -22)
        .attr('y', -22)
        .attr('width', 44)
        .attr('height', 44);

      g.append('circle').attr('class', 'ponto-circulo').attr('r', 7);
      g.append('text').attr('class', 'ponto-valor').attr('text-anchor', 'middle').attr('y', -14);

      g.on('pointerdown', (evento) => {
        evento.preventDefault();
        g.node().setPointerCapture(evento.pointerId);
        arrastando = ponto.id;
        g.classed('ponto-arrastando', true);
      });

      g.on('pointermove', (evento) => {
        if (arrastando !== ponto.id) return;
        const [x] = d3.pointer(evento, svg.node());
        atualizarValor(ponto.id, Math.round(escalaX.invert(x)));
      });

      const soltar = (evento) => {
        if (arrastando !== ponto.id) return;
        arrastando = null;
        g.classed('ponto-arrastando', false);
        if (evento) {
          try {
            g.node().releasePointerCapture(evento.pointerId);
          } catch (e) {
            /* o ponteiro pode já ter sido liberado */
          }
        }
        anunciar(resumoFalado());
      };
      g.on('pointerup', soltar);
      g.on('pointercancel', soltar);

      g.on('keydown', (evento) => {
        const atual = estado.pontos.find((p) => p.id === ponto.id).valor;
        const passo = evento.shiftKey ? 5 : 1;
        let proximo = null;
        if (evento.key === 'ArrowLeft' || evento.key === 'ArrowDown') proximo = atual - passo;
        else if (evento.key === 'ArrowRight' || evento.key === 'ArrowUp') proximo = atual + passo;
        else if (evento.key === 'Home') proximo = 0;
        else if (evento.key === 'End') proximo = domMax;
        if (proximo === null) return;
        evento.preventDefault();
        atualizarValor(ponto.id, proximo);
        window.clearTimeout(temporizadorFala);
        temporizadorFala = window.setTimeout(() => anunciar(resumoFalado()), 450);
      });

      pecas.set(ponto.id, { g, circulo: g.select('.ponto-circulo'), texto: g.select('.ponto-valor') });
    });

    const grupoMedia = svg.append('g').attr('class', 'marcador-estatistica marcador-media');
    grupoMedia.append('path').attr('class', 'forma').attr('d', 'M0 -5 L6 0 L0 5 L-6 0 Z');
    const textoMedia = grupoMedia.append('text').attr('class', 'marcador-rotulo');

    const grupoMediana = svg.append('g').attr('class', 'marcador-estatistica marcador-mediana');
    grupoMediana.append('line').attr('class', 'forma').attr('x1', 0).attr('x2', 0).attr('y1', -6).attr('y2', 6);
    const textoMediana = grupoMediana.append('text').attr('class', 'marcador-rotulo');

    refs = {
      svg,
      escalaX,
      pecas,
      domMax,
      largura,
      margem,
      larguraPlot,
      grupoMedia,
      textoMedia,
      grupoMediana,
      textoMediana,
    };

    atualizar();
  }

  function atualizarValor(id, valor) {
    const ponto = estado.pontos.find((p) => p.id === id);
    if (!ponto) return;
    const max = refs ? refs.domMax : dominioMaximo();
    const novo = Math.max(0, Math.min(max, Math.round(valor)));
    if (novo === ponto.valor) return;
    ponto.valor = novo;
    atualizar();
  }

  function atualizar() {
    if (!refs) return;
    atualizarPosicoes();
    atualizarEstatisticas();
  }

  function atualizarPosicoes() {
    const { escalaX, pecas, largura } = refs;
    const ocorrencias = new Map();
    const mostrados = [];

    estado.pontos.forEach((ponto) => {
      const ocorrencia = ocorrencias.get(ponto.valor) || 0;
      ocorrencias.set(ponto.valor, ocorrencia + 1);
      const y = BASE_Y + Math.min(ocorrencia, 2) * 14;
      const x = escalaX(ponto.valor);
      const peca = pecas.get(ponto.id);
      if (!peca) return;
      peca.g.attr('transform', `translate(${x.toFixed(2)},${y})`);
      peca.texto.text(fmtInt(ponto.valor));
      peca.g
        .attr('aria-valuenow', String(ponto.valor))
        .attr('aria-valuemax', String(refs.domMax))
        .attr('aria-valuetext', `${ponto.valor} dias`)
        .attr(
          'aria-label',
          `${ponto.rotulo}: ${ponto.valor} dias. Arraste ou use as setas para mudar.`,
        );
      peca.g.classed('ponto-extra', Boolean(ponto.extra));

      let mostrar = Boolean(ponto.extra);
      if (!mostrar) {
        mostrar = mostrados.every((m) => Math.abs(m.x - x) >= 24 || Math.abs(m.y - y) >= 12);
      }
      peca.texto.attr('visibility', mostrar ? 'visible' : 'hidden');
      if (mostrar) mostrados.push({ x, y });
    });
  }

  function atualizarEstatisticas() {
    const valores = estado.pontos.map((p) => p.valor);
    const m = media(valores);
    const md = mediana(valores);
    const mo = moda(valores);
    const contagem = contarValores(valores);
    const modoTexto = mo.length
      ? mo.map((v) => `${fmtInt(v)} (${contagem.get(v)}×)`).join(' e ')
      : 'sem moda';

    leitura.definir('media', fmt(m, 1));
    leitura.definir('mediana', fmt(md, 1));
    leitura.definir('moda', modoTexto);
    leitura.definir('n', fmtInt(valores.length));

    const { escalaX, largura, margem, grupoMedia, textoMedia, grupoMediana, textoMediana } = refs;
    const xMedia = escalaX(m);
    const xMediana = escalaX(md);
    const limiteDireita = largura - margem.direita;
    const ancorarMedia = xMedia > limiteDireita - 95;
    const ancorarMediana = xMediana > limiteDireita - 105;

    grupoMedia.attr('transform', `translate(${xMedia.toFixed(2)},205)`);
    textoMedia
      .attr('x', ancorarMedia ? -8 : 8)
      .attr('text-anchor', ancorarMedia ? 'end' : 'start')
      .text(`média ${fmt(m, 1)}`);

    grupoMediana.attr('transform', `translate(${xMediana.toFixed(2)},230)`);
    textoMediana
      .attr('x', ancorarMediana ? -8 : 8)
      .attr('text-anchor', ancorarMediana ? 'end' : 'start')
      .text(`mediana ${fmt(md, 1)}`);

    refs.svg.attr(
      'aria-label',
      `Reta numérica com ${valores.length} pacientes. Valores entre ${fmtInt(Math.min(...valores))} e ${fmtInt(Math.max(...valores))} dias. Média ${fmt(m, 1)}, mediana ${fmt(md, 1)}, moda ${modoTexto}.`,
    );
  }

  function resumoFalado() {
    const valores = estado.pontos.map((p) => p.valor);
    const m = media(valores);
    const md = mediana(valores);
    const mo = moda(valores);
    const modoTexto = mo.length ? mo.map((v) => fmtInt(v)).join(' e ') : 'sem moda';
    return `Média ${fmt(m, 1)}, mediana ${fmt(md, 1)}, moda ${modoTexto}, com ${valores.length} pacientes.`;
  }

  reiniciarDados();

  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
