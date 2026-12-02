/* tabela-um.js — Figura 1.1 de Metodologia Científica II.
 *
 * A “Tabela 1” de um ensaio fictício. Cada linha é um botão: ao tocá-lo, o
 * painel explica o resumo usado (n (%), média (DP) ou mediana [IIQ]) e como
 * ler os números. Abaixo, três perguntas de leitura com correção.
 */

import { criar } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { criarPergunta } from './_pergunta.js';
import { TABELA_UM } from './_dados-mc2.js';

const um = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Texto da célula conforme o tipo de resumo da linha. */
export function textoCelula(linha, grupo, n) {
  const v = linha.valores[grupo];
  if (linha.tipo === 'media') return `${um(v[0])} (${um(v[1])})`;
  if (linha.tipo === 'mediana') return `${v[0]} [${v[1]}–${v[2]}]`;
  return `${v} (${um((100 * v) / n)})`;
}

export function init(raiz) {
  raiz.innerHTML = '';
  const { grupos, linhas } = TABELA_UM;

  const wrap = criar('div', 'tabela-um');
  wrap.appendChild(criar('p', 'tabela-um-estudo', TABELA_UM.estudo));

  const caixa = criar('div', 'tabela-wrap');
  const tabela = criar('table', 'tabela tabela-um-tabela');
  const legenda = criar('caption', null, `${TABELA_UM.titulo}. Toque numa característica para ver como ler a linha.`);
  tabela.appendChild(legenda);

  const thead = document.createElement('thead');
  const cabecalho = document.createElement('tr');
  cabecalho.appendChild(criar('th', null, 'Característica'));
  grupos.forEach((g) => {
    const th = criar('th', 'num');
    th.append(document.createTextNode(g.rotulo), document.createElement('br'), document.createTextNode(`n = ${g.n}`));
    cabecalho.appendChild(th);
  });
  thead.appendChild(cabecalho);
  tabela.appendChild(thead);

  const corpo = document.createElement('tbody');
  const botoes = [];
  linhas.forEach((linha) => {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    const botao = criar('button', 'tabela-um-linha');
    botao.type = 'button';
    botao.setAttribute('aria-pressed', 'false');
    botao.setAttribute('aria-controls', 'tabela-um-painel');
    botao.append(criar('span', 'tabela-um-rotulo', linha.rotulo), criar('span', 'tabela-um-resumo', linha.resumo));
    botao.addEventListener('click', () => mostrar(linha.id, true));
    th.appendChild(botao);
    tr.appendChild(th);
    grupos.forEach((g, i) => tr.appendChild(criar('td', 'num', textoCelula(linha, i, g.n))));
    tr.dataset.linha = linha.id;
    corpo.appendChild(tr);
    botoes.push({ id: linha.id, botao, tr });
  });
  tabela.appendChild(corpo);
  caixa.appendChild(tabela);
  wrap.appendChild(caixa);

  const painel = criar('div', 'tabela-um-painel');
  painel.id = 'tabela-um-painel';
  painel.setAttribute('aria-live', 'polite');
  wrap.appendChild(painel);

  function mostrar(id, falar) {
    const linha = linhas.find((l) => l.id === id);
    botoes.forEach((b) => {
      const ativo = b.id === id;
      b.botao.setAttribute('aria-pressed', String(ativo));
      b.tr.classList.toggle('tabela-um--ativa', ativo);
    });
    painel.innerHTML = '';
    painel.appendChild(criar('p', 'rotulo', `${linha.rotulo} · ${linha.resumo}`));
    painel.appendChild(criar('p', null, linha.explicacao));
    if (falar) anunciar(`${linha.rotulo}.`);
  }

  mostrar(linhas[0].id, false);

  const perguntas = criar('div', 'tabela-um-perguntas');
  perguntas.appendChild(criar('p', 'rotulo', 'Leia a tabela'));
  TABELA_UM.perguntas.forEach((p, i) => {
    perguntas.appendChild(criarPergunta({ ...p, numero: i + 1, rotuloNumero: 'Leitura' }).el);
  });
  wrap.appendChild(perguntas);

  raiz.appendChild(wrap);
}
