/* simpson.js — Figura 6.3.
 *
 * Café, tabagismo e infarto num exemplo de confusão. Dentro de cada estrato
 * de tabagismo, o risco de infarto é o mesmo para quem toma e não toma café.
 * No bruto, a associação aparece porque quem toma café também fuma mais.
 * O slider muda a fração de fumantes entre os que tomam café e mostra que a
 * associação bruta depende dessa mistura; as razões estratificadas ficam em 1.
 */

import { criar, criarControle, criarOpcoes, fmt, fmtPct } from './_comum.js';
import { medidas2x2 } from '../core/estatistica.js';
import { contagensSimpson, SIMPSON_MODELO } from './_dados-fase2.js';
import { anunciar } from '../core/a11y.js';

export function init(raiz) {
  raiz.innerHTML = '';

  const estado = {
    vista: 'bruto',
    fracao: SIMPSON_MODELO.fumantesEntreCafePadrao,
  };

  const controles = criar('div', 'controles');

  const controleFracao = criarControle({
    id: 'simpson-fumantes',
    rotulo: 'Fumantes entre os que tomam café',
    min: 20,
    max: 90,
    passo: 5,
    valor: Math.round(estado.fracao * 100),
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `${v} por cento`,
    aoMudar: (v) => {
      estado.fracao = v / 100;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controleVista = criarOpcoes({
    nome: 'simpson-vista',
    rotulo: 'O que mostrar',
    opcoes: [
      { valor: 'bruto', texto: 'Associação bruta' },
      { valor: 'estratificado', texto: 'Estratificado por tabagismo' },
    ],
    valorInicial: estado.vista,
    aoMudar: (valor) => {
      estado.vista = valor;
      atualizar();
      anunciar(resumoFalado());
    },
  });

  const ajuda = criar('p', 'ajuda-tecnica');
  ajuda.textContent =
    'Mudar a fração de fumantes entre quem toma café altera a tabela bruta. Os riscos dentro de cada estrato de tabagismo ficam fixos em 5% e 30%.';

  controles.append(controleVista.el, controleFracao.el, ajuda);

  const tabelaHost = criar('div', 'simpson-tabela');
  const medidasHost = criar('p', 'simpson-medidas');

  const dagHost = criar('div', 'simpson-dag');
  dagHost.innerHTML = `
    <svg viewBox="0 0 360 220" role="img">
      <defs>
        <marker id="ponta-simpson" markerWidth="7" markerHeight="7" refX="5.5" refY="3.5" orient="auto">
          <path d="M0 0 L7 3.5 L0 7 Z" fill="context-stroke"></path>
        </marker>
      </defs>
      <g class="dag-no">
        <text x="180" y="34" text-anchor="middle">Tabagismo</text>
        <line x1="133" y1="42" x2="227" y2="42"></line>
      </g>
      <g class="dag-no">
        <text x="62" y="164" text-anchor="middle">Café</text>
        <line x1="30" y1="172" x2="94" y2="172"></line>
      </g>
      <g class="dag-no">
        <text x="298" y="164" text-anchor="middle">Infarto</text>
        <line x1="252" y1="172" x2="344" y2="172"></line>
      </g>
      <line class="dag-seta dag-seta--fumo-cafe" x1="160" y1="48" x2="90" y2="140"
            marker-end="url(#ponta-simpson)"></line>
      <line class="dag-seta dag-seta--fumo-infarto" x1="200" y1="48" x2="276" y2="140"
            marker-end="url(#ponta-simpson)"></line>
      <line class="dag-seta dag-seta--associacao" x1="103" y1="187" x2="256" y2="187"
            marker-end="url(#ponta-simpson)"></line>
      <text class="dag-texto dag-texto--associacao" x="180" y="207" text-anchor="middle">associação bruta</text>
      <text class="dag-texto" x="76" y="96" text-anchor="end">mais café</text>
      <text class="dag-texto" x="284" y="96" text-anchor="start">maior risco</text>
    </svg>
  `;

  const rrHost = criar('div', 'rr-escala');
  rrHost.setAttribute('role', 'group');
  rrHost.setAttribute('aria-label', 'Razões de risco no bruto e em cada estrato');

  const linhasRR = [
    { chave: 'bruto', rotulo: 'Bruto' },
    { chave: 'naoFumantes', rotulo: 'Não fumantes' },
    { chave: 'fumantes', rotulo: 'Fumantes' },
  ].map(({ chave, rotulo }) => {
    const linha = criar('div', 'rr-linha');
    const label = criar('span', 'rr-rotulo', rotulo);
    const trilho = criar('span', 'rr-trilho');
    const referencia = criar('span', 'rr-referencia');
    referencia.title = 'Razão 1: nenhuma associação';
    const ponto = criar('span', 'rr-ponto');
    const valor = criar('span', 'rr-valor');
    trilho.append(referencia, ponto);
    linha.append(label, trilho, valor);
    rrHost.appendChild(linha);
    return { chave, ponto, valor };
  });

  const notaEscala = criar('p', 'nota-controlo');
  notaEscala.textContent = 'Escala de razão de risco de 0 a 4; a linha tracejada marca 1 (nenhuma associação).';

  const resumo = criar('p', 'simpson-resumo');

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Exemplo simulado. Tabagismo é um confundidor: está associado ao hábito de tomar café e aumenta o risco de infarto.';

  raiz.append(controles, tabelaHost, medidasHost, dagHost, rrHost, notaEscala, resumo, nota);

  const svgDag = dagHost.querySelector('svg');

  function dados() {
    const c = contagensSimpson(estado.fracao);
    const cafeCasos = c.naoFumantes.cafe.casos + c.fumantes.cafe.casos;
    const cafeTotal = c.naoFumantes.cafe.total + c.fumantes.cafe.total;
    const semCafeCasos = c.naoFumantes.semCafe.casos + c.fumantes.semCafe.casos;
    const semCafeTotal = c.naoFumantes.semCafe.total + c.fumantes.semCafe.total;
    const bruto = medidas2x2({
      a: cafeCasos,
      b: cafeTotal - cafeCasos,
      c: semCafeCasos,
      d: semCafeTotal - semCafeCasos,
    });
    const naoFumantes = medidas2x2({
      a: c.naoFumantes.cafe.casos,
      b: c.naoFumantes.cafe.total - c.naoFumantes.cafe.casos,
      c: c.naoFumantes.semCafe.casos,
      d: c.naoFumantes.semCafe.total - c.naoFumantes.semCafe.casos,
    });
    const fumantes = medidas2x2({
      a: c.fumantes.cafe.casos,
      b: c.fumantes.cafe.total - c.fumantes.cafe.casos,
      c: c.fumantes.semCafe.casos,
      d: c.fumantes.semCafe.total - c.fumantes.semCafe.casos,
    });
    return {
      c,
      bruto,
      naoFumantes,
      fumantes,
      cafeCasos,
      cafeTotal,
      semCafeCasos,
      semCafeTotal,
    };
  }

  function criarTabelaSimpson(linhas, legenda) {
    const wrap = criar('div', 'tabela-wrap');
    const tabela = criar('table', 'tabela tabela--widget');
    const caption = criar('caption', null, legenda);
    tabela.appendChild(caption);

    const thead = document.createElement('thead');
    const trCab = document.createElement('tr');
    ['Grupo', 'Infarto', 'Sem infarto', 'Total', 'Risco'].forEach((texto, i) => {
      const th = criar('th', i === 0 ? null : 'num', texto);
      th.scope = 'col';
      trCab.appendChild(th);
    });
    thead.appendChild(trCab);
    tabela.appendChild(thead);

    const tbody = document.createElement('tbody');
    linhas.forEach((linha) => {
      if (linha.grupo) {
        const trGrupo = document.createElement('tr');
        const th = criar('th', 'linha-grupo', linha.grupo);
        th.colSpan = 5;
        th.scope = 'colgroup';
        trGrupo.appendChild(th);
        tbody.appendChild(trGrupo);
        return;
      }
      const tr = document.createElement('tr');
      tr.appendChild(criar('td', null, linha.rotulo));
      tr.appendChild(criar('td', 'num', fmt(linha.casos, 0)));
      tr.appendChild(criar('td', 'num', fmt(linha.semCasos, 0)));
      tr.appendChild(criar('td', 'num', fmt(linha.total, 0)));
      tr.appendChild(criar('td', 'num', fmtPct(linha.risco * 100, 1)));
      tbody.appendChild(tr);
    });
    tabela.appendChild(tbody);
    wrap.appendChild(tabela);
    return wrap;
  }

  function renderizarTabela(d) {
    tabelaHost.innerHTML = '';
    const linha = (rotulo, casos, total, risco) => ({
      rotulo,
      casos,
      semCasos: total - casos,
      total,
      risco,
    });

    if (estado.vista === 'bruto') {
      tabelaHost.appendChild(
        criarTabelaSimpson(
          [
            linha('Café', d.cafeCasos, d.cafeTotal, d.bruto.riscoExp),
            linha('Sem café', d.semCafeCasos, d.semCafeTotal, d.bruto.riscoNaoExp),
          ],
          'Tabela bruta. Café e infarto, sem separar por tabagismo.',
        ),
      );
      medidasHost.textContent = `RR = ${fmt(d.bruto.rr, 2)} · OR = ${fmt(d.bruto.or, 2)} · RP = ${fmt(d.bruto.rp, 2)}`;
      return;
    }

    const linhas = [];
    const grupo = (titulo, c, medidas) => {
      linhas.push({ grupo: titulo });
      linhas.push(linha('Café', c.cafe.casos, c.cafe.total, medidas.riscoExp));
      linhas.push(linha('Sem café', c.semCafe.casos, c.semCafe.total, medidas.riscoNaoExp));
    };
    grupo('Não fumantes', d.c.naoFumantes, d.naoFumantes);
    grupo('Fumantes', d.c.fumantes, d.fumantes);
    tabelaHost.appendChild(
      criarTabelaSimpson(linhas, 'Tabela estratificada. Café e infarto dentro de cada grupo de tabagismo.'),
    );
    medidasHost.textContent =
      `Não fumantes: RR = ${fmt(d.naoFumantes.rr, 2)} · OR = ${fmt(d.naoFumantes.or, 2)}. ` +
      `Fumantes: RR = ${fmt(d.fumantes.rr, 2)} · OR = ${fmt(d.fumantes.or, 2)}.`;
  }

  function atualizarRR(d) {
    const valores = {
      bruto: d.bruto.rr,
      naoFumantes: d.naoFumantes.rr,
      fumantes: d.fumantes.rr,
    };
    linhasRR.forEach(({ chave, ponto, valor }) => {
      const rr = valores[chave];
      if (rr === null || !Number.isFinite(rr)) {
        ponto.style.left = '0%';
        ponto.hidden = true;
        valor.textContent = '—';
        return;
      }
      ponto.hidden = false;
      ponto.style.left = `${Math.min(100, (rr / 4) * 100)}%`;
      valor.textContent = fmt(rr, 2);
    });
    rrHost.setAttribute(
      'aria-label',
      `Razões de risco. Bruto: ${fmt(d.bruto.rr, 2)}. Não fumantes: ${fmt(d.naoFumantes.rr, 2)}. Fumantes: ${fmt(d.fumantes.rr, 2)}.`,
    );
  }

  function atualizarDag() {
    const estratificado = estado.vista === 'estratificado';
    svgDag.classList.toggle('dag--estratificado', estratificado);
    svgDag.setAttribute(
      'aria-label',
      estratificado
        ? 'Diagrama causal: tabagismo está associado ao café e ao infarto. Dentro de cada estrato de tabagismo, a seta entre café e infarto desaparece.'
        : 'Diagrama causal: tabagismo está associado ao café e ao infarto; a seta tracejada entre café e infarto mostra uma associação bruta que não é efeito causal.',
    );
    const texto = svgDag.querySelector('.dag-texto--associacao');
    if (texto) {
      texto.textContent = estratificado ? 'sem associação nos estratos' : 'associação bruta';
    }
  }

  function resumoFalado() {
    const d = dados();
    if (estado.vista === 'bruto') {
      return `Tabela bruta: razão de risco ${fmt(d.bruto.rr, 2)}. Estratificada, a razão fica em ${fmt(d.naoFumantes.rr, 2)} nos não fumantes e ${fmt(d.fumantes.rr, 2)} nos fumantes.`;
    }
    return `Estratificado por tabagismo: razão de risco ${fmt(d.naoFumantes.rr, 2)} nos não fumantes e ${fmt(d.fumantes.rr, 2)} nos fumantes.`;
  }

  function atualizar() {
    const d = dados();
    renderizarTabela(d);
    atualizarRR(d);
    atualizarDag();

    if (estado.vista === 'bruto') {
      resumo.textContent = `Sem estratificar: risco de ${fmtPct(d.bruto.riscoExp * 100, 1)} entre quem toma café e ${fmtPct(d.bruto.riscoNaoExp * 100, 1)} entre quem não toma; RR = ${fmt(d.bruto.rr, 2)}.`;
    } else {
      resumo.textContent = `Dentro de cada estrato: RR = ${fmt(d.naoFumantes.rr, 2)} nos não fumantes e ${fmt(d.fumantes.rr, 2)} nos fumantes. A associação bruta vinha da distribuição do tabagismo.`;
    }
  }

  atualizar();
}
