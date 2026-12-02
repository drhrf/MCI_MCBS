/* banco-questoes.js — Figura 14.2.
 *
 * Banco de questões que reúne os quizzes das aulas publicadas. Três modos:
 * simulado (correção a cada questão), prova (correção só na entrega) e
 * flashcards (resposta revelada e autoavaliação). A seleção usa semente
 * visível. O histórico de acertos fica no navegador e permite sortear só as
 * questões erradas ou as que ainda não foram respondidas.
 */

import {
  criar,
  criarBotao,
  criarControleSemente,
  fmtInt,
} from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';
import { armazenamentoDisponivel } from '../core/progress.js';
import {
  idQuestao,
  indiceCorreta,
  filtrarPorCriterio,
  sortearQuestoes,
  corrigirProva,
  lerHistorico,
  salvarRespostas,
  salvarSessao,
  apagarHistorico,
  resumirHistorico,
} from '../core/banco.js';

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

const MODOS = [
  {
    id: 'simulado',
    rotulo: 'Simulado',
    descricao: 'Cada resposta é corrigida na hora, com a explicação das alternativas.',
  },
  {
    id: 'prova',
    rotulo: 'Prova',
    descricao: 'Você responde todas as questões e só vê a correção depois de entregar, como em uma avaliação.',
  },
  {
    id: 'flashcards',
    rotulo: 'Flashcards',
    descricao: 'Você tenta responder, revela a resposta e registra se tinha acertado.',
  },
];

const CRITERIOS = [
  { id: 'todas', rotulo: 'Todas as questões' },
  { id: 'erradas', rotulo: 'Só as que errei por último' },
  { id: 'novas', rotulo: 'Só as que nunca respondi' },
];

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

function plural(n, singular, pluralForma) {
  return `${fmtInt(n)} ${n === 1 ? singular : pluralForma}`;
}

/** Primeira frase do enunciado, encurtada, para a lista de revisão. */
function resumirEnunciado(texto, limite = 150) {
  const limpo = String(texto || '').replace(/\s+/g, ' ').trim();
  if (limpo.length <= limite) return limpo;
  const corte = limpo.slice(0, limite);
  const espaco = corte.lastIndexOf(' ');
  return `${corte.slice(0, espaco > 80 ? espaco : limite).replace(/[,;:.]$/, '')}…`;
}

function dataCurta(iso) {
  const partes = String(iso || '').split('-');
  if (partes.length !== 3) return iso || '';
  return `${partes[2]}/${partes[1]}/${partes[0]}`;
}

function textoSessao(sessao) {
  const pct = sessao.total > 0 ? Math.round((100 * sessao.acertos) / sessao.total) : 0;
  const modo = sessao.modo === 'prova' ? 'prova' : 'simulado';
  return `${fmtInt(sessao.acertos)} de ${fmtInt(sessao.total)} (${pct}%) em ${modo}, ${dataCurta(sessao.data)}`;
}

/** Lista de explicações da alternativa escolhida e da correta. */
function listaExplicacoes(questao, escolhida, corretaIdx) {
  const explicacoes = criar('ul', 'feedback-explicacoes');
  [escolhida, corretaIdx]
    .filter((v, i, arr) => v !== null && arr.indexOf(v) === i)
    .forEach((j) => {
      const item = criar('li');
      if (j === corretaIdx) item.classList.add('feedback-explicacoes--correta');
      item.appendChild(criar('strong', null, `${LETRAS[j]}. `));
      item.appendChild(
        criar('span', null, questao.alternativas[j].explicacao || 'Sem explicação cadastrada.'),
      );
      item.appendChild(criar('span', 'feedback-marca', j === corretaIdx ? ' (correta)' : ' (sua escolha)'));
      explicacoes.appendChild(item);
    });
  return explicacoes;
}

