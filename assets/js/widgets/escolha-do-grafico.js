/* escolha-do-grafico.js — Figura 10.5.
 *
 * Um guia curto: o tipo das variáveis sugere uma família de gráficos. A
 * escolha final continua dependendo da pergunta e do que se quer mostrar.
 */

import { criar, criarOpcoes } from './_comum.js';
import { anunciar } from '../core/a11y.js';

const CENARIOS = [
  {
    id: 'uma-qualitativa',
    rotulo: 'Uma variável qualitativa',
    titulo: 'Contagens por categoria',
    texto:
      'Barras com contagens ou proporções. Ordene as categorias por frequência se não houver ordem natural e use rótulos diretos. Pizza só faz sentido quando as fatias são partes de um mesmo todo; para comparar grupos, prefira barras.',
  },
  {
    id: 'uma-quantitativa',
    rotulo: 'Uma variável quantitativa',
    titulo: 'Distribuição de uma medida',
    texto:
      'Histograma, boxplot ou violino. Mostre a forma, a dispersão e valores extremos; não resuma apenas com a média. Se o interesse for a distribuição completa, o histograma ou os pontos são mais informativos.',
  },
  {
    id: 'duas-qualitativas',
    rotulo: 'Duas variáveis qualitativas',
    titulo: 'Associação entre categorias',
    texto:
      'Tabela de contingência com contagens e proporções; barras agrupadas ou empilhadas para comparar as proporções. Se uma das variáveis for ordenada, respeite a ordem nas barras.',
  },
  {
    id: 'qual-quant',
    rotulo: 'Uma qualitativa e uma quantitativa',
    titulo: 'Comparar a distribuição entre grupos',
    texto:
      'Boxplot, violino ou pontos individuais por grupo. Barras de médias escondem a forma e os extremos; use-as só quando a média é a pergunta e mostre a dispersão ao lado.',
  },
  {
    id: 'duas-quant',
    rotulo: 'Duas variáveis quantitativas',
    titulo: 'Relação entre duas medidas',
    texto:
      'Gráfico de dispersão, com pontos individuais. Uma reta de regressão pode resumir uma tendência, mas não substitui a inspeção da forma. Não conecte pontos no tempo sem uma ordem temporal real.',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let selecionado = 'uma-quantitativa';

  const selecao = criarOpcoes({
    nome: 'escolha-grafico',
    rotulo: 'Tipo de variáveis',
    opcoes: CENARIOS.map((c) => ({ valor: c.id, texto: c.rotulo })),
    valorInicial: selecionado,
    aoMudar: (valor) => {
      selecionado = valor;
      refletir();
      const c = CENARIOS.find((item) => item.id === valor);
      anunciar(`${c.titulo}. ${c.texto}`);
    },
  });

  const painel = criar('div', 'escolha-painel');
  painel.setAttribute('aria-live', 'polite');
  const titulo = criar('p', 'escolha-titulo');
  const texto = criar('p', 'escolha-texto');
  painel.append(titulo, texto);

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'O tipo da variável não é a única decisão. A pergunta e a mensagem que se quer destacar também escolhem o gráfico; sempre mostre os valores e a distribuição quando ela importa.';

  raiz.append(selecao.el, painel, nota);

  function refletir() {
    const c = CENARIOS.find((item) => item.id === selecionado);
    titulo.textContent = c.titulo;
    texto.textContent = c.texto;
  }

  refletir();
}
