/* gangorra-media.js — Figura 7.2.
 *
 * A média como ponto de equilíbrio: cada paciente é um peso na mesma
 * posição (dias de internação). O apoio pode ser movido; a viga inclina
 * conforme a soma dos desvios em relação ao apoio. O botão coloca o apoio
 * na média e a viga fica horizontal.
 */

import {
  criar,
  criarControle,
  criarBotao,
  criarLeitura,
  fmt,
  fmtSinal,
  observarLargura,
} from './_comum.js';
import { media } from '../core/estatistica.js';
import { anunciar } from '../core/a11y.js';
import { DADOS_RETA } from './_dados-fase2.js';

const BEAM_Y = 120;
const ALTURA = 270;

function agregarPesos(valores) {
  const mapa = new Map();
  valores.forEach((valor) => mapa.set(valor, (mapa.get(valor) || 0) + 1));
  return [...mapa.entries()].sort((a, b) => a[0] - b[0]);
}

export function init(raiz) {
  raiz.innerHTML = '';

  const valores = DADOS_RETA;
  const mediaValores = media(valores);
  const pesos = agregarPesos(valores);
  let larguraAtual = 0;

  const estado = { apoio: 8 };

  const controles = criar('div', 'controles');

  const controleApoio = criarControle({
    id: 'gangorra-apoio',
    rotulo: 'Posição do apoio',
    min: 0,
    max: 20,
    passo: 0.1,
    valor: estado.apoio,
    formatar: (v) => `${fmt(v, 1)} dias`,
    aria: (v) => `${fmt(v, 1)} dias`,
    aoMudar: (v) => {
      estado.apoio = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(situacaoFalada()),
  });

  const botaoEquilibrar = criarBotao('Equilibrar na média', {
    classe: 'botao botao--acento',
  });
  botaoEquilibrar.addEventListener('click', () => {
    const alvo = Math.round(mediaValores * 10) / 10;
    controleApoio.input.value = String(alvo);
    controleApoio.input.dispatchEvent(new Event('input', { bubbles: true }));
    controleApoio.atualizar();
    anunciar(
      `Apoio em ${fmt(alvo, 1)} dias. A viga fica equilibrada; a média dos ${valores.length} tempos é ${fmt(mediaValores, 1)} dias.`,
    );
  });

  const acoes = criar('div', 'acao-linha');
  acoes.appendChild(botaoEquilibrar);
  controles.append(controleApoio.el, acoes);

  const grafico = criar('div', 'grafico gangorra');

  const leitura = criarLeitura(
    [
      { chave: 'apoio', rotulo: 'Apoio (dias)' },
      { chave: 'media', rotulo: 'Média (dias)', inicial: fmt(mediaValores, 1) },
      { chave: 'torque', rotulo: 'Soma dos desvios' },
    ],
    { classe: 'leitura' },
  );

  const situacao = criar('p', 'situacao');

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Os pacientes têm o mesmo peso; a posição de cada um é o tempo de internação. Quando o apoio fica na média, a soma dos desvios à esquerda e à direita se anula.';

  raiz.append(controles, grafico, leitura.el, situacao, nota);

  function torque() {
    return pesos.reduce((soma, [valor, quantidade]) => soma + (valor - estado.apoio) * quantidade, 0);
  }

  function situacaoTexto(t) {
    if (Math.abs(t) < 0.05) return 'A viga está equilibrada.';
    if (t < 0) return 'O lado esquerdo pesa mais; a viga desce à esquerda.';
    return 'O lado direito pesa mais; a viga desce à direita.';
  }

  function situacaoFalada() {
    return `Apoio em ${fmt(estado.apoio, 1)} dias. ${situacaoTexto(torque())}`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const margem = { esquerda: 24, direita: 24 };
    const eixoY = 212;
    const escalaX = d3.scaleLinear().domain([0, 20]).range([margem.esquerda, largura - margem.direita]);
    const t = torque();
    const anguloGraus = Math.abs(t) < 0.05 ? 0 : Math.max(-6, Math.min(6, t * 0.7));
    const inclinacao = Math.tan((anguloGraus * Math.PI) / 180);
    const xApoio = escalaX(estado.apoio);
    const yNaViga = (valor) => BEAM_Y + (escalaX(valor) - xApoio) * inclinacao;

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${ALTURA}`)
      .attr('role', 'img');

    svg
      .append('text')
      .attr('class', 'gangorra-rotulo')
      .attr('x', margem.esquerda)
      .attr('y', 18)
      .text('tempo de internação (dias)');

    // apoio e viga
    svg
      .append('path')
      .attr('class', 'gangorra-apoio')
      .attr(
        'd',
        `M${xApoio} ${BEAM_Y + 1} L${xApoio - 11} ${BEAM_Y + 36} L${xApoio + 11} ${BEAM_Y + 36} Z`,
      );

    svg
      .append('line')
      .attr('class', 'gangorra-viga')
      .attr('x1', escalaX(0))
      .attr('y1', yNaViga(0))
      .attr('x2', escalaX(20))
      .attr('y2', yNaViga(20));

    svg
      .append('text')
      .attr('class', 'gangorra-rotulo')
      .attr('x', xApoio)
      .attr('y', BEAM_Y + 54)
      .attr('text-anchor', 'middle')
      .text('apoio');

    // pesos
    const grupoPesos = svg.append('g');
    pesos.forEach(([valor, quantidade]) => {
      const x = escalaX(valor);
      const y = yNaViga(valor);
      const g = grupoPesos.append('g').attr('transform', `translate(${x},${y})`);
      g.append('circle').attr('class', 'gangorra-peso').attr('r', 13);
      g.append('text')
        .attr('class', 'gangorra-peso-rotulo')
        .attr('text-anchor', 'middle')
        .attr('y', 3.5)
        .text(quantidade > 1 ? `${valor} ×${quantidade}` : String(valor));
    });

    // régua
    const eixo = svg
      .append('g')
      .attr('transform', `translate(0,${eixoY})`)
      .call(d3.axisBottom(escalaX).ticks(5).tickFormat(d3.format('d')).tickSizeOuter(0));
    eixo.selectAll('text').attr('class', 'eixo-texto');
    eixo.selectAll('line').attr('class', 'eixo-linha');
    eixo.select('.domain').attr('class', 'eixo-linha');

    svg.attr(
      'aria-label',
      `Gangorra com ${valores.length} pacientes. Apoio em ${fmt(estado.apoio, 1)} dias; ${situacaoTexto(t)}`,
    );

    leitura.definir('apoio', fmt(estado.apoio, 1));
    leitura.definir('torque', fmtSinal(t, 1));
    situacao.textContent = situacaoTexto(t);
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  construir(grafico.clientWidth || 560);

  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
