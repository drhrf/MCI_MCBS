/* concordancia-kappa.js — Figura 5.2 de Metodologia Científica II.
 *
 * Dois observadores classificam as mesmas 100 radiografias como com ou sem
 * pneumonia. O estudante ajusta a prevalência de positivos e a concordância
 * observada; a figura monta a tabela 2 × 2 e calcula a concordância esperada
 * pelo acaso e o kappa de Cohen.
 */

import { criar, criarControle, criarLeitura, fmt, fmtPct, fmtInt } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { kappa } from '../core/inferencia.js';

export const TOTAL = 100;

/**
 * Tabela simétrica: os dois observadores marcam a mesma proporção de positivos
 * e as discordâncias se dividem igualmente. Devolve as células e se foi preciso
 * aumentar a concordância para a tabela existir.
 */
export function montarTabela(prevalenciaPct, concordanciaPct) {
  const positivos = Math.round(prevalenciaPct);
  const minimoConcordancia = TOTAL - 2 * Math.min(positivos, TOTAL - positivos);
  const concordancia = Math.max(concordanciaPct, minimoConcordancia);
  const discordancias = TOTAL - concordancia;
  const b = Math.floor(discordancias / 2);
  const c = discordancias - b;
  const a = positivos - b;
  const d = TOTAL - a - b - c;
  return { a, b, c, d, ajustada: concordancia !== concordanciaPct, concordancia };
}

/** Escala de Landis e Koch (1977). */
export function interpretarKappa(k) {
  if (k < 0) return 'pior que o acaso';
  if (k <= 0.2) return 'leve';
  if (k <= 0.4) return 'razoável';
  if (k <= 0.6) return 'moderada';
  if (k <= 0.8) return 'substancial';
  return 'quase perfeita';
}

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { prevalencia: 50, concordancia: 90 };

  const controles = criar('div', 'controles');
  const grade = criar('div', 'controles-linha');
  const controleP = criarControle({
    id: 'kappa-prevalencia',
    rotulo: 'Positivos (prevalência)',
    min: 5,
    max: 95,
    passo: 5,
    valor: estado.prevalencia,
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `${v} por cento de positivos`,
    aoMudar: (v) => {
      estado.prevalencia = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  const controleC = criarControle({
    id: 'kappa-concordancia',
    rotulo: 'Concordância observada',
    min: 50,
    max: 100,
    passo: 2,
    valor: estado.concordancia,
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `${v} por cento de concordância`,
    aoMudar: (v) => {
      estado.concordancia = v;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  grade.append(controleP.el, controleC.el);
  controles.appendChild(grade);

  const caixa = criar('div', 'tabela-wrap');
  const tabela = criar('table', 'tabela kappa-tabela');
  tabela.appendChild(criar('caption', null, 'Classificação das mesmas 100 radiografias por dois observadores, A (linhas) e B (colunas): com ou sem pneumonia.'));
  caixa.appendChild(tabela);

  const leitura = criarLeitura(
    [
      { chave: 'po', rotulo: 'Concordância observada' },
      { chave: 'pe', rotulo: 'Esperada pelo acaso' },
      { chave: 'k', rotulo: 'Kappa' },
      { chave: 'escala', rotulo: 'Concordância além do acaso' },
    ],
    { classe: 'leitura leitura--quatro' },
  );
  const aviso = criar('p', 'nota-controlo');
  aviso.setAttribute('aria-live', 'polite');
  const nota = criar('p', 'nota-controlo',
    'κ = (concordância observada − esperada) / (1 − esperada). A esperada vem das margens: é a concordância de dois observadores que marcassem ao acaso, cada um com a sua proporção de positivos.');

  raiz.append(controles, caixa, leitura.el, aviso, nota);

  let ultimo = null;

  function resumoFalado() {
    const { k } = ultimo;
    return `Concordância ${fmtPct(100 * k.observada, 0)}, esperada ${fmtPct(100 * k.esperada, 0)}, kappa ${fmt(k.kappa, 2)}.`;
  }

  function atualizar() {
    const t = montarTabela(estado.prevalencia, estado.concordancia);
    const k = kappa(t);
    ultimo = { t, k };

    tabela.querySelectorAll('thead, tbody').forEach((el) => el.remove());
    const thead = document.createElement('thead');
    const tr1 = document.createElement('tr');
    tr1.append(criar('th', null, 'Obs. A'), criar('th', 'num', 'B: com'), criar('th', 'num', 'B: sem'), criar('th', 'num', 'Total'));
    thead.appendChild(tr1);
    const tbody = document.createElement('tbody');
    const linha = (rotulo, x, y, concordaPrimeira) => {
      const tr = document.createElement('tr');
      const th = criar('th', null, rotulo);
      th.scope = 'row';
      tr.append(
        th,
        criar('td', `num${concordaPrimeira ? ' kappa-concorda' : ''}`, fmtInt(x)),
        criar('td', `num${concordaPrimeira ? '' : ' kappa-concorda'}`, fmtInt(y)),
        criar('td', 'num', fmtInt(x + y)),
      );
      return tr;
    };
    tbody.append(linha('A: com', t.a, t.b, true), linha('A: sem', t.c, t.d, false));
    const total = document.createElement('tr');
    const thTotal = criar('th', null, 'Total');
    thTotal.scope = 'row';
    total.append(thTotal, criar('td', 'num', fmtInt(t.a + t.c)), criar('td', 'num', fmtInt(t.b + t.d)), criar('td', 'num', fmtInt(TOTAL)));
    tbody.appendChild(total);
    tabela.append(thead, tbody);

    leitura.definir('po', fmtPct(100 * k.observada, 0));
    leitura.definir('pe', fmtPct(100 * k.esperada, 0));
    leitura.definir('k', fmt(k.kappa, 2));
    leitura.definir('escala', interpretarKappa(k.kappa));
    aviso.textContent = t.ajustada
      ? `Com ${fmtPct(estado.prevalencia, 0)} de positivos, a concordância não pode ser menor que ${fmtPct(t.concordancia, 0)}; a tabela usa esse valor.`
      : '';
  }

  atualizar();
}
