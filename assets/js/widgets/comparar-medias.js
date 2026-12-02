/* comparar-medias.js — Figura 8.1 de Metodologia Científica II.
 *
 * Duas amostras de pressão sistólica após 12 semanas (orientação usual e
 * caminhada). O estudante escolhe a diferença verdadeira, o desvio-padrão e
 * o tamanho dos grupos; a figura mostra os pontos, as médias, o intervalo de
 * confiança da diferença e o teste t de Welch.
 */

import {
  criar,
  criarBotao,
  criarControle,
  criarControleSemente,
  criarLeitura,
  fmt,
  fmtInt,
  fmtSinal,
  observarLargura,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { novoGerador } from '../core/rng.js';
import { testeTAmostras } from '../core/inferencia.js';

export const MEDIA_USUAL = 140;

/** Gera os dois grupos com a semente; a caminhada tem média 140 − δ. */
export function gerarGrupos({ delta, sigma, n, semente, sorteio }) {
  const rng = novoGerador(`comparar-medias|${semente}|${sorteio}`);
  const z1 = Array.from({ length: 100 }, () => rng.normal(0, 1));
  const z2 = Array.from({ length: 100 }, () => rng.normal(0, 1));
  return {
    usual: z1.slice(0, n).map((z) => MEDIA_USUAL + sigma * z),
    caminhada: z2.slice(0, n).map((z) => MEDIA_USUAL - delta + sigma * z),
  };
}

const formatarP = (p) => (p < 0.001 ? '< 0,001' : fmt(p, 3));

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { delta: 6, sigma: 14, n: 30, semente: 2026, sorteio: 0 };
  let larguraAtual = 0;
  let atual = null;

  const controles = criar('div', 'controles');
  const grade = criar('div', 'controles-linha');
  const falar = () => anunciar(resumoFalado());
  const cDelta = criarControle({
    id: 'medias-delta',
    rotulo: 'Diferença verdadeira',
    min: 0,
    max: 15,
    valor: estado.delta,
    formatar: (v) => `${fmtInt(v)} mmHg`,
    aria: (v) => `${v} milímetros de mercúrio`,
    aoMudar: (v) => {
      estado.delta = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  const cSigma = criarControle({
    id: 'medias-sigma',
    rotulo: 'Desvio-padrão',
    min: 5,
    max: 25,
    valor: estado.sigma,
    formatar: (v) => `${fmtInt(v)} mmHg`,
    aria: (v) => `${v} milímetros de mercúrio`,
    aoMudar: (v) => {
      estado.sigma = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  const cN = criarControle({
    id: 'medias-n',
    rotulo: 'Participantes por grupo',
    min: 5,
    max: 100,
    passo: 5,
    valor: estado.n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} por grupo`,
    aoMudar: (v) => {
      estado.n = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  grade.append(cDelta.el, cSigma.el, cN.el);
  const acoes = criar('div', 'acoes');
  const novo = criarBotao('Nova amostra', { classe: 'botao botao--acento' });
  novo.addEventListener('click', () => {
    estado.sorteio += 1;
    atualizar();
    falar();
  });
  acoes.appendChild(novo);
  const semente = criarControleSemente({
    valor: estado.semente,
    aoMudar: (v) => {
      estado.semente = v;
      estado.sorteio = 0;
      atualizar();
      falar();
    },
  });
  controles.append(grade, acoes, semente.el);

  const grafico = criar('div', 'grafico medias');
  const leitura = criarLeitura(
    [
      { chave: 'medias', rotulo: 'Médias: usual × caminhada' },
      { chave: 'dif', rotulo: 'Diferença (usual − caminhada)' },
      { chave: 'ic', rotulo: 'IC 95% da diferença' },
      { chave: 'teste', rotulo: 'Teste t de Welch' },
    ],
    { classe: 'leitura leitura--quatro' },
  );
  const nota = criar('p', 'nota-controlo',
    'Dados simulados de uma distribuição normal. O teste é o de Welch, padrão do t.test() no R, que não supõe variâncias iguais. A diferença verdadeira é a que você escolheu; a observada muda a cada amostra.');

  raiz.append(controles, grafico, leitura.el, nota);

  function calcular() {
    const g = gerarGrupos(estado);
    return { g, t: testeTAmostras(g.usual, g.caminhada) };
  }

  function resumoFalado() {
    const { t } = atual;
    return `Diferença observada ${fmt(t.dif, 1)} mmHg, intervalo de ${fmt(t.li, 1)} a ${fmt(t.ls, 1)}; p ${formatarP(t.p)}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';
    const { g, t } = atual;
    const margem = { topo: 10, direita: 14, esquerda: largura < 420 ? 74 : 92, base: 34 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaDados = 120;
    const alturaDif = 64;
    const altura = margem.topo + alturaDados + 46 + alturaDif + margem.base;

    const svg = d3.select(grafico).append('svg').attr('viewBox', `0 0 ${largura} ${altura}`).attr('role', 'img');

    /* Painel 1: os pontos de cada grupo e a média. */
    const x = d3.scaleLinear().domain([80, 200]).range([0, larguraPlot]);
    const p1 = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
    const limitar = (v) => Math.max(80, Math.min(200, v));
    const grupos = [
      { rotulo: 'Usual', valores: g.usual, media: t.grupo1.media, y: 28, classe: 'medias-ponto medias-ponto--usual' },
      { rotulo: 'Caminhada', valores: g.caminhada, media: t.grupo2.media, y: 88, classe: 'medias-ponto medias-ponto--caminhada' },
    ];
    grupos.forEach((grupo) => {
      svg.append('text').attr('class', 'rotulo-serie').attr('x', 0).attr('y', margem.topo + grupo.y + 4).text(grupo.rotulo);
      grupo.valores.forEach((v, i) => {
        const deslocamento = ((i * 37) % 21) - 10;
        p1.append('circle').attr('class', grupo.classe).attr('cx', x(limitar(v))).attr('cy', grupo.y + deslocamento).attr('r', 3.2);
      });
      p1.append('line').attr('class', 'medias-media').attr('x1', x(grupo.media)).attr('x2', x(grupo.media)).attr('y1', grupo.y - 17).attr('y2', grupo.y + 17);
    });
    const eixo1 = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaDados})`)
      .call(d3.axisBottom(x).ticks(largura < 420 ? 6 : 12).tickSizeOuter(0));
    eixo1.selectAll('text').attr('class', 'eixo-texto');
    eixo1.selectAll('line').attr('class', 'eixo-linha');
    eixo1.select('.domain').attr('class', 'eixo-linha');
    svg.append('text').attr('class', 'eixo-titulo').attr('x', margem.esquerda + larguraPlot / 2).attr('y', margem.topo + alturaDados + 30).attr('text-anchor', 'middle').text('pressão sistólica após 12 semanas (mmHg)');

    /* Painel 2: a diferença com o IC 95%, contra o zero. */
    const topo2 = margem.topo + alturaDados + 46;
    const xd = d3.scaleLinear().domain([-15, 30]).range([0, larguraPlot]);
    const p2 = svg.append('g').attr('transform', `translate(${margem.esquerda},${topo2})`);
    svg.append('text').attr('class', 'rotulo-serie').attr('x', 0).attr('y', topo2 + alturaDif / 2 + 4).text('Diferença');
    p2.append('line').attr('class', 'linha-referencia').attr('x1', xd(0)).attr('x2', xd(0)).attr('y1', 4).attr('y2', alturaDif - 4);
    p2.append('text').attr('class', 'rotulo-referencia halo').attr('x', xd(0) - 4).attr('y', 12).attr('text-anchor', 'end').text('sem diferença');
    const lim = (v) => Math.max(-15, Math.min(30, v));
    const yc = alturaDif / 2;
    p2.append('line').attr('class', 'medias-ic').attr('x1', xd(lim(t.li))).attr('x2', xd(lim(t.ls))).attr('y1', yc).attr('y2', yc);
    p2.append('circle').attr('class', 'medias-dif').attr('cx', xd(lim(t.dif))).attr('cy', yc).attr('r', 5);
    p2.append('line').attr('class', 'medias-verdade').attr('x1', xd(estado.delta)).attr('x2', xd(estado.delta)).attr('y1', yc - 14).attr('y2', yc + 14);
    p2.append('text').attr('class', 'rotulo-referencia halo').attr('x', xd(estado.delta)).attr('y', alturaDif + 2).attr('text-anchor', 'middle').text(`verdadeira ${fmtInt(estado.delta)}`);
    const eixo2 = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${topo2 + alturaDif + 6})`)
      .call(d3.axisBottom(xd).ticks(largura < 420 ? 5 : 10).tickSizeOuter(0));
    eixo2.selectAll('text').attr('class', 'eixo-texto');
    eixo2.selectAll('line').attr('class', 'eixo-linha');
    eixo2.select('.domain').attr('class', 'eixo-linha');

    svg.attr('aria-label', `Dois grupos de ${estado.n} participantes. Média usual ${fmt(t.grupo1.media, 1)} mmHg e caminhada ${fmt(t.grupo2.media, 1)} mmHg. Diferença ${fmt(t.dif, 1)} mmHg, intervalo de confiança de ${fmt(t.li, 1)} a ${fmt(t.ls, 1)}; p ${formatarP(t.p)}.`);
  }

  function atualizar() {
    atual = calcular();
    const { t } = atual;
    construir(larguraAtual || grafico.clientWidth || 560);
    leitura.definir('medias', `${fmt(t.grupo1.media, 1)} × ${fmt(t.grupo2.media, 1)}`);
    leitura.definir('dif', `${fmtSinal(t.dif, 1)} mmHg`);
    leitura.definir('ic', `${fmt(t.li, 1)} a ${fmt(t.ls, 1)}`);
    leitura.definir('teste', `t = ${fmt(t.t, 2)}; p ${formatarP(t.p)}`);
  }

  atualizar();
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
