/* arvore-cep.js — Figura 2.2.
 *
 * Árvore de decisão "Meu projeto precisa passar pelo CEP?". Perguntas de sim
 * ou não levam a CEP, CEUA, dispensa ou a uma combinação com registro e
 * autorização sanitária. As respostas são registradas em uma trilha.
 */

import { criar, criarBotao } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const PERGUNTAS = {
  inicio: {
    texto: 'O projeto envolve seres humanos, dados pessoais identificáveis ou material biológico?',
    detalhe: 'Inclui entrevistas, questionários, prontuários, exames, amostras biológicas e bases com dados de pessoas.',
    sim: 'intervencao',
    nao: 'animais',
    rotuloSim: 'Sim',
    rotuloNao: 'Não',
  },
  intervencao: {
    texto: 'É um ensaio clínico com medicamento, dispositivo ou outro produto para saúde?',
    detalhe: 'Ensaios clínicos têm, além da análise ética, exigências sanitárias e de registro público.',
    sim: 'ensaio',
    nao: 'multicentrico',
    rotuloSim: 'Sim',
    rotuloNao: 'Não',
  },
  multicentrico: {
    texto: 'O estudo será realizado em mais de um centro no Brasil?',
    detalhe: 'A Lei 14.874/2024 prevê um único CEP para pesquisas multicêntricas no país, preferencialmente o do centro coordenador.',
    sim: 'cep-unico',
    nao: 'risco',
    rotuloSim: 'Sim',
    rotuloNao: 'Não',
  },
  risco: {
    texto: 'O estudo envolve risco elevado (procedimento invasivo, população vulnerável ou tecnologia nova)?',
    detalhe: 'A classificação de risco considera a saúde, a segurança e o bem-estar dos participantes, além da vulnerabilidade e da complexidade do estudo.',
    sim: 'cep-acreditado',
    nao: 'cep',
    rotuloSim: 'Sim',
    rotuloNao: 'Não',
  },
  animais: {
    texto: 'O projeto envolve animais vertebrados ou tecidos de animais vertebrados?',
    detalhe: 'A Lei 11.794/2008 alcança animais do subfilo Vertebrata, exceto o homem. A instituição precisa ter CEUA e credenciamento no CONCEA.',
    sim: 'ceua',
    nao: 'dispensa',
    rotuloSim: 'Sim',
    rotuloNao: 'Não',
  },
  dispensa: {
    texto: 'Usa apenas dados públicos agregados, revisão de literatura ou opinião não identificada?',
    detalhe: 'A Resolução CNS 510/2016 lista situações que, em regra, não são registradas nem avaliadas pelo sistema. Trabalhos de conclusão e monografias não entram automaticamente nessa lista.',
    sim: 'dispensa-resultado',
    nao: 'cep-consultar',
    rotuloSim: 'Sim',
    rotuloNao: 'Não',
  },
};

