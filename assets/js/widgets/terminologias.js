/* terminologias.js — Figura 9.1 de Metodologia Científica II.
 *
 * Parte 1: um conceito clínico e como cada sistema o representa (MeSH/DeCS,
 * CID-10, CID-11, SNOMED CT, LOINC), com os códigos conferidos nas fontes
 * oficiais. Parte 2: seis situações para escolher o sistema adequado.
 */

import { criar, criarOpcoes } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { criarPergunta } from './_pergunta.js';
import { SISTEMAS, CONCEITOS, SITUACOES_TERMINOLOGIA, OPCOES_TERMINOLOGIA } from './_dados-mc2.js';

export function init(raiz) {
  raiz.innerHTML = '';
  const wrap = criar('div', 'terminologias');

  const controles = criar('div', 'controles');
  const escolha = criarOpcoes({
    rotulo: 'Conceito',
    opcoes: CONCEITOS.map((c) => ({ valor: c.id, texto: c.rotulo })),
    valorInicial: CONCEITOS[0].id,
    aoMudar: (valor) => {
      mostrar(valor);
      anunciar(`${CONCEITOS.find((c) => c.id === valor).rotulo}.`);
    },
  });
  controles.appendChild(escolha.el);
  wrap.appendChild(controles);

  const caixa = criar('div', 'tabela-wrap');
  const tabela = criar('table', 'tabela terminologias-tabela');
  const legenda = criar('caption');
  tabela.appendChild(legenda);
  const thead = document.createElement('thead');
  const cab = document.createElement('tr');
  cab.append(criar('th', null, 'Sistema'), criar('th', null, 'Código e termo'));
  thead.appendChild(cab);
  const corpo = document.createElement('tbody');
  tabela.append(thead, corpo);
  caixa.appendChild(tabela);
  wrap.appendChild(caixa);

  function mostrar(id) {
    const conceito = CONCEITOS.find((c) => c.id === id);
    legenda.textContent = `${conceito.rotulo}: como cada sistema o representa. Códigos conferidos nas fontes oficiais em dezembro de 2026.`;
    corpo.innerHTML = '';
    SISTEMAS.forEach((sistema) => {
      const dado = conceito.codigos[sistema.id];
      const tr = document.createElement('tr');
      const th = criar('th');
      th.scope = 'row';
      th.append(criar('span', 'terminologias-sistema', sistema.rotulo), criar('span', 'terminologias-uso', sistema.uso));
      tr.appendChild(th);
      if (dado && dado.codigo) {
        const td = criar('td');
        td.append(criar('span', 'terminologias-codigo', dado.codigo), criar('span', 'terminologias-termo', dado.termo));
        tr.appendChild(td);
      } else {
        tr.appendChild(criar('td', 'terminologias-na', dado ? dado.nota : 'Não se aplica.'));
      }
      corpo.appendChild(tr);
    });
  }

  mostrar(CONCEITOS[0].id);

  const perguntas = criar('div', 'terminologias-perguntas');
  perguntas.appendChild(criar('p', 'rotulo', 'Qual sistema?'));
  SITUACOES_TERMINOLOGIA.forEach((s, i) => {
    const alternativas = OPCOES_TERMINOLOGIA.map((o) => ({
      texto: o.texto,
      correta: o.valor === s.esperado,
      explicacao: o.valor === s.esperado ? s.explicacao : undefined,
    }));
    const pergunta = criarPergunta({ enunciado: s.texto, numero: i + 1, rotuloNumero: 'Situação', alternativas });
    pergunta.el.classList.add('finer-pergunta');
    perguntas.appendChild(pergunta.el);
  });
  wrap.appendChild(perguntas);

  raiz.appendChild(wrap);
}
