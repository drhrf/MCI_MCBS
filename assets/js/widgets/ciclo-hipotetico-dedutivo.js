/* ciclo-hipotetico-dedutivo.js — Figura 1.3.
 *
 * Percorre o ciclo observação → problema → hipótese → predição → teste →
 * corroboração ou refutação com um exemplo clínico, passo a passo. O avanço
 * manual respeita prefers-reduced-motion: nenhuma etapa aparece sozinha.
 */

import { criar, criarBotao } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const PASSOS = [
  {
    titulo: 'Observação',
    texto: 'Um achado chama a atenção. A taxa de cesáreas de um hospital foi 41% em 2025, enquanto a média da região foi 33%.',
    pergunta: 'O que exatamente foi observado?',
  },
  {
    titulo: 'Problema',
    texto: 'A diferença vira uma pergunta respondível: que fatores explicam a taxa mais alta nesse hospital? A pergunta delimita o que será investigado.',
    pergunta: 'Que pergunta pode ser respondida com dados?',
  },
  {
    titulo: 'Hipótese',
    texto: 'Uma explicação possível: parte da diferença se deve ao perfil de risco das gestantes atendidas — idade, hipertensão, diabetes e gestação múltipla.',
    pergunta: 'A hipótese é específica e pode ser testada?',
  },
  {
    titulo: 'Predição',
    texto: 'Se a hipótese estiver correta, a taxa ajustada pelo perfil de risco deve se aproximar da média regional. Entre gestantes de baixo risco, a diferença deve diminuir ou desaparecer.',
    pergunta: 'Que resultado seria observado se a hipótese fosse verdadeira?',
  },
  {
    titulo: 'Teste',
    texto: 'Comparar a taxa por estrato de risco e calcular uma taxa padronizada pela distribuição de risco da região. O teste precisa ser capaz de mostrar que a hipótese falha.',
    pergunta: 'O desenho permite refutar a hipótese?',
  },
  {
    titulo: 'Corroboração ou refutação',
    texto: 'Se a diferença desaparecer após o ajuste, a hipótese ganhou apoio — não uma prova definitiva. Se persistir entre gestantes de baixo risco, a hipótese não basta e outra explicação precisa ser testada.',
    pergunta: 'O que os dados permitem concluir — e o que ainda não permitem?',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let atual = 0;

  const wrap = criar('div', 'ciclo');

  const topo = criar('div', 'ciclo-topo');
  const rotulo = criar('p', 'rotulo');
  rotulo.textContent = 'Ciclo hipotético-dedutivo';
  const status = criar('p', 'ciclo-status');
  status.setAttribute('aria-live', 'polite');
  topo.append(rotulo, status);

  const lista = criar('ol', 'ciclo-passos');
  const itens = PASSOS.map((passo, indice) => {
    const li = criar('li', 'ciclo-passo');
    const numero = criar('span', 'ciclo-numero', String(indice + 1));
    const corpo = criar('div', 'ciclo-corpo');
    const titulo = criar('h3', 'ciclo-titulo', passo.titulo);
    const texto = criar('p', 'ciclo-texto', passo.texto);
    const pergunta = criar('p', 'ciclo-pergunta', passo.pergunta);
    corpo.append(titulo, texto, pergunta);
    li.append(numero, corpo);
    li.hidden = indice !== 0;
    lista.appendChild(li);
    return li;
  });

  const acoes = criar('div', 'acao-linha');
  const anterior = criarBotao('Passo anterior', { classe: 'botao' });
  const proximo = criarBotao('Próximo passo', { classe: 'botao botao--acento' });
  const reiniciar = criarBotao('Recomeçar', { classe: 'botao botao--texto' });
  anterior.disabled = true;
  acoes.append(anterior, proximo, reiniciar);

  const conclusao = criar('p', 'nota-controlo');
  conclusao.hidden = true;
  conclusao.textContent =
    'O ciclo não termina em certeza. Uma hipótese corroborada continua sendo a melhor explicação disponível até que um teste a contrarie.';

  wrap.append(topo, lista, acoes, conclusao);
  raiz.appendChild(wrap);

  function mostrar(indice, anunciarTroca = true) {
    atual = indice;
    itens.forEach((li, i) => {
      li.hidden = i !== indice;
      li.classList.toggle('ciclo-passo--atual', i === indice);
    });
    status.textContent = `Etapa ${indice + 1} de ${PASSOS.length}: ${PASSOS[indice].titulo}`;
    anterior.disabled = indice === 0;
    proximo.textContent = indice === PASSOS.length - 1 ? 'Voltar ao início' : 'Próximo passo';
    conclusao.hidden = indice !== PASSOS.length - 1;
    if (anunciarTroca) {
      anunciar(`Etapa ${indice + 1} de ${PASSOS.length}: ${PASSOS[indice].titulo}. ${PASSOS[indice].texto}`);
    }
  }

  proximo.addEventListener('click', () => {
    if (atual === PASSOS.length - 1) {
      mostrar(0);
      return;
    }
    mostrar(atual + 1);
  });

  anterior.addEventListener('click', () => {
    if (atual > 0) mostrar(atual - 1);
  });

  reiniciar.addEventListener('click', () => {
    mostrar(0);
    anunciar('Ciclo reiniciado na observação.');
    focar(itens[0]);
  });

  raiz.addEventListener('keydown', (evento) => {
    if (evento.key === 'ArrowRight' && atual < PASSOS.length - 1 && evento.target.closest('.ciclo')) {
      evento.preventDefault();
      mostrar(atual + 1);
    }
    if (evento.key === 'ArrowLeft' && atual > 0 && evento.target.closest('.ciclo')) {
      evento.preventDefault();
      mostrar(atual - 1);
    }
  });

  mostrar(0, false);
}
