/* classificador-variaveis.js — Figura 6.2.
 *
 * Um cartão de cada vez: o estudante classifica a variável em nominal,
 * ordinal, discreta ou contínua. A ordem dos cartões é embaralhada com
 * semente; não há geração de dados aleatórios além do embaralhamento.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { novoGerador } from '../core/rng.js';
import { anunciar, focar } from '../core/a11y.js';

const CATEGORIAS = [
  { id: 'nominal', rotulo: 'Nominal' },
  { id: 'ordinal', rotulo: 'Ordinal' },
  { id: 'discreta', rotulo: 'Discreta' },
  { id: 'continua', rotulo: 'Contínua' },
];

const VARIAVEIS = [
  {
    nome: 'Tipo sanguíneo',
    exemplos: 'A, B, AB, O',
    categoria: 'nominal',
    explicacao:
      'São categorias sem ordem natural. O sistema ABO não é uma escala: só faz sentido contar frequências.',
  },
  {
    nome: 'Escala de dor',
    exemplos: '0 a 10',
    categoria: 'ordinal',
    explicacao:
      'Há ordem (0 < 5 < 10), mas a distância entre 0 e 2 não é necessariamente igual à distância entre 8 e 10. A escala é ordinal; a mediana é uma síntese aceitável.',
  },
  {
    nome: 'Número de filhos',
    exemplos: '0, 1, 2, 3…',
    categoria: 'discreta',
    explicacao:
      'É uma contagem inteira: entre 1 e 2 não existe 1,5 filho. A média pode ser calculada, mas não há valores intermediários.',
  },
  {
    nome: 'Glicemia de jejum',
    exemplos: 'medida em mg/dL',
    categoria: 'continua',
    explicacao:
      'Pode assumir qualquer valor dentro do intervalo fisiológico, limitado apenas pela precisão do aparelho. É uma medida contínua.',
  },
  {
    nome: 'Estágio do câncer',
    exemplos: 'I, II, III, IV',
    categoria: 'ordinal',
    explicacao:
      'As categorias têm ordem de gravidade, mas a diferença entre I e II não é a mesma que entre III e IV. Trate como ordinal.',
  },
  {
    nome: 'Sexo registrado',
    exemplos: 'F, M',
    categoria: 'nominal',
    explicacao:
      'As categorias não têm ordem. Não faz sentido calcular média ou mediana; a análise usa contagens e proporções.',
  },
  {
    nome: 'Número de internações no ano',
    exemplos: '0, 1, 2…',
    categoria: 'discreta',
    explicacao:
      'É uma contagem. Os valores são inteiros e separados uns dos outros; a variável é discreta.',
  },
  {
    nome: 'Peso ao nascer',
    exemplos: 'gramas',
    categoria: 'continua',
    explicacao:
      'É uma medida contínua, em gramas ou quilos; entre 3.200 g e 3.201 g existem infinitos valores teóricos. A precisão é do instrumento, não da variável.',
  },
];

const LETRAS = { nominal: 'Nominal', ordinal: 'Ordinal', discreta: 'Discreta', continua: 'Contínua' };

export function init(raiz) {
  raiz.innerHTML = '';

  let tentativa = 0;
  let ordem = [];
  let indice = 0;
  let acertos = 0;
  let respondidas = 0;
  let respondido = false;

  const wrap = criar('div', 'classificador');

  const topo = criar('div', 'classificador-topo');
  const progresso = criar('p', 'rotulo');
  const placar = criar('span', 'classificador-placar');
  topo.append(progresso, placar);

  const cartao = criar('div', 'cartao-variavel');
  const nome = criar('p', 'variavel-nome');
  const exemplos = criar('p', 'variavel-exemplos');
  cartao.append(nome, exemplos);

  const botoesHost = criar('div', 'botoes-classificar');
  botoesHost.setAttribute('role', 'group');
  botoesHost.setAttribute('aria-label', 'Classifique a variável');
  const botoes = CATEGORIAS.map((cat) => {
    const botao = criarBotao(cat.rotulo, { classe: 'botao' });
    botao.dataset.categoria = cat.id;
    botao.addEventListener('click', () => responder(cat.id));
    botoesHost.appendChild(botao);
    return botao;
  });

  const feedbackHost = criar('div', 'classificador-feedback');
  feedbackHost.setAttribute('aria-live', 'polite');

  const acoes = criar('div', 'acao-linha');
  const proximo = criarBotao('Próxima variável', { classe: 'botao botao--acento' });
  proximo.disabled = true;
  acoes.appendChild(proximo);

  const resumo = criar('div', 'classificador-resumo');
  resumo.hidden = true;

  wrap.append(topo, cartao, botoesHost, feedbackHost, acoes, resumo);
  raiz.appendChild(wrap);

  function novaOrdem() {
    tentativa += 1;
    ordem = novoGerador(`classificador-variaveis-${tentativa}`).embaralhar(
      VARIAVEIS.map((_, i) => i),
    );
    indice = 0;
    acertos = 0;
    respondidas = 0;
    resumo.hidden = true;
    wrap.querySelector('.cartao-variavel').hidden = false;
    botoesHost.hidden = false;
    acoes.hidden = false;
    feedbackHost.innerHTML = '';
    render();
  }

  function render() {
    respondido = false;
    const variavel = VARIAVEIS[ordem[indice]];
    progresso.textContent = `Variável ${indice + 1} de ${VARIAVEIS.length}`;
    placar.textContent = `Acertos: ${fmtInt(acertos)} · respondidas: ${fmtInt(respondidas)}`;
    nome.textContent = variavel.nome;
    exemplos.textContent = variavel.exemplos;

    botoes.forEach((botao) => {
      botao.disabled = false;
      botao.classList.remove('botao--acerto', 'botao--erro');
    });
    feedbackHost.innerHTML = '';
    proximo.disabled = true;
    proximo.textContent = indice === VARIAVEIS.length - 1 ? 'Ver resultado' : 'Próxima variável';
  }

  function responder(categoria) {
    if (respondido) return;
    respondido = true;
    const variavel = VARIAVEIS[ordem[indice]];
    const acertou = categoria === variavel.categoria;
    respondidas += 1;
    if (acertou) acertos += 1;

    botoes.forEach((botao) => {
      botao.disabled = true;
      if (botao.dataset.categoria === variavel.categoria) botao.classList.add('botao--acerto');
      if (botao.dataset.categoria === categoria && !acertou) botao.classList.add('botao--erro');
    });

    placar.textContent = `Acertos: ${fmtInt(acertos)} · respondidas: ${fmtInt(respondidas)}`;

    const feedback = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
    feedback.appendChild(criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto'));
    const linha = criar('p');
    if (!acertou) {
      linha.appendChild(
        criar('strong', null, `A categoria correta é ${LETRAS[variavel.categoria]}. `),
      );
    }
    linha.appendChild(document.createTextNode(variavel.explicacao));
    feedback.appendChild(linha);
    feedback.setAttribute('tabindex', '-1');
    feedbackHost.appendChild(feedback);

    proximo.disabled = false;
    anunciar(
      `${acertou ? 'Correto' : 'Incorreto'}. A categoria é ${LETRAS[variavel.categoria]}.`,
    );
    focar(feedback);
  }

  function mostrarResultado() {
    wrap.querySelector('.cartao-variavel').hidden = true;
    botoesHost.hidden = true;
    acoes.hidden = true;
    feedbackHost.innerHTML = '';
    resumo.hidden = false;
    resumo.innerHTML = '';
    resumo.appendChild(criar('p', 'piramide-titulo', 'Fim da classificação'));
    resumo.appendChild(
      criar('p', null, `Você acertou ${fmtInt(acertos)} de ${fmtInt(VARIAVEIS.length)} variáveis.`),
    );
    const refazer = criarBotao('Refazer com outra ordem', { classe: 'botao botao--acento' });
    refazer.addEventListener('click', () => novaOrdem());
    resumo.appendChild(refazer);
    anunciar(`Você acertou ${acertos} de ${VARIAVEIS.length} variáveis.`);
    focar(resumo);
  }

  proximo.addEventListener('click', () => {
    if (indice === VARIAVEIS.length - 1) {
      mostrarResultado();
      return;
    }
    indice += 1;
    render();
  });

  novaOrdem();
}