const RESULTADOS = {
  ensaio: {
    titulo: 'CEP + autorização sanitária + registro público',
    resumo:
      'O ensaio clínico precisa de análise ética prévia e, quando aplicável, de autorização da Anvisa. O protocolo também deve ser registrado em base pública, como o ReBEC ou o ClinicalTrials.gov, e cadastrado na plataforma nacional de pesquisas.',
    passos: [
      'Submeter o protocolo ao CEP da instituição antes de iniciar o recrutamento.',
      'Verificar a exigência de autorização sanitária da Anvisa para o produto investigado.',
      'Registrar o ensaio em base pública e manter os dados do registro atualizados.',
    ],
    links: [
      { texto: 'Plataforma Brasil', url: 'https://plataformabrasil.saude.gov.br/' },
      { texto: 'ReBEC', url: 'https://ensaiosclinicos.gov.br/' },
      { texto: 'Anvisa', url: 'https://www.gov.br/anvisa/pt-br' },
    ],
  },
  'cep-unico': {
    titulo: 'Um único CEP, preferencialmente o do centro coordenador',
    resumo:
      'A Lei 14.874/2024 busca evitar avaliações repetidas em cada centro. O projeto multicêntrico passa por um único CEP no país, sem prejuízo das autorizações locais exigidas pela instituição.',
    passos: [
      'Definir o centro coordenador e o CEP que fará a análise ética.',
      'Anexar ao protocolo a lista de centros e as responsabilidades de cada um.',
      'Guardar o parecer consubstanciado e as aprovações locais necessárias.',
    ],
    links: [{ texto: 'Plataforma Brasil', url: 'https://plataformabrasil.saude.gov.br/' }],
  },
  'cep-acreditado': {
    titulo: 'CEP acreditado para risco elevado',
    resumo:
      'Pesquisas de risco elevado devem ser analisadas por um CEP acreditado, com capacidade técnica e operacional reconhecida pela instância nacional. O CEP credenciado analisa risco baixo e moderado.',
    passos: [
      'Confirmar com a instituição qual CEP está acreditado para o tipo de estudo.',
      'Descrever no protocolo os riscos, a população vulnerável e as medidas de proteção.',
      'Prever o acompanhamento e a comunicação de eventos adversos.',
    ],
    links: [
      { texto: 'Plataforma Brasil', url: 'https://plataformabrasil.saude.gov.br/' },
      { texto: 'INAEP', url: 'https://www.gov.br/saude/pt-br/composicao/orgaos-colegiados/inaep' },
    ],
  },
  cep: {
    titulo: 'CEP da instituição',
    resumo:
      'A pesquisa com seres humanos precisa de análise ética prévia. O CEP avalia o protocolo, o consentimento e a relação risco-benefício antes do início da coleta.',
    passos: [
      'Submeter o projeto na Plataforma Brasil e anexar o TCLE.',
      'Aguardar o parecer antes de iniciar qualquer contato com participantes.',
      'Comunicar emendas e eventos adversos ao CEP.',
    ],
    links: [{ texto: 'Plataforma Brasil', url: 'https://plataformabrasil.saude.gov.br/' }],
  },
  ceua: {
    titulo: 'CEUA, vinculada ao CONCEA',
    resumo:
      'A pesquisa com animais vertebrados passa pela Comissão de Ética no Uso de Animais da instituição. A instituição precisa estar credenciada no CONCEA e manter o licenciamento das instalações.',
    passos: [
      'Submeter o protocolo à CEUA antes de adquirir ou usar os animais.',
      'Justificar a necessidade do modelo animal e aplicar substituição, redução e refinamento.',
      'Verificar o credenciamento da instituição e o licenciamento no CIUCA.',
    ],
    links: [{ texto: 'CONCEA', url: 'https://www.gov.br/mcti/pt-br/composicao/colegiados/concea/' }],
  },
  'dispensa-resultado': {
    titulo: 'Em regra, não passa por CEP — confirme as exceções',
    resumo:
      'Revisão de literatura, uso de dados públicos agregados e opinião não identificada estão entre as situações que a Resolução CNS 510/2016 não exige registrar. A regra tem exceções, e trabalhos de conclusão não são automaticamente dispensados.',
    passos: [
      'Verificar se os dados são realmente públicos e não identificáveis.',
      'Confirmar com o CEP da instituição a dispensa antes de começar.',
      'Guardar a justificativa e a fonte dos dados usados.',
    ],
    links: [],
  },
  'cep-consultar': {
    titulo: 'Consulte o CEP antes de decidir',
    resumo:
      'Se o projeto não se encaixa claramente nas exceções, a via segura é consultar o CEP. Dados sensíveis, participantes identificáveis ou temas vulneráveis costumam exigir análise ética.',
    passos: [
      'Descrever ao CEP a natureza dos dados e a forma de acesso.',
      'Não iniciar a coleta antes de uma resposta formal.',
      'Registrar a orientação recebida no projeto.',
    ],
    links: [{ texto: 'Plataforma Brasil', url: 'https://plataformabrasil.saude.gov.br/' }],
  },
};

