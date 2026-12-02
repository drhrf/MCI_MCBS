/* risco-absoluto.js — Figura 2.2 de Metodologia Científica II.
 *
 * Risco relativo, redução absoluta do risco e NNT. O estudante escolhe o risco
 * do evento no grupo controle e o risco relativo do tratamento; a figura mostra
 * 1.000 pessoas tratadas: as que têm o evento mesmo com o tratamento, as que
 * deixam de tê-lo por causa dele e as que não o teriam de qualquer forma. A
 * mesma redução relativa vale muito ou pouco conforme o risco de partida.
 *
 * Desenho em SVG puro: a aula 2 não carrega o D3.
 */

import { criar, criarControle, criarLeitura, criarBotao, fmt, fmtInt, observarLargura } from './_comum.js';
import { anunciar } from '../core/a11y.js';

export const PESSOAS = 1000;
const COLUNAS = 40;
const SVG = 'http://www.w3.org/2000/svg';

/** Medidas de efeito para o risco no controle `rc` e o risco relativo `rr` (proporções). */
export function calcular(rc, rr) {
  const rt = rc * rr;
  const rar = rc - rt;
  const nnt = rar > 0 ? 1 / rar : Infinity;
  /* Em 1.000 pessoas: eventos que acontecem com o tratamento e eventos evitados. */
  const comEvento = Math.round(rt * PESSOAS);
  const evitados = Math.round(rc * PESSOAS) - comEvento;
  return {
    rt,
    rrr: 1 - rr,
    rar,
    nnt,
    /* Por convenção, o NNT é arredondado para cima. */
    nntArredondado: Number.isFinite(nnt) ? Math.ceil(nnt - 1e-9) : Infinity,
    comEvento,
    evitados,
    semEvento: PESSOAS - comEvento - evitados,
  };
}

/* Percentual com mais casas quando o valor é pequeno: 6,0% e 0,30%. */
const pct = (proporcao) => `${fmt(100 * proporcao, 100 * proporcao < 1 ? 2 : 1)}%`;

