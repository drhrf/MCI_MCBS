/* banheira-prevalencia.js — Figura 9.1.
 *
 * Modelo de banheira em equilíbrio: a incidência é a torneira; a cura e o
 * óbito são os ralos; o nível da água representa a prevalência. O tratamento
 * que prolonga a vida sem curar reduz o ralo de óbito e faz o nível subir.
 *
 * Equilíbrio: prevalência = incidência / [1000 × (cura + óbito)], com
 * incidência por 1.000 pessoas-ano e taxas anuais.
 */

import {
  criar,
  criarControle,
  criarOpcoes,
  criarLeitura,
  fmt,
  fmtPct,
  observarLargura,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';

const FATOR_TRATAMENTO = 0.4; // reduz a taxa de óbito, sem mexer na cura
const NIVEL_MAXIMO = 0.5; // a escala da banheira vai até 50%

export function init(raiz) {
  raiz.innerHTML = '';

  const estado = {
    incidencia: 20,
    cura: 0.05,
    obito: 0.02,
    tratamento: false,
  };

  let larguraAtual = 0;

  const controles = criar('div', 'controles');

  const incidencia = criarControle({
    id: 'banheira-incidencia',
    rotulo: 'Incidência (por 1.000 pessoas/ano)',
    min: 5,
    max: 25,
    passo: 1,
    valor: estado.incidencia,
    formatar: (v) => fmt(v, 0),
    aria: (v) => `${v} casos novos por mil pessoas por ano`,
    aoMudar: (v) => {
      estado.incidencia = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const cura = criarControle({
    id: 'banheira-cura',
    rotulo: 'Taxa de cura (ao ano)',
    min: 0.05,
    max: 0.5,
    passo: 0.01,
    valor: estado.cura,
    formatar: (v) => fmtPct(v * 100, 0),
    aria: (v) => `${fmt(v * 100, 0)} por cento ao ano`,
    aoMudar: (v) => {
      estado.cura = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const obito = criarControle({
    id: 'banheira-obito',
    rotulo: 'Taxa de óbito (ao ano)',
    min: 0.02,
    max: 0.3,
    passo: 0.01,
    valor: estado.obito,
    formatar: (v) => fmtPct(v * 100, 0),
    aria: (v) => `${fmt(v * 100, 0)} por cento ao ano`,
    aoMudar: (v) => {
      estado.obito = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const tratamento = criarOpcoes({
    nome: 'banheira-tratamento',
    rotulo: 'Tratamento',
    opcoes: [
      { valor: 'sem', texto: 'Sem tratamento' },
      { valor: 'com', texto: 'Prolonga a vida sem curar' },
    ],
    valorInicial: 'sem',
    aoMudar: (valor) => {
      estado.tratamento = valor === 'com';
      atualizar();
      anunciar(resumoFalado());
    },
  });

  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent =
    'A banheira mostra o equilíbrio: a água entra pela incidência e sai pela cura e pelo óbito. O tratamento reduz apenas a saída por óbito; a cura não muda.';

  controles.append(incidencia.el, cura.el, obito.el, tratamento.el, ajuda);

  const grafico = criar('div', 'grafico banheira');

  const leitura = criarLeitura(
    [
      { chave: 'incidencia', rotulo: 'Incidência / 1.000' },
      { chave: 'cura', rotulo: 'Cura ao ano' },
      { chave: 'obito', rotulo: 'Óbito efetivo ao ano' },
      { chave: 'prevalencia', rotulo: 'Prevalência de equilíbrio' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'No equilíbrio, prevalência = incidência / [1000 × (cura + óbito)]. Na vida real, o nível leva tempo para se ajustar; aqui mostramos o destino da simulação, não a velocidade.';

  raiz.append(controles, grafico, leitura.el, nota);

  function obitoEfetivo() {
    return estado.obito * (estado.tratamento ? FATOR_TRATAMENTO : 1);
  }

  function prevalencia() {
    return estado.incidencia / (1000 * (estado.cura + obitoEfetivo()));
  }

  function resumoFalado() {
    const p = prevalencia();
    return `Prevalência de equilíbrio ${fmtPct(p * 100, 1)}. Incidência ${estado.incidencia} por mil por ano; cura ${fmt(estado.cura * 100, 0)} por cento; óbito efetivo ${fmt(obitoEfetivo() * 100, 1)} por cento.`;
  }

  function construir(larguraInformada) {
    const largura = Math.max(280, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';

    const p = Math.min(NIVEL_MAXIMO, prevalencia());
    const pReal = prevalencia();
    const obitoEfetivoValor = obitoEfetivo();

    leitura.definir('incidencia', fmt(estado.incidencia, 0));
    leitura.definir('cura', fmtPct(estado.cura * 100, 0));
    leitura.definir('obito', fmtPct(obitoEfetivoValor * 100, 1));
    leitura.definir('prevalencia', fmtPct(pReal * 100, 1));

    const altura = 330;
    const tubo = { x1: 80, x2: 280, topo: 80, base: 250 };
    const alturaMax = 164;
    const nivelY = tubo.base - 6 - (p / NIVEL_MAXIMO) * alturaMax;

    const svg = d3
      .select(grafico)
      .append('svg')
      .attr('viewBox', `0 0 360 ${altura}`)
      .attr('role', 'img');

    // torneira e fluxo de entrada
    svg
      .append('path')
      .attr('class', 'banheira-fluxo')
      .attr('d', 'M42 40 H80 V78');
    svg
      .append('text')
      .attr('class', 'banheira-rotulo')
      .attr('x', 42)
      .attr('y', 28)
      .text(`incidência ${fmt(estado.incidencia, 0)}/1.000`);
    svg
      .append('text')
      .attr('class', 'banheira-texto')
      .attr('x', 92)
      .attr('y', 56)
      .text('casos novos');

    // tubo
    svg
      .append('path')
      .attr('class', 'banheira-contorno')
      .attr('d', `M${tubo.x1} ${tubo.topo} V${tubo.base} H${tubo.x2} V${tubo.topo}`);
    svg
      .append('line')
      .attr('class', 'banheira-contorno')
      .attr('x1', tubo.x1 - 4)
      .attr('x2', tubo.x2 + 4)
      .attr('y1', tubo.topo)
      .attr('y2', tubo.topo);

    // água
    svg
      .append('rect')
      .attr('class', 'banheira-agua')
      .attr('x', tubo.x1 + 3)
      .attr('y', nivelY)
      .attr('width', tubo.x2 - tubo.x1 - 6)
      .attr('height', tubo.base - 3 - nivelY);
    svg
      .append('line')
      .attr('class', 'banheira-nivel')
      .attr('x1', tubo.x1 + 3)
      .attr('x2', tubo.x2 - 3)
      .attr('y1', nivelY)
      .attr('y2', nivelY);

    svg
      .append('text')
      .attr('class', 'banheira-rotulo halo')
      .attr('x', tubo.x1 + 8)
      .attr('y', nivelY - 6)
      .text(`prevalência ${fmtPct(pReal * 100, 1)}`);

    // escala do nível
    for (let pct = 0; pct <= 50; pct += 10) {
      const y = tubo.base - 6 - (pct / 50) * alturaMax;
      svg
        .append('line')
        .attr('class', 'banheira-escala')
        .attr('x1', tubo.x2 + 6)
        .attr('x2', tubo.x2 + 12)
        .attr('y1', y)
        .attr('y2', y);
      svg
        .append('text')
        .attr('class', 'banheira-texto')
        .attr('x', tubo.x2 + 15)
        .attr('y', y + 3)
        .text(`${pct}%`);
    }

    // ralos
    const ralos = [
      { x: 115, rotulo: 'cura', valor: fmtPct(estado.cura * 100, 0) },
      { x: 245, rotulo: 'óbito', valor: fmtPct(obitoEfetivoValor * 100, 1) },
    ];
    ralos.forEach(({ x, rotulo, valor }) => {
      svg
        .append('path')
        .attr('class', 'banheira-fluxo')
        .attr('d', `M${x} ${tubo.base} V${tubo.base + 24}`);
      svg
        .append('path')
        .attr('class', 'banheira-fluxo')
        .attr('d', `M${x - 4} ${tubo.base + 18} L${x} ${tubo.base + 24} L${x + 4} ${tubo.base + 18}`)
        .attr('fill', 'none');
      svg
        .append('text')
        .attr('class', 'banheira-rotulo')
        .attr('x', x)
        .attr('y', tubo.base + 42)
        .attr('text-anchor', 'middle')
        .text(rotulo);
      svg
        .append('text')
        .attr('class', 'banheira-texto')
        .attr('x', x)
        .attr('y', tubo.base + 56)
        .attr('text-anchor', 'middle')
        .text(valor);
    });

    if (estado.tratamento) {
      svg
        .append('text')
        .attr('class', 'banheira-texto')
        .attr('x', 180)
        .attr('y', 314)
        .attr('text-anchor', 'middle')
        .text('tratamento ativo: só o ralo de óbito diminui');
    }

    svg.attr(
      'aria-label',
      `Banheira de prevalência. Incidência ${estado.incidencia} por mil por ano; cura ${fmt(estado.cura * 100, 0)} por cento ao ano; óbito efetivo ${fmt(obitoEfetivoValor * 100, 1)} por cento ao ano; prevalência de equilíbrio ${fmtPct(pReal * 100, 1)}${estado.tratamento ? ', com tratamento que prolonga a vida sem curar' : ''}.`,
    );
  }

  function atualizar() {
    construir(larguraAtual || grafico.clientWidth || 560);
  }

  construir(grafico.clientWidth || 560);

  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