export function init(raiz) {
  raiz.innerHTML = '';

  let atual = 'inicio';
  const trilha = [];

  const wrap = criar('div', 'arvore');

  const topo = criar('div', 'arvore-topo');
  const rotulo = criar('p', 'rotulo');
  rotulo.textContent = 'Meu projeto precisa passar pelo CEP?';
  const status = criar('p', 'arvore-status');
  status.setAttribute('aria-live', 'polite');
  topo.append(rotulo, status);

  const caminho = criar('ol', 'arvore-caminho');
  caminho.setAttribute('aria-label', 'Respostas dadas até agora');

  const painel = criar('div', 'arvore-painel');
  painel.setAttribute('tabindex', '-1');

  const acoes = criar('div', 'acao-linha');
  const voltar = criarBotao('Voltar', { classe: 'botao' });
  const recomecar = criarBotao('Recomeçar', { classe: 'botao botao--texto' });
  voltar.disabled = true;
  acoes.append(voltar, recomecar);

  wrap.append(topo, caminho, painel, acoes);
  raiz.appendChild(wrap);

  function responder(resposta) {
    const pergunta = PERGUNTAS[atual];
    if (!pergunta) return;
    const destino = resposta ? pergunta.sim : pergunta.nao;
    trilha.push({
      pergunta: pergunta.texto,
      resposta: resposta ? pergunta.rotuloSim : pergunta.rotuloNao,
    });
    atual = destino;
    render();
  }

  function render(anunciarTroca = false) {
    caminho.innerHTML = '';
    trilha.forEach((passo) => {
      const li = criar('li');
      li.textContent = `${passo.pergunta} ${passo.resposta}.`;
      caminho.appendChild(li);
    });
    caminho.hidden = trilha.length === 0;

    painel.innerHTML = '';
    voltar.disabled = trilha.length === 0;

    if (PERGUNTAS[atual]) {
      const pergunta = PERGUNTAS[atual];
      status.textContent = `Pergunta ${trilha.length + 1}`;
      const texto = criar('h3', 'arvore-pergunta', pergunta.texto);
      const detalhe = criar('p', 'arvore-detalhe', pergunta.detalhe);
      const botoes = criar('div', 'arvore-opcoes');
      botoes.setAttribute('role', 'group');
      botoes.setAttribute('aria-label', 'Responda à pergunta');

      const sim = criarBotao(pergunta.rotuloSim, { classe: 'botao botao--acento' });
      sim.addEventListener('click', () => responder(true));
      const nao = criarBotao(pergunta.rotuloNao, { classe: 'botao' });
      nao.addEventListener('click', () => responder(false));
      botoes.append(sim, nao);

      painel.append(texto, detalhe, botoes);
      if (anunciarTroca) {
        anunciar(`${pergunta.texto} Responda sim ou não.`);
        focar(painel);
      }
      return;
    }

    const resultado = RESULTADOS[atual];
    if (!resultado) {
      painel.appendChild(criar('p', null, 'Não foi possível determinar o encaminhamento. Recomece e confira as respostas.'));
      return;
    }

    status.textContent = 'Encaminhamento';
    painel.appendChild(criar('p', 'rotulo', 'Encaminhamento'));
    painel.appendChild(criar('h3', 'arvore-resultado', resultado.titulo));
    painel.appendChild(criar('p', null, resultado.resumo));

    const passos = criar('ol', 'arvore-passos');
    resultado.passos.forEach((passo) => passos.appendChild(criar('li', null, passo)));
    painel.appendChild(passos);

    if (resultado.links.length > 0) {
      const links = criar('p', 'arvore-links');
      links.appendChild(document.createTextNode('Consulta oficial: '));
      resultado.links.forEach((link, indice) => {
        if (indice > 0) links.appendChild(document.createTextNode(' · '));
        const a = document.createElement('a');
        a.href = link.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.textContent = link.texto;
        links.appendChild(a);
      });
      painel.appendChild(links);
    }

    const aviso = criar('p', 'nota-tecnica');
    aviso.textContent =
      'Esta árvore é um resumo de apoio. A decisão final cabe ao CEP da instituição e à instância nacional do sistema. Normas consultadas em 01/12/2026.';
    painel.appendChild(aviso);

    if (anunciarTroca) {
      anunciar(`Encaminhamento: ${resultado.titulo}.`);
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
      const resposta = passo.resposta === pergunta.rotuloSim;
      atual = resposta ? pergunta.sim : pergunta.nao;
    });
    render(true);
  }

  voltar.addEventListener('click', voltarPasso);

  recomecar.addEventListener('click', () => {
    atual = 'inicio';
    trilha.length = 0;
    render(true);
    anunciar('Árvore reiniciada.');
  });

  render();
}
