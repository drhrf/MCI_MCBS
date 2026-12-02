/* busca-booleana.js — Figura 3.3.
 *
 * Construtor de busca com dois termos e os operadores E (AND), OU (OR) e
 * NÃO (NOT). Um diagrama de Venn mostra o conjunto recuperado em um universo
 * fictício de 100 referências; o botão abre a string no PubMed.
 */

import { criar, criarBotao, criarLeitura, observarLargura } from './_comum.js';
import { novoGerador } from '../core/rng.js';
import { anunciar, duracao } from '../core/a11y.js';

let contadorVenn = 0;

const OPERADORES = [
  { id: 'and', rotulo: 'E (AND) — interseção', nome: 'E' },
  { id: 'or', rotulo: 'OU (OR) — união', nome: 'OU' },
  { id: 'not', rotulo: 'NÃO (NOT) — A sem B', nome: 'NÃO' },
];

const EXEMPLO = { a: 'hipertensão', b: 'exercício físico' };

function limparTermo(texto) {
  return String(texto || '').replace(/"/g, '').trim();
}

function formatarTermo(texto) {
  const limpo = limparTermo(texto);
  if (!limpo) return '';
  return `"${limpo}"`;
}

function contar(refs, operador) {
  const a = refs.filter((r) => r.a).length;
  const b = refs.filter((r) => r.b).length;
  const ambos = refs.filter((r) => r.a && r.b).length;
  let resultado = 0;
  if (operador === 'and') resultado = ambos;
  if (operador === 'or') resultado = refs.filter((r) => r.a || r.b).length;
  if (operador === 'not') resultado = refs.filter((r) => r.a && !r.b).length;
  return { a, b, ambos, resultado };
}

function truncar(texto, limite = 24) {
  const limpo = limparTermo(texto);
  if (!limpo) return '(sem termo)';
  return limpo.length > limite ? `${limpo.slice(0, limite - 1)}…` : limpo;
}

export function init(raiz) {
  raiz.innerHTML = '';
  contadorVenn += 1;
  const uid = `venn-${contadorVenn}`;

  let operador = 'and';
  let termos = { ...EXEMPLO };

  const wrap = criar('div', 'busca');

  const intro = criar('p', 'busca-intro');
  intro.textContent =
    'Cada conceito é um conjunto de referências. O operador decide como combinar os conjuntos. O universo abaixo tem 100 referências fictícias; a contagem muda com os termos.';

  const controles = criar('div', 'controles busca-controles');
  const linhaTermos = criar('div', 'busca-termos');

  const grupoA = criar('div', 'controle-grupo');
  const labelA = criar('label', 'controle-rotulo', 'Termo A');
  labelA.htmlFor = `${uid}-a`;
  const inputA = document.createElement('input');
  inputA.type = 'text';
  inputA.id = `${uid}-a`;
  inputA.className = 'busca-campo';
  inputA.value = termos.a;
  inputA.autocomplete = 'off';
  grupoA.append(labelA, inputA);

  const grupoB = criar('div', 'controle-grupo');
  const labelB = criar('label', 'controle-rotulo', 'Termo B');
  labelB.htmlFor = `${uid}-b`;
  const inputB = document.createElement('input');
  inputB.type = 'text';
  inputB.id = `${uid}-b`;
  inputB.className = 'busca-campo';
  inputB.value = termos.b;
  inputB.autocomplete = 'off';
  grupoB.append(labelB, inputB);

  linhaTermos.append(grupoA, grupoB);

  const grupoOperador = criar('div', 'controle-grupo');
  const labelOp = criar('label', 'controle-rotulo', 'Operador');
  labelOp.htmlFor = `${uid}-op`;
  const selectOp = document.createElement('select');
  selectOp.id = `${uid}-op`;
  selectOp.className = 'busca-select';
  OPERADORES.forEach((op) => {
    const o = document.createElement('option');
    o.value = op.id;
    o.textContent = op.rotulo;
    selectOp.appendChild(o);
  });
  selectOp.addEventListener('change', () => {
    operador = selectOp.value;
    atualizar(true);
  });
  grupoOperador.append(labelOp, selectOp);

  const linhaExemplo = criar('div', 'busca-exemplo');
  const botaoExemplo = criarBotao('Usar exemplo', { classe: 'botao botao--texto' });
  botaoExemplo.addEventListener('click', () => {
    inputA.value = EXEMPLO.a;
    inputB.value = EXEMPLO.b;
    termos = { ...EXEMPLO };
    atualizar(true);
  });
  linhaExemplo.appendChild(botaoExemplo);

  controles.append(linhaTermos, grupoOperador, linhaExemplo);

  const vennHost = criar('div', 'grafico venn');
  const legenda = criar('p', 'venn-legenda');
  legenda.setAttribute('aria-live', 'polite');

  const leitura = criarLeitura(
    [
      { chave: 'a', rotulo: 'Conjunto A' },
      { chave: 'b', rotulo: 'Conjunto B' },
      { chave: 'ambos', rotulo: 'Interseção' },
      { chave: 'resultado', rotulo: 'Recuperadas', nota: 'de 100 referências' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const stringHost = criar('div', 'busca-string-wrap');
  const stringTitulo = criar('p', 'rotulo', 'String de busca');
  const stringEl = criar('code', 'busca-string');
  const linkPubMed = document.createElement('a');
  linkPubMed.className = 'botao botao--acento';
  linkPubMed.target = '_blank';
  linkPubMed.rel = 'noopener noreferrer';
  linkPubMed.textContent = 'Abrir no PubMed';

  stringHost.append(stringTitulo, stringEl, linkPubMed);

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'No PubMed, use aspas para expressões e maiúsculas nos operadores. Sinônimos do mesmo conceito entram ligados por OR dentro do mesmo bloco; os conceitos diferentes se ligam por AND.';
  const aviso = criar('p', 'busca-aviso');
  aviso.setAttribute('aria-live', 'polite');

  wrap.append(intro, controles, vennHost, legenda, leitura.el, stringHost, aviso, nota);
  raiz.appendChild(wrap);

  inputA.addEventListener('input', () => atualizar(false));
  inputB.addEventListener('input', () => atualizar(false));

  function gerarRefs(a, b) {
    const g = novoGerador(`busca|${limparTermo(a).toLowerCase()}|${limparTermo(b).toLowerCase()}`);
    return Array.from({ length: 100 }, () => ({
      a: g.aleatorio() < 0.35,
      b: g.aleatorio() < 0.3,
    }));
  }

  function montarString(a, b) {
    const ta = formatarTermo(a);
    const tb = formatarTermo(b);
    if (!ta || !tb) return '';
    if (operador === 'and') return `(${ta}) AND (${tb})`;
    if (operador === 'or') return `(${ta}) OR (${tb})`;
    return `(${ta}) NOT (${tb})`;
  }

  function construirVenn(contagem, a, b) {
    vennHost.innerHTML = '';
    const largura = Math.max(300, Math.round(vennHost.clientWidth || 560));
    const altura = 300;
    const cxA = largura / 2 - 75;
    const cxB = largura / 2 + 75;
    const cy = 130;
    const raio = Math.min(92, largura * 0.18);

    const svg = d3
      .select(vennHost)
      .append('svg')
      .attr('viewBox', `0 0 ${largura} ${altura}`)
      .attr('role', 'img');

    const defs = svg.append('defs');
    const clipId = `${uid}-clip`;
    const maskId = `${uid}-mask`;

    if (operador === 'and') {
      const clip = defs.append('clipPath').attr('id', clipId);
      clip.append('circle').attr('cx', cxA).attr('cy', cy).attr('r', raio);
      svg
        .append('circle')
        .attr('cx', cxB)
        .attr('cy', cy)
        .attr('r', raio)
        .attr('class', 'venn-resultado')
        .attr('clip-path', `url(#${clipId})`)
        .attr('opacity', 0)
        .transition()
        .duration(duracao(240))
        .attr('opacity', 0.32);
    } else if (operador === 'or') {
      [cxA, cxB].forEach((cx) => {
        svg
          .append('circle')
          .attr('cx', cx)
          .attr('cy', cy)
          .attr('r', raio)
          .attr('class', 'venn-resultado')
          .attr('opacity', 0)
          .transition()
          .duration(duracao(240))
          .attr('opacity', 0.24);
      });
    } else {
      const mask = defs.append('mask').attr('id', maskId);
      mask
        .append('circle')
        .attr('cx', cxA)
        .attr('cy', cy)
        .attr('r', raio)
        .attr('fill', 'white');
      mask
        .append('circle')
        .attr('cx', cxB)
        .attr('cy', cy)
        .attr('r', raio)
        .attr('fill', 'black');
      svg
        .append('circle')
        .attr('cx', cxA)
        .attr('cy', cy)
        .attr('r', raio)
        .attr('class', 'venn-resultado')
        .attr('mask', `url(#${maskId})`)
        .attr('opacity', 0)
        .transition()
        .duration(duracao(240))
        .attr('opacity', 0.32);
    }

    [cxA, cxB].forEach((cx) => {
      svg
        .append('circle')
        .attr('cx', cx)
        .attr('cy', cy)
        .attr('r', raio)
        .attr('class', 'venn-contorno');
    });

    svg
      .append('text')
      .attr('class', 'venn-letra')
      .attr('x', cxA - raio * 0.48)
      .attr('y', cy + 6)
      .text('A');
    svg
      .append('text')
      .attr('class', 'venn-letra')
      .attr('x', cxB + raio * 0.48)
      .attr('y', cy + 6)
      .text('B');

    const labelA = truncar(a, Math.round(raio / 4.2));
    const labelB = truncar(b, Math.round(raio / 4.2));
    svg
      .append('text')
      .attr('class', 'venn-termo')
      .attr('x', cxA)
      .attr('y', cy + raio + 26)
      .attr('text-anchor', 'middle')
      .text(labelA);
    svg
      .append('text')
      .attr('class', 'venn-termo')
      .attr('x', cxB)
      .attr('y', cy + raio + 26)
      .attr('text-anchor', 'middle')
      .text(labelB);

    const nomeOp = OPERADORES.find((op) => op.id === operador)?.nome || '';
    svg.attr(
      'aria-label',
      `Diagrama de Venn com o conjunto A (${contagem.a} referências) e o conjunto B (${contagem.b} referências). A operação ${nomeOp} recupera ${contagem.resultado} de 100 referências.`,
    );

    legenda.textContent = `${nomeOp}: ${contagem.resultado} de 100 referências no conjunto recuperado. O círculo sombreado mostra a operação; o universo é fictício.`;
  }

  function atualizar(anunciarMudanca = false) {
    const a = inputA.value;
    const b = inputB.value;
    const refs = gerarRefs(a, b);
    const contagem = contar(refs, operador);

    leitura.definir('a', String(contagem.a));
    leitura.definir('b', String(contagem.b));
    leitura.definir('ambos', String(contagem.ambos));
    leitura.definir('resultado', String(contagem.resultado));

    construirVenn(contagem, a, b);

    const string = montarString(a, b);
    stringEl.textContent = string || 'Preencha os dois termos para montar a string.';
    if (string) {
      linkPubMed.href = `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(string)}`;
      linkPubMed.removeAttribute('aria-disabled');
      aviso.textContent = '';
    } else {
      linkPubMed.href = '#';
      linkPubMed.setAttribute('aria-disabled', 'true');
      aviso.textContent = 'Digite os dois termos para liberar o link do PubMed.';
    }

    if (anunciarMudanca) {
      const nomeOp = OPERADORES.find((op) => op.id === operador)?.nome || '';
      anunciar(
        `Operação ${nomeOp}: ${contagem.resultado} de 100 referências recuperadas. ${contagem.a} no conjunto A, ${contagem.b} no conjunto B.`,
      );
    }
  }

  linkPubMed.addEventListener('click', (evento) => {
    if (linkPubMed.getAttribute('aria-disabled') === 'true') {
      evento.preventDefault();
      anunciar('Digite os dois termos antes de abrir o PubMed.');
    }
  });

  atualizar(false);
  observarLargura(vennHost, (largura) => {
    if (largura > 0) atualizar(false);
  });
}
