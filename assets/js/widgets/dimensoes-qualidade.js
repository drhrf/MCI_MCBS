/* dimensoes-qualidade.js — Figura 5.2.
 *
 * Quatro dimensões de qualidade — completude, validade, oportunidade e
 * consistência — ilustradas com o mesmo conjunto de registros fictícios.
 */

import { criar } from './_comum.js';
import { anunciar } from '../core/a11y.js';

const COLUNAS = [
  { id: 'registro', rotulo: 'Registro' },
  { id: 'nascimento', rotulo: 'Nascimento' },
  { id: 'admissao', rotulo: 'Admissão' },
  { id: 'alta', rotulo: 'Alta' },
  { id: 'peso', rotulo: 'Peso (kg)' },
  { id: 'notificacao', rotulo: 'Notificação' },
];

const LINHAS = [
  { id: 'r1', registro: 'P01', nascimento: '12/03/1980', admissao: '10/05/2025', alta: '15/05/2025', peso: '72', notificacao: '12/05/2025' },
  { id: 'r2', registro: 'P02', nascimento: '—', admissao: '11/05/2025', alta: '14/05/2025', peso: '68', notificacao: '13/05/2025' },
  { id: 'r3', registro: 'P03', nascimento: '05/07/1975', admissao: '12/05/2025', alta: '10/05/2025', peso: '80', notificacao: '14/05/2025' },
  { id: 'r4', registro: 'P04', nascimento: '22/11/1990', admissao: '13/05/2025', alta: '16/05/2025', peso: '850', notificacao: '15/05/2025' },
  { id: 'r5', registro: 'P05', nascimento: '30/01/1968', admissao: '14/05/2025', alta: '20/05/2025', peso: '75', notificacao: '25/06/2025' },
];

