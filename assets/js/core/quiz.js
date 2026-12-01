/* quiz.js — quizzes de "Verifique seu entendimento".
 *
 * Lê data/quizzes/<aula>.json e renderiza, para cada bloco
 * <section class="quiz" data-quiz="aula-04"></section>, as questões com
 * feedback explicativo por alternativa. O melhor resultado é salvo por aula.
 */

import { anunciar, focar } from './a11y.js';
import { registrarQuiz, melhorQuiz } from './progress.js';

const LETRAS = 'ABCDEFGH';

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function recomporMath(container) {
  if (typeof window.renderMathInElement === 'function') {
    try {
      window.renderMathInElement(container, {
        delimiters: [
          { left: '$$', right: '$$', display: true },
          { left: '$', right: '$', display: false },
        ],
        throwOnError: false,
      });
    } catch (e) {
      /* a matemática é um extra; a página continua legível sem ela */
    }
  }
}

function validar(dados, id) {
  if (!dados || !Array.isArray(dados.questoes) || dados.questoes.length === 0) {
    throw new Error(`Quiz ${id}: nenhuma questão encontrada.`);
  }
  dados.questoes.forEach((q, i) => {
    if (!q.enunciado || !Array.isArray(q.alternativas) || q.alternativas.length < 2) {
      throw new Error(`Quiz ${id}, questão ${i + 1}: faltam enunciado ou alternativas.`);
    }
    const corretas = q.alternativas.filter((a) => a.correta).length;
    if (corretas !== 1) {
      throw new Error(`Quiz ${id}, questão ${i + 1}: deve haver exatamente uma alternativa correta.`);
    }
  });
}

