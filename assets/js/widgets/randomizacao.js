/* randomizacao.js — Figura 6.1 de Metodologia Científica II.
 *
 * Um ensaio pequeno, com 30% de participantes de 65 anos ou mais (fator de
 * prognóstico). O estudante escolhe randomização simples, em blocos de 4 ou
 * estratificada por idade (blocos de 4 em cada estrato) e vê a alocação do
 * ensaio atual e o equilíbrio em 1.000 ensaios simulados com o mesmo N.
 */

import {
  criar,
  criarBotao,
  criarControle,
  criarOpcoes,
  criarControleSemente,
  criarLeitura,
  fmt,
  fmtInt,
  fmtPct,
  observarLargura,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { novoGerador } from '../core/rng.js';

export const PREVALENCIA_IDOSOS = 0.3;
export const ENSAIOS = 1000;

const METODOS = [
  { valor: 'simples', texto: 'Simples' },
  { valor: 'blocos', texto: 'Blocos de 4' },
  { valor: 'estratificada', texto: 'Estratificada por idade' },
];

function blocoDe4(rng) {
  return rng.embaralhar(['I', 'I', 'C', 'C']);
}

/** Aloca uma sequência de participantes ({idoso}) pelo método escolhido. */
export function alocar(participantes, metodo, rng) {
  if (metodo === 'simples') return participantes.map(() => (rng.aleatorio() < 0.5 ? 'I' : 'C'));
  if (metodo === 'blocos') {
    let fila = [];
    return participantes.map(() => {
      if (fila.length === 0) fila = blocoDe4(rng);
      return fila.shift();
    });
  }
  const filas = { true: [], false: [] };
  return participantes.map((p) => {
    const chave = String(p.idoso);
    if (filas[chave].length === 0) filas[chave] = blocoDe4(rng);
    return filas[chave].shift();
  });
}

export function gerarParticipantes(n, rng) {
  return Array.from({ length: n }, () => ({ idoso: rng.aleatorio() < PREVALENCIA_IDOSOS }));
}

/** Tamanhos e proporção de idosos em cada braço. */
export function equilibrio(participantes, grupos) {
  const resumo = { I: { n: 0, idosos: 0 }, C: { n: 0, idosos: 0 } };
  participantes.forEach((p, i) => {
    resumo[grupos[i]].n += 1;
    if (p.idoso) resumo[grupos[i]].idosos += 1;
  });
  const pct = (g) => (g.n ? (100 * g.idosos) / g.n : 0);
  return {
    nI: resumo.I.n,
    nC: resumo.C.n,
    idososI: pct(resumo.I),
    idososC: pct(resumo.C),
    difTamanho: Math.abs(resumo.I.n - resumo.C.n),
    difIdosos: Math.abs(pct(resumo.I) - pct(resumo.C)),
  };
}

/** Repete o ensaio muitas vezes e resume o desequilíbrio de cada método. */
export function simularEnsaios(n, metodo, semente, repeticoes = ENSAIOS) {
  const rng = novoGerador(`randomizacao-lote|${metodo}|${n}|${semente}`);
  let somaTamanho = 0;
  let tamanhoGrande = 0;
  let somaIdosos = 0;
  const limite = Math.max(2, Math.round(0.1 * n));
  for (let r = 0; r < repeticoes; r++) {
    const participantes = gerarParticipantes(n, rng);
    const e = equilibrio(participantes, alocar(participantes, metodo, rng));
    somaTamanho += e.difTamanho;
    if (e.difTamanho >= limite) tamanhoGrande += 1;
    somaIdosos += e.difIdosos;
  }
  return {
    limite,
    mediaTamanho: somaTamanho / repeticoes,
    pctTamanho: (100 * tamanhoGrande) / repeticoes,
    mediaIdosos: somaIdosos / repeticoes,
  };
}

export function init(raiz) {
  raiz.innerHTML = '';
  const estado = { n: 40, metodo: 'simples', semente: 2026, sorteio: 0 };
  let larguraAtual = 0;

  const controles = criar('div', 'controles');
  const controleN = criarControle({
    id: 'randomizacao-n',
    rotulo: 'Participantes no ensaio · N',
    min: 12,
    max: 120,
    passo: 4,
    valor: estado.n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} participantes`,
    aoMudar: (v) => {
      estado.n = v;
      atualizar(false, false);
    },
    aoConfirmar: () => {
      atualizar(true, true);
    },
  });
  const metodo = criarOpcoes({
    rotulo: 'Método de randomização',
    opcoes: METODOS,
    valorInicial: estado.metodo,
    aoMudar: (v) => {
      estado.metodo = v;
      atualizar(true);
    },
  });
  const acoes = criar('div', 'acoes');
  const novo = criarBotao('Sortear de novo', { classe: 'botao botao--acento' });
  novo.addEventListener('click', () => {
    estado.sorteio += 1;
    atualizar(true);
  });
  acoes.appendChild(novo);
  const semente = criarControleSemente({
    valor: estado.semente,
    aoMudar: (v) => {
      estado.semente = v;
      estado.sorteio = 0;
      atualizar(true);
    },
  });
  controles.append(controleN.el, metodo.el, acoes, semente.el);

  const grafico = criar('div', 'grafico randomizacao');
  const leitura = criarLeitura(
    [
      { chave: 'tamanhos', rotulo: 'Intervenção × controle' },
      { chave: 'idosos', rotulo: '65 anos ou mais (I × C)' },
      { chave: 'difIdosos', rotulo: 'Diferença de idosos' },
    ],
    { classe: 'leitura leitura--tres' },
  );
  const tituloLote = criar('p', 'rotulo randomizacao-lote-titulo');
  const tabelaLote = criar('div', 'tabela-wrap');
  const nota = criar('p', 'nota-controlo',
    'Participantes fictícios: cada um tem 30% de chance de ter 65 anos ou mais. Na estratificada, cada faixa de idade tem a sua própria sequência de blocos de 4.');

  raiz.append(controles, grafico, leitura.el, tituloLote, tabelaLote, nota);

  let atual = null;

  function sortear() {
    const rngParticipantes = novoGerador(`randomizacao-participantes|${estado.n}|${estado.semente}`);
    const participantes = gerarParticipantes(estado.n, rngParticipantes);
    const rngAlocacao = novoGerador(`randomizacao-alocacao|${estado.metodo}|${estado.semente}|${estado.sorteio}`);
    const grupos = alocar(participantes, estado.metodo, rngAlocacao);
    return { participantes, grupos, e: equilibrio(participantes, grupos) };
  }

  function construir(larguraInformada) {
    const largura = Math.max(290, Math.round(larguraInformada || grafico.clientWidth || 560));
    larguraAtual = largura;
    grafico.innerHTML = '';
    const { participantes, grupos, e } = atual;
    const raio = largura < 420 ? 4.2 : 5;
    const passo = raio * 2.6;
    const margemEsq = 92;
    const porLinha = Math.max(6, Math.floor((largura - margemEsq - 10) / passo));
    const linhasI = Math.ceil(Math.max(1, e.nI) / porLinha);
    const linhasC = Math.ceil(Math.max(1, e.nC) / porLinha);
    const alturaBloco = (linhas) => linhas * passo + 10;
    const altura = 14 + alturaBloco(linhasI) + 18 + alturaBloco(linhasC);

    const svg = d3.select(grafico).append('svg').attr('viewBox', `0 0 ${largura} ${altura}`).attr('role', 'img');
    const desenharGrupo = (rotulo, codigo, y0) => {
      svg.append('text').attr('class', 'rotulo-serie').attr('x', 0).attr('y', y0 + raio + 4).text(rotulo);
      let k = 0;
      participantes.forEach((p, i) => {
        if (grupos[i] !== codigo) return;
        const cx = margemEsq + (k % porLinha) * passo + raio;
        const cy = y0 + Math.floor(k / porLinha) * passo + raio;
        svg.append('circle').attr('class', p.idoso ? 'randomizacao-ponto randomizacao-ponto--idoso' : 'randomizacao-ponto').attr('cx', cx).attr('cy', cy).attr('r', raio);
        k += 1;
      });
    };
    desenharGrupo(`Intervenção (${e.nI})`, 'I', 14);
    desenharGrupo(`Controle (${e.nC})`, 'C', 14 + alturaBloco(linhasI) + 18);
    svg.attr('aria-label', `Alocação de ${estado.n} participantes: ${e.nI} na intervenção e ${e.nC} no controle; ${fmtPct(e.idososI, 0)} e ${fmtPct(e.idososC, 0)} com 65 anos ou mais. Pontos cheios marcam os participantes de 65 anos ou mais.`);
  }

  function atualizar(falar, refazerLote = true) {
    atual = sortear();
    const { e } = atual;
    construir(larguraAtual || grafico.clientWidth || 560);
    leitura.definir('tamanhos', `${e.nI} × ${e.nC}`);
    leitura.definir('idosos', `${fmtPct(e.idososI, 0)} × ${fmtPct(e.idososC, 0)}`);
    leitura.definir('difIdosos', `${fmt(e.difIdosos, 0)} pontos`);

    if (refazerLote) montarLote();

    if (falar) {
      anunciar(`${e.nI} na intervenção e ${e.nC} no controle; idosos ${fmtPct(e.idososI, 0)} e ${fmtPct(e.idososC, 0)}.`);
    }
  }

  function montarLote() {
    const resultados = METODOS.map((m) => ({ ...m, ...simularEnsaios(estado.n, m.valor, estado.semente) }));
    tituloLote.textContent = `Em ${fmtInt(ENSAIOS)} ensaios simulados com N = ${estado.n}`;
    tabelaLote.innerHTML = '';
    const tabela = criar('table', 'tabela randomizacao-tabela');
    tabela.appendChild(criar('caption', null,
      `Diferença de tamanho entre os braços (média e porcentagem de ensaios com ${resultados[0].limite} ou mais participantes de diferença) e diferença média, em pontos percentuais, na proporção de participantes com 65 anos ou mais.`));
    const thead = document.createElement('thead');
    const cab = document.createElement('tr');
    cab.append(
      criar('th', null, 'Método'),
      criar('th', 'num', 'Tamanho: média'),
      criar('th', 'num', `Tamanho ≥ ${resultados[0].limite}`),
      criar('th', 'num', 'Idosos (pontos)'),
    );
    thead.appendChild(cab);
    const tbody = document.createElement('tbody');
    resultados.forEach((r) => {
      const tr = document.createElement('tr');
      if (r.valor === estado.metodo) tr.classList.add('randomizacao-atual');
      const th = criar('th', null, r.texto.replace(' por idade', ''));
      th.scope = 'row';
      tr.append(th, criar('td', 'num', fmt(r.mediaTamanho, 1)), criar('td', 'num', fmtPct(r.pctTamanho, 0)), criar('td', 'num', fmt(r.mediaIdosos, 1)));
      tbody.appendChild(tr);
    });
    tabela.append(thead, tbody);
    tabelaLote.appendChild(tabela);
  }

  atualizar(false);
  observarLargura(grafico, (largura) => {
    if (largura > 0) construir(largura);
  });
}