const DIMENSOES = [
  {
    id: 'completude',
    rotulo: 'Completude',
    definicao: 'Os campos necessários estão preenchidos?',
    exemplo: 'O registro P02 não tem data de nascimento. A ausência pode ser um dado perdido, um campo não aplicável ou uma falha de digitação.',
    conduta: 'Verificar a fonte; se o dado não existe, registrar a ausência como ausência, sem inventar um valor.',
    celulas: ['r2-nascimento'],
  },
  {
    id: 'validade',
    rotulo: 'Validade',
    definicao: 'O valor representa o que deveria medir, dentro de uma faixa plausível?',
    exemplo: 'O peso de 850 kg no registro P04 não é plausível para uma pessoa adulta. Pode ser erro de unidade, de digitação ou de cópia.',
    conduta: 'Conferir o valor original e a unidade; corrigir com registro da alteração, sem apagar a informação anterior.',
    celulas: ['r4-peso'],
  },
  {
    id: 'oportunidade',
    rotulo: 'Oportunidade',
    definicao: 'O dado chega quando ainda pode orientar a decisão?',
    exemplo: 'A notificação do P05 foi registrada em 25/06/2025, mais de um mês depois da alta. Para vigilância, o atraso reduz a chance de interromper a transmissão.',
    conduta: 'Medir o tempo entre o evento e o registro; atrasos sistemáticos indicam problema de fluxo, não apenas de digitação.',
    celulas: ['r5-notificacao'],
  },
  {
    id: 'consistencia',
    rotulo: 'Consistência',
    definicao: 'As informações concordam entre si?',
    exemplo: 'No registro P03, a data de alta é anterior à data de admissão. Os campos isolados existem, mas a combinação é impossível.',
    conduta: 'Checar a ordem das datas e a coerência entre variáveis; inconsistências podem revelar erro de digitação ou de vinculação entre registros.',
    celulas: ['r3-admissao', 'r3-alta'],
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let ativa = 'completude';

  const wrap = criar('div', 'qualidade');

  const intro = criar('p', 'qualidade-intro');
  intro.textContent =
    'O mesmo conjunto de cinco registros pode falhar em dimensões diferentes. Escolha uma dimensão para ver a definição, o exemplo e o que fazer.';

  const abas = criar('div', 'qualidade-abas');
  abas.setAttribute('role', 'tablist');
  abas.setAttribute('aria-label', 'Dimensões da qualidade');

  const painel = criar('div', 'qualidade-painel');
  painel.id = 'qualidade-painel';
  painel.setAttribute('tabindex', '-1');

  const tabelaWrap = criar('div', 'tabela-wrap qualidade-tabela-wrap');
  const tabela = document.createElement('table');
  tabela.className = 'tabela qualidade-tabela';
  const thead = document.createElement('thead');
  const linhaCabecalho = document.createElement('tr');
  COLUNAS.forEach((coluna) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = coluna.rotulo;
    linhaCabecalho.appendChild(th);
  });
  thead.appendChild(linhaCabecalho);
  tabela.appendChild(thead);

  const tbody = document.createElement('tbody');
  const celulas = new Map();
  LINHAS.forEach((linha) => {
    const tr = document.createElement('tr');
    COLUNAS.forEach((coluna) => {
      const td = document.createElement('td');
      td.textContent = linha[coluna.id];
      const id = `${linha.id}-${coluna.id}`;
      td.dataset.celula = id;
      tr.appendChild(td);
      celulas.set(id, td);
    });
    tbody.appendChild(tr);
  });
  tabela.appendChild(tbody);
  tabelaWrap.appendChild(tabela);

  const legenda = criar('p', 'nota-controlo');
  legenda.textContent =
    'Células destacadas pertencem à dimensão escolhida. Qualidade não é um selo único: um conjunto pode ser completo e ainda assim ter valores inválidos.';

  wrap.append(intro, abas, painel, tabelaWrap, legenda);
  raiz.appendChild(wrap);

  const botoes = DIMENSOES.map((dimensao) => {
    const botao = criar('button', 'qualidade-aba', dimensao.rotulo);
    botao.type = 'button';
    botao.id = `qualidade-aba-${dimensao.id}`;
    botao.setAttribute('role', 'tab');
    botao.setAttribute('aria-selected', 'false');
    botao.setAttribute('aria-controls', 'qualidade-painel');
    botao.addEventListener('click', () => mostrar(dimensao.id, true));
    botao.addEventListener('keydown', (evento) => {
      const indice = DIMENSOES.findIndex((d) => d.id === ativa);
      if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
        evento.preventDefault();
        const proximo = (indice + 1) % DIMENSOES.length;
        mostrar(DIMENSOES[proximo].id, true);
        botoes[proximo].focus();
      }
      if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
        evento.preventDefault();
        const anterior = (indice - 1 + DIMENSOES.length) % DIMENSOES.length;
        mostrar(DIMENSOES[anterior].id, true);
        botoes[anterior].focus();
      }
      if (evento.key === 'Home') {
        evento.preventDefault();
        mostrar(DIMENSOES[0].id, true);
        botoes[0].focus();
      }
      if (evento.key === 'End') {
        evento.preventDefault();
        mostrar(DIMENSOES[DIMENSOES.length - 1].id, true);
        botoes[DIMENSOES.length - 1].focus();
      }
    });
    abas.appendChild(botao);
    return botao;
  });

  function mostrar(id, anunciarTroca = false) {
    ativa = id;
    const dimensao = DIMENSOES.find((d) => d.id === id);
    botoes.forEach((botao, indice) => {
      const selecionado = DIMENSOES[indice].id === id;
      botao.setAttribute('aria-selected', String(selecionado));
      botao.tabIndex = selecionado ? 0 : -1;
      botao.classList.toggle('qualidade-aba--ativa', selecionado);
    });

    celulas.forEach((td) => td.classList.remove('qualidade-destaque'));
    dimensao.celulas.forEach((celulaId) => {
      celulas.get(celulaId)?.classList.add('qualidade-destaque');
    });

    painel.setAttribute('role', 'tabpanel');
    painel.setAttribute('aria-labelledby', `qualidade-aba-${dimensao.id}`);
    painel.innerHTML = '';
    painel.appendChild(criar('h3', 'qualidade-titulo', dimensao.rotulo));
    painel.appendChild(criar('p', 'qualidade-definicao', dimensao.definicao));
    painel.appendChild(criar('p', null, dimensao.exemplo));

    const conduta = criar('div', 'qualidade-conduta');
    conduta.appendChild(criar('p', 'rotulo', 'O que fazer'));
    conduta.appendChild(criar('p', null, dimensao.conduta));
    painel.appendChild(conduta);

    if (anunciarTroca) {
      anunciar(`Dimensão ${dimensao.rotulo}. ${dimensao.definicao} ${dimensao.exemplo}`);
      painel.focus();
    }
  }

  mostrar(ativa, false);
}