/** Fieldset com enunciado e alternativas em rádio. */
function montarQuestao(questao, { numero, nome, id }) {
  const fieldset = document.createElement('fieldset');
  fieldset.className = 'questao banco-questao';
  if (id) fieldset.id = id;
  const legenda = document.createElement('legend');
  legenda.append(criar('span', 'questao-num', `Questão ${numero}`), document.createTextNode(questao.enunciado));
  fieldset.appendChild(legenda);
  if (questao.contexto) {
    fieldset.appendChild(criar('p', 'questao-contexto', questao.contexto));
  }
  const alternativasHost = criar('div', 'alternativas');
  const inputs = questao.alternativas.map((alternativa, j) => {
    const rotulo = criar('label', 'alternativa');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = nome;
    input.value = String(j);
    const letra = criar('span', 'alternativa-letra', `${LETRAS[j]}.`);
    letra.setAttribute('aria-hidden', 'true');
    rotulo.append(input, letra, criar('span', 'alternativa-texto', alternativa.texto));
    alternativasHost.appendChild(rotulo);
    return input;
  });
  fieldset.appendChild(alternativasHost);
  return { fieldset, inputs };
}

/** Marca as alternativas depois da correção. */
function marcarAlternativas(inputs, escolhida, corretaIdx) {
  inputs.forEach((input, j) => {
    input.disabled = true;
    const rotulo = input.closest('.alternativa');
    if (!rotulo) return;
    rotulo.classList.add('alternativa--verificada');
    if (j === corretaIdx) rotulo.classList.add('alternativa--correta');
    if (escolhida !== null && j === escolhida && escolhida !== corretaIdx) {
      rotulo.classList.add('alternativa--errada-escolhida');
    }
  });
}

/** Bloco de feedback: Correto, Incorreto ou Em branco. */
function blocoFeedback(questao, escolhida, corretaIdx) {
  const situacao = escolhida === null ? 'branco' : escolhida === corretaIdx ? 'certa' : 'errada';
  const classes = {
    certa: 'feedback feedback--certo',
    errada: 'feedback feedback--errado',
    branco: 'feedback feedback--branco',
  };
  const rotulos = { certa: 'Correto', errada: 'Incorreto', branco: 'Em branco' };
  const feedback = criar('div', classes[situacao]);
  feedback.appendChild(criar('span', 'rotulo', rotulos[situacao]));
  const linha = criar('p');
  if (situacao === 'branco') {
    linha.appendChild(criar('strong', null, 'Você deixou esta questão em branco.'));
  } else {
    linha.appendChild(criar('strong', null, `Você marcou ${LETRAS[escolhida]}.`));
  }
  if (situacao !== 'certa') {
    linha.appendChild(document.createTextNode(` A alternativa correta é ${LETRAS[corretaIdx]}.`));
  }
  feedback.appendChild(linha);
  feedback.appendChild(listaExplicacoes(questao, escolhida, corretaIdx));
  feedback.setAttribute('tabindex', '-1');
  return feedback;
}

