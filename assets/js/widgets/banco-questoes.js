/* banco-questoes.js — Figura 14.2.
 *
 * Banco de questões que reúne os quizzes das aulas publicadas. Dois modos:
 * simulado, com correção e placar, e flashcards, com resposta revelada.
 * A seleção usa semente visível para poder ser repetida.
 */

import {
  criar,
  criarBotao,
  criarControleSemente,
  fmtInt,
} from './_comum.js';
import { novoGerador } from '../core/rng.js';
import { anunciar, focar } from '../core/a11y.js';

const AULAS = [
  'aula-01', 'aula-02', 'aula-03', 'aula-04', 'aula-05', 'aula-06',
  'aula-07', 'aula-08', 'aula-09', 'aula-10', 'aula-11', 'aula-12',
  'aula-13',
];

const NOMES = {
  1: 'Conhecimento e método',
  2: 'Ética em pesquisa',
  3: 'Pesquisa e busca',
  4: 'População e amostra',
  5: 'Fontes de dados',
  6: 'Variáveis e viés',
  7: 'Tendência central',
  8: 'Dispersão',
  9: 'Frequência e associação',
  10: 'Visualização de dados',
  11: 'Probabilidade e distribuições',
  12: 'Sistemas de saúde e prontuário',
  13: 'Introdução ao R',
};

const LETRAS = 'ABCDEFGH';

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
      /* a matemática é um extra */
    }
  }
}

function validarQuestao(questao) {
  return (
    questao &&
    typeof questao.enunciado === 'string' &&
    Array.isArray(questao.alternativas) &&
    questao.alternativas.length >= 2 &&
    questao.alternativas.filter((a) => a.correta).length === 1
  );
}

