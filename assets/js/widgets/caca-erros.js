/* caca-erros.js — Figura 5.3.
 *
 * Planilha pequena com dados sujos. O estudante clica nas células que
 * considera problemáticas; a conferência mostra os problemas encontrados,
 * os que passaram e as marcações em células que não tinham erro.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const COLUNAS = [
  { id: 'registro', rotulo: 'Registro' },
  { id: 'idade', rotulo: 'Idade (anos)' },
  { id: 'peso', rotulo: 'Peso (kg)' },
  { id: 'pa', rotulo: 'PA (mmHg)' },
  { id: 'data', rotulo: 'Data' },
];

const LINHAS = [
  { id: 'r1', registro: 'P01', idade: '54', peso: '72', pa: '130/85', data: '03/05/2025' },
  { id: 'r2', registro: 'P02', idade: '210', peso: '68', pa: '120/80', data: '04/05/2025' },
  { id: 'r3', registro: 'P03', idade: '47', peso: '850', pa: '125/82', data: '05/05/2025' },
  { id: 'r4', registro: 'P03', idade: '47', peso: '70', pa: '128/84', data: '06/05/2025' },
  { id: 'r5', registro: 'P04', idade: '—', peso: '65', pa: '118/76', data: '07/05/2025' },
  { id: 'r6', registro: 'P05', idade: '62', peso: '65', pa: '118/76', data: '32/13/2025' },
  { id: 'r7', registro: 'P06', idade: '38', peso: '1,70', pa: '140/90', data: '09/05/2025' },
];

const PROBLEMAS = [
  {
    id: 'idade-210',
    celulas: ['r2-idade'],
    titulo: 'Idade impossível',
    explicacao: '210 anos está fora de qualquer faixa humana plausível. Pode ser erro de digitação ou de unidade.',
  },
  {
    id: 'peso-850',
    celulas: ['r3-peso'],
    titulo: 'Peso impossível',
    explicacao: '850 kg não é um peso humano plausível. O valor precisa ser conferido na fonte original.',
  },
  {
    id: 'registro-duplicado',
    celulas: ['r3-registro', 'r4-registro'],
    titulo: 'Registro duplicado',
    explicacao: 'O mesmo código P03 aparece em duas linhas com dados diferentes. É preciso decidir se são duas visitas, se um dos registros está errado ou se há duplicidade.',
  },
  {
    id: 'idade-faltante',
    celulas: ['r5-idade'],
    titulo: 'Idade faltante',
    explicacao: 'A célula vazia reduz a completude. O pesquisador precisa saber se o dado não foi coletado, se foi perdido ou se não se aplica.',
  },
  {
    id: 'data-impossivel',
    celulas: ['r6-data'],
    titulo: 'Data impossível',
    explicacao: 'O mês 13 e o dia 32 não existem. A data precisa ser corrigida antes de qualquer cálculo de tempo ou de período.',
  },
  {
    id: 'peso-unidade',
    celulas: ['r7-peso'],
    titulo: 'Unidade trocada',
    explicacao: '1,70 kg não é um peso adulto plausível; o valor provavelmente é uma altura em metros ou um peso em outra unidade. A unidade precisa ser conferida.',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  const marcadas = new Set();
  let conferido = false;

  const wrap = criar('div', 'caca-erros');

  const intro = criar('p', 'caca-intro');
  intro.textContent =
    'Esta é uma planilha fictícia de um pequeno levantamento. Clique nas células que você consideraria problemáticas antes de analisar. Há seis problemas; alguns exigem olhar a planilha inteira.';

  const tabelaWrap = criar('div', 'tabela-wrap caca-tabela-wrap');
  const tabela = document.createElement('table');
  tabela.className = 'tabela caca-tabela';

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

  LINHAS.forEach((linha, indiceLinha) => {
    const tr = document.createElement('tr');
    COLUNAS.forEach((coluna) => {
      const td = document.createElement('td');
      const id = `${linha.id}-${coluna.id}`;
      const botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'celula-dado';
      botao.dataset.celula = id;
      botao.setAttribute('aria-pressed', 'false');
      botao.setAttribute(
        'aria-label',
        `${coluna.rotulo}, linha ${indiceLinha + 1}, registro ${linha.registro}: ${linha[coluna.id]}. Marcar como problemática.`,
      );
      botao.textContent = linha[coluna.id];
      botao.addEventListener('click', () => alternar(id, botao));
      td.appendChild(botao);
      tr.appendChild(td);
      celulas.set(id, botao);
    });
    tbody.appendChild(tr);
  });

  tabela.appendChild(tbody);
  tabelaWrap.appendChild(tabela);

  const legenda = criar('p', 'caca-legenda');
  legenda.textContent =
    'A marca “!” indica uma célula selecionada. Células com valores plausíveis também podem ser clicadas: a conferência mostra se a marcação era pertinente.';

  const acoes = criar('div', 'acao-linha');
  const conferir = criarBotao('Conferir marcações', { classe: 'botao botao--acento' });
  const recomecar = criarBotao('Recomeçar', { classe: 'botao botao--texto' });
  acoes.append(conferir, recomecar);

  const feedback = criar('div', 'caca-feedback');
  feedback.setAttribute('aria-live', 'polite');

  wrap.append(intro, tabelaWrap, legenda, acoes, feedback);
  raiz.appendChild(wrap);

  function alternar(id, botao) {
    if (conferido) return;
    if (marcadas.has(id)) {
      marcadas.delete(id);
      botao.classList.remove('celula-dado--marcada');
      botao.setAttribute('aria-pressed', 'false');
    } else {
      marcadas.add(id);
      botao.classList.add('celula-dado--marcada');
      botao.setAttribute('aria-pressed', 'true');
    }
    anunciar(
      `${botao.getAttribute('aria-label').replace('. Marcar como problemática.', '')}. ${marcadas.has(id) ? 'Marcada.' : 'Desmarcada.'}`,
    );
  }

  function conferirMarcacoes() {
    if (conferido) return;
    if (marcadas.size === 0) {
      anunciar('Marque ao menos uma célula antes de conferir.');
      return;
    }
    conferido = true;
    conferir.disabled = true;
    celulas.forEach((botao) => {
      botao.disabled = true;
    });

    const encontrados = PROBLEMAS.filter((problema) =>
      problema.celulas.some((id) => marcadas.has(id)),
    );
    const falsos = [...marcadas].filter(
      (id) => !PROBLEMAS.some((problema) => problema.celulas.includes(id)),
    );

    PROBLEMAS.forEach((problema) => {
      problema.celulas.forEach((id) => {
        const botao = celulas.get(id);
        if (!botao) return;
        botao.classList.add('celula-problema');
        if (marcadas.has(id)) botao.classList.add('celula-acerto');
      });
    });
    falsos.forEach((id) => {
      celulas.get(id)?.classList.add('celula-falso');
    });

    feedback.innerHTML = '';
    const resumo = criar('div', `feedback ${encontrados.length === PROBLEMAS.length ? 'feedback--certo' : 'feedback--errado'}`);
    resumo.appendChild(
      criar('span', 'rotulo', encontrados.length === PROBLEMAS.length ? 'Tudo encontrado' : 'Quase'),
    );
    const linhaResumo = criar('p');
    linhaResumo.textContent = `Você encontrou ${fmtInt(encontrados.length)} de ${fmtInt(PROBLEMAS.length)} problemas.${falsos.length > 0 ? ` Marcou ${fmtInt(falsos.length)} ${falsos.length === 1 ? 'célula' : 'células'} que não eram problemáticas.` : ''}`;
    resumo.appendChild(linhaResumo);
    feedback.appendChild(resumo);

    const lista = document.createElement('ul');
    lista.className = 'caca-lista';
    PROBLEMAS.forEach((problema) => {
      const encontrado = encontrados.includes(problema);
      const li = document.createElement('li');
      li.className = encontrado ? 'caca-lista--achado' : 'caca-lista--faltou';
      const marca = criar('span', 'caca-lista-marca', encontrado ? 'Encontrado' : 'Faltou');
      const forte = criar('strong', null, `${problema.titulo}. `);
      const texto = document.createTextNode(problema.explicacao);
      li.append(marca, forte, texto);
      lista.appendChild(li);
    });
    feedback.appendChild(lista);

    if (falsos.length > 0) {
      const falsosTitulo = criar('p', 'caca-falsos-titulo', 'Marcações que não eram problemas');
      feedback.appendChild(falsosTitulo);
      const falsosLista = document.createElement('ul');
      falsosLista.className = 'caca-lista';
      falsos.forEach((id) => {
        const botao = celulas.get(id);
        const li = document.createElement('li');
        li.textContent = botao ? botao.getAttribute('aria-label').replace('. Marcar como problemática.', '') : id;
        falsosLista.appendChild(li);
      });
      feedback.appendChild(falsosLista);
    }

    feedback.setAttribute('tabindex', '-1');
    anunciar(
      `Você encontrou ${encontrados.length} de ${PROBLEMAS.length} problemas. ${falsos.length} marcações não eram problemas.`,
    );
    focar(feedback);
  }

  function reiniciar() {
    conferido = false;
    marcadas.clear();
    conferir.disabled = false;
    celulas.forEach((botao) => {
      botao.disabled = false;
      botao.classList.remove(
        'celula-dado--marcada',
        'celula-problema',
        'celula-acerto',
        'celula-falso',
      );
      botao.setAttribute('aria-pressed', 'false');
    });
    feedback.innerHTML = '';
    anunciar('Planilha reiniciada.');
    focar(tabela);
  }

  conferir.addEventListener('click', conferirMarcacoes);
  recomecar.addEventListener('click', reiniciar);
}
