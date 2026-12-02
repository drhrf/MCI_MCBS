/* classificador-concepcoes.js — Figura 1.1.
 *
 * Arrastar e soltar (com alternativa por teclado) afirmações sobre o
 * conhecimento nas três concepções: racionalismo, empirismo e construtivismo.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const CATEGORIAS = [
  {
    id: 'racionalismo',
    rotulo: 'Racionalismo',
    descricao: 'A razão é a via principal; os sentidos podem enganar.',
  },
  {
    id: 'empirismo',
    rotulo: 'Empirismo',
    descricao: 'A experiência e a observação são a base do conhecimento.',
  },
  {
    id: 'construtivismo',
    rotulo: 'Construtivismo',
    descricao: 'O conhecimento se constrói na interação entre sujeito e objeto.',
  },
];

const AFIRMACOES = [
  {
    id: 'a1',
    texto: 'A razão é a fonte segura do conhecimento; os sentidos podem enganar.',
    categoria: 'racionalismo',
    explicacao:
      'A desconfiança dos sentidos e a busca de fundamentos na razão são marcas do racionalismo, de Descartes a Kant.',
  },
  {
    id: 'a2',
    texto: 'Conhecer é observar; ideias sem observação são especulação.',
    categoria: 'empirismo',
    explicacao:
      'O empirismo afirma que a experiência é a origem e o teste do conhecimento. Observar e experimentar vêm antes de qualquer sistema de ideias.',
  },
  {
    id: 'a3',
    texto: 'O conhecimento se constrói quando o sujeito interpreta o objeto com o que já sabe.',
    categoria: 'construtivismo',
    explicacao:
      'Para o construtivismo, o sujeito não recebe o mundo passivamente nem o deduz de princípios inatos: ele constrói estruturas na interação com o objeto.',
  },
  {
    id: 'a4',
    texto: 'Princípios gerais, como os da geometria, servem de base para deduzir o resto.',
    categoria: 'racionalismo',
    explicacao:
      'A valorização de princípios gerais dos quais se deduzem consequências é típica do racionalismo. A geometria euclidiana é o exemplo clássico.',
  },
  {
    id: 'a5',
    texto: 'Repetir a observação de um fenômeno é o caminho para uma lei geral.',
    categoria: 'empirismo',
    explicacao:
      'A generalização a partir de observações repetidas é a operação central do empirismo. É também o ponto em que a indução mostra seus limites.',
  },
  {
    id: 'a6',
    texto: 'O que se chama de fato depende das perguntas e dos instrumentos de quem investiga.',
    categoria: 'construtivismo',
    explicacao:
      'A ideia de que o fato é construído por perguntas, métodos e instrumentos aproxima-se do construtivismo e da crítica ao dado “puro”.',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let selecionada = null;
  let colocadas = 0;
  let acertos = 0;

  const wrap = criar('div', 'concepcoes');

  const topo = criar('div', 'concepcoes-topo');
  const progresso = criar('p', 'rotulo');
  progresso.textContent = 'Classifique cada afirmação';
  const placar = criar('span', 'classificador-placar');
  placar.setAttribute('aria-live', 'polite');
  topo.append(progresso, placar);

  const instrucao = criar('p', 'nota-controlo');
  instrucao.textContent =
    'Arraste o cartão até um quadro ou selecione o cartão e use o botão “Colocar aqui”. As três explicações aparecem depois de cada resposta.';

  const painel = criar('div', 'concepcoes-painel');

  const cartoesHost = criar('div', 'concepcoes-cartoes');
  cartoesHost.setAttribute('role', 'list');
  cartoesHost.setAttribute('aria-label', 'Afirmações para classificar');

  const bancadas = criar('div', 'concepcoes-bancadas');

  const feedbackHost = criar('div', 'concepcoes-feedback');
  feedbackHost.setAttribute('aria-live', 'polite');

  const acoes = criar('div', 'acao-linha');
  const reiniciar = criarBotao('Recomeçar', { classe: 'botao botao--texto' });
  acoes.appendChild(reiniciar);

  const resumo = criar('div', 'concepcoes-resumo');
  resumo.hidden = true;

  const cartoes = new Map();
  const destinos = new Map();

  CATEGORIAS.forEach((cat) => {
    const bancada = criar('div', 'concepcao-bancada');
    bancada.dataset.categoria = cat.id;
    const titulo = criar('h3', 'concepcao-titulo', cat.rotulo);
    const descricao = criar('p', 'concepcao-descricao', cat.descricao);
    const lista = criar('div', 'concepcao-lista');
    lista.setAttribute('role', 'list');
    lista.setAttribute('aria-label', `Afirmações classificadas como ${cat.rotulo}`);
    const botao = criarBotao(`Colocar em ${cat.rotulo}`, { classe: 'botao botao--texto concepcao-colocar' });
    botao.disabled = true;
    botao.addEventListener('click', () => {
      if (!selecionada) {
        anunciar('Selecione primeiro um cartão.');
        return;
      }
      colocar(selecionada, cat.id);
    });

    bancada.addEventListener('dragover', (evento) => {
      evento.preventDefault();
      bancada.classList.add('concepcao-bancada--alvo');
    });
    bancada.addEventListener('dragleave', () => {
      bancada.classList.remove('concepcao-bancada--alvo');
    });
    bancada.addEventListener('drop', (evento) => {
      evento.preventDefault();
      bancada.classList.remove('concepcao-bancada--alvo');
      const id = evento.dataTransfer.getData('text/plain');
      if (id && cartoes.has(id)) colocar(id, cat.id);
    });

    bancada.append(titulo, descricao, lista, botao);
    bancadas.appendChild(bancada);
    destinos.set(cat.id, { bancada, lista, botao });
  });

  AFIRMACOES.forEach((afirmacao) => {
    const cartao = criar('button', 'concepcao-cartao', afirmacao.texto);
    cartao.type = 'button';
    cartao.draggable = true;
    cartao.dataset.id = afirmacao.id;
    cartao.setAttribute('aria-pressed', 'false');
    cartao.addEventListener('click', () => selecionar(afirmacao.id));
    cartao.addEventListener('dragstart', (evento) => {
      evento.dataTransfer.setData('text/plain', afirmacao.id);
      evento.dataTransfer.effectAllowed = 'move';
      selecionar(afirmacao.id, false);
    });
    cartao.addEventListener('dragend', () => {
      cartao.classList.remove('concepcao-cartao--arrastando');
    });
    cartoesHost.appendChild(cartao);
    cartoes.set(afirmacao.id, { elemento: cartao, dados: afirmacao, colocada: false });
  });

  painel.append(cartoesHost, bancadas);
  wrap.append(topo, instrucao, painel, feedbackHost, acoes, resumo);
  raiz.appendChild(wrap);

  function limiteColocadas() {
    return AFIRMACOES.length;
  }

  function atualizarPlacar() {
    placar.textContent = `${fmtInt(colocadas)} de ${fmtInt(limiteColocadas())} classificadas · ${fmtInt(acertos)} ${acertos === 1 ? 'acerto' : 'acertos'}`;
  }

  function selecionar(id, anunciarSelecao = true) {
    const item = cartoes.get(id);
    if (!item || item.colocada) return;
    selecionada = selecionada === id ? null : id;
    cartoes.forEach((outro, outroId) => {
      const ativo = outroId === selecionada;
      outro.elemento.classList.toggle('concepcao-cartao--selecionado', ativo);
      outro.elemento.setAttribute('aria-pressed', String(ativo));
    });
    destinos.forEach((destino) => {
      destino.botao.disabled = !selecionada;
    });
    if (anunciarSelecao && selecionada) {
      anunciar('Cartão selecionado. Escolha um dos três quadros para colocá-lo.');
    }
  }

  function colocar(id, categoria) {
    const item = cartoes.get(id);
    if (!item || item.colocada) return;
    const destino = destinos.get(categoria);
    const acertou = item.dados.categoria === categoria;
    const categoriaCorreta = CATEGORIAS.find((c) => c.id === item.dados.categoria);

    item.colocada = true;
    colocadas += 1;
    if (acertou) acertos += 1;

    const cartao = item.elemento;
    cartao.disabled = true;
    cartao.draggable = false;
    cartao.classList.remove('concepcao-cartao--selecionado');
    cartao.setAttribute('aria-pressed', 'false');
    cartao.classList.add(acertou ? 'concepcao-cartao--correta' : 'concepcao-cartao--errada');

    const marca = criar('span', 'concepcao-marca', acertou ? 'Correta' : `Deveria ir em ${categoriaCorreta.rotulo}`);
    cartao.appendChild(marca);
    destino.lista.appendChild(cartao);
    selecionada = null;
    destinos.forEach((d) => {
      d.botao.disabled = true;
    });

    feedbackHost.innerHTML = '';
    const feedback = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
    feedback.appendChild(criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto'));
    const linha = criar('p');
    if (!acertou) {
      linha.appendChild(
        criar('strong', null, `A afirmação é ${categoriaCorreta.rotulo.toLowerCase()}. `),
      );
    }
    linha.appendChild(document.createTextNode(item.dados.explicacao));
    feedback.appendChild(linha);
    feedback.setAttribute('tabindex', '-1');
    feedbackHost.appendChild(feedback);
    atualizarPlacar();
    anunciar(
      `${acertou ? 'Correto' : `Incorreto. O cartão pertence a ${categoriaCorreta.rotulo}.`} ${item.dados.explicacao}`,
    );
    focar(feedback);

    if (colocadas === limiteColocadas()) {
      mostrarResumo();
    }
  }

  function mostrarResumo() {
    resumo.hidden = false;
    resumo.innerHTML = '';
    resumo.appendChild(criar('p', 'piramide-titulo', 'Fim da classificação'));
    resumo.appendChild(
      criar('p', null, `Você acertou ${fmtInt(acertos)} de ${fmtInt(AFIRMACOES.length)} afirmações.`),
    );
    const nota = criar('p', 'nota-controlo');
    nota.textContent =
      'As três concepções convivem na prática científica. O método atual combina observação, dedução e construção de modelos; o rótulo ajuda a reconhecer o que cada tradição enfatiza, não a escolher uma vencedora.';
    resumo.appendChild(nota);
    anunciar(`Fim da classificação. Você acertou ${acertos} de ${AFIRMACOES.length}.`);
    focar(resumo);
  }

  function reiniciarJogo() {
    selecionada = null;
    colocadas = 0;
    acertos = 0;
    feedbackHost.innerHTML = '';
    resumo.hidden = true;
    resumo.innerHTML = '';
    destinos.forEach((destino) => {
      destino.lista.innerHTML = '';
      destino.botao.disabled = true;
    });
    cartoes.forEach((item) => {
      item.colocada = false;
      const cartao = item.elemento;
      cartao.disabled = false;
      cartao.draggable = true;
      cartao.classList.remove(
        'concepcao-cartao--selecionado',
        'concepcao-cartao--correta',
        'concepcao-cartao--errada',
      );
      cartao.setAttribute('aria-pressed', 'false');
      cartao.querySelector('.concepcao-marca')?.remove();
      cartoesHost.appendChild(cartao);
    });
    atualizarPlacar();
    anunciar('Classificação reiniciada.');
    focar(cartoesHost.querySelector('.concepcao-cartao'));
  }

  reiniciar.addEventListener('click', reiniciarJogo);
  atualizarPlacar();
}
