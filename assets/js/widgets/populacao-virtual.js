/* populacao-virtual.js — Figura 4.1.
 *
 * População fictícia de 1.024 adultos desenhada como 32 quarteirões de 32
 * pessoas (uma linha por quarteirão). O estudante sorteia amostras por
 * quatro técnicas e compara a média amostral da pressão sistólica com o
 * parâmetro populacional.
 *
 * Semente da população: fixa (20260101). Semente do sorteio: visível e
 * editável; com técnica, n e semente iguais, a amostra é idêntica.
 */

import { criar, criarControle, criarOpcoes, criarControleSemente, fmt, fmtInt, fmtPct, fmtSinal, criarTabela } from './_comum.js';
import { novoGerador, novaSemente, normalizarSemente } from '../core/rng.js';
import { anunciar, movimentoReduzido } from '../core/a11y.js';
import {
  populacaoPadrao,
  sortearComGerador,
  mediaDaAmostra,
  composicaoFaixas,
  FAIXAS,
} from './_populacao.js';

const METODOS = [
  {
    id: 'aleatoria',
    rotulo: 'Aleatória simples',
    ajuda: 'Sorteio direto na lista de 1.024 pessoas. Todas têm a mesma chance de entrar em cada amostra.',
  },
  {
    id: 'sistematica',
    rotulo: 'Sistemática',
    ajuda: 'Sorteia um ponto de partida e toma uma pessoa a cada k, percorrendo a lista em ordem.',
  },
  {
    id: 'estratificada',
    rotulo: 'Estratificada',
    ajuda: 'Sorteia dentro de cada faixa de idade, mantendo na amostra a proporção da população.',
  },
  {
    id: 'conglomerados',
    rotulo: 'Conglomerados',
    ajuda: 'Sorteia quarteirões inteiros até chegar perto de n. O n efetivo costuma não ser exato.',
  },
];

const NS = 'http://www.w3.org/2000/svg';
const LARGURA_TABULEIRO = 320;
const ALTURA_TABULEIRO = 373;
const COLUNAS = 32;