function montarQuiz(alvo, dados, id) {
  const total = dados.questoes.length;
  const estado = {
    verificadas: new Map(), // índice da questão -> acertou?
  };

  alvo.innerHTML = '';

  const titulo = criar('h2', null, dados.titulo || 'Verifique seu entendimento');
  alvo.appendChild(titulo);

  if (dados.introducao) {
    alvo.appendChild(criar('p', 'quiz-intro', dados.introducao));
  }

  const lista = criar('div', 'quiz-lista');
  alvo.appendChild(lista);

  const rodape = criar('div', 'quiz-rodape');
  const placar = criar('span', 'quiz-placar');
  placar.setAttribute('aria-live', 'polite');
  const botaoRefazer = criar('button', 'botao botao--texto', 'Refazer o quiz');
  botaoRefazer.type = 'button';
  rodape.append(placar, botaoRefazer);
  alvo.appendChild(rodape);

  function atualizarPlacar() {
    const verificadas = estado.verificadas.size;
    const acertos = [...estado.verificadas.values()].filter(Boolean).length;
    if (verificadas === 0) {
      placar.textContent = 'Nenhuma questão verificada até agora.';
      return;
    }
    if (verificadas < total) {
      placar.textContent = `${verificadas} de ${total} verificadas · ${acertos} ${acertos === 1 ? 'correta' : 'corretas'}.`;
      return;
    }
    const melhor = registrarQuiz(id, acertos, total);
    if (melhor) {
      placar.textContent = `Resultado: ${acertos} de ${total} corretas · melhor resultado salvo: ${melhor.acertos} de ${melhor.total}.`;
    } else {
      placar.textContent = `Resultado: ${acertos} de ${total} corretas.`;
    }
  }

  dados.questoes.forEach((questao, indice) => {
    const fieldset = criar('fieldset', 'questao');
    const legenda = criar('legend');
    const numero = criar('span', 'questao-num', `Questão ${indice + 1}`);
    legenda.append(numero, document.createTextNode(questao.enunciado));
    fieldset.appendChild(legenda);

    if (questao.contexto) {
      fieldset.appendChild(criar('p', 'questao-contexto', questao.contexto));
    }

    const alternativasHost = criar('div', 'alternativas');
    const nome = `${id}-q${indice}`;
    const inputs = [];

    questao.alternativas.forEach((alternativa, j) => {
      const rotulo = criar('label', 'alternativa');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = nome;
      input.value = String(j);
      const letra = criar('span', 'alternativa-letra', `${LETRAS[j]}.`);
      letra.setAttribute('aria-hidden', 'true');
      const texto = criar('span', 'alternativa-texto', alternativa.texto);
      rotulo.append(input, letra, texto);
      alternativasHost.appendChild(rotulo);
      inputs.push(input);
    });

    fieldset.appendChild(alternativasHost);

    const acoes = criar('div', 'questao-acoes');
    const botaoConferir = criar('button', 'botao botao--acento', 'Conferir');
    botaoConferir.type = 'button';
    acoes.appendChild(botaoConferir);
    fieldset.appendChild(acoes);

    const feedbackHost = criar('div');
    feedbackHost.setAttribute('aria-live', 'polite');
    fieldset.appendChild(feedbackHost);

    lista.appendChild(fieldset);

    botaoConferir.addEventListener('click', () => {
      const escolhida = inputs.findIndex((i) => i.checked);
      if (escolhida < 0) {
        anunciar('Escolha uma alternativa antes de conferir.');
        inputs[0].focus();
        return;
      }

      const corretaIdx = questao.alternativas.findIndex((a) => a.correta);
      const acertou = escolhida === corretaIdx;

      inputs.forEach((input) => {
        input.disabled = true;
        const rotulo = input.closest('.alternativa');
        if (rotulo) rotulo.classList.add('alternativa--verificada');
      });
      const rotuloCorreta = inputs[corretaIdx].closest('.alternativa');
      if (rotuloCorreta) rotuloCorreta.classList.add('alternativa--correta');
      if (!acertou) {
        const rotuloEscolhida = inputs[escolhida].closest('.alternativa');
        if (rotuloEscolhida) rotuloEscolhida.classList.add('alternativa--errada-escolhida');
      }
      botaoConferir.disabled = true;

      const feedback = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
      const etiqueta = criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto');

      const linhaEscolhida = criar('p');
      const forte = criar('strong', null, `Você marcou ${LETRAS[escolhida]}.`);
      linhaEscolhida.append(forte);
      if (!acertou) {
        linhaEscolhida.appendChild(
          document.createTextNode(` A alternativa correta é ${LETRAS[corretaIdx]}.`),
        );
      }
      feedback.append(etiqueta, linhaEscolhida);

      const explicacoes = criar('ul', 'feedback-explicacoes');
      questao.alternativas.forEach((alternativa, j) => {
        const item = criar('li');
        const eCorreta = j === corretaIdx;
        const eEscolhida = j === escolhida;
        if (eCorreta) item.classList.add('feedback-explicacoes--correta');

        item.appendChild(criar('strong', null, `${LETRAS[j]}. `));
        item.appendChild(
          document.createTextNode(
            alternativa.explicacao || 'Esta alternativa não tem explicação cadastrada.',
          ),
        );

        const marcas = [];
        if (eCorreta) marcas.push('correta');
        if (eEscolhida) marcas.push('sua escolha');
        if (marcas.length) {
          item.appendChild(document.createTextNode(' '));
          item.appendChild(criar('span', 'feedback-marca', `(${marcas.join(' · ')})`));
        }

        explicacoes.appendChild(item);
      });
      feedback.appendChild(explicacoes);

      feedback.setAttribute('tabindex', '-1');
      feedbackHost.appendChild(feedback);
      estado.verificadas.set(indice, acertou);
      atualizarPlacar();
      anunciar(`Questão ${indice + 1}: ${acertou ? 'correto' : 'incorreto'}.`);
      focar(feedback);
    });
  });

  botaoRefazer.addEventListener('click', () => {
    montarQuiz(alvo, dados, id);
    anunciar('Quiz reiniciado.');
    const primeiro = alvo.querySelector('h2');
    if (primeiro) focar(primeiro);
  });

  const melhor = melhorQuiz(id);
  if (melhor) {
    placar.textContent = `Melhor resultado salvo: ${melhor.acertos} de ${melhor.total} corretas.`;
  } else {
    placar.textContent = 'Nenhuma questão verificada até agora.';
  }

  recomporMath(alvo);
}

/**
 * Inicializa todos os quizzes da página.
 */
export async function iniciarQuizzes() {
  const alvos = [...document.querySelectorAll('[data-quiz]')];
  if (alvos.length === 0) return;

  for (const alvo of alvos) {
    const id = alvo.dataset.quiz;
    try {
      const url = new URL(`../../../data/quizzes/${id}.json`, import.meta.url);
      const resposta = await fetch(url);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const dados = await resposta.json();
      validar(dados, id);
      montarQuiz(alvo, dados, id);
    } catch (erro) {
      console.error(`Falha ao carregar o quiz ${id}:`, erro);
      alvo.innerHTML = '<p class="widget-erro">Não foi possível carregar o quiz desta aula. Recarregue a página ou avise o professor.</p>';
    }
  }
}
