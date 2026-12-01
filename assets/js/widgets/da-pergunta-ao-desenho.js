/* da-pergunta-ao-desenho.js — Figura 3.1.
 *
 * Perguntas de sim ou não levam a um dos cinco desenhos mais comuns. O
 * resultado acende o cartão correspondente e explica forças e limites.
 */

import { criar, criarBotao } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const DESENHOS = {
  ensaio: {
    nome: 'Ensaio clínico randomizado',
    resumo:
      'O pesquisador atribui a intervenção e sorteia quem recebe cada condição. A randomização tende a equilibrar os grupos em fatores conhecidos e desconhecidos.',
    exemplo:
      'Comparar um novo anti-hipertensivo com placebo em adultos com hipertensão, com alocação aleatória e acompanhamento dos desfechos.',
    forcas: 'Melhor desenho para inferir causalidade; o sorteio reduz confusão.',
    limites: 'Pode ser caro, lento e nem sempre ético; a população estudada pode não representar a rotina.',
  },
  quase: {
    nome: 'Estudo quase-experimental',
    resumo:
      'Há uma intervenção, mas a alocação não é aleatória. Os grupos podem diferir em características que influenciam o desfecho.',
    exemplo:
      'Comparar duas unidades de saúde, uma que adotou um protocolo novo e outra que manteve o antigo.',
    forcas: 'Viável quando o sorteio não é possível; útil para avaliar políticas e serviços.',
    limites: 'A comparação é mais frágil: diferenças entre as unidades podem explicar o resultado.',
  },
  coorte: {
    nome: 'Estudo de coorte',
    resumo:
      'Parte da exposição e acompanha os participantes no tempo para observar a ocorrência do desfecho. Permite estimar incidência e risco relativo.',
    exemplo:
      'Acompanhar profissionais de saúde expostos e não expostos a um turno noturno e comparar a incidência de hipertensão.',
    forcas: 'Temporalidade clara; bom para desfechos relativamente comuns e múltiplos desfechos.',
    limites: 'Perdas de seguimento e custo; desfechos raros exigem amostras grandes e tempo longo.',
  },
  'caso-controle': {
    nome: 'Estudo de caso-controle',
    resumo:
      'Parte do desfecho: seleciona casos com a doença e controles sem a doença, e investiga a exposição anterior. Estima razão de chances.',
    exemplo:
      'Comparar o histórico de tabagismo entre pessoas com câncer de pulmão e controles sem câncer da mesma faixa de idade.',
    forcas: 'Eficiente para desfechos raros e para doenças com longa latência.',
    limites: 'A exposição é lembrada ou reconstruída; pode haver viés de memória e escolha dos controles.',
  },
  transversal: {
    nome: 'Estudo transversal',
    resumo:
      'Mede exposição e desfecho no mesmo momento. Descreve prevalência e associações, mas não estabelece a ordem temporal.',
    exemplo:
      'Inquérito em uma unidade básica para estimar a prevalência de hipertensão e sua associação com atividade física.',
    forcas: 'Rápido e útil para planejamento e vigilância; bom para descrever frequência.',
    limites: 'Não distingue causa e consequência; mede prevalência, não incidência.',
  },
};

const PERGUNTAS = {
  inicio: {
    texto: 'O pesquisador atribui a exposição ou a intervenção?',
    detalhe: 'Atribuir significa decidir quem recebe qual condição. Observar significa apenas medir o que já acontece.',
    sim: 'alocacao',
    nao: 'seguimento',
  },
  alocacao: {
    texto: 'A alocação dos participantes é aleatória?',
    detalhe: 'O sorteio é o que separa um ensaio randomizado de um quase-experimento.',
    sim: 'ensaio',
    nao: 'quase',
  },
  seguimento: {
    texto: 'O estudo acompanha os participantes ao longo do tempo?',
    detalhe: 'Acompanhar significa medir a exposição e esperar o desfecho, ou reconstruir essa ordem no tempo.',
    sim: 'partida',
    nao: 'transversal',
  },
  partida: {
    texto: 'O ponto de partida é a exposição ou o desfecho?',
    detalhe: 'Na coorte, começa-se pela exposição e observa-se o desfecho. No caso-controle, começa-se pelo desfecho e investiga-se a exposição.',
    sim: 'coorte',
    nao: 'caso-controle',
    rotuloSim: 'Exposição',
    rotuloNao: 'Desfecho',
  },
};

