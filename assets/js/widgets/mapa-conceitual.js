/* mapa-conceitual.js — Figura 14.1 (MC I) e Figura 10.1 (MC II).
 *
 * Mapa navegável da disciplina. Cada ramo reúne um tema e liga para a seção
 * correspondente de uma aula, para revisar por conceito e não por ordem de
 * apresentação. Os ramos de cada disciplina ficam em core/revisao.js.
 */

import { criar } from './_comum.js';
import { revisaoAtual } from '../core/revisao.js';

export function init(raiz) {
  raiz.innerHTML = '';
  const revisao = revisaoAtual();

  const wrap = criar('div', 'mapa');

  const centro = criar('div', 'mapa-centro');
  centro.appendChild(criar('p', 'rotulo', revisao.titulo));
  centro.appendChild(criar('p', 'mapa-titulo', 'Um mapa para revisar por conceito'));
  const descricao = criar('p', 'mapa-descricao');
  descricao.textContent =
    'Cada ligação leva à seção de uma aula. Use o mapa quando quiser retomar um conceito, comparar definições ou seguir uma sequência que não é a ordem das aulas.';
  centro.appendChild(descricao);

  const ramos = criar('div', 'mapa-ramos');
  revisao.mapa.forEach((ramo) => {
    const bloco = criar('section', 'mapa-ramo');
    bloco.appendChild(criar('h3', 'mapa-ramo-titulo', ramo.titulo));
    bloco.appendChild(criar('p', 'mapa-ramo-descricao', ramo.descricao));
    const lista = document.createElement('ul');
    lista.className = 'mapa-lista';
    ramo.links.forEach((link) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = link.href;
      a.textContent = link.texto;
      const rotulo = criar('span', 'mapa-aula', link.aula);
      li.append(a, rotulo);
      lista.appendChild(li);
    });
    bloco.appendChild(lista);
    ramos.appendChild(bloco);
  });

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'O mapa é uma entrada; o estudo rende mais quando você fecha a página e tenta explicar o conceito com suas palavras antes de voltar à seção.';

  wrap.append(centro, ramos, nota);
  raiz.appendChild(wrap);
}
