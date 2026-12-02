/* disciplinas.js — o que muda de uma disciplina para a outra.
 *
 * Cada página declara a disciplina em <body data-disciplina="…">; sem o
 * atributo, vale Metodologia Científica I. Os caminhos são relativos à raiz do
 * site, como os de data/cronograma.json.
 */

export const DISCIPLINAS = {
  mc1: {
    id: 'mc1',
    titulo: 'Metodologia Científica I',
    periodo: 'Medicina, 1º período',
    capa: 'index.html',
    cronograma: 'cronograma.html',
    dados: 'data/cronograma.json',
  },
  mc2: {
    id: 'mc2',
    titulo: 'Metodologia Científica II',
    periodo: 'Medicina, 2º período',
    capa: 'mc2/index.html',
    cronograma: 'mc2/cronograma.html',
    dados: 'data/mc2/cronograma.json',
  },
};

/** Disciplina da página atual (Metodologia Científica I por padrão). */
export function disciplinaAtual() {
  const id = document.body ? document.body.dataset.disciplina : undefined;
  return DISCIPLINAS[id] || DISCIPLINAS.mc1;
}

/** As outras disciplinas, para os links cruzados do Sumário. */
export function outrasDisciplinas(atual = disciplinaAtual()) {
  return Object.values(DISCIPLINAS).filter((d) => d.id !== atual.id);
}
