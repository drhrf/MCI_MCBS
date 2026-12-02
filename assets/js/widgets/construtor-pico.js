/* construtor-pico.js — Figura 3.4.
 *
 * Monta uma estratégia de busca a partir de População, Intervenção,
 * Comparação e Desfecho. A busca principal combina P e I; C entra como
 * variação opcional; O costuma ficar fora para não restringir demais.
 */

import { criar, criarBotao } from './_comum.js';
import { anunciar } from '../core/a11y.js';

const CAMPOS = [
  {
    id: 'p',
    rotulo: 'P — População ou problema',
    dica: 'Quem você quer estudar? Ex.: adultos com hipertensão.',
    exemplo: 'adultos com hipertensão',
  },
  {
    id: 'i',
    rotulo: 'I — Intervenção ou exposição',
    dica: 'O que está sendo testado ou investigado? Ex.: atividade física supervisionada.',
    exemplo: 'atividade física supervisionada',
  },
  {
    id: 'c',
    rotulo: 'C — Comparação',
    dica: 'Comparado a quê? Pode ficar vazio em estudos descritivos.',
    exemplo: 'orientação habitual',
  },
  {
    id: 'o',
    rotulo: 'O — Desfecho',
    dica: 'O que você quer medir? Ex.: redução da pressão arterial.',
    exemplo: 'redução da pressão arterial',
  },
];

function limpar(texto) {
  return String(texto || '').replace(/"/g, '').trim();
}

function citar(texto) {
  const limpo = limpar(texto);
  return limpo ? `"${limpo}"` : '';
}

export function init(raiz) {
  raiz.innerHTML = '';

  const wrap = criar('div', 'pico');

  const intro = criar('p', 'pico-intro');
  intro.textContent =
    'PICO ajuda a transformar um tema amplo em uma pergunta pesquisável. Preencha os campos; a ferramenta monta uma sugestão de busca.';

  const form = criar('div', 'pico-form');
  const inputs = {};

  CAMPOS.forEach((campo) => {
    const bloco = criar('div', 'pico-campo');
    const label = criar('label', 'controle-rotulo', campo.rotulo);
    label.htmlFor = `pico-${campo.id}`;
    const dica = criar('p', 'pico-dica', campo.dica);
    const input = document.createElement('input');
    input.type = 'text';
    input.id = `pico-${campo.id}`;
    input.className = 'pico-input';
    input.autocomplete = 'off';
    input.placeholder = campo.exemplo;
    input.addEventListener('input', () => atualizar(false));
    bloco.append(label, dica, input);
    form.appendChild(bloco);
    inputs[campo.id] = input;
  });

  const acoes = criar('div', 'acao-linha');
  const montar = criarBotao('Montar estratégia', { classe: 'botao botao--acento' });
  const exemplo = criarBotao('Usar exemplo', { classe: 'botao botao--texto' });
  const limparCampos = criarBotao('Limpar', { classe: 'botao botao--texto' });
  acoes.append(montar, exemplo, limparCampos);

  const saida = criar('div', 'pico-saida');
  saida.setAttribute('aria-live', 'polite');

  wrap.append(intro, form, acoes, saida);
  raiz.appendChild(wrap);

  function lerCampos() {
    return {
      p: inputs.p.value,
      i: inputs.i.value,
      c: inputs.c.value,
      o: inputs.o.value,
    };
  }

  function montarTabela(valores) {
    const tabela = document.createElement('table');
    tabela.className = 'tabela pico-tabela';
    const thead = document.createElement('thead');
    const tr = document.createElement('tr');
    ['Elemento', 'Conteúdo'].forEach((texto) => {
      const th = document.createElement('th');
      th.textContent = texto;
      tr.appendChild(th);
    });
    thead.appendChild(tr);
    tabela.appendChild(thead);
    const tbody = document.createElement('tbody');
    CAMPOS.forEach((campo) => {
      const linha = document.createElement('tr');
      const rotulo = document.createElement('th');
      rotulo.scope = 'row';
      rotulo.textContent = campo.rotulo.split(' — ')[0];
      const valor = document.createElement('td');
      valor.textContent = limpar(valores[campo.id]) || '—';
      linha.append(rotulo, valor);
      tbody.appendChild(linha);
    });
    tabela.appendChild(tbody);
    return tabela;
  }

  function atualizar(anunciarMudanca = false) {
    const valores = lerCampos();
    saida.innerHTML = '';

    const p = citar(valores.p);
    const i = citar(valores.i);
    const c = citar(valores.c);

    if (!p || !i) {
      const aviso = criar('p', 'pico-aviso');
      aviso.textContent = 'Preencha pelo menos a população (P) e a intervenção (I) para montar a busca.';
      saida.appendChild(aviso);
      if (anunciarMudanca) anunciar(aviso.textContent);
      return;
    }

    const principal = `(${p}) AND (${i})`;
    const comComparacao = c ? `(${p}) AND (${i}) AND (${c})` : '';

    const titulo = criar('p', 'rotulo', 'Estratégia sugerida');
    const blocoPrincipal = criar('div', 'pico-estrategia');
    blocoPrincipal.appendChild(criar('p', 'pico-estrategia-rotulo', 'Busca principal (P + I)'));
    const codigo = criar('code', 'pico-string', principal);
    blocoPrincipal.appendChild(codigo);

    const link = document.createElement('a');
    link.className = 'botao botao--acento';
    link.href = `https://pubmed.ncbi.nlm.nih.gov/?term=${encodeURIComponent(principal)}`;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = 'Abrir no PubMed';
    blocoPrincipal.appendChild(link);
    saida.append(titulo, blocoPrincipal);

    if (comComparacao) {
      const blocoC = criar('div', 'pico-estrategia');
      blocoC.appendChild(criar('p', 'pico-estrategia-rotulo', 'Variação com a comparação'));
      blocoC.appendChild(criar('code', 'pico-string', comComparacao));
      saida.appendChild(blocoC);
    }

    const tabelaTitulo = criar('p', 'rotulo', 'Resumo PICO');
    saida.appendChild(tabelaTitulo);
    saida.appendChild(montarTabela(valores));

    const nota = criar('p', 'nota-controlo');
    nota.textContent =
      limpar(valores.o)
        ? 'O desfecho não entrou na string principal. Incluí-lo pode restringir demais a busca; muitas bases recuperam melhor com P e I e permitem filtrar o desfecho na leitura.'
        : 'O desfecho pode ficar fora da string principal para não restringir demais a busca. Use-o para avaliar os artigos recuperados.';
    saida.appendChild(nota);

    const sinonimos = criar('p', 'nota-controlo');
    sinonimos.textContent =
      'Para cada elemento, reúna sinônimos com OR antes de cruzar os elementos com AND. No PubMed, os termos MeSH e os filtros de tipo de estudo ajudam a refinar.';
    saida.appendChild(sinonimos);

    if (anunciarMudanca) {
      anunciar(`Busca montada: ${principal}.`);
    }
  }

  montar.addEventListener('click', () => atualizar(true));

  exemplo.addEventListener('click', () => {
    CAMPOS.forEach((campo) => {
      inputs[campo.id].value = campo.exemplo;
    });
    atualizar(true);
  });

  limparCampos.addEventListener('click', () => {
    CAMPOS.forEach((campo) => {
      inputs[campo.id].value = '';
    });
    atualizar(false);
    anunciar('Campos limpos.');
    inputs.p.focus();
  });

  atualizar(false);
}