export function init(raiz, opcoes = {}) {
  raiz.innerHTML = '';

  const { pessoas, resumo } = populacaoPadrao();
  const nPedido = Number.parseInt(opcoes.n, 10);
  const nInicial =
    Number.isFinite(nPedido) && nPedido >= 20 && nPedido <= 200
      ? Math.round(nPedido / 10) * 10
      : 60;
  const estado = {
    n: nInicial,
    metodo: 'aleatoria',
    seed: normalizarSemente(opcoes.semente, 2026),
    anterior: new Set(),
  };

  const controles = criar('div', 'controles');

  const controleN = criarControle({
    id: 'amostra-n',
    rotulo: 'Tamanho pretendido · n',
    min: 20,
    max: 200,
    passo: 10,
    valor: estado.n,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} pessoas`,
    aoMudar: (v) => {
      estado.n = v;
      sortear({ animar: false, falar: false });
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controleMetodo = criarOpcoes({
    nome: 'metodo-amostragem',
    rotulo: 'Técnica de amostragem',
    opcoes: METODOS.map((m) => ({ valor: m.id, texto: m.rotulo })),
    valorInicial: estado.metodo,
    aoMudar: (valor) => {
      estado.metodo = valor;
      refletirAjuda();
      sortear({ animar: true, falar: true });
    },
  });

  const ajuda = criar('p', 'ajuda-tecnica');

  const botaoNovo = criar('button', 'botao botao--acento', 'Novo sorteio');
  botaoNovo.type = 'button';
  botaoNovo.title = 'Com a semente fixada, o mesmo sorteio é repetido.';

  const acao = criar('div', 'acao-linha');
  acao.appendChild(botaoNovo);

  const controleSemente = criarControleSemente({
    valor: estado.seed,
    aoMudar: (nova) => {
      estado.seed = nova;
      sortear({ animar: true, falar: true });
    },
  });

  const fixar = controleSemente.el.querySelector('input[type="checkbox"]');
  const refletirRotuloBotao = () => {
    botaoNovo.textContent = fixar.checked ? 'Repetir sorteio' : 'Novo sorteio';
  };
  fixar.addEventListener('change', refletirRotuloBotao);

  botaoNovo.addEventListener('click', () => {
    if (controleSemente.fixada()) {
      sortear({ animar: true, falar: true });
      return;
    }
    controleSemente.definir(novaSemente());
  });

  controles.append(controleN.el, controleMetodo.el, acao, controleSemente.el);

  const tabuleiro = criarTabuleiro(pessoas);

  const legenda = criar('div', 'legenda');
  legenda.innerHTML = `
    <span class="legenda-item"><span class="amostra-marca"></span> fora da amostra</span>
    <span class="legenda-item"><span class="amostra-marca amostra-marca--dentro"></span> sorteado nesta amostra</span>
    <span class="legenda-item">cada linha é um quarteirão, com 32 moradores</span>
  `;

  const leitura = criar('div', 'leitura leitura--quatro');

  const itemEstimativa = criar('div', 'leitura-item');
  itemEstimativa.appendChild(criar('span', 'leitura-rotulo', 'Média da amostra (mmHg)'));
  const valorEstimativa = criar('span', 'leitura-valor');
  itemEstimativa.appendChild(valorEstimativa);

  const itemPopulacao = criar('div', 'leitura-item');
  itemPopulacao.appendChild(criar('span', 'leitura-rotulo', 'Média da população (mmHg)'));
  itemPopulacao.appendChild(criar('span', 'leitura-valor', fmt(resumo.media, 1)));

  const itemDiferenca = criar('div', 'leitura-item');
  itemDiferenca.appendChild(criar('span', 'leitura-rotulo', 'Diferença amostra − população (mmHg)'));
  const valorDiferenca = criar('span', 'leitura-valor');
  itemDiferenca.appendChild(valorDiferenca);

  const itemN = criar('div', 'leitura-item');
  itemN.appendChild(criar('span', 'leitura-rotulo', 'Pessoas na amostra'));
  const valorN = criar('span', 'leitura-valor');
  const notaN = criar('span', 'leitura-nota');
  itemN.append(valorN, notaN);

  leitura.append(itemEstimativa, itemPopulacao, itemDiferenca, itemN);

  const composicao = criar('p', 'composicao');

  const tabela = criarTabela(
    [
      { texto: 'Técnica' },
      { texto: 'n pretendido', numerico: true },
      { texto: 'n sorteado', numerico: true },
      { texto: 'Média (mmHg)', numerico: true },
      { texto: 'Diferença (mmHg)', numerico: true },
    ],
  );

  tabela.tabela.setAttribute('aria-label', 'Último sorteio de cada técnica nesta página');

  const linhas = {};
  METODOS.forEach((m) => {
    const tr = document.createElement('tr');
    const celula = (texto, numerico) => {
      const td = criar('td', numerico ? 'num' : null, texto);
      tr.appendChild(td);
      return td;
    };
    const tdTecnica = celula(m.rotulo, false);
    const tecnicaN = criar('span', 'tecnica-n');
    tdTecnica.appendChild(tecnicaN);
    const tdAlvo = celula('—', true);
    const tdSorteado = celula('—', true);
    const tdMedia = celula('—', true);
    const tdDiferenca = celula('—', true);
    tabela.corpo.appendChild(tr);
    linhas[m.id] = { tr, tdTecnica, tecnicaN, tdAlvo, tdSorteado, tdMedia, tdDiferenca };
  });

  const nota = criar('p', 'nota-controlo');
  nota.textContent = 'População e atributos são fictícios, gerados com semente fixa. Os valores não vêm de pacientes reais.';

  const notaSemente = criar('p', 'nota-controlo');
  notaSemente.textContent = 'Com a semente fixada, o botão repete exatamente a mesma amostra; para sortear outra, use “nova semente” ou desmarque a opção.';

  const notaTabela = criar('p', 'nota-controlo');
  notaTabela.textContent = 'A tabela guarda o último sorteio de cada técnica nesta página. Use a mesma semente para repetir uma linha.';

  raiz.append(
    controles,
    ajuda,
    tabuleiro.svg,
    legenda,
    leitura,
    composicao,
    tabela.wrap,
    nota,
    notaSemente,
    notaTabela,
  );

  const pecas = tabuleiro.pecas;

  function refletirAjuda() {
    const metodo = METODOS.find((m) => m.id === estado.metodo);
    ajuda.textContent = metodo ? metodo.ajuda : '';
  }

  function aplicarSelecao(indices, animar) {
    const novos = new Set(indices);

    estado.anterior.forEach((indice) => {
      const peca = pecas[indice];
      if (peca) {
        peca.classList.remove('pessoa--sorteada');
        peca.style.transitionDelay = '';
      }
    });

    if (!animar || movimentoReduzido()) {
      indices.forEach((indice) => {
        const peca = pecas[indice];
        if (peca) peca.classList.add('pessoa--sorteada');
      });
    } else {
      const total = Math.max(1, indices.length);
      const passoMs = Math.min(4, 280 / total);
      indices.forEach((indice, ordem) => {
        const peca = pecas[indice];
        if (!peca) return;
        peca.style.transitionDelay = `${Math.min(320, Math.round(ordem * passoMs))}ms`;
        peca.classList.add('pessoa--sorteada');
      });
      window.setTimeout(() => {
        indices.forEach((indice) => {
          const peca = pecas[indice];
          if (peca) peca.style.transitionDelay = '';
        });
      }, 750);
    }

    estado.anterior = novos;
  }

  function atualizarLeitura(indices) {
    const mediaAmostra = mediaDaAmostra(pessoas, indices);
    const diferenca = mediaAmostra - resumo.media;
    valorEstimativa.textContent = fmt(mediaAmostra, 1);
    valorDiferenca.textContent = fmtSinal(diferenca);
    valorN.textContent = fmtInt(indices.length);

    const alvo = estado.n;
    const emConglomerados = estado.metodo === 'conglomerados';
    notaN.textContent = emConglomerados ? (indices.length !== alvo ? `alvo de ${alvo}` : '') : '';

    const comp = composicaoFaixas(pessoas, indices);
    composicao.innerHTML = '';
    composicao.appendChild(criar('span', 'rotulo', 'Composição por idade'));
    composicao.appendChild(
      document.createTextNode(
        FAIXAS.map((faixa, i) => {
          const pctAmostra = comp[i].fracao * 100;
          const pctPop = resumo.faixas[i].fracao * 100;
          return `${faixa.rotulo}: ${fmtPct(pctAmostra, 0)} (pop. ${fmtPct(pctPop, 0)})`;
        }).join(' · '),
      ),
    );

    tabuleiro.svg.setAttribute(
      'aria-label',
      `População fictícia de 1.024 adultos em 32 quarteirões. ${indices.length} pessoas sorteadas nesta amostra.`,
    );

    // tabela de técnicas
    METODOS.forEach((m) => {
      linhas[m.id].tr.classList.remove('linha-ativa');
    });
    linhas[estado.metodo].tr.classList.add('linha-ativa');

    const linha = linhas[estado.metodo];
    linha.tdAlvo.textContent = fmtInt(alvo);
    linha.tdSorteado.textContent = fmtInt(indices.length);
    linha.tdMedia.textContent = fmt(mediaAmostra, 1);
    linha.tdDiferenca.textContent = fmtSinal(diferenca);
    linha.tecnicaN.textContent =
      indices.length === alvo
        ? `n = ${fmtInt(indices.length)}`
        : `n = ${fmtInt(indices.length)} · alvo ${fmtInt(alvo)}`;

    return { mediaAmostra, diferenca, n: indices.length };
  }

  function sortear({ animar = false, falar = false } = {}) {
    const rng = novoGerador(`${estado.seed}|${estado.metodo}|${estado.n}`);
    const indices = sortearComGerador(pessoas, estado.metodo, estado.n, rng);
    const resultado = atualizarLeitura(indices);
    aplicarSelecao(indices, animar);
    estado.ultimo = { ...resultado, metodo: estado.metodo, nAlvo: estado.n };
    if (falar) anunciar(resumoFalado());
  }

  function resumoFalado() {
    const metodo = METODOS.find((m) => m.id === estado.metodo);
    const ultimo = estado.ultimo;
    const base = `${metodo.rotulo}: ${fmtInt(ultimo.n)} pessoas sorteadas`;
    const media = `, média ${fmt(ultimo.mediaAmostra, 1)} mmHg contra ${fmt(resumo.media, 1)} da população`;
    const semente = ` Semente ${estado.seed}.`;
    return `${base}${media}.${semente}`;
  }

  refletirAjuda();
  sortear({ animar: false, falar: false });
}

/**
 * Desenha o tabuleiro. Devolve { svg, pecas }, com pecas[i] apontando para
 * o elemento da pessoa de índice i.
 */
function criarTabuleiro(pessoas) {
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'tabuleiro');
  svg.setAttribute('viewBox', `0 0 ${LARGURA_TABULEIRO} ${ALTURA_TABULEIRO}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', 'População fictícia de 1.024 adultos, em 32 quarteirões de 32 pessoas.');

  const defs = document.createElementNS(NS, 'defs');
  const simbolo = document.createElementNS(NS, 'symbol');
  simbolo.setAttribute('id', 'simbolo-pessoa');
  simbolo.setAttribute('viewBox', '0 0 10 10');
  const cabeca = document.createElementNS(NS, 'circle');
  cabeca.setAttribute('cx', '5');
  cabeca.setAttribute('cy', '2.9');
  cabeca.setAttribute('r', '1.7');
  const corpo = document.createElementNS(NS, 'path');
  corpo.setAttribute('d', 'M1.7 8.9c0-2.2 1.5-3.7 3.3-3.7s3.3 1.5 3.3 3.7z');
  simbolo.append(cabeca, corpo);
  defs.appendChild(simbolo);
  svg.appendChild(defs);

  const pecas = new Array(pessoas.length);
  const alturaLinha = 11;
  const gapBairro = 3;
  let y = 0;

  for (let linha = 0; linha < 32; linha++) {
    for (let coluna = 0; coluna < COLUNAS; coluna++) {
      const pessoa = pessoas[linha * COLUNAS + coluna];
      if (!pessoa) continue;

      const uso = document.createElementNS(NS, 'use');
      uso.setAttribute('href', '#simbolo-pessoa');
      uso.setAttribute('x', String(coluna * 10 + 0.9));
      uso.setAttribute('y', String(y + 1.3));
      uso.setAttribute('width', '8.2');
      uso.setAttribute('height', '8.2');
      uso.setAttribute('class', 'pessoa');

      const titulo = document.createElementNS(NS, 'title');
      titulo.textContent = `${pessoa.sexo === 'F' ? 'Mulher' : 'Homem'}, ${pessoa.idade} anos, ${pessoa.bairro}, pressão sistólica ${pessoa.pas} mmHg`;
      uso.appendChild(titulo);

      svg.appendChild(uso);
      pecas[pessoa.i] = uso;
    }

    y += alturaLinha;
    if ((linha + 1) % 4 === 0 && linha < 31) y += gapBairro;
  }

  return { svg, pecas };
}
