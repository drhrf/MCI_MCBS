/* disciplinas.js — o material e as duas disciplinas que ele cobre.
 *
 * O material se chama Metodologia Científica e tem duas partes: as disciplinas
 * Metodologia Científica I (1º período) e II (2º período). A capa (index.html)
 * é comum às duas e traz uma seção para cada uma. As outras páginas declaram a
 * parte em <body data-disciplina="…">; sem o atributo, vale a parte I. Os
 * caminhos são relativos à raiz do site, como os de data/cronograma.json.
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
    periodo: '1º período',
    capa: 'index.html#mc1',
    cronograma: 'cronograma.html',
    dados: 'data/cronograma.json',
  },
  mc2: {
    id: 'mc2',
    titulo: 'Metodologia Científica II',
    periodo: '2º período',
    capa: 'index.html#mc2',
    cronograma: 'mc2/cronograma.html',
    dados: 'data/mc2/cronograma.json',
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
