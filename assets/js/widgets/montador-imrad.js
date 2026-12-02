/* montador-imrad.js — Figura 3.2.
 *
 * Parágrafos de um artigo fictício embaralhados para arrastar até Introdução,
 * Métodos, Resultados ou Discussão. Há alternativa por teclado: selecionar o
 * cartão e usar o botão da seção.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { novoGerador } from '../core/rng.js';
import { anunciar, focar } from '../core/a11y.js';

const SECOES = [
  {
    id: 'introducao',
    rotulo: 'Introdução',
    descricao: 'O problema, o que já se sabe e o objetivo do estudo.',
  },
  {
    id: 'metodos',
    rotulo: 'Métodos',
    descricao: 'Como o estudo foi feito, com quem e com quais medidas.',
  },
  {
    id: 'resultados',
    rotulo: 'Resultados',
    descricao: 'O que foi encontrado, sem interpretação.',
  },
  {
    id: 'discussao',
    rotulo: 'Discussão',
    descricao: 'O que os achados significam, os limites e as implicações.',
  },
];

const PARAGRAFOS = [
  {
    id: 'p1',
    secao: 'introducao',
    texto:
      'A adesão ao tratamento da hipertensão é um desafio recorrente na atenção básica, e estimativas locais ajudam a orientar o acompanhamento.',
    explicacao:
      'Apresenta o problema e sua importância. É a abertura típica da Introdução.',
  },
  {
    id: 'p2',
    secao: 'introducao',
    texto:
      'O objetivo deste estudo foi estimar a prevalência de adesão inadequada e identificar fatores associados em uma unidade de saúde de Cabo Frio.',
    explicacao:
      'Fecha a Introdução com o objetivo do estudo. A pergunta aparece antes dos procedimentos.',
  },
  {
    id: 'p3',
    secao: 'metodos',
    texto:
      'Estudo transversal realizado em uma unidade básica entre março e junho de 2025. Foram incluídos adultos com diagnóstico de hipertensão cadastrados na equipe.',
    explicacao:
      'Descreve o desenho, o local e os participantes. Isso pertence aos Métodos.',
  },
  {
    id: 'p4',
    secao: 'metodos',
    texto:
      'A adesão foi avaliada por questionário padronizado; dados clínicos vieram do prontuário. A análise usou regressão logística, e o projeto foi aprovado pelo CEP.',
    explicacao:
      'Detalha instrumentos, fonte dos dados, análise e aprovação ética. São informações de Métodos.',
  },
  {
    id: 'p5',
    secao: 'resultados',
    texto:
      'Foram incluídos 240 participantes; 58% eram mulheres e a mediana de idade foi 62 anos. A adesão inadequada foi de 41% (IC 95%: 35–47%).',
    explicacao:
      'Apresenta a amostra e a estimativa principal, sem interpretar. É Resultado.',
  },
  {
    id: 'p6',
    secao: 'resultados',
    texto:
      'Na análise ajustada, menor escolaridade e maior número de medicamentos se associaram à adesão inadequada; o tabagismo não permaneceu associado.',
    explicacao:
      'Relata associações encontradas na análise. A interpretação dessas associações vem depois.',
  },
  {
    id: 'p7',
    secao: 'discussao',
    texto:
      'A prevalência encontrada é compatível com estudos brasileiros. A associação com polifarmácia sugere que a simplificação do esquema pode ajudar.',
    explicacao:
      'Compara com a literatura e interpreta o achado. É Discussão.',
  },
  {
    id: 'p8',
    secao: 'discussao',
    texto:
      'O desenho transversal não permite inferir causalidade. O estudo em uma única unidade limita a generalização, e o questionário pode superestimar a adesão.',
    explicacao:
      'Reconhece limites e o alcance dos resultados. É o fecho típico da Discussão.',
  },
];

const NOMES_SECOES = Object.fromEntries(SECOES.map((s) => [s.id, s.rotulo]));

export function init(raiz) {
  raiz.innerHTML = '';

  let tentativa = 0;
  let selecionado = null;
  let colocados = 0;
  let acertos = 0;
  const ordem = [];

  const wrap = criar('div', 'imrad');

  const topo = criar('div', 'imrad-topo');
  const progresso = criar('p', 'rotulo');
  progresso.textContent = 'Monte o artigo';
  const placar = criar('span', 'classificador-placar');
  placar.setAttribute('aria-live', 'polite');
  topo.append(progresso, placar);

  const instrucao = criar('p', 'nota-controlo');
  instrucao.textContent =
    'Os parágrafos são de um artigo fictício sobre adesão à hipertensão. Arraste cada um até a seção ou selecione o cartão e use o botão da seção.';

  const painel = criar('div', 'imrad-painel');
  const pool = criar('div', 'imrad-pool');
  pool.setAttribute('role', 'list');
  pool.setAttribute('aria-label', 'Parágrafos para organizar');

  const secoesHost = criar('div', 'imrad-secoes');

  const feedbackHost = criar('div', 'imrad-feedback');
  feedbackHost.setAttribute('aria-live', 'polite');

  const acoes = criar('div', 'acao-linha');
  const novaOrdem = criarBotao('Embaralhar de novo', { classe: 'botao botao--texto' });
  novaOrdem.disabled = true;
  acoes.appendChild(novaOrdem);

  const resumo = criar('div', 'imrad-resumo');
  resumo.hidden = true;

  const cartoes = new Map();
  const destinos = new Map();

  SECOES.forEach((secao) => {
    const bloco = criar('div', 'imrad-secao');
    bloco.dataset.secao = secao.id;
    const titulo = criar('h3', 'imrad-secao-titulo', secao.rotulo);
    const descricao = criar('p', 'imrad-secao-descricao', secao.descricao);
    const lista = criar('div', 'imrad-lista');
    lista.setAttribute('role', 'list');
    lista.setAttribute('aria-label', `Parágrafos de ${secao.rotulo}`);
    const botao = criarBotao(`Colocar em ${secao.rotulo}`, {
      classe: 'botao botao--texto imrad-colocar',
    });
    botao.disabled = true;
    botao.addEventListener('click', () => {
      if (!selecionado) {
        anunciar('Selecione primeiro um parágrafo.');
        return;
      }
      colocar(selecionado, secao.id);
    });

    bloco.addEventListener('dragover', (evento) => {
      evento.preventDefault();
      bloco.classList.add('imrad-secao--alvo');
    });
    bloco.addEventListener('dragleave', () => {
      bloco.classList.remove('imrad-secao--alvo');
    });
    bloco.addEventListener('drop', (evento) => {
      evento.preventDefault();
      bloco.classList.remove('imrad-secao--alvo');
      const id = evento.dataTransfer.getData('text/plain');
      if (id && cartoes.has(id)) colocar(id, secao.id);
    });

    bloco.append(titulo, descricao, lista, botao);
    secoesHost.appendChild(bloco);
    destinos.set(secao.id, { bloco, lista, botao });
  });

  PARAGRAFOS.forEach((paragrafo) => {
    const cartao = criar('button', 'imrad-cartao', paragrafo.texto);
    cartao.type = 'button';
    cartao.draggable = true;
    cartao.dataset.id = paragrafo.id;
    cartao.setAttribute('aria-pressed', 'false');
    cartao.addEventListener('click', () => selecionar(paragrafo.id));
    cartao.addEventListener('dragstart', (evento) => {
      evento.dataTransfer.setData('text/plain', paragrafo.id);
      evento.dataTransfer.effectAllowed = 'move';
      selecionar(paragrafo.id, false);
    });
    pool.appendChild(cartao);
    cartoes.set(paragrafo.id, { elemento: cartao, dados: paragrafo, colocado: false });
  });

  painel.append(pool, secoesHost);
  wrap.append(topo, instrucao, painel, feedbackHost, acoes, resumo);
  raiz.appendChild(wrap);

  function atualizarPlacar() {
    placar.textContent = `${fmtInt(colocados)} de ${fmtInt(PARAGRAFOS.length)} colocados · ${fmtInt(acertos)} ${acertos === 1 ? 'acerto' : 'acertos'}`;
  }

  function selecionar(id, anunciarSelecao = true) {
    const item = cartoes.get(id);
    if (!item || item.colocado) return;
    selecionado = selecionado === id ? null : id;
    cartoes.forEach((outro, outroId) => {
      const ativo = outroId === selecionado;
      outro.elemento.classList.toggle('imrad-cartao--selecionado', ativo);
      outro.elemento.setAttribute('aria-pressed', String(ativo));
    });
    destinos.forEach((destino) => {
      destino.botao.disabled = !selecionado;
    });
    if (anunciarSelecao && selecionado) {
      anunciar('Parágrafo selecionado. Escolha a seção.');
    }
  }

  function colocar(id, secaoId) {
    const item = cartoes.get(id);
    if (!item || item.colocado) return;
    const acertou = item.dados.secao === secaoId;
    const secaoCorreta = NOMES_SECOES[item.dados.secao];

    item.colocado = true;
    colocados += 1;
    if (acertou) acertos += 1;

    const cartao = item.elemento;
    cartao.disabled = true;
    cartao.draggable = false;
    cartao.classList.remove('imrad-cartao--selecionado');
    cartao.setAttribute('aria-pressed', 'false');
    cartao.classList.add(acertou ? 'imrad-cartao--correto' : 'imrad-cartao--errado');
    const marca = criar('span', 'imrad-marca', acertou ? 'Correta' : `Deveria estar em ${secaoCorreta}`);
    cartao.appendChild(marca);
    destinos.get(secaoId).lista.appendChild(cartao);
    selecionado = null;
    destinos.forEach((destino) => {
      destino.botao.disabled = true;
    });

    feedbackHost.innerHTML = '';
    const feedback = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
    feedback.appendChild(criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto'));
    const linha = criar('p');
    if (!acertou) {
      linha.appendChild(criar('strong', null, `Este parágrafo pertence a ${secaoCorreta}. `));
    }
    linha.appendChild(document.createTextNode(item.dados.explicacao));
    feedback.appendChild(linha);
    feedback.setAttribute('tabindex', '-1');
    feedbackHost.appendChild(feedback);
    atualizarPlacar();
    anunciar(`${acertou ? 'Correto' : `Incorreto. O parágrafo pertence a ${secaoCorreta}.`}`);
    focar(feedback);
    novaOrdem.disabled = false;

    if (colocados === PARAGRAFOS.length) {
      mostrarResumo();
    }
  }

  function mostrarResumo() {
    resumo.hidden = false;
    resumo.innerHTML = '';
    resumo.appendChild(criar('p', 'piramide-titulo', 'Quadro organizado'));
    resumo.appendChild(
      criar('p', null, `Você acertou ${fmtInt(acertos)} de ${fmtInt(PARAGRAFOS.length)} parágrafos.`),
    );
    const nota = criar('p', 'nota-controlo');
    nota.textContent =
      'O IMRaD organiza o relato para o leitor. Ele não descreve a ordem em que a pesquisa foi feita: a discussão pode ter começado antes dos resultados, e os métodos mudam depois de um teste. O que o leitor precisa é saber o que foi perguntado, feito, encontrado e discutido.';
    resumo.appendChild(nota);
    const recomecar = criarBotao('Montar de novo', { classe: 'botao botao--acento' });
    recomecar.addEventListener('click', reiniciar);
    resumo.appendChild(recomecar);
    anunciar(`Fim da montagem. Você acertou ${acertos} de ${PARAGRAFOS.length}.`);
    focar(resumo);
  }

  function reiniciar() {
    tentativa += 1;
    selecionado = null;
    colocados = 0;
    acertos = 0;
    feedbackHost.innerHTML = '';
    resumo.hidden = true;
    resumo.innerHTML = '';
    destinos.forEach((destino) => {
      destino.lista.innerHTML = '';
      destino.botao.disabled = true;
    });
    cartoes.forEach((item) => {
      item.colocado = false;
      const cartao = item.elemento;
      cartao.disabled = false;
      cartao.draggable = true;
      cartao.classList.remove(
        'imrad-cartao--selecionado',
        'imrad-cartao--correto',
        'imrad-cartao--errado',
      );
      cartao.setAttribute('aria-pressed', 'false');
      cartao.querySelector('.imrad-marca')?.remove();
      pool.appendChild(cartao);
    });
    ordem.length = 0;
    const embaralhado = novoGerador(`imrad|${tentativa}`).embaralhar(
      PARAGRAFOS.map((p) => p.id),
    );
    embaralhado.forEach((id) => {
      ordem.push(id);
      pool.appendChild(cartoes.get(id).elemento);
    });
    atualizarPlacar();
    anunciar('Parágrafos embaralhados de novo.');
    focar(pool.querySelector('.imrad-cartao'));
  }

  novaOrdem.addEventListener('click', reiniciar);
  reiniciar();
}
