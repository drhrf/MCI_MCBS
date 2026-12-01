/* cartoes-ma-conduta.js — Figura 2.4.
 *
 * Cartões com casos de má conduta para classificar em fabricação,
 * falsificação, plágio ou autoria fantasma. Cada resposta traz explicação.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const CATEGORIAS = [
  { id: 'fabricacao', rotulo: 'Fabricação' },
  { id: 'falsificacao', rotulo: 'Falsificação' },
  { id: 'plagio', rotulo: 'Plágio' },
  { id: 'autoria', rotulo: 'Autoria fantasma' },
];

const NOMES = {
  fabricacao: 'Fabricação',
  falsificacao: 'Falsificação',
  plagio: 'Plágio',
  autoria: 'Autoria fantasma',
};

const CASOS = [
  {
    id: 'c1',
    caso:
      'Um estudante não conseguiu concluir os experimentos previstos, mas apresenta no relatório os resultados que esperava encontrar, como se tivessem sido medidos.',
    categoria: 'fabricacao',
    explicacao:
      'Inventar dados ou resultados é fabricação. Não se trata de erro de análise: os dados apresentados nunca existiram.',
  },
  {
    id: 'c2',
    caso:
      'Para completar a revisão, um autor acrescenta referências de artigos que não leu e cujos resultados não conferem com o que ele escreveu.',
    categoria: 'fabricacao',
    explicacao:
      'Referências inventadas ou atribuídas a conteúdos que não existem também são fabricação. A citação falsa contamina a literatura e engana quem for verificar.',
  },
  {
    id: 'c3',
    caso:
      'Depois de ver que o resultado principal não alcançava significância, uma equipe altera alguns valores da planilha até que o teste passe de p < 0,05.',
    categoria: 'falsificacao',
    explicacao:
      'Alterar, omitir ou maquiar dados para obter o resultado desejado é falsificação. A análise pode até ser tecnicamente correta, mas os dados que ela recebe foram distorcidos.',
  },
  {
    id: 'c4',
    caso:
      'Um pesquisador exclui do relatório os participantes que não responderam ao questionário e descreve a amostra como se todos tivessem respondido.',
    categoria: 'falsificacao',
    explicacao:
      'Omitir casos de forma enganosa muda o denominador e a estimativa. A exclusão precisa ser declarada e justificada; escondê-la é falsificar o processo.',
  },
  {
    id: 'c5',
    caso:
      'Um artigo copia dois parágrafos de outro trabalho, troca algumas palavras e não cita a fonte nem usa aspas.',
    categoria: 'plagio',
    explicacao:
      'Apresentar texto de outra pessoa como próprio é plágio, mesmo com pequenas trocas de palavras. Citar a fonte e sinalizar a transcrição são obrigatórios.',
  },
  {
    id: 'c6',
    caso:
      'Uma figura de outro artigo é reproduzida na apresentação de um congresso sem crédito ao autor original e sem permissão.',
    categoria: 'plagio',
    explicacao:
      'Figuras e tabelas também são produção intelectual. Usar sem crédito ou permissão, quando necessária, é apropriação indevida.',
  },
  {
    id: 'c7',
    caso:
      'O chefe do serviço é incluído como autor de um artigo em que não participou da concepção, da coleta, da análise nem da redação.',
    categoria: 'autoria',
    explicacao:
      'Incluir quem não contribuiu é autoria indevida (autoria honorária). A ordem dos autores deve refletir contribuição real, não hierarquia ou vaidade.',
  },
  {
    id: 'c8',
    caso:
      'Uma analista desenvolve a análise estatística e escreve a maior parte do artigo, mas seu nome é deixado de fora da lista de autores.',
    categoria: 'autoria',
    explicacao:
      'A autoria fantasma também aparece quando quem contribuiu é omitido. Contribuição substancial deve ser reconhecida; quem apenas forneceu apoio técnico ou material entra nos agradecimentos.',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let indice = 0;
  let respondido = false;
  let acertos = 0;
  let respondidas = 0;

  const wrap = criar('div', 'ma-conduta');

  const topo = criar('div', 'ma-conduta-topo');
  const progresso = criar('p', 'rotulo');
  const placar = criar('span', 'classificador-placar');
  placar.setAttribute('aria-live', 'polite');
  topo.append(progresso, placar);

  const cartao = criar('div', 'ma-conduta-cartao');
  const casoTexto = criar('p', 'ma-conduta-texto');
  cartao.appendChild(casoTexto);

  const botoesHost = criar('div', 'botoes-classificar');
  botoesHost.setAttribute('role', 'group');
  botoesHost.setAttribute('aria-label', 'Classifique o caso');

  const feedbackHost = criar('div', 'ma-conduta-feedback');
  feedbackHost.setAttribute('aria-live', 'polite');

  const acoes = criar('div', 'acao-linha');
  const proximo = criarBotao('Próximo caso', { classe: 'botao botao--acento' });
  proximo.disabled = true;
  acoes.appendChild(proximo);

  const resumo = criar('div', 'ma-conduta-resumo');
  resumo.hidden = true;

  const botoes = CATEGORIAS.map((cat) => {
    const botao = criarBotao(cat.rotulo, { classe: 'botao' });
    botao.dataset.categoria = cat.id;
    botao.addEventListener('click', () => responder(cat.id));
    botoesHost.appendChild(botao);
    return botao;
  });

  wrap.append(topo, cartao, botoesHost, feedbackHost, acoes, resumo);
  raiz.appendChild(wrap);

  function atualizarPlacar() {
    placar.textContent = `Acertos: ${fmtInt(acertos)} · respondidos: ${fmtInt(respondidas)}`;
  }

  function render() {
    respondido = false;
    const item = CASOS[indice];
    progresso.textContent = `Caso ${indice + 1} de ${CASOS.length}`;
    casoTexto.textContent = item.caso;
    botoes.forEach((botao) => {
      botao.disabled = false;
      botao.classList.remove('botao--acerto', 'botao--erro');
    });
    feedbackHost.innerHTML = '';
    proximo.disabled = true;
    proximo.textContent = indice === CASOS.length - 1 ? 'Ver resultado' : 'Próximo caso';
  }

  function responder(categoria) {
    if (respondido) return;
    respondido = true;
    const item = CASOS[indice];
    const acertou = categoria === item.categoria;
    respondidas += 1;
    if (acertou) acertos += 1;

    botoes.forEach((botao) => {
      botao.disabled = true;
      if (botao.dataset.categoria === item.categoria) botao.classList.add('botao--acerto');
      if (botao.dataset.categoria === categoria && !acertou) botao.classList.add('botao--erro');
    });

    atualizarPlacar();

    const feedback = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
    feedback.appendChild(criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto'));
    const linha = criar('p');
    if (!acertou) {
      linha.appendChild(criar('strong', null, `A categoria correta é ${NOMES[item.categoria]}. `));
    }
    linha.appendChild(document.createTextNode(item.explicacao));
    feedback.appendChild(linha);
    feedback.setAttribute('tabindex', '-1');
    feedbackHost.appendChild(feedback);

    proximo.disabled = false;
    anunciar(`${acertou ? 'Correto' : 'Incorreto'}. A categoria é ${NOMES[item.categoria]}.`);
    focar(feedback);
  }

  function mostrarResultado() {
    cartao.hidden = true;
    botoesHost.hidden = true;
    acoes.hidden = true;
    feedbackHost.innerHTML = '';
    resumo.hidden = false;
    resumo.innerHTML = '';
    resumo.appendChild(criar('p', 'piramide-titulo', 'Fim dos casos'));
    resumo.appendChild(
      criar('p', null, `Você acertou ${fmtInt(acertos)} de ${fmtInt(CASOS.length)} casos.`),
    );
    const nota = criar('p', 'nota-controlo');
    nota.textContent =
      'As fronteiras entre fabricação, falsificação e más práticas nem sempre são nítidas. O que as une é o efeito: o registro público do que foi feito deixa de corresponder ao que aconteceu.';
    resumo.appendChild(nota);
    const refazer = criarBotao('Refazer', { classe: 'botao botao--acento' });
    refazer.addEventListener('click', reiniciar);
    resumo.appendChild(refazer);
    anunciar(`Fim dos casos. Você acertou ${acertos} de ${CASOS.length}.`);
    focar(resumo);
  }

  function reiniciar() {
    indice = 0;
    acertos = 0;
    respondidas = 0;
    cartao.hidden = false;
    botoesHost.hidden = false;
    acoes.hidden = false;
    resumo.hidden = true;
    resumo.innerHTML = '';
    atualizarPlacar();
    render();
    anunciar('Casos reiniciados.');
    focar(cartao);
  }

  proximo.addEventListener('click', () => {
    if (indice === CASOS.length - 1) {
      mostrarResultado();
      return;
    }
    indice += 1;
    render();
  });

  atualizarPlacar();
  render();
}
