/* medida-e-desenho.js — Figura 9.4.
 *
 * Ligar cada desenho à medida de associação que ele permite estimar. A
 * interface usa listas de seleção, mais previsíveis no celular e no teclado
 * do que arrastar linhas.
 */

import { criar, criarBotao } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const MEDIDAS = [
  { id: 'rr', rotulo: 'Risco relativo (RR)' },
  { id: 'or', rotulo: 'Razão de chances (OR/RC)' },
  { id: 'rp', rotulo: 'Razão de prevalências (RP)' },
];

const DESENHOS = [
  {
    id: 'coorte',
    rotulo: 'Coorte',
    cenario:
      'Uma equipe acompanha pessoas expostas e não expostas ao longo do tempo e conta os casos novos em cada grupo.',
    correta: 'rr',
    explicacao:
      'A coorte mede incidência nos dois grupos. A razão de riscos compara diretamente essas incidências; por isso o RR é a medida natural.',
  },
  {
    id: 'caso-controle',
    rotulo: 'Caso-controle',
    cenario:
      'A equipe seleciona pessoas com o desfecho e pessoas sem o desfecho e investiga a exposição passada de cada uma.',
    correta: 'or',
    explicacao:
      'Como os grupos são formados pelo desfecho, não se mede a incidência na população. A razão de chances é a medida que o desenho permite estimar.',
  },
  {
    id: 'transversal',
    rotulo: 'Transversal',
    cenario:
      'Em uma única visita, a equipe mede exposição e desfecho ao mesmo tempo e compara a frequência do desfecho entre expostos e não expostos.',
    correta: 'rp',
    explicacao:
      'O transversal mede prevalências, não incidências. A razão de prevalências compara a proporção de casos entre os grupos no momento do estudo.',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  const lista = criar('div', 'desenhos');
  const selecoes = new Map();

  DESENHOS.forEach((desenho) => {
    const linha = criar('div', 'desenho-linha');
    const texto = criar('div', 'desenho-texto');
    texto.appendChild(criar('p', 'rotulo', desenho.rotulo));
    texto.appendChild(criar('p', 'desenho-cenario', desenho.cenario));
    const feedback = criar('div', 'desenho-feedback');
    feedback.setAttribute('aria-live', 'polite');
    texto.appendChild(feedback);

    const controle = criar('div', 'desenho-escolha');
    const label = criar('label', 'controle-rotulo', 'Medida adequada');
    const id = `medida-${desenho.id}`;
    label.htmlFor = id;
    const select = document.createElement('select');
    select.id = id;
    select.className = 'selecao-medida';
    const vazio = document.createElement('option');
    vazio.value = '';
    vazio.textContent = 'Escolha…';
    select.appendChild(vazio);
    MEDIDAS.forEach((medida) => {
      const option = document.createElement('option');
      option.value = medida.id;
      option.textContent = medida.rotulo;
      select.appendChild(option);
    });
    controle.append(label, select);

    linha.append(texto, controle);
    lista.appendChild(linha);
    selecoes.set(desenho.id, { select, feedback, desenho });
  });

  const acoes = criar('div', 'acao-linha');
  const conferir = criarBotao('Conferir ligações', { classe: 'botao botao--acento' });
  const refazer = criarBotao('Refazer', { classe: 'botao botao--texto' });
  refazer.hidden = true;
  acoes.append(conferir, refazer);

  const placar = criar('p', 'quiz-placar');
  placar.setAttribute('aria-live', 'polite');

  raiz.append(lista, acoes, placar);

  function limpar() {
    selecoes.forEach(({ select, feedback }) => {
      select.disabled = false;
      select.value = '';
      feedback.innerHTML = '';
    });
    conferir.hidden = false;
    refazer.hidden = true;
    placar.textContent = '';
  }

  conferir.addEventListener('click', () => {
    let acertos = 0;
    let respondidas = 0;
    selecoes.forEach(({ select, feedback, desenho }) => {
      if (select.value) respondidas += 1;
      const acertou = select.value === desenho.correta;
      if (acertou) acertos += 1;
      select.disabled = true;
      feedback.innerHTML = '';
      const caixa = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
      caixa.appendChild(criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto'));
      const p = criar('p');
      if (!acertou) {
        const certa = MEDIDAS.find((m) => m.id === desenho.correta);
        p.appendChild(
          criar(
            'strong',
            null,
            select.value
              ? `A medida correta é ${certa.rotulo}. `
              : `Sem escolha nesta linha; a medida correta é ${certa.rotulo}. `,
          ),
        );
      }
      p.appendChild(document.createTextNode(desenho.explicacao));
      caixa.appendChild(p);
      feedback.appendChild(caixa);
    });

    conferir.hidden = true;
    refazer.hidden = false;
    placar.textContent = `${acertos} de ${DESENHOS.length} ligações corretas${respondidas < DESENHOS.length ? ' (há linhas sem escolha)' : ''}.`;
    anunciar(`Você acertou ${acertos} de ${DESENHOS.length} ligações.`);
    const primeiro = lista.querySelector('.desenho-feedback .feedback');
    if (primeiro) focar(primeiro);
  });

  refazer.addEventListener('click', limpar);
}
