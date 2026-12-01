/* tabela-2x2.js — Figura 9.2.
 *
 * Tabela 2×2 editável com riscos, razão de riscos (RR), razão de prevalências
 * (RP, mesma conta de RR) e razão de chances (OR). Abaixo, dois diagramas de
 * 100 ícones — um por grupo — mostram a proporção de casos.
 */

import {
  criar,
  criarLeitura,
  criarBotao,
  fmt,
  fmtPct,
} from './_comum.js';
import { medidas2x2 } from '../core/estatistica.js';
import { TABELA_2X2_PADRAO } from './_dados-fase2.js';
import { anunciar } from '../core/a11y.js';

const NS = 'http://www.w3.org/2000/svg';
const EXEMPLO_RARO = { a: 5, b: 95, c: 2, d: 98 };
const EXEMPLO_COMUM = { a: 40, b: 60, c: 20, d: 80 };

function formatarRazao(valor) {
  if (valor === null || valor === undefined) return '—';
  if (!Number.isFinite(valor)) return '∞';
  return fmt(valor, 2);
}

function formatarRisco(valor) {
  return valor === null ? '—' : fmtPct(valor * 100, 1);
}

export function init(raiz) {
  raiz.innerHTML = '';

  const estado = { ...TABELA_2X2_PADRAO };

  const tabelaHost = criar('div', 'tabela-wrap');
  const tabela = document.createElement('table');
  tabela.className = 'tabela tabela--2x2';
  const caption = document.createElement('caption');
  caption.textContent = 'Altere as quatro células; o total e o risco de cada grupo aparecem abaixo.';
  tabela.appendChild(caption);

  const thead = document.createElement('thead');
  const trCab = document.createElement('tr');
  ['Grupo', 'Com desfecho', 'Sem desfecho'].forEach((texto, i) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = texto;
    if (i > 0) th.className = 'num';
    trCab.appendChild(th);
  });
  thead.appendChild(trCab);
  tabela.appendChild(thead);

  const tbody = document.createElement('tbody');
  const campos = {};

  function linha(rotulo, campoCasos, campoNaoCasos, ariaCasos, ariaNao) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = rotulo;
    tr.appendChild(th);

    [campoCasos, campoNaoCasos].forEach((campo, i) => {
      const td = document.createElement('td');
      td.className = 'num';
      const input = document.createElement('input');
      input.type = 'number';
      input.className = 'campo-celula';
      input.min = '0';
      input.max = '9999';
      input.step = '1';
      input.inputMode = 'numeric';
      input.value = String(estado[campo]);
      input.setAttribute('aria-label', i === 0 ? ariaCasos : ariaNao);
      input.addEventListener('input', () => {
        const valor = Math.max(0, Math.min(9999, Math.trunc(Number(input.value) || 0)));
        estado[campo] = valor;
        atualizar();
      });
      input.addEventListener('change', () => anunciar(resumoFalado()));
      td.appendChild(input);
      tr.appendChild(td);
      campos[campo] = input;
    });
    tbody.appendChild(tr);
  }

  linha('Expostos', 'a', 'b', 'Casos entre os expostos', 'Não casos entre os expostos');
  linha('Não expostos', 'c', 'd', 'Casos entre os não expostos', 'Não casos entre os não expostos');
  tabela.appendChild(tbody);
  tabelaHost.appendChild(tabela);

  const leitura = criarLeitura(
    [
      { chave: 'riscoExp', rotulo: 'Risco nos expostos' },
      { chave: 'riscoNaoExp', rotulo: 'Risco nos não expostos' },
      { chave: 'rr', rotulo: 'RR / RP' },
      { chave: 'or', rotulo: 'Razão de chances (OR)' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const medidaLinha = criar('p', 'medidas-2x2');

  const acoes = criar('div', 'acao-linha');
  const botaoRaro = criarBotao('Exemplo raro', { classe: 'botao' });
  const botaoComum = criarBotao('Exemplo comum', { classe: 'botao' });
  const botaoPadrao = criarBotao('Restaurar exemplo', { classe: 'botao botao--texto' });
  acoes.append(botaoRaro, botaoComum, botaoPadrao);

  const iconesHost = criar('div', 'icones-grupos');
  const grupos = [
    { id: 'exp', rotulo: 'Expostos' },
    { id: 'nao', rotulo: 'Não expostos' },
  ].map(({ id, rotulo }) => {
    const caixa = criar('div', 'icones-grupo');
    const titulo = criar('p', 'icones-rotulo', rotulo);
    const risco = criar('p', 'icones-risco');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    svg.setAttribute('role', 'img');
    const circulos = [];
    for (let i = 0; i < 100; i++) {
      const circulo = document.createElementNS(NS, 'circle');
      circulo.setAttribute('cx', String(5 + (i % 10) * 10));
      circulo.setAttribute('cy', String(5 + Math.floor(i / 10) * 10));
      circulo.setAttribute('r', '3.6');
      circulo.setAttribute('class', 'icone-nao');
      svg.appendChild(circulo);
      circulos.push(circulo);
    }
    caixa.append(titulo, risco, svg);
    iconesHost.appendChild(caixa);
    return { id, risco, svg, circulos };
  });

  const legenda = criar('p', 'legenda-icones');
  legenda.textContent =
    'Cada diagrama tem 100 ícones. Preenchido = caso; vazado = sem o desfecho. Os ícones representam a proporção do grupo, mesmo quando o total não é 100.';

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'RR e RP têm a mesma conta; o nome depende do desenho e do desfecho. A OR compara chances, não riscos.';

  raiz.append(tabelaHost, leitura.el, medidaLinha, acoes, iconesHost, legenda, nota);

  function atualizar() {
    const m = medidas2x2(estado);
    leitura.definir('riscoExp', formatarRisco(m.riscoExp));
    leitura.definir('riscoNaoExp', formatarRisco(m.riscoNaoExp));
    leitura.definir('rr', formatarRazao(m.rr));
    leitura.definir('or', formatarRazao(m.or));
    medidaLinha.textContent =
      `Expostos: ${m.totalExp} pessoas · não expostos: ${m.totalNaoExp} pessoas. ` +
      `RR = ${formatarRazao(m.rr)} · RP = ${formatarRazao(m.rp)} · OR = ${formatarRazao(m.or)}.`;

    grupos.forEach((grupo) => {
      const risco = grupo.id === 'exp' ? m.riscoExp : m.riscoNaoExp;
      const casos = grupo.id === 'exp' ? m.a : m.c;
      const total = grupo.id === 'exp' ? m.totalExp : m.totalNaoExp;
      grupo.risco.textContent = `Risco: ${formatarRisco(risco)} (${casos}/${total})`;
      const preenchidos = risco === null ? 0 : Math.round(risco * 100);
      grupo.circulos.forEach((circulo, i) => {
        circulo.setAttribute('class', i < preenchidos ? 'icone-caso' : 'icone-nao');
      });
      grupo.svg.setAttribute(
        'aria-label',
        `${grupo.rotulo}: risco ${formatarRisco(risco)}, ${casos} casos em ${total} pessoas.`,
      );
    });
  }

  function resumoFalado() {
    const m = medidas2x2(estado);
    return `RR ${formatarRazao(m.rr)}; OR ${formatarRazao(m.or)}; risco nos expostos ${formatarRisco(m.riscoExp)}; risco nos não expostos ${formatarRisco(m.riscoNaoExp)}.`;
  }

  function aplicarExemplo(exemplo) {
    Object.assign(estado, exemplo);
    Object.entries(exemplo).forEach(([chave, valor]) => {
      campos[chave].value = String(valor);
    });
    atualizar();
    anunciar(resumoFalado());
  }

  botaoRaro.addEventListener('click', () => aplicarExemplo(EXEMPLO_RARO));
  botaoComum.addEventListener('click', () => aplicarExemplo(EXEMPLO_COMUM));
  botaoPadrao.addEventListener('click', () => aplicarExemplo(TABELA_2X2_PADRAO));

  atualizar();
}