export function init(raiz) {
  raiz.innerHTML = '';

  let atual = 'inicio';
  const trilha = [];

  const wrap = criar('div', 'desenho');

  const topo = criar('div', 'desenho-topo');
  const rotulo = criar('p', 'rotulo');
  rotulo.textContent = 'Da pergunta ao desenho';
  const status = criar('p', 'desenho-status');
  status.setAttribute('aria-live', 'polite');
  topo.append(rotulo, status);

  const caminho = criar('ol', 'desenho-caminho');
  caminho.setAttribute('aria-label', 'Respostas dadas até agora');

  const painel = criar('div', 'desenho-painel');
  painel.setAttribute('tabindex', '-1');

  const cartoesHost = criar('div', 'desenho-cartoes');
  cartoesHost.setAttribute('aria-label', 'Desenhos possíveis');

  const acoes = criar('div', 'acao-linha');
  const voltar = criarBotao('Voltar', { classe: 'botao' });
  const recomecar = criarBotao('Recomeçar', { classe: 'botao botao--texto' });
  voltar.disabled = true;
  acoes.append(voltar, recomecar);

  const cartoes = new Map();
  Object.entries(DESENHOS).forEach(([id, desenho]) => {
    const cartao = criar('div', 'desenho-cartao');
    cartao.dataset.desenho = id;
    const titulo = criar('h3', 'desenho-titulo', desenho.nome);
    const resumo = criar('p', 'desenho-resumo', desenho.resumo);
    cartao.append(titulo, resumo);
    cartoesHost.appendChild(cartao);
    cartoes.set(id, cartao);
  });

  wrap.append(topo, caminho, painel, cartoesHost, acoes);
  raiz.appendChild(wrap);

  function responder(resposta) {
    const pergunta = PERGUNTAS[atual];
    if (!pergunta) return;
    const destino = resposta ? pergunta.sim : pergunta.nao;
    trilha.push({
      pergunta: pergunta.texto,
      resposta: resposta ? (pergunta.rotuloSim || 'Sim') : (pergunta.rotuloNao || 'Não'),
    });
    atual = destino;
    render(true);
  }

  function acenderCartao(id) {
    cartoes.forEach((cartao, chave) => {
      cartao.classList.toggle('desenho-cartao--ativo', chave === id);
    });
  }

  function render(anunciarTroca = false) {
    caminho.innerHTML = '';
    trilha.forEach((passo) => {
      const li = criar('li');
      li.textContent = `${passo.pergunta} ${passo.resposta}.`;
      caminho.appendChild(li);
    });
    caminho.hidden = trilha.length === 0;
    voltar.disabled = trilha.length === 0;
    painel.innerHTML = '';

    if (PERGUNTAS[atual]) {
      acenderCartao(null);
      const pergunta = PERGUNTAS[atual];
      status.textContent = `Pergunta ${trilha.length + 1}`;
      painel.appendChild(criar('h3', 'desenho-pergunta', pergunta.texto));
      painel.appendChild(criar('p', 'desenho-detalhe', pergunta.detalhe));

      const opcoes = criar('div', 'desenho-opcoes');
      opcoes.setAttribute('role', 'group');
      opcoes.setAttribute('aria-label', 'Responda à pergunta');
      const sim = criarBotao(pergunta.rotuloSim || 'Sim', { classe: 'botao botao--acento' });
      sim.addEventListener('click', () => responder(true));
      const nao = criarBotao(pergunta.rotuloNao || 'Não', { classe: 'botao' });
      nao.addEventListener('click', () => responder(false));
      opcoes.append(sim, nao);
      painel.appendChild(opcoes);

      if (anunciarTroca) {
        anunciar(`${pergunta.texto} Responda sim ou não.`);
        focar(painel);
      }
      return;
    }

    const desenho = DESENHOS[atual];
    if (!desenho) return;
    acenderCartao(atual);
    status.textContent = 'Desenho indicado';
    painel.appendChild(criar('p', 'rotulo', 'Desenho indicado'));
    painel.appendChild(criar('h3', 'desenho-resultado', desenho.nome));
    painel.appendChild(criar('p', null, desenho.resumo));

    const exemplo = criar('div', 'desenho-exemplo');
    exemplo.appendChild(criar('p', 'rotulo', 'Exemplo'));
    exemplo.appendChild(criar('p', null, desenho.exemplo));
    painel.appendChild(exemplo);

    const forcas = criar('div', 'desenho-forcas');
    forcas.appendChild(criar('p', 'rotulo', 'Forças'));
    forcas.appendChild(criar('p', null, desenho.forcas));
    forcas.appendChild(criar('p', 'rotulo', 'Limites'));
    forcas.appendChild(criar('p', null, desenho.limites));
    painel.appendChild(forcas);

    const nota = criar('p', 'nota-tecnica');
    nota.textContent =
      'A classificação usa a intervenção e a temporalidade como critérios. Um mesmo estudo pode combinar elementos, e a escolha do desenho depende da pergunta, do tempo e dos recursos.';
    painel.appendChild(nota);

    if (anunciarTroca) {
      anunciar(`Desenho indicado: ${desenho.nome}. ${desenho.resumo}`);
      focar(painel);
    }
  }

  function voltarPasso() {
    if (trilha.length === 0) return;
    trilha.pop();
    atual = 'inicio';
    trilha.forEach((passo) => {
      const pergunta = Object.values(PERGUNTAS).find((p) => p.texto === passo.pergunta);
      if (!pergunta) return;
      const resposta = passo.resposta === (pergunta.rotuloSim || 'Sim');
      atual = resposta ? pergunta.sim : pergunta.nao;
    });
    render(true);
  }

  voltar.addEventListener('click', voltarPasso);
  recomecar.addEventListener('click', () => {
    trilha.length = 0;
    atual = 'inicio';
    render(true);
    anunciar('Fluxograma reiniciado.');
  });

  render();
}