/* "0,2 ponto", "4,0 pontos": abaixo de 2, o substantivo fica no singular. */
function pontos(proporcao) {
  const valor = 100 * proporcao;
  return `${fmt(valor, valor < 1 ? 2 : 1)} ${valor < 2 ? 'ponto' : 'pontos'}`;
}

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { rc: 10, rr: 0.6 };

  const controles = criar('div', 'controles');
  const grade = criar('div', 'controles-linha');
  const falar = () => anunciar(resumoFalado());
  const controleRc = criarControle({
    id: 'nnt-risco-controle',
    rotulo: 'Risco no grupo controle',
    min: 0.5,
    max: 40,
    passo: 0.5,
    valor: estado.rc,
    formatar: (v) => `${fmt(v, 1)}%`,
    aria: (v) => `${fmt(v, 1)} por cento`,
    aoMudar: (v) => {
      estado.rc = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  const controleRr = criarControle({
    id: 'nnt-risco-relativo',
    rotulo: 'Risco relativo do tratamento · RR',
    min: 0.2,
    max: 1,
    passo: 0.05,
    valor: estado.rr,
    formatar: (v) => fmt(v, 2),
    aoMudar: (v) => {
      estado.rr = v;
      atualizar();
    },
    aoConfirmar: falar,
  });
  grade.append(controleRc.el, controleRr.el);

  const atalhos = criar('div', 'acoes nnt-atalhos');
  atalhos.appendChild(criar('span', 'controle-rotulo', 'Exemplos do texto'));
  [
    { texto: '10% → 6%', rc: 10 },
    { texto: '0,5% → 0,3%', rc: 0.5 },
  ].forEach((exemplo) => {
    const botao = criarBotao(exemplo.texto);
    botao.addEventListener('click', () => {
      estado.rc = exemplo.rc;
      estado.rr = 0.6;
      controleRc.input.value = String(estado.rc);
      controleRr.input.value = String(estado.rr);
      controleRc.atualizar();
      controleRr.atualizar();
      atualizar();
      falar();
    });
    atalhos.appendChild(botao);
  });
  controles.append(grade, atalhos);

  const leitura = criarLeitura(
    [
      { chave: 'rt', rotulo: 'Risco com tratamento' },
      { chave: 'rrr', rotulo: 'Redução relativa' },
      { chave: 'rar', rotulo: 'Redução absoluta' },
      { chave: 'nnt', rotulo: 'NNT' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const titulo = criar('p', 'nnt-titulo');
  const grafico = criar('div', 'grafico nnt-grafico');
  const legenda = criar('ul', 'nnt-legenda');
  const nota = criar('p', 'nota-controlo');

  raiz.append(controles, leitura.el, titulo, grafico, legenda, nota);

  function desenhar(largura) {
    const r = calcular(estado.rc / 100, estado.rr);
    const disponivel = Math.max(260, Math.min(560, Math.round(largura || grafico.clientWidth || 560)));
    const celula = disponivel / COLUNAS;
    const linhas = PESSOAS / COLUNAS;
    const raio = Math.max(2.2, celula * 0.36);

    grafico.innerHTML = '';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', `0 0 ${disponivel} ${celula * linhas}`);
    svg.setAttribute('role', 'img');
    svg.setAttribute(
      'aria-label',
      `Mil pessoas tratadas: ${fmtInt(r.comEvento)} têm o evento mesmo com o tratamento, ${fmtInt(r.evitados)} deixam de tê-lo por causa dele e ${fmtInt(r.semEvento)} não o teriam de qualquer forma.`,
    );
    svg.style.maxWidth = `${disponivel}px`;
    for (let i = 0; i < PESSOAS; i++) {
      const c = document.createElementNS(SVG, 'circle');
      c.setAttribute('cx', String((i % COLUNAS) * celula + celula / 2));
      c.setAttribute('cy', String(Math.floor(i / COLUNAS) * celula + celula / 2));
      c.setAttribute('r', String(raio));
      let classe = 'nnt-sem-evento';
      if (i < r.comEvento) classe = 'nnt-com-evento';
      else if (i < r.comEvento + r.evitados) classe = 'nnt-evitado';
      c.setAttribute('class', classe);
      svg.appendChild(c);
    }
    grafico.appendChild(svg);
  }

  function atualizar() {
    const r = calcular(estado.rc / 100, estado.rr);
    leitura.definir('rt', pct(r.rt));
    leitura.definir('rrr', `${fmtInt(100 * r.rrr)}%`);
    leitura.definir('rar', r.rar > 0 ? pontos(r.rar) : '0');
    leitura.definir('nnt', Number.isFinite(r.nnt) ? fmtInt(r.nntArredondado) : '—');
    leitura.definirNota('rar', 'percentuais');
    leitura.definirNota(
      'nnt',
      Number.isFinite(r.nnt) && Math.abs(r.nnt - r.nntArredondado) > 1e-6 ? `${fmt(r.nnt, 1)}, arredondado para cima` : '',
    );

    titulo.textContent = `Em 1.000 pessoas tratadas, com risco de partida de ${pct(estado.rc / 100)}`;

    legenda.innerHTML = '';
    [
      ['nnt-com-evento', r.comEvento, 'têm o evento mesmo com o tratamento'],
      ['nnt-evitado', r.evitados, 'deixam de ter o evento por causa do tratamento'],
      ['nnt-sem-evento', r.semEvento, 'não teriam o evento de qualquer forma'],
    ].forEach(([classe, n, texto]) => {
      const li = criar('li');
      const amostra = document.createElementNS(SVG, 'svg');
      amostra.setAttribute('viewBox', '0 0 10 10');
      amostra.setAttribute('aria-hidden', 'true');
      amostra.setAttribute('class', 'nnt-amostra');
      const ponto = document.createElementNS(SVG, 'circle');
      ponto.setAttribute('cx', '5');
      ponto.setAttribute('cy', '5');
      ponto.setAttribute('r', '4.5');
      ponto.setAttribute('class', classe);
      amostra.appendChild(ponto);
      li.append(amostra, criar('strong', null, fmtInt(n)), document.createTextNode(` ${texto}`));
      legenda.appendChild(li);
    });

    if (!(r.rar > 0)) {
      nota.textContent = 'Com risco relativo 1, o tratamento não muda o risco: não há eventos evitados, e o NNT não existe.';
    } else if (r.evitados === 0) {
      nota.textContent = `O tratamento reduz o risco em ${fmtInt(100 * r.rrr)}%, mas, partindo de ${pct(estado.rc / 100)}, evita menos de um evento a cada 1.000 pessoas tratadas: o NNT é ${fmtInt(r.nntArredondado)}.`;
    } else {
      nota.textContent = `A redução relativa, ${fmtInt(100 * r.rrr)}%, é a mesma com qualquer risco de partida. A absoluta depende dele: aqui, o tratamento evita ${fmtInt(r.evitados)} ${r.evitados === 1 ? 'evento' : 'eventos'} em 1.000 pessoas, e é preciso tratar ${fmtInt(r.nntArredondado)} para evitar um.`;
    }

    desenhar(grafico.clientWidth);
  }

  function resumoFalado() {
    const r = calcular(estado.rc / 100, estado.rr);
    if (!(r.rar > 0)) return 'Risco relativo 1: sem redução de risco.';
    return `Risco no controle ${pct(estado.rc / 100)}, risco relativo ${fmt(estado.rr, 2)}: redução absoluta de ${pontos(r.rar)} percentuais, NNT ${fmtInt(r.nntArredondado)}.`;
  }

  atualizar();
  observarLargura(grafico, (largura) => {
    if (largura > 0) desenhar(largura);
  });
}