export function init(raiz) {
  raiz.innerHTML = '';

  let pool = [];
  let modo = 'simulado';
  let sessao = null;
  let semente = 2026;
  let carregando = true;
  const podeSalvar = armazenamentoDisponivel();
  let historico = lerHistorico();

  const wrap = criar('div', 'banco');

  const intro = criar('p', 'banco-intro');
  intro.textContent =
    'As questões vêm dos quizzes das aulas publicadas. Escolha um modo, filtre por aula ou pelo seu histórico e sorteie. A semente permite repetir a mesma seleção.';

  const modos = criar('div', 'banco-modos');
  modos.setAttribute('role', 'group');
  modos.setAttribute('aria-label', 'Modo de estudo');
  const descricaoModo = criar('p', 'banco-modo-descricao');
  const botoesModo = MODOS.map((item) => {
    const botao = criarBotao(item.rotulo, { classe: 'botao' });
    botao.dataset.modo = item.id;
    botao.setAttribute('aria-pressed', String(item.id === modo));
    botao.addEventListener('click', () => {
      modo = item.id;
      refletirModo();
      anunciar(`Modo ${item.rotulo.toLowerCase()} selecionado. ${item.descricao}`);
    });
    modos.appendChild(botao);
    return botao;
  });

  function refletirModo() {
    botoesModo.forEach((b) => {
      const ativo = b.dataset.modo === modo;
      b.setAttribute('aria-pressed', String(ativo));
      b.classList.toggle('botao--acento', ativo);
    });
    descricaoModo.textContent = MODOS.find((m) => m.id === modo).descricao;
  }

  const controles = criar('div', 'controles banco-controles');
  const linhaFiltros = criar('div', 'controles-linha banco-filtros');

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

  const grupoCriterio = criar('div', 'controle-grupo');
  const labelCriterio = criar('label', 'controle-rotulo', 'Questões');
  labelCriterio.htmlFor = 'banco-criterio';
  const selectCriterio = document.createElement('select');
  selectCriterio.id = 'banco-criterio';
  selectCriterio.className = 'banco-select';
  const opcoesCriterio = CRITERIOS.map((item) => {
    const o = document.createElement('option');
    o.value = item.id;
    o.textContent = item.rotulo;
    selectCriterio.appendChild(o);
    return o;
  });
  grupoCriterio.append(labelCriterio, selectCriterio);

  const grupoQtd = criar('div', 'controle-grupo');
  const labelQtd = criar('label', 'controle-rotulo', 'Quantidade');
  labelQtd.htmlFor = 'banco-quantidade';
  const selectQtd = document.createElement('select');
  selectQtd.id = 'banco-quantidade';
  selectQtd.className = 'banco-select';
  [5, 10, 15, 20].forEach((n) => {
    const o = document.createElement('option');
    o.value = String(n);
    o.textContent = `${n} questões`;
    if (n === 10) o.selected = true;
    selectQtd.appendChild(o);
  });
  grupoQtd.append(labelQtd, selectQtd);
  linhaFiltros.append(grupoAula, grupoCriterio, grupoQtd);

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
  /* O status não é aria-live: as mudanças de filtro são anunciadas uma vez,
   * pelo anunciar(), para não repetir mensagens no leitor de tela. */
  const status = criar('p', 'banco-status');
  acoes.append(iniciar, status);

  const blocoHistorico = criar('div', 'banco-historico');
  const textoHistorico = criar('p', 'banco-historico-texto');
  const apagar = criarBotao('Apagar histórico', { classe: 'botao botao--texto' });
  blocoHistorico.append(textoHistorico, apagar);

  controles.append(linhaFiltros, linhaSemente, acoes, blocoHistorico);

  const sessaoHost = criar('div', 'banco-sessao');
  sessaoHost.hidden = true;

  wrap.append(intro, modos, descricaoModo, controles, sessaoHost);
  raiz.appendChild(wrap);
  refletirModo();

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
          const questoes = (dados.questoes || []).filter(validarQuestao).map((q) => ({
            ...q,
            aula: dados.aula,
            aulaNome: NOMES[dados.aula] || `Aula ${dados.aula}`,
            id: idQuestao(dados.aula, q.enunciado),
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
      anunciar(status.textContent);
      return;
    }

    iniciar.disabled = false;
    atualizarFiltros();
  }

  function questoesDaAula() {
    const filtro = selectAula.value;
    if (filtro === 'todas') return pool;
    const numero = Number(filtro);
    return pool.filter((q) => q.aula === numero);
  }

  function questoesDisponiveis() {
    return filtrarPorCriterio(questoesDaAula(), selectCriterio.value, historico);
  }

  /** Atualiza as contagens dos critérios, o status e o resumo do histórico. */
  function atualizarFiltros() {
    const daAula = questoesDaAula();
    opcoesCriterio.forEach((opcao, i) => {
      const n = filtrarPorCriterio(daAula, CRITERIOS[i].id, historico).length;
      opcao.textContent = `${CRITERIOS[i].rotulo} (${n})`;
      opcao.disabled = CRITERIOS[i].id !== 'todas' && (n === 0 || !podeSalvar);
    });
    if (selectCriterio.selectedOptions[0]?.disabled) selectCriterio.value = 'todas';

    if (!carregando) {
      const n = questoesDisponiveis().length;
      const pedida = Number(selectQtd.value);
      status.textContent = n > pedida
        ? `Neste filtro há ${plural(n, 'questão', 'questões')}; o sorteio usará ${fmtInt(pedida)}.`
        : `Neste filtro há ${plural(n, 'questão', 'questões')}; o sorteio usará todas.`;
    }
    atualizarHistorico();
  }

  function atualizarHistorico() {
    if (!podeSalvar) {
      textoHistorico.textContent =
        'Este navegador não permite salvar o histórico. O banco funciona, mas os resultados não ficam guardados.';
      apagar.hidden = true;
      return;
    }
    const resumo = resumirHistorico(historico, pool);
    if (resumo.respondidas === 0) {
      textoHistorico.textContent =
        'Histórico neste navegador: nenhuma questão respondida ainda. Os resultados ficam salvos só aqui, sem envio para servidor.';
      apagar.hidden = true;
      return;
    }
    const partes = [
      `Histórico neste navegador: ${fmtInt(resumo.respondidas)} de ${fmtInt(resumo.total)} questões já respondidas, ${plural(resumo.paraRevisar, 'para revisar', 'para revisar')}.`,
    ];
    if (resumo.ultima) partes.push(`Último resultado: ${textoSessao(resumo.ultima)}.`);
    if (resumo.melhor && resumo.melhor !== resumo.ultima) {
      partes.push(`Melhor: ${textoSessao(resumo.melhor)}.`);
    }
    textoHistorico.textContent = partes.join(' ');
    apagar.hidden = false;
  }

  let confirmacaoApagar = null;
  function cancelarApagar() {
    if (confirmacaoApagar) window.clearTimeout(confirmacaoApagar);
    confirmacaoApagar = null;
    apagar.textContent = 'Apagar histórico';
  }

  apagar.addEventListener('click', () => {
    if (!confirmacaoApagar) {
      apagar.textContent = 'Confirmar: apagar o histórico';
      anunciar('Clique de novo para apagar o histórico do banco neste navegador. A ação não pode ser desfeita.');
      confirmacaoApagar = window.setTimeout(cancelarApagar, 6000);
      return;
    }
    cancelarApagar();
    if (apagarHistorico()) {
      historico = lerHistorico();
      atualizarFiltros();
      anunciar('Histórico do banco apagado.');
      focar(selectAula);
    } else {
      anunciar('Não foi possível apagar o histórico neste navegador.');
    }
  });
  apagar.addEventListener('blur', cancelarApagar);

  [selectAula, selectCriterio, selectQtd].forEach((select) => {
    select.addEventListener('change', () => {
      atualizarFiltros();
      anunciar(status.textContent);
    });
  });

  /* ---------- Registro ---------- */

  function registrar(respostas) {
    if (!podeSalvar || respostas.length === 0) return;
    const novo = salvarRespostas(respostas);
    if (novo) historico = novo;
  }

  function registrarSessao(resumo) {
    if (!podeSalvar) return;
    const novo = salvarSessao(resumo);
    if (novo) historico = novo;
  }

  /* ---------- Sessões ---------- */

  function iniciarSessao() {
    if (carregando) return;
    const disponiveis = questoesDisponiveis();
    if (disponiveis.length === 0) {
      anunciar('Não há questões para o filtro escolhido.');
      return;
    }
    semente = controleSemente.atual();
    const quantidadePedida = Number(selectQtd.value);
    const questoes = sortearQuestoes(disponiveis, { quantidade: quantidadePedida, semente });
    const aviso = questoes.length < quantidadePedida
      ? `Esta seleção tem ${plural(disponiveis.length, 'questão', 'questões')}; o sorteio usará todas.`
      : '';
    comecar(questoes, { modo, semente, criterio: selectCriterio.value, filtro: selectAula.value }, aviso);
  }

  function comecar(questoes, { modo: modoSessao, semente: sementeSessao, criterio, filtro }, aviso = '') {
    sessao = {
      modo: modoSessao,
      questoes,
      indice: 0,
      acertos: 0,
      erros: [],
      semente: sementeSessao,
      criterio,
      filtro,
      inicio: Date.now(),
    };
    controles.hidden = true;
    modos.hidden = true;
    descricaoModo.hidden = true;
    sessaoHost.hidden = false;
    const inicio = {
      simulado: `Simulado com ${plural(questoes.length, 'questão', 'questões')}.`,
      prova: `Prova com ${plural(questoes.length, 'questão', 'questões')}. A correção aparece só depois da entrega.`,
      flashcards: `Flashcards com ${plural(questoes.length, 'cartão', 'cartões')}.`,
    }[sessao.modo];
    if (sessao.modo === 'prova') {
      renderProva();
    } else {
      renderSessao();
    }
    anunciar([inicio, aviso].filter(Boolean).join(' '));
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

  function avancar() {
    sessao.indice += 1;
    renderSessao();
  }

  function renderSimulado() {
    const questao = sessao.questoes[sessao.indice];
    const topo = cabecalhoSessao(questao);
    const { fieldset, inputs } = montarQuestao(questao, {
      numero: sessao.indice + 1,
      nome: `banco-${sessao.indice}`,
    });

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
      const corretaIdx = indiceCorreta(questao);
      const acertou = escolhida === corretaIdx;
      if (acertou) sessao.acertos += 1;
      else sessao.erros.push(questao);
      registrar([{ id: questao.id, acertou }]);

      marcarAlternativas(inputs, escolhida, corretaIdx);
      const feedback = blocoFeedback(questao, escolhida, corretaIdx);
      feedbackHost.appendChild(feedback);

      conferir.remove();
      sair.remove();
      const ultima = sessao.indice === sessao.questoes.length - 1;
      const proximo = criarBotao(ultima ? 'Ver resultado' : 'Próxima questão', {
        classe: 'botao botao--acento',
      });
      const encerrar = criarBotao('Encerrar sessão', { classe: 'botao botao--texto' });
      proximo.addEventListener('click', avancar);
      encerrar.addEventListener('click', encerrarSessao);
      acoesQuestao.append(proximo, encerrar);
      anunciar(`Questão ${sessao.indice + 1}: ${acertou ? 'correto' : 'incorreto'}.`);
      focar(feedback);
      proximo.focus();
    });

    sair.addEventListener('click', encerrarSessao);
    sessaoHost.append(topo, fieldset);
    recomporMath(sessaoHost);
    if (inputs[0]) inputs[0].focus({ preventScroll: true });
  }

  function renderFlashcard() {
    const questao = sessao.questoes[sessao.indice];
    const topo = cabecalhoSessao(questao);
    const cartao = criar('div', 'banco-cartao');
    cartao.appendChild(criar('p', 'banco-cartao-pergunta', questao.enunciado));
    if (questao.contexto) {
      cartao.appendChild(criar('p', 'questao-contexto', questao.contexto));
    }
    cartao.appendChild(
      criar('p', 'nota-controlo', 'Tente responder em voz alta ou por escrito antes de revelar.'),
    );

    const respostaHost = criar('div', 'banco-resposta');
    respostaHost.setAttribute('aria-live', 'polite');
    const acoesCartao = criar('div', 'questao-acoes');
    const revelar = criarBotao('Mostrar resposta', { classe: 'botao botao--acento' });
    const sair = criarBotao('Encerrar sessão', { classe: 'botao botao--texto' });
    acoesCartao.append(revelar, sair);
    cartao.append(respostaHost, acoesCartao);

    revelar.addEventListener('click', () => {
      const correta = questao.alternativas[indiceCorreta(questao)];
      respostaHost.innerHTML = '';
      const bloco = criar('div', 'feedback feedback--certo');
      bloco.appendChild(criar('span', 'rotulo', 'Resposta'));
      bloco.appendChild(criar('p', null, correta.texto));
      if (correta.explicacao) bloco.appendChild(criar('p', null, correta.explicacao));
      respostaHost.appendChild(bloco);

      revelar.remove();
      sair.remove();
      const pergunta = criar('p', 'banco-autoavaliacao', 'Sua resposta coincidia com esta?');
      const acertei = criarBotao('Acertei', { classe: 'botao botao--acento' });
      const errei = criarBotao('Errei, quero revisar', { classe: 'botao' });
      const encerrar = criarBotao('Encerrar sessão', { classe: 'botao botao--texto' });
      const marcar = (acertou) => {
        if (acertou) sessao.acertos += 1;
        else sessao.erros.push(questao);
        registrar([{ id: questao.id, acertou }]);
        avancar();
      };
      acertei.addEventListener('click', () => marcar(true));
      errei.addEventListener('click', () => marcar(false));
      encerrar.addEventListener('click', encerrarSessao);
      acoesCartao.before(pergunta);
      acoesCartao.append(acertei, errei, encerrar);
      anunciar(`Resposta revelada: ${correta.texto}`);
      focar(bloco);
    });

    sair.addEventListener('click', encerrarSessao);
    sessaoHost.append(topo, cartao);
    recomporMath(sessaoHost);
  }

  /* ---------- Modo prova ---------- */

  function renderProva() {
    sessaoHost.innerHTML = '';
    const total = sessao.questoes.length;
    const topo = criar('div', 'banco-sessao-topo');
    topo.append(
      criar('p', 'rotulo', `Prova · ${plural(total, 'questão', 'questões')}`),
      criar('p', 'banco-fonte', 'A correção aparece só depois da entrega.'),
    );

    const resultadoHost = criar('div', 'banco-prova-resultado');
    resultadoHost.hidden = true;

    const lista = criar('div', 'banco-prova-lista');
    const questoesProva = sessao.questoes.map((questao, i) => {
      const { fieldset, inputs } = montarQuestao(questao, {
        numero: i + 1,
        nome: `banco-prova-${i}`,
        id: `banco-prova-q${i + 1}`,
      });
      const fonte = criar('p', 'banco-fonte banco-prova-fonte', `Aula ${questao.aula} — ${questao.aulaNome}`);
      fieldset.querySelector('legend').after(fonte);
      const feedbackHost = criar('div', 'banco-feedback');
      fieldset.appendChild(feedbackHost);
      lista.appendChild(fieldset);
      return { questao, inputs, feedbackHost };
    });

    const rodape = criar('div', 'banco-prova-rodape');
    const contagem = criar('p', 'banco-status');
    const aviso = criar('div', 'banco-prova-aviso');
    aviso.hidden = true;
    const acoesProva = criar('div', 'acao-linha');
    const entregar = criarBotao('Entregar a prova', { classe: 'botao botao--acento' });
    const sair = criarBotao('Encerrar sem entregar', { classe: 'botao botao--texto' });
    acoesProva.append(entregar, sair);
    rodape.append(contagem, aviso, acoesProva);

    let confirmarBrancos = false;

    const respostas = () => questoesProva.map(({ inputs }) => {
      const j = inputs.findIndex((input) => input.checked);
      return j >= 0 ? j : null;
    });
    const emBranco = () => respostas()
      .map((r, i) => (r === null ? i : -1))
      .filter((i) => i >= 0);

    function atualizarContagem() {
      const faltam = emBranco();
      contagem.textContent = `Respondidas: ${fmtInt(total - faltam.length)} de ${fmtInt(total)}.`;
      if (confirmarBrancos && faltam.length === 0) {
        confirmarBrancos = false;
        aviso.hidden = true;
        entregar.textContent = 'Entregar a prova';
      } else if (confirmarBrancos) {
        mostrarAviso(faltam);
      }
    }

    function mostrarAviso(faltam) {
      aviso.innerHTML = '';
      const texto = criar('p');
      texto.textContent = faltam.length === 1
        ? 'Falta responder a questão abaixo. Ela contará como não acertada se ficar em branco.'
        : `Faltam ${fmtInt(faltam.length)} questões. Elas contarão como não acertadas se ficarem em branco.`;
      const atalhos = criar('div', 'banco-prova-atalhos');
      faltam.forEach((i) => {
        const ir = criarBotao(`Questão ${i + 1}`, { classe: 'botao botao--texto' });
        ir.addEventListener('click', () => {
          const alvo = questoesProva[i].inputs[0];
          alvo.closest('fieldset')?.scrollIntoView({ block: 'start' });
          alvo.focus({ preventScroll: true });
        });
        atalhos.appendChild(ir);
      });
      aviso.append(texto, atalhos);
      aviso.hidden = false;
    }

    lista.addEventListener('change', atualizarContagem);

    entregar.addEventListener('click', () => {
      const faltam = emBranco();
      if (faltam.length > 0 && !confirmarBrancos) {
        confirmarBrancos = true;
        mostrarAviso(faltam);
        entregar.textContent = 'Entregar com questões em branco';
        anunciar(
          faltam.length === 1
            ? `Falta responder a questão ${faltam[0] + 1}. Para entregar assim mesmo, clique de novo.`
            : `Faltam ${faltam.length} questões. Para entregar assim mesmo, clique de novo.`,
        );
        return;
      }
      corrigir();
    });

    sair.addEventListener('click', encerrarSessao);

    function corrigir() {
      const correcao = corrigirProva(sessao.questoes, respostas());
      const minutos = (Date.now() - sessao.inicio) / 60000;
      correcao.itens.forEach((item, i) => {
        const { inputs, feedbackHost } = questoesProva[i];
        marcarAlternativas(inputs, item.escolhida, item.correta);
        feedbackHost.appendChild(blocoFeedback(item.questao, item.escolhida, item.correta));
      });
      registrar(correcao.itens.map((item) => ({ id: item.questao.id, acertou: item.situacao === 'certa' })));
      sessao.acertos = correcao.acertos;
      sessao.erros = correcao.itens.filter((item) => item.situacao !== 'certa').map((item) => item.questao);
      registrarSessao({
        modo: 'prova',
        acertos: correcao.acertos,
        total: correcao.total,
        criterio: sessao.criterio,
        filtro: sessao.filtro,
        semente: sessao.semente,
      });

      rodape.innerHTML = '';
      const fim = criar('div', 'acao-linha');
      const novo = criarBotao('Novo sorteio', { classe: 'botao' });
      const voltar = criarBotao('Voltar ao resultado', { classe: 'botao botao--texto' });
      novo.addEventListener('click', voltarControles);
      voltar.addEventListener('click', () => focar(resultadoHost.firstElementChild));
      fim.append(voltar, novo);
      rodape.appendChild(fim);

      resultadoHost.hidden = false;
      resultadoHost.appendChild(montarResultado({ correcao, minutos }));
      anunciar(
        `Prova entregue. ${correcao.acertos} de ${correcao.total} corretas, ${correcao.erradas} erradas e ${correcao.brancos} em branco.`,
      );
      focar(resultadoHost.firstElementChild);
    }

    atualizarContagem();
    sessaoHost.append(topo, resultadoHost, lista, rodape);
    recomporMath(sessaoHost);
    const primeiro = questoesProva[0]?.inputs[0];
    if (primeiro) primeiro.focus({ preventScroll: true });
  }

  /* ---------- Resultado ---------- */

  function montarResultado({ correcao = null, minutos = null } = {}) {
    const bloco = criar('div', 'banco-resultado');
    const total = sessao.questoes.length;
    const nErros = sessao.erros.length;

    if (sessao.modo === 'flashcards') {
      bloco.appendChild(criar('p', 'rotulo', 'Fim da sessão'));
      bloco.appendChild(criar('h3', 'banco-resultado-titulo', 'Cartões revisados'));
      bloco.appendChild(
        criar(
          'p',
          null,
          `Você revisou ${plural(total, 'cartão', 'cartões')}: marcou ${fmtInt(sessao.acertos)} como ${sessao.acertos === 1 ? 'acertado' : 'acertados'} e ${fmtInt(nErros)} para revisar.`,
        ),
      );
    } else if (sessao.modo === 'prova') {
      bloco.appendChild(criar('p', 'rotulo', 'Prova entregue'));
      bloco.appendChild(criar('h3', 'banco-resultado-titulo', 'Resultado da prova'));
      bloco.appendChild(
        criar('p', 'banco-placar', `${fmtInt(correcao.acertos)} de ${fmtInt(correcao.total)} corretas.`),
      );
      const tempo = minutos < 1 ? 'menos de 1 min' : `cerca de ${fmtInt(minutos)} min`;
      bloco.appendChild(
        criar(
          'p',
          'banco-resultado-detalhe',
          `${plural(correcao.erradas, 'errada', 'erradas')} · ${fmtInt(correcao.brancos)} em branco · tempo até a entrega: ${tempo}.`,
        ),
      );
      bloco.appendChild(
        criar('p', 'nota-controlo', 'A correção de cada questão, com a explicação das alternativas, está logo abaixo.'),
      );
    } else {
      bloco.appendChild(criar('p', 'rotulo', 'Fim da sessão'));
      bloco.appendChild(criar('h3', 'banco-resultado-titulo', 'Resultado do simulado'));
      bloco.appendChild(
        criar('p', 'banco-placar', `${fmtInt(sessao.acertos)} de ${fmtInt(total)} corretas.`),
      );
    }

    if (sessao.modo !== 'prova' && nErros > 0) {
      bloco.appendChild(criar('p', 'rotulo', 'Para revisar'));
      const lista = document.createElement('ul');
      lista.className = 'banco-erros';
      sessao.erros.forEach((questao) => {
        const li = document.createElement('li');
        li.appendChild(criar('strong', null, `Aula ${questao.aula} — ${questao.aulaNome}. `));
        li.appendChild(document.createTextNode(resumirEnunciado(questao.enunciado)));
        li.appendChild(
          criar('span', 'banco-erros-resposta', `Resposta: ${questao.alternativas[indiceCorreta(questao)].texto}`),
        );
        lista.appendChild(li);
      });
      bloco.appendChild(lista);
    }

    if (podeSalvar) {
      const resumo = resumirHistorico(historico, pool);
      const linha = [`No histórico deste navegador, ${plural(resumo.paraRevisar, 'questão está marcada', 'questões estão marcadas')} para revisar.`];
      if (sessao.modo !== 'flashcards' && resumo.melhor) linha.push(`Melhor resultado salvo: ${textoSessao(resumo.melhor)}.`);
      bloco.appendChild(criar('p', 'banco-resultado-detalhe', linha.join(' ')));
    }

    const nota = criar('p', 'nota-controlo');
    const tempo = sessao.modo === 'prova'
      ? 'Não há limite de tempo; o tempo até a entrega serve só de referência.'
      : 'Não há cronômetro: o objetivo é revisar, não medir velocidade.';
    nota.textContent = sessao.criterio === 'refazer'
      ? `Esta rodada refez as questões não acertadas da sessão anterior, na mesma ordem. ${tempo}`
      : `Semente do sorteio: ${sessao.semente}. Com a mesma semente, o mesmo filtro e o mesmo histórico, a seleção se repete. ${tempo}`;
    bloco.appendChild(nota);

    const acoesResultado = criar('div', 'acao-linha');
    if (nErros > 0) {
      const rotuloRefazer = sessao.modo === 'flashcards'
        ? `Refazer ${plural(nErros, 'cartão marcado', 'cartões marcados')}`
        : `Refazer ${plural(nErros, 'questão não acertada', 'questões não acertadas')}`;
      const refazer = criarBotao(rotuloRefazer, { classe: 'botao botao--acento' });
      refazer.addEventListener('click', () => {
        const repetir = sessao.erros.slice();
        const anterior = sessao;
        comecar(repetir, {
          modo: anterior.modo,
          semente: anterior.semente,
          criterio: 'refazer',
          filtro: anterior.filtro,
        }, 'Nova rodada só com as questões não acertadas.');
      });
      acoesResultado.appendChild(refazer);
    }
    const novo = criarBotao('Novo sorteio', { classe: nErros > 0 ? 'botao' : 'botao botao--acento' });
    novo.addEventListener('click', voltarControles);
    acoesResultado.appendChild(novo);
    bloco.appendChild(acoesResultado);
    return bloco;
  }

  function renderResultado() {
    sessaoHost.innerHTML = '';
    if (sessao.modo === 'simulado') {
      registrarSessao({
        modo: 'simulado',
        acertos: sessao.acertos,
        total: sessao.questoes.length,
        criterio: sessao.criterio,
        filtro: sessao.filtro,
        semente: sessao.semente,
      });
    } else if (sessao.modo === 'flashcards') {
      registrarSessao({
        modo: 'flashcards',
        acertos: sessao.acertos,
        total: sessao.questoes.length,
        criterio: sessao.criterio,
        filtro: sessao.filtro,
        semente: sessao.semente,
      });
    }
    const bloco = montarResultado();
    sessaoHost.appendChild(bloco);
    anunciar(
      sessao.modo === 'flashcards'
        ? `Fim dos cartões. ${sessao.acertos} acertados e ${sessao.erros.length} para revisar.`
        : `Fim do simulado. ${sessao.acertos} de ${sessao.questoes.length} corretas.`,
    );
    focar(bloco);
  }

  function fecharSessao() {
    sessao = null;
    sessaoHost.hidden = true;
    sessaoHost.innerHTML = '';
    controles.hidden = false;
    modos.hidden = false;
    descricaoModo.hidden = false;
    iniciar.disabled = false;
    atualizarFiltros();
  }

  function encerrarSessao() {
    fecharSessao();
    anunciar('Sessão encerrada. Escolha o modo e o filtro para começar de novo.');
    focar(iniciar);
  }

  function voltarControles() {
    fecharSessao();
    anunciar('Pronto para um novo sorteio.');
    focar(selectAula);
  }

  iniciar.addEventListener('click', iniciarSessao);
}
