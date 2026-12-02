/* paginas.js — sumário da capa e peças comuns às páginas de aula.
 *
 * Tudo sai da lista de aulas de cada disciplina (data/aulas.json e
 * data/mc2/aulas.json): título, descrição, página e bibliografia de cada aula
 * ficam num só arquivo.
 */

import { aulasConcluidas } from './progress.js';

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function linkDaPagina(pagina, raiz) {
  if (!pagina) return null;
  const a = document.createElement('a');
  a.href = new URL(pagina, raiz).href;
  return a;
}

/** Aulas da disciplina na ordem da ementa. */
export function aulasEmOrdem(dados) {
  return (dados?.aulas || []).slice().sort((a, b) => (a.numero || 0) - (b.numero || 0));
}

/** Monta um <li> de referência bibliográfica a partir da lista de aulas. */
export function criarItemBibliografia(ref) {
  const li = criar('li');
  const autoria = String(ref.autoria || '').trim();
  li.appendChild(document.createTextNode(`${autoria}${autoria.endsWith('.') ? '' : '.'} `));
  const em = document.createElement('em');
  em.textContent = ref.titulo;
  li.appendChild(em);
  li.appendChild(document.createTextNode('. '));
  /* Edição, local, editora e ano entram quando existem; sem o ano, a
   * referência termina na editora. */
  const partes = [];
  if (ref.edicao) partes.push(ref.edicao);
  const publicacao = [ref.local, ref.editora].filter(Boolean).join(': ');
  const imprenta = [publicacao, ref.ano].filter(Boolean).join(', ');
  if (imprenta) partes.push(`${imprenta}.`);
  if (partes.length) li.appendChild(document.createTextNode(partes.join(' ')));
  if (ref.aulas) {
    li.appendChild(criar('span', 'bib-aulas', ` Aulas ${ref.aulas}.`));
  }
  return li;
}

/* ---------- Capa ---------- */

/* `escopo` é a seção da disciplina na capa comum (ou o documento inteiro). */
export function iniciarCapa(dados, raiz, escopo = document) {
  const hostSumario = escopo.querySelector('[data-sumario-aulas]');
  if (!hostSumario) return;

  const concluidas = new Set(aulasConcluidas());
  hostSumario.innerHTML = '';

  const frag = document.createDocumentFragment();
  aulasEmOrdem(dados).forEach((aula) => {
    const li = criar('li', 'sumario-item');
    const dentro = linkDaPagina(aula.pagina, raiz) || criar('div', 'sumario-estatico');
    if (aula.pagina) dentro.className = 'sumario-link';

    dentro.appendChild(criar('span', 'sumario-numero', String(aula.numero)));
    dentro.appendChild(criar('span', 'sumario-titulo', aula.titulo));

    /* A terceira coluna só tem texto quando a aula foi concluída ou ainda
     * não tem página. */
    const status = criar('span', 'sumario-status');
    if (concluidas.has(aula.id)) {
      status.classList.add('sumario-status--concluida');
      status.textContent = 'concluída';
    } else if (!aula.pagina) {
      status.textContent = 'em preparação';
    }
    dentro.appendChild(status);

    dentro.appendChild(criar('span', 'sumario-desc', aula.descricao || ''));

    li.appendChild(dentro);
    frag.appendChild(li);
  });
  hostSumario.appendChild(frag);
}
