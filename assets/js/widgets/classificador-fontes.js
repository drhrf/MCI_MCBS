/* classificador-fontes.js — Figura 5.1.
 *
 * Um cartão de cada vez: o estudante classifica a fonte de dados como primária
 * ou secundária. A resposta traz a explicação, uma vantagem e uma limitação.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const TIPOS = {
  primaria: {
    rotulo: 'Primária',
    explicacao: 'Os dados foram coletados para esta pesquisa, com instrumentos e critérios definidos pelo próprio estudo.',
  },
  secundaria: {
    rotulo: 'Secundária',
    explicacao: 'Os dados já existiam para outra finalidade — assistência, vigilância, financiamento — e são reutilizados na pesquisa.',
  },
};

const FONTES = [
  {
    nome: 'Questionário aplicado pelo pesquisador',
    tipo: 'primaria',
    explicacao:
      'O pesquisador define as perguntas, o modo de aplicação e o momento da coleta. Os dados nascem para o estudo.',
    vantagem: 'Controle sobre o instrumento e o momento da medida.',
    limite: 'Custo, tempo e risco de viés de resposta ou de aplicação.',
  },
  {
    nome: 'Entrevista semiestruturada conduzida pela equipe',
    tipo: 'primaria',
    explicacao:
      'A conversa é conduzida para a pesquisa, com roteiro e registro próprios. Mesmo que use temas do cotidiano, os dados são produzidos para o estudo.',
    vantagem: 'Permite aprofundar experiências e significados.',
    limite: 'Exige treinamento, tempo e cuidado com confidencialidade.',
  },
  {
    nome: 'Medida de pressão arterial feita no protocolo',
    tipo: 'primaria',
    explicacao:
      'A medida é realizada para o estudo, com aparelho, técnica e momento definidos no protocolo. É um dado prospectivo.',
    vantagem: 'Padronização e possibilidade de controle de qualidade.',
    limite: 'Depende do treinamento e da adesão ao procedimento.',
  },
  {
    nome: 'Exames laboratoriais solicitados pelo protocolo',
    tipo: 'primaria',
    explicacao:
      'As amostras e os exames são coletados para responder à pergunta do estudo, mesmo que processados em laboratório de rotina.',
    vantagem: 'Medidas planejadas para o desfecho e para o momento certo.',
    limite: 'Custo, logística e possíveis perdas de amostra.',
  },
  {
    nome: 'Prontuário de atendimentos anteriores',
    tipo: 'secundaria',
    explicacao:
      'O registro foi produzido para a assistência, não para a pesquisa. O pesquisador reutiliza informações já coletadas por outra equipe e com outra finalidade.',
    vantagem: 'Acesso a história clínica e a dados que já existem.',
    limite: 'Preenchimento irregular, faltantes e critérios de registro que o pesquisador não controla.',
  },
  {
    nome: 'DATASUS, SINASC e SIM',
    tipo: 'secundaria',
    explicacao:
      'São bases administrativas e de vigilância. Os dados são produzidos pelo SUS para gestão, financiamento e monitoramento, e depois usados em pesquisa.',
    vantagem: 'Cobertura ampla, séries históricas e custo baixo de acesso.',
    limite: 'Atraso de atualização, subnotificação e variáveis definidas para outra finalidade.',
  },
  {
    nome: 'Registro de ensaio clínico (ReBEC ou ClinicalTrials.gov)',
    tipo: 'secundaria',
    explicacao:
      'O registro foi feito para transparência e acompanhamento do ensaio. Quem pesquisa reutiliza informações depositadas por outro grupo.',
    vantagem: 'Ajuda a identificar estudos em andamento e resultados não publicados.',
    limite: 'Qualidade e atualização dependem de quem registrou; nem todo campo é obrigatório.',
  },
  {
    nome: 'Base administrativa de faturamento do SUS',
    tipo: 'secundaria',
    explicacao:
      'Os registros existem para pagamento e controle da produção. A pesquisa os reutiliza, mas eles não foram desenhados para medir o que o estudo quer medir.',
    vantagem: 'Volume grande e possibilidade de recortes por serviço e período.',
    limite: 'Codificação voltada ao faturamento; procedimentos podem não refletir a clínica.',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let indice = 0;
  let respondido = false;
  let acertos = 0;
  let respondidas = 0;

  const wrap = criar('div', 'fontes');

  const topo = criar('div', 'fontes-topo');
  const progresso = criar('p', 'rotulo');
  const placar = criar('span', 'classificador-placar');
  placar.setAttribute('aria-live', 'polite');
  topo.append(progresso, placar);

  const instrucao = criar('p', 'nota-controlo');
  instrucao.textContent =
    'A pergunta é sempre a mesma: o dado foi coletado para esta pesquisa ou já existia para outra finalidade? A definição decide a categoria, não o formato do arquivo.';

  const cartao = criar('div', 'fonte-cartao');
  const nome = criar('p', 'fonte-nome');
  cartao.appendChild(nome);

  const botoesHost = criar('div', 'botoes-classificar fonte-botoes');
  botoesHost.setAttribute('role', 'group');
  botoesHost.setAttribute('aria-label', 'Classifique a fonte');

  const feedbackHost = criar('div', 'fonte-feedback');
  feedbackHost.setAttribute('aria-live', 'polite');

  const acoes = criar('div', 'acao-linha');
  const proximo = criarBotao('Próxima fonte', { classe: 'botao botao--acento' });
  proximo.disabled = true;
  acoes.appendChild(proximo);

  const resumo = criar('div', 'fonte-resumo');
  resumo.hidden = true;

  const botoes = Object.entries(TIPOS).map(([id, tipo]) => {
    const botao = criarBotao(tipo.rotulo, { classe: 'botao' });
    botao.dataset.tipo = id;
    botao.addEventListener('click', () => responder(id));
    botoesHost.appendChild(botao);
    return botao;
  });

  wrap.append(topo, instrucao, cartao, botoesHost, feedbackHost, acoes, resumo);
  raiz.appendChild(wrap);

  function atualizarPlacar() {
    placar.textContent = `Acertos: ${fmtInt(acertos)} · respondidas: ${fmtInt(respondidas)}`;
  }

  function render() {
    respondido = false;
    const fonte = FONTES[indice];
    progresso.textContent = `Fonte ${indice + 1} de ${FONTES.length}`;
    nome.textContent = fonte.nome;
    botoes.forEach((botao) => {
      botao.disabled = false;
      botao.classList.remove('botao--acerto', 'botao--erro');
    });
    feedbackHost.innerHTML = '';
    proximo.disabled = true;
    proximo.textContent = indice === FONTES.length - 1 ? 'Ver resultado' : 'Próxima fonte';
  }

  function responder(tipo) {
    if (respondido) return;
    respondido = true;
    const fonte = FONTES[indice];
    const acertou = tipo === fonte.tipo;
    respondidas += 1;
    if (acertou) acertos += 1;

    botoes.forEach((botao) => {
      botao.disabled = true;
      if (botao.dataset.tipo === fonte.tipo) botao.classList.add('botao--acerto');
      if (botao.dataset.tipo === tipo && !acertou) botao.classList.add('botao--erro');
    });

    atualizarPlacar();

    const feedback = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
    feedback.appendChild(criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto'));
    const linha = criar('p');
    if (!acertou) {
      linha.appendChild(criar('strong', null, `A fonte é ${TIPOS[fonte.tipo].rotulo.toLowerCase()}. `));
    }
    linha.appendChild(document.createTextNode(fonte.explicacao));
    feedback.appendChild(linha);

    const detalhe = criar('div', 'fonte-detalhe');
    const v = criar('p');
    v.appendChild(criar('strong', null, 'Vantagem: '));
    v.appendChild(document.createTextNode(fonte.vantagem));
    const l = criar('p');
    l.appendChild(criar('strong', null, 'Limitação: '));
    l.appendChild(document.createTextNode(fonte.limite));
    detalhe.append(v, l);
    feedback.appendChild(detalhe);

    feedback.setAttribute('tabindex', '-1');
    feedbackHost.appendChild(feedback);

    proximo.disabled = false;
    anunciar(`${acertou ? 'Correto' : 'Incorreto'}. A fonte é ${TIPOS[fonte.tipo].rotulo.toLowerCase()}.`);
    focar(feedback);
  }

  function mostrarResultado() {
    cartao.hidden = true;
    botoesHost.hidden = true;
    acoes.hidden = true;
    feedbackHost.innerHTML = '';
    resumo.hidden = false;
    resumo.innerHTML = '';
    resumo.appendChild(criar('p', 'piramide-titulo', 'Fim da classificação'));
    resumo.appendChild(
      criar('p', null, `Você acertou ${fmtInt(acertos)} de ${fmtInt(FONTES.length)} fontes.`),
    );
    const nota = criar('p', 'nota-controlo');
    nota.textContent =
      'A mesma base pode ser primária em um estudo e secundária em outro. Um prontuário é secundário para quem o reutiliza, mas é o registro primário do atendimento que o produziu. O que importa é a relação entre o dado e a pergunta.';
    resumo.appendChild(nota);
    const refazer = criarBotao('Refazer', { classe: 'botao botao--acento' });
    refazer.addEventListener('click', reiniciar);
    resumo.appendChild(refazer);
    anunciar(`Fim da classificação. Você acertou ${acertos} de ${FONTES.length}.`);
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
    anunciar('Classificação reiniciada.');
    focar(cartao);
  }

  proximo.addEventListener('click', () => {
    if (indice === FONTES.length - 1) {
      mostrarResultado();
      return;
    }
    indice += 1;
    render();
  });

  atualizarPlacar();
  render();
}