export function init(raiz) {
  raiz.innerHTML = '';

  let pool = [];
  let modo = 'simulado';
  let sessao = null;
  let semente = 2026;
  let carregando = true;

  const wrap = criar('div', 'banco');

  const intro = criar('p', 'banco-intro');
  intro.textContent =
    'As questões vêm dos quizzes das aulas publicadas. No simulado, cada resposta é corrigida na hora; nos flashcards, você tenta responder antes de revelar a resposta. A semente permite repetir a mesma seleção.';

  const modos = criar('div', 'banco-modos');
  modos.setAttribute('role', 'group');
  modos.setAttribute('aria-label', 'Modo de estudo');
  const botoesModo = [
    { id: 'simulado', rotulo: 'Simulado' },
    { id: 'flashcards', rotulo: 'Flashcards' },
  ].map((item) => {
    const botao = criarBotao(item.rotulo, { classe: 'botao' });
    botao.dataset.modo = item.id;
    botao.setAttribute('aria-pressed', String(item.id === modo));
    botao.addEventListener('click', () => {
      modo = item.id;
      botoesModo.forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.modo === modo));
        b.classList.toggle('botao--acento', b.dataset.modo === modo);
      });
      anunciar(`Modo ${item.rotulo.toLowerCase()} selecionado.`);
    });
    if (item.id === modo) botao.classList.add('botao--acento');
    modos.appendChild(botao);
    return botao;
  });

  const controles = criar('div', 'controles banco-controles');
  const linhaFiltros = criar('div', 'controles-linha');
  const grupoAula = criar('div', 'controle-grupo');
  const labelAula = criar('label', 'controle-rotulo', 'Filtrar por aula');
  labelAula.htmlFor = 'banco-filtro';
  const selectAula = document.createElement('select');
  selectAula.id = 'banco-filtro';
  selectAula.className = 'banco-select';
  const opcaoTodas = document.createElement('option');
  opcaoTodas.value = 'todas';
  opcaoTodas.textContent = 'Todas as aulas';
  selectAula.appendChild(opcaoTodas);
  grupoAula.append(labelAula, selectAula);

  const grupoQtd = criar('div', 'controle-grupo');
  const labelQtd = criar('label', 'controle-rotulo', 'Quantidade');
  labelQtd.htmlFor = 'banco-quantidade';
  const selectQtd = document.createElement('select');
  selectQtd.id = 'banco-quantidade';
  selectQtd.className = 'banco-select';
  [5, 10, 15].forEach((n) => {
    const o = document.createElement('option');
    o.value = String(n);
    o.textContent = `${n} questões`;
    if (n === 10) o.selected = true;
    selectQtd.appendChild(o);
  });
  grupoQtd.append(labelQtd, selectQtd);
  linhaFiltros.append(grupoAula, grupoQtd);

  const linhaSemente = criar('div', 'controles-linha banco-semente');
  const controleSemente = criarControleSemente({
    valor: semente,
    aoMudar: (nova) => {
      semente = nova;
    },
  });
  linhaSemente.appendChild(controleSemente.el);

  const acoes = criar('div', 'acao-linha banco-acoes');
  const iniciar = criarBotao('Iniciar', { classe: 'botao botao--acento' });
  iniciar.disabled = true;
  const status = criar('p', 'banco-status');
  status.setAttribute('aria-live', 'polite');
  acoes.append(iniciar, status);

  controles.append(linhaFiltros, linhaSemente, acoes);

  const sessaoHost = criar('div', 'banco-sessao');
  sessaoHost.hidden = true;

  wrap.append(intro, modos, controles, sessaoHost);
  raiz.appendChild(wrap);

  fetchQuestoes();

  async function fetchQuestoes() {
    status.textContent = 'Carregando questões…';
    const resultados = await Promise.all(
      AULAS.map(async (id) => {
        try {
          const url = new URL(`../../../data/quizzes/${id}.json`, import.meta.url);
          const resposta = await fetch(url);
          if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
          const dados = await resposta.json();
          const questoes = (dados.questoes || []).filter(validarQuestao).map((q, indice) => ({
            ...q,
            aula: dados.aula,
            aulaNome: NOMES[dados.aula] || `Aula ${dados.aula}`,
            id: `${id}-${indice + 1}`,
          }));
          return { id, aula: dados.aula, questoes };
        } catch (erro) {
          console.warn(`Banco de questões: ${id} não carregou.`, erro);
          return { id, aula: null, questoes: [] };
        }
      }),
    );

    const aulas = resultados.filter((r) => r.questoes.length > 0);
    pool = aulas.flatMap((r) => r.questoes);
    carregando = false;

    aulas
      .sort((a, b) => (a.aula || 0) - (b.aula || 0))
      .forEach((r) => {
        const o = document.createElement('option');
        o.value = String(r.aula);
        o.textContent = `Aula ${r.aula} — ${NOMES[r.aula] || 'Aula'} (${r.questoes.length})`;
        selectAula.appendChild(o);
      });

    if (pool.length === 0) {
      status.textContent = 'Não foi possível carregar as questões. Recarregue a página.';
      return;
    }

    status.textContent = `${fmtInt(pool.length)} questões de ${fmtInt(aulas.length)} aulas.`;
    iniciar.disabled = false;
  }

  function questoesDisponiveis() {
    const filtro = selectAula.value;
    if (filtro === 'todas') return pool;
    const numero = Number(filtro);
    return pool.filter((q) => q.aula === numero);
  }

  function iniciarSessao() {
    if (carregando) return;
    const disponiveis = questoesDisponiveis();
    if (disponiveis.length === 0) {
      anunciar('Não há questões para o filtro escolhido.');
      return;
    }
    semente = controleSemente.atual();
    const quantidadePedida = Number(selectQtd.value);
    const quantidade = Math.min(quantidadePedida, disponiveis.length);
    const embaralhadas = novoGerador(`banco|${semente}`).embaralhar(disponiveis);
    const questoes = embaralhadas.slice(0, quantidade);

    sessao = {
      modo,
      questoes,
      indice: 0,
      acertos: 0,
      respondidas: 0,
      erros: [],
      semente,
    };

    controles.hidden = true;
    modos.hidden = true;
    sessaoHost.hidden = false;
    if (quantidade < quantidadePedida) {
      anunciar(`Esta seleção tem ${disponiveis.length} questões; o sorteio usará todas.`);
    }
    renderSessao();
  }

  function renderSessao() {
    sessaoHost.innerHTML = '';
    if (!sessao) return;
    if (sessao.indice >= sessao.questoes.length) {
      renderResultado();
      return;
    }
    if (sessao.modo === 'flashcards') {
      renderFlashcard();
    } else {
      renderSimulado();
    }
  }

  function cabecalhoSessao(questao) {
    const topo = criar('div', 'banco-sessao-topo');
    const progresso = criar('p', 'rotulo');
    progresso.textContent = sessao.modo === 'flashcards'
      ? `Cartão ${sessao.indice + 1} de ${sessao.questoes.length}`
      : `Questão ${sessao.indice + 1} de ${sessao.questoes.length}`;
    const fonte = criar('p', 'banco-fonte');
    fonte.textContent = `Aula ${questao.aula} — ${questao.aulaNome}`;
    topo.append(progresso, fonte);
    return topo;
  }

  function renderSimulado() {
    const questao = sessao.questoes[sessao.indice];
    const topo = cabecalhoSessao(questao);
    const fieldset = document.createElement('fieldset');
    fieldset.className = 'questao banco-questao';
    const legenda = document.createElement('legend');
    const numero = criar('span', 'questao-num', `Questão ${sessao.indice + 1}`);
    legenda.append(numero, document.createTextNode(questao.enunciado));
    fieldset.appendChild(legenda);

    if (questao.contexto) {
      fieldset.appendChild(criar('p', 'questao-contexto', questao.contexto));
    }

    const alternativasHost = criar('div', 'alternativas');
    const inputs = [];
    const nome = `banco-${sessao.indice}`;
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

    const acoesQuestao = criar('div', 'questao-acoes');
    const conferir = criarBotao('Conferir', { classe: 'botao botao--acento' });
    const sair = criarBotao('Encerrar sessão', { classe: 'botao botao--texto' });
    acoesQuestao.append(conferir, sair);
    fieldset.appendChild(acoesQuestao);

    const feedbackHost = criar('div', 'banco-feedback');
    feedbackHost.setAttribute('aria-live', 'polite');
    fieldset.appendChild(feedbackHost);

    let respondida = false;
    conferir.addEventListener('click', () => {
      if (respondida) return;
      const escolhida = inputs.findIndex((i) => i.checked);
      if (escolhida < 0) {
        anunciar('Escolha uma alternativa antes de conferir.');
        inputs[0].focus();
        return;
      }
      respondida = true;
      const corretaIdx = questao.alternativas.findIndex((a) => a.correta);
      const acertou = escolhida === corretaIdx;
      sessao.respondidas += 1;
      if (acertou) sessao.acertos += 1;
      else sessao.erros.push({ questao, escolhida, corretaIdx });

      inputs.forEach((input, j) => {
        input.disabled = true;
        const rotulo = input.closest('.alternativa');
        if (!rotulo) return;
        rotulo.classList.add('alternativa--verificada');
        if (j === corretaIdx) rotulo.classList.add('alternativa--correta');
        if (j === escolhida && !acertou) rotulo.classList.add('alternativa--errada-escolhida');
      });

      const feedback = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
      feedback.appendChild(criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto'));
      const linha = criar('p');
      const forte = criar('strong', null, `Você marcou ${LETRAS[escolhida]}.`);
      linha.appendChild(forte);
      if (!acertou) {
        linha.appendChild(document.createTextNode(` A alternativa correta é ${LETRAS[corretaIdx]}.`));
      }
      feedback.appendChild(linha);

      const explicacoes = criar('ul', 'feedback-explicacoes');
      [escolhida, corretaIdx].filter((v, i, arr) => arr.indexOf(v) === i).forEach((j) => {
        const item = criar('li');
        if (j === corretaIdx) item.classList.add('feedback-explicacoes--correta');
        item.appendChild(criar('strong', null, `${LETRAS[j]}. `));
        item.appendChild(criar('span', null, questao.alternativas[j].explicacao || 'Sem explicação cadastrada.'));
        item.appendChild(criar('span', 'feedback-marca', j === corretaIdx ? ' (correta)' : ' (sua escolha)'));
        explicacoes.appendChild(item);
      });
      feedback.appendChild(explicacoes);
      feedback.setAttribute('tabindex', '-1');
      feedbackHost.appendChild(feedback);

      conferir.remove();
      sair.remove();
      const proximo = criarBotao(
        sessao.indice === sessao.questoes.length - 1 ? 'Ver resultado' : 'Próxima questão',
        { classe: 'botao botao--acento' },
      );
      const encerrar = criarBotao('Encerrar sessão', { classe: 'botao botao--texto' });
      proximo.addEventListener('click', () => {
        sessao.indice += 1;
        renderSessao();
      });
      encerrar.addEventListener('click', encerrarSessao);
      acoesQuestao.append(proximo, encerrar);
      anunciar(`Questão ${sessao.indice + 1}: ${acertou ? 'correto' : 'incorreto'}.`);
      focar(feedback);
      proximo.focus();
    });

    sair.addEventListener('click', encerrarSessao);
    sessaoHost.append(topo, fieldset);
    recomporMath(sessaoHost);
    const primeiroInput = inputs[0];
    if (primeiroInput) primeiroInput.focus({ preventScroll: true });
  }

  function renderFlashcard() {
    const questao = sessao.questoes[sessao.indice];
    const topo = cabecalhoSessao(questao);
    const cartao = criar('div', 'banco-cartao');
    cartao.appendChild(criar('p', 'banco-cartao-pergunta', questao.enunciado));
    if (questao.contexto) {
      cartao.appendChild(criar('p', 'questao-contexto', questao.contexto));
    }
    const instrucao = criar('p', 'nota-controlo');
    instrucao.textContent = 'Tente responder em voz alta ou por escrito antes de revelar.';
    cartao.appendChild(instrucao);

    const respostaHost = criar('div', 'banco-resposta');
    respostaHost.setAttribute('aria-live', 'polite');
    const acoesCartao = criar('div', 'questao-acoes');
    const revelar = criarBotao('Mostrar resposta', { classe: 'botao botao--acento' });
    const sair = criarBotao('Encerrar sessão', { classe: 'botao botao--texto' });
    acoesCartao.append(revelar, sair);
    cartao.appendChild(respostaHost);
    cartao.appendChild(acoesCartao);

    revelar.addEventListener('click', () => {
      const correta = questao.alternativas.find((a) => a.correta);
      respostaHost.innerHTML = '';
      const bloco = criar('div', 'feedback feedback--certo');
      bloco.appendChild(criar('span', 'rotulo', 'Resposta'));
      bloco.appendChild(criar('p', null, correta.texto));
      if (correta.explicacao) {
        const explicacao = criar('p');
        explicacao.textContent = correta.explicacao;
        bloco.appendChild(explicacao);
      }
      respostaHost.appendChild(bloco);
      revelar.remove();
      sair.remove();
      const proximo = criarBotao(
        sessao.indice === sessao.questoes.length - 1 ? 'Ver resultado' : 'Próximo cartão',
        { classe: 'botao botao--acento' },
      );
      const encerrar = criarBotao('Encerrar sessão', { classe: 'botao botao--texto' });
      proximo.addEventListener('click', () => {
        sessao.indice += 1;
        renderSessao();
      });
      encerrar.addEventListener('click', encerrarSessao);
      acoesCartao.append(proximo, encerrar);
      anunciar(`Resposta revelada: ${correta.texto}`);
      focar(bloco);
    });

    sair.addEventListener('click', encerrarSessao);
    sessaoHost.append(topo, cartao);
    recomporMath(sessaoHost);
  }

  function renderResultado() {
    sessaoHost.innerHTML = '';
    const bloco = criar('div', 'banco-resultado');
    bloco.appendChild(criar('p', 'rotulo', 'Fim da sessão'));
    if (sessao.modo === 'flashcards') {
      bloco.appendChild(criar('h3', 'banco-resultado-titulo', 'Cartões revisados'));
      bloco.appendChild(
        criar('p', null, `Você revisou ${fmtInt(sessao.questoes.length)} cartões de ${fmtInt(sessao.questoes.length)}.`),
      );
    } else {
      bloco.appendChild(criar('h3', 'banco-resultado-titulo', 'Resultado do simulado'));
      bloco.appendChild(
        criar('p', 'banco-placar', `${fmtInt(sessao.acertos)} de ${fmtInt(sessao.questoes.length)} corretas.`),
      );
      if (sessao.erros.length > 0) {
        bloco.appendChild(criar('p', 'rotulo', 'Para revisar'));
        const lista = document.createElement('ul');
        lista.className = 'banco-erros';
        sessao.erros.forEach(({ questao, corretaIdx }) => {
          const li = document.createElement('li');
          li.appendChild(criar('strong', null, `Aula ${questao.aula} — ${questao.aulaNome}: `));
          li.appendChild(document.createTextNode(questao.alternativas[corretaIdx].texto));
          lista.appendChild(li);
        });
        bloco.appendChild(lista);
      }
    }

    const nota = criar('p', 'nota-controlo');
    nota.textContent =
      `Semente do sorteio: ${sessao.semente}. Com a mesma semente e o mesmo filtro, a seleção se repete. O simulado não tem cronômetro; o objetivo é revisar, não medir velocidade.`;
    bloco.appendChild(nota);

    const acoesResultado = criar('div', 'acao-linha');
    const novo = criarBotao('Novo sorteio', { classe: 'botao botao--acento' });
    novo.addEventListener('click', voltarControles);
    acoesResultado.appendChild(novo);
    bloco.appendChild(acoesResultado);

    sessaoHost.appendChild(bloco);
    anunciar(
      sessao.modo === 'flashcards'
        ? `Fim dos cartões. Você revisou ${sessao.questoes.length}.`
        : `Fim do simulado. ${sessao.acertos} de ${sessao.questoes.length} corretas.`,
    );
    focar(bloco);
  }

  function encerrarSessao() {
    sessao = null;
    sessaoHost.hidden = true;
    sessaoHost.innerHTML = '';
    controles.hidden = false;
    modos.hidden = false;
    iniciar.disabled = false;
    anunciar('Sessão encerrada. Escolha o modo e o filtro para começar de novo.');
    focar(iniciar);
  }

  function voltarControles() {
    sessao = null;
    sessaoHost.hidden = true;
    sessaoHost.innerHTML = '';
    controles.hidden = false;
    modos.hidden = false;
    iniciar.disabled = false;
    anunciar('Pronto para um novo sorteio.');
    focar(selectAula);
  }

  iniciar.addEventListener('click', iniciarSessao);
}
