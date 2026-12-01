/* galeria-vieses.js — Figura 6.4.
 *
 * Galeria navegável de quatro vieses, cada um com um mini-cenário clínico e
 * uma forma concreta de controle. Sem sorteio.
 */

import { criar, criarOpcoes } from './_comum.js';
import { anunciar } from '../core/a11y.js';

const VIESES = [
  {
    id: 'selecao',
    rotulo: 'Seleção',
    titulo: 'Viés de seleção',
    cenario:
      'Para estimar a prevalência de hipertensão, a equipe entrevista quem está na fila de uma academia de ginástica. Quem já se exercita entra mais na amostra.',
    controle:
      'Sortear a amostra em um quadro que alcance a população inteira, acompanhar as recusas e comparar a composição da amostra com a população em idade e sexo.',
  },
  {
    id: 'informacao',
    rotulo: 'Informação/memória',
    titulo: 'Viés de informação e de memória',
    cenario:
      'Um estudo pergunta a idosos, depois do internamento, quantas quedas tiveram no último ano. Quem caiu lembra mais; quem não caiu pode esquecer episódios leves.',
    controle:
      'Coletar os dados de forma prospectiva, usar perguntas neutras e fontes independentes (prontuário, registro de quedas) e medir os dois grupos do mesmo jeito.',
  },
  {
    id: 'afericao',
    rotulo: 'Aferição',
    titulo: 'Viés de aferição',
    cenario:
      'A pressão do grupo de intervenção é medida com um aparelho recém-calibrado; a do controle, com outro aparelho havia anos sem manutenção. A diferença pode vir do instrumento.',
    controle:
      'Usar o mesmo protocolo e equipamento calibrado nos grupos, treinar os avaliadores e, quando possível, manter quem mede cego em relação ao grupo.',
  },
  {
    id: 'sobrevivencia',
    rotulo: 'Sobrevivência',
    titulo: 'Viés de sobrevivência',
    cenario:
      'Um levantamento avalia a gravidade de infartos apenas entre pacientes que chegaram ao hospital e sobreviveram até a entrevista. Quem morreu antes de chegar fica fora e a doença parece mais leve.',
    controle:
      'Partir de uma coorte com todos os casos incidentes, acompanhar os desfechos desde o início e buscar registros de óbito em vez de recrutar apenas quem sobreviveu.',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let selecionado = 'selecao';

  const selecao = criarOpcoes({
    nome: 'galeria-vieses',
    rotulo: 'Escolha um viés',
    opcoes: VIESES.map((vies) => ({ valor: vies.id, texto: vies.rotulo })),
    valorInicial: selecionado,
    aoMudar: (valor) => {
      selecionado = valor;
      refletir();
      anunciar(`Viés de ${VIESES.find((v) => v.id === valor).rotulo}.`);
    },
  });

  const painel = criar('div', 'vies-painel');
  painel.setAttribute('aria-live', 'polite');

  const titulo = criar('p', 'vies-titulo');
  const cenario = criar('p', 'vies-cenario');
  const controle = criar('p', 'vies-controle');

  painel.append(titulo, cenario, controle);

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A galeria mostra quatro mecanismos diferentes. Um projeto pode ter mais de um ao mesmo tempo; reconhecer o mecanismo é o primeiro passo para planejar o controle.';

  raiz.append(selecao.el, painel, nota);

  function refletir() {
    const vies = VIESES.find((v) => v.id === selecionado) || VIESES[0];
    titulo.textContent = vies.titulo;
    cenario.textContent = vies.cenario;
    controle.innerHTML = '';
    controle.appendChild(criar('span', 'rotulo', 'Como controlar'));
    controle.appendChild(document.createTextNode(` ${vies.controle}`));
  }

  refletir();
}
