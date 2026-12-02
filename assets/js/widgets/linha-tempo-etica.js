/* linha-tempo-etica.js — Figura 2.1.
 *
 * Linha do tempo rolável dos marcos da ética em pesquisa. Cada marco mostra o
 * que aconteceu e por que ele ainda importa na avaliação ética de hoje.
 */

import { criar } from './_comum.js';
import { anunciar, focar, movimentoReduzido } from '../core/a11y.js';

const MARCOS = [
  {
    ano: '1947',
    titulo: 'Código de Nuremberg',
    texto:
      'Depois dos julgamentos de médicos nazistas, o código estabelece que o consentimento voluntário do participante é essencial e que os riscos precisam ser proporcionais aos benefícios esperados.',
    hoje:
      'Consentimento e proporcionalidade continuam sendo exigências centrais. O código também reconhece o direito de o participante abandonar a pesquisa.',
  },
  {
    ano: '1964',
    titulo: 'Declaração de Helsinque',
    texto:
      'A Associação Médica Mundial formula princípios para a pesquisa médica com seres humanos. O documento passou por várias revisões e aproximou a ética da prática clínica.',
    hoje:
      'A declaração consolidou a ideia de que todo protocolo de pesquisa com seres humanos deve ser avaliado por um comitê independente antes de começar.',
  },
  {
    ano: '1972',
    titulo: 'Tuskegee é denunciado',
    texto:
      'Um estudo iniciado em 1932 acompanhou homens negros com sífilis sem oferecer tratamento eficaz, mesmo depois de a penicilina se tornar disponível. O caso veio a público em 1972.',
    hoje:
      'Tuskegee mostrou como populações vulneráveis podem ser exploradas em nome da ciência. O caso impulsionou a criação de comitês independentes e regras de consentimento.',
  },
  {
    ano: '1979',
    titulo: 'Relatório Belmont',
    texto:
      'O relatório organiza a avaliação ética em três princípios: respeito pelas pessoas, beneficência e justiça. Deles derivam o consentimento, a análise de riscos e a distribuição equitativa dos benefícios.',
    hoje:
      'Os três princípios aparecem nos códigos e nas resoluções brasileiras. Eles ajudam a justificar por que um projeto precisa de consentimento e de revisão ética.',
  },
  {
    ano: '1996',
    titulo: 'Resolução CNS 196/1996',
    texto:
      'Primeira resolução brasileira abrangente sobre ética em pesquisa com seres humanos. Criou o sistema de comitês de ética em pesquisa e a Comissão Nacional de Ética em Pesquisa.',
    hoje:
      'A estrutura de CEPs e de uma instância nacional permanece, ainda que a lei de 2024 tenha reorganizado o papel da instância nacional.',
  },
  {
    ano: '2008',
    titulo: 'Lei 11.794/2008 (Lei Arouca)',
    texto:
      'Regulamenta o uso científico de animais, cria o CONCEA e exige que as instituições tenham uma Comissão de Ética no Uso de Animais (CEUA).',
    hoje:
      'Pesquisa com animais vertebrados passa pela CEUA e pelo credenciamento da instituição; os princípios de substituição, redução e refinamento orientam o protocolo.',
  },
  {
    ano: '2012',
    titulo: 'Resolução CNS 466/2012',
    texto:
      'Consolida as normas para pesquisa com seres humanos no Brasil: consentimento livre e esclarecido, análise de riscos, confidencialidade e papel dos CEPs.',
    hoje:
      'Continua sendo a base ética aplicada pelos CEPs, naquilo que não contraria a Lei 14.874/2024 e sua regulamentação.',
  },
  {
    ano: '2016',
    titulo: 'Resolução CNS 510/2016',
    texto:
      'Estabelece normas específicas para pesquisas em Ciências Humanas e Sociais, com procedimentos adaptados às metodologias dessas áreas.',
    hoje:
      'Lembra que a avaliação ética não deve impor o modelo biomédico a toda pesquisa. Em alguns casos, o consentimento pode ser registrado de forma oral ou gestual, com justificativa.',
  },
  {
    ano: '2018',
    titulo: 'Lei 13.709/2018 (LGPD)',
    texto:
      'A Lei Geral de Proteção de Dados classifica dados de saúde como sensíveis e define bases legais, direitos dos titulares e obrigações de segurança.',
    hoje:
      'Pesquisa com dados de pacientes precisa conciliar ética, finalidade, minimização e proteção. O prontuário e as bases de saúde são alcançados pela LGPD.',
  },
  {
    ano: '2024',
    titulo: 'Lei 14.874/2024',
    texto:
      'Marco legal da pesquisa com seres humanos. Institui o Sistema Nacional de Ética em Pesquisa com Seres Humanos, fortalece a análise ética prévia e prevê registro público das pesquisas.',
    hoje:
      'A lei reorganiza o sistema: um único CEP para estudos multicêntricos, análise proporcional ao risco e uma instância nacional com papel normativo e fiscalizador.',
  },
  {
    ano: '2025',
    titulo: 'Decreto 12.651/2025',
    texto:
      'Regulamenta a Lei 14.874/2024 e cria a Instância Nacional de Ética em Pesquisa (INAEP), que assume a coordenação do sistema. A Conep atua como instância recursal durante a transição.',
    hoje:
      'CEPs credenciados analisam risco baixo e moderado; acreditados também analisam risco elevado. As normas anteriores continuam válidas no que não contrariarem a nova legislação.',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let ativo = MARCOS.length - 1;

  const wrap = criar('div', 'linha-etica');

  const instrucao = criar('p', 'nota-controlo');
  instrucao.textContent =
    'Deslize a linha para percorrer os marcos e toque em um ano para ler o que ele mudou. O último marco está selecionado.';

  const trilhaWrap = criar('div', 'linha-etica-wrap');
  const trilha = criar('div', 'linha-etica-trilha');
  trilha.setAttribute('role', 'tablist');
  trilha.setAttribute('aria-label', 'Marcos da ética em pesquisa');

  const detalhe = criar('div', 'linha-etica-detalhe');
  detalhe.setAttribute('tabindex', '-1');

  const botoes = MARCOS.map((marco, indice) => {
    const botao = criar('button', 'marco-etico');
    botao.type = 'button';
    botao.setAttribute('role', 'tab');
    botao.id = `marco-etico-${indice}`;
    botao.setAttribute('aria-controls', 'marco-etico-painel');
    botao.innerHTML = `<span class="marco-ano">${marco.ano}</span><span class="marco-titulo">${marco.titulo}</span>`;
    botao.addEventListener('click', () => mostrar(indice, true));
    botao.addEventListener('keydown', (evento) => {
      if (evento.key === 'ArrowRight') {
        evento.preventDefault();
        const proximo = (indice + 1) % MARCOS.length;
        mostrar(proximo, true);
        botoes[proximo].focus();
      }
      if (evento.key === 'ArrowLeft') {
        evento.preventDefault();
        const anterior = (indice - 1 + MARCOS.length) % MARCOS.length;
        mostrar(anterior, true);
        botoes[anterior].focus();
      }
      if (evento.key === 'Home') {
        evento.preventDefault();
        mostrar(0, true);
        botoes[0].focus();
      }
      if (evento.key === 'End') {
        evento.preventDefault();
        mostrar(MARCOS.length - 1, true);
        botoes[MARCOS.length - 1].focus();
      }
    });
    trilha.appendChild(botao);
    return botao;
  });

  trilhaWrap.appendChild(trilha);
  wrap.append(instrucao, trilhaWrap, detalhe);
  raiz.appendChild(wrap);

  function mostrar(indice, anunciarTroca = false) {
    ativo = indice;
    const marco = MARCOS[indice];
    botoes.forEach((botao, i) => {
      const selecionado = i === indice;
      botao.setAttribute('aria-selected', String(selecionado));
      botao.tabIndex = selecionado ? 0 : -1;
      botao.classList.toggle('marco-etico--ativo', selecionado);
    });

    detalhe.id = 'marco-etico-painel';
    detalhe.setAttribute('role', 'tabpanel');
    detalhe.setAttribute('aria-labelledby', `marco-etico-${indice}`);
    detalhe.innerHTML = '';

    detalhe.appendChild(criar('p', 'marco-detalhe-ano', marco.ano));
    detalhe.appendChild(criar('h3', 'marco-detalhe-titulo', marco.titulo));
    detalhe.appendChild(criar('p', null, marco.texto));

    const hoje = criar('div', 'marco-hoje');
    hoje.appendChild(criar('p', 'rotulo', 'Por que importa hoje'));
    hoje.appendChild(criar('p', null, marco.hoje));
    detalhe.appendChild(hoje);

    const botao = botoes[indice];
    if (botao && trilhaWrap.scrollWidth > trilhaWrap.clientWidth) {
      const deslocamento = botao.offsetLeft - trilhaWrap.clientWidth / 2 + botao.offsetWidth / 2;
      trilhaWrap.scrollTo({ left: Math.max(0, deslocamento), behavior: movimentoReduzido() ? 'auto' : 'smooth' });
    }

    if (anunciarTroca) {
      anunciar(`${marco.ano}: ${marco.titulo}. ${marco.hoje}`);
      focar(detalhe);
    }
  }

  mostrar(ativo, false);
}
