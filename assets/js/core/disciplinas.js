/* disciplinas.js — o material e as duas disciplinas que ele cobre.
 *
 * O material se chama Metodologia Científica e tem duas partes: as disciplinas
 * Metodologia Científica I e II. A capa (index.html) é comum às duas e traz uma
 * seção para cada uma. As outras páginas declaram a parte em
 * <body data-disciplina="…">; sem o atributo, vale a parte I.
 *
 * Os caminhos são relativos à raiz do site. `dados` é a lista de aulas da
 * disciplina; `pastaDados` guarda os arquivos da revisão (glossário e treino
 * dissertativo) e `pastaAulas`, as páginas das aulas.
 */

export const MATERIAL = {
  titulo: 'Metodologia Científica',
  curso: 'Medicina',
  capa: 'index.html',
};

export const DISCIPLINAS = {
  mc1: {
    id: 'mc1',
    titulo: 'Metodologia Científica I',
    capa: 'index.html#mc1',
    dados: 'data/aulas.json',
    pastaDados: 'data/',
    pastaAulas: 'aulas/',
  },
  mc2: {
    id: 'mc2',
    titulo: 'Metodologia Científica II',
    capa: 'index.html#mc2',
    dados: 'data/mc2/aulas.json',
    pastaDados: 'data/mc2/',
    pastaAulas: 'mc2/aulas/',
  },
};

/** Disciplina da página atual (a parte I por padrão, inclusive na capa). */
export function disciplinaAtual() {
  const id = document.body ? document.body.dataset.disciplina : undefined;
  return DISCIPLINAS[id] || DISCIPLINAS.mc1;
}

/** As outras disciplinas, para os links cruzados do Sumário. */
export function outrasDisciplinas(atual = disciplinaAtual()) {
  return Object.values(DISCIPLINAS).filter((d) => d.id !== atual.id);
}
