/* alvo-afericao.js — Figura 5.1 de Metodologia Científica II.
 *
 * Trinta registros da pressão sistólica de um mesmo paciente, cujo valor
 * verdadeiro é 120 mmHg. O estudante ajusta o erro sistemático (viés do
 * aparelho), o erro aleatório (desvio-padrão de uma medida) e quantas
 * leituras são promediadas em cada registro. Repetir a medida reduz o erro
 * aleatório; o viés continua igual.
 */

import {
  criar,
  criarBotao,
  criarControle,
  criarOpcoes,
  criarControleSemente,
  criarLeitura,
  fmt,
  fmtSinal,
  observarLargura,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { novoGerador, media, desvioPadraoAmostral } from '../core/rng.js';

export const VERDADEIRO = 120;
export const REGISTROS = 30;
const ALTURA = 230;

const PRESETS = [
  { texto: 'Preciso e acurado', vies: 0, dp: 2 },
  { texto: 'Preciso, sem acurácia', vies: 8, dp: 2 },
  { texto: 'Acurado, sem precisão', vies: 0, dp: 8 },
  { texto: 'Nem um nem outro', vies: 8, dp: 8 },
];

/** Registros simulados: cada um é a média de k leituras com viés e erro aleatório. */
export function simularRegistros({ vies, dp, leituras, semente }) {
  const rng = novoGerador(`afericao|${semente}`);
  const z = Array.from({ length: REGISTROS }, () => Array.from({ length: 3 }, () => rng.normal(0, 1)));
  return z.map((linha) => {
    const usadas = linha.slice(0, leituras);
    return VERDADEIRO + vies + dp * (usadas.reduce((s, v) => s + v, 0) / leituras);
  });
}

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { vies: 8, dp: 2, leituras: 1, semente: 2026 };
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const grade = criar('div', 'controles-linha');
  const controleVies = criarControle({
    id: 'afericao-vies',
    rotulo: 'Erro sistemático (viés)',
    min: 0,
    max: 12,
    valor: estado.vies,
    formatar: (v) => `${fmtSinal(v, 0)} mmHg`,
    aria: (v) => `${v} milímetros de mercúrio a mais`,
    aoMudar: (v) => {
      estado.vies = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  const controleDp = criarControle({
    id: 'afericao-dp',
    rotulo: 'Erro aleatório (DP de uma leitura)',
    min: 1,
    max: 10,
    passo: 0.5,
    valor: estado.dp,
    formatar: (v) => `${fmt(v, 1)} mmHg`,
    aria: (v) => `desvio-padrão de ${fmt(v, 1)} milímetros de mercúrio`,
    aoMudar: (v) => {
      estado.dp = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  grade.append(controleVies.el, controleDp.el);

  const leituras = criarOpcoes({
    rotulo: 'Leituras por registro (usa a média)',
    opcoes: [
      { valor: '1', texto: '1 leitura' },
      { valor: '2', texto: 'média de 2' },
      { valor: '3', texto: 'média de 3' },
    ],
    valorInicial: '1',
    aoMudar: (v) => {
      estado.leituras = Number(v);
      atualizar();
      anunciar(resumoFalado());
    },
  });

  const presets = criar('div', 'botoes-serie');
  PRESETS.forEach((p) => {
    const botao = criarBotao(p.texto);
    botao.addEventListener('click', () => {
      estado.vies = p.vies;
      estado.dp = p.dp;
      controleVies.input.value = String(p.vies);
      controleDp.input.value = String(p.dp);
      controleVies.atualizar();
      controleDp.atualizar();
      atualizar();
      anunciar(`${p.texto}. ${resumoFalado()}`);
    });
    presets.appendChild(botao);
  });

  const semente = criarControleSemente({
    valor: estado.semente,
    aoMudar: (v) => {
      estado.semente = v;
      atualizar();
    },
  });

  controles.append(grade, leituras.el, presets, semente.el);

  const grafico = criar('div', 'grafico afericao');
  const leitura = criarLeitura(
    [
      { chave: 'media', rotulo: 'Média dos registros' },
      { chave: 'vies', rotulo: 'Viés observado' },
      { chave: 'dp', rotulo: 'DP dos registros' },
      { chave: 'cv', rotulo: 'Coeficiente de variação' },
    ],
    { classe: 'leitura leitura--quatro' },
  );
  const nota = criar('p', 'nota-controlo',
    'Valores simulados. O viés observado é a média dos registros menos o valor verdadeiro; o DP dos registros mede a precisão e cai com a raiz do número de leituras promediadas.');

  raiz.append(controles, grafico, leitura.el, nota);

  function calcular() {
    const valores = simularRegistros(estado);
    const m = media(valores);
    const dp = desvioPadraoAmostral(valores);
    return { valores, m, dp, cv: (100 * dp) / m };
  }

  function resumoFalado() {
    const r = calcular();
    return `Média ${fmt(r.m, 1)} mmHg, viés ${fmtSinal(r.m - VERDADEIRO, 1)}, desvio-padrão ${fmt(r.dp, 1)}.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';
    const r = calcular();
    const margem = { topo: 34, direita: 16, base: 40, esquerda: 16 };
    const larguraPlot = largura - margem.esquerda - margem.direita;
    const alturaPlot = ALTURA - margem.topo - margem.base;

    const svg = d3.select(grafico).append('svg').attr('viewBox', `0 0 ${largura} ${ALTURA}`).attr('role', 'img');
    const x = d3.scaleLinear().domain([95, 150]).range([0, larguraPlot]);
    const eixo = svg
      .append('g')
      .attr('transform', `translate(${margem.esquerda},${margem.topo + alturaPlot})`)
      .call(d3.axisBottom(x).ticks(largura < 420 ? 6 : 11).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');
    svg
      .append('text')
      .attr('class', 'eixo-titulo')
      .attr('x', margem.esquerda + larguraPlot / 2)
      .attr('y', ALTURA - 6)
      .attr('text-anchor', 'middle')
      .text('pressão sistólica registrada (mmHg)');

    const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
    const limitar = (v) => Math.max(95, Math.min(150, v));

    plot.append('line').attr('class', 'linha-referencia').attr('x1', x(VERDADEIRO)).attr('x2', x(VERDADEIRO)).attr('y1', -6).attr('y2', alturaPlot);
    plot.append('text').attr('class', 'rotulo-referencia halo').attr('x', x(VERDADEIRO)).attr('y', -12).attr('text-anchor', 'middle').text('verdadeiro: 120');

    r.valores.forEach((v, i) => {
      const y = alturaPlot * 0.12 + ((i * 7) % REGISTROS) * ((alturaPlot * 0.76) / REGISTROS);
      plot.append('circle').attr('class', 'afericao-ponto').attr('cx', x(limitar(v))).attr('cy', y).attr('r', 4);
    });

    const xm = x(limitar(r.m));
    plot.append('line').attr('class', 'afericao-media').attr('x1', xm).attr('x2', xm).attr('y1', 0).attr('y2', alturaPlot);
    const ancora = xm > larguraPlot - 90 ? 'end' : 'start';
    plot
      .append('text')
      .attr('class', 'rotulo-serie acento-cor halo')
      .attr('x', xm + (ancora === 'end' ? -5 : 5))
      .attr('y', alturaPlot - 4)
      .attr('text-anchor', ancora)
      .text(`média ${fmt(r.m, 1)}`);

    svg.attr('aria-label', `Trinta registros de pressão sistólica com valor verdadeiro de 120 mmHg. Média ${fmt(r.m, 1)} mmHg, viés ${fmtSinal(r.m - VERDADEIRO, 1)} mmHg, desvio-padrão ${fmt(r.dp, 1)} mmHg.`);

    leitura.definir('media', `${fmt(r.m, 1)} mmHg`);
    leitura.definir('vies', `${fmtSinal(r.m - VERDADEIRO, 1)} mmHg`);
    leitura.definir('dp', `${fmt(r.dp, 1)} mmHg`);
    leitura.definir('cv', `${fmt(r.cv, 1)}%`);
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  construir(grafico.clientWidth || 560);
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
