/* _comum.js — peças reutilizadas pelos widgets.
 *
 * Cria controles de instrumento (slider, semente, opções) e formatadores
 * em pt-BR. Não é um widget: o nome começa com _ e não é carregado pelo HTML.
 */

import { anunciar } from '../core/a11y.js';
import { normalizarSemente, novaSemente } from '../core/rng.js';

const formatoNumero = (casas) =>
  new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });

/* Negativos com o sinal de menos tipográfico (−), como no texto das aulas; um
 * valor que arredonda para zero sai sem sinal. */
export function fmt(valor, casas = 1) {
  if (Math.abs(valor) < 0.5 * 10 ** -casas) return formatoNumero(casas).format(0);
  return formatoNumero(casas).format(valor).replace('-', '−');
}

export function fmtInt(valor) {
  return formatoNumero(0).format(Math.round(valor));
}

export function fmtPct(valor, casas = 1) {
  return `${fmt(valor, casas)}%`;
}

/** Diferença com sinal explícito e menos tipográfico: +1,3 / −0,4 / 0,0. */
export function fmtSinal(valor, casas = 1) {
  if (Math.abs(valor) < 0.5 * 10 ** -casas) return fmt(0, casas);
  return `${valor > 0 ? '+' : '−'}${fmt(Math.abs(valor), casas)}`;
}

let contadorIds = 0;

function proximoId(prefixo) {
  contadorIds += 1;
  return `${prefixo}-${contadorIds}`;
}

export function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

/**
 * Slider com rótulo, valor visível e aria-valuetext.
 * Devolve { el, input, valorEl, atualizar() }.
 */
export function criarControle({
  id,
  rotulo,
  min,
  max,
  passo = 1,
  valor,
  formatar,
  aria,
  sufixo = '',
  aoMudar,
  aoConfirmar,
}) {
  const identificador = id || proximoId('controle');
  const formatarValor = formatar || ((v) => fmt(v, passo < 1 ? 1 : 0));
  const formatarAria = aria || ((v) => `${formatarValor(v)}${sufixo ? ` ${sufixo}` : ''}`);

  const el = criar('div', 'controle');
  const label = criar('label', 'controle-rotulo', rotulo);
  label.htmlFor = identificador;

  const input = document.createElement('input');
  input.type = 'range';
  input.id = identificador;
  input.min = String(min);
  input.max = String(max);
  input.step = String(passo);
  input.value = String(valor);

  const valorEl = criar('span', 'valor-controle');

  const refletir = () => {
    const v = Number(input.value);
    valorEl.textContent = formatarValor(v);
    input.setAttribute('aria-valuetext', formatarAria(v));
  };

  input.addEventListener('input', () => {
    refletir();
    if (aoMudar) aoMudar(Number(input.value));
  });

  input.addEventListener('change', () => {
    if (aoConfirmar) aoConfirmar(Number(input.value));
  });

  el.append(label, input, valorEl);
  refletir();

  return { el, input, valorEl, atualizar: refletir };
}

/**
 * Grupo de opções com rádio (aparência de tecla de instrumento).
 * Devolve { el, valor(), opcoes }.
 */
export function criarOpcoes({ nome, rotulo, opcoes, valorInicial, aoMudar }) {
  const idRotulo = proximoId('grupo');
  const el = criar('div', 'controle-grupo');
  const label = criar('span', 'controle-rotulo', rotulo);
  label.id = idRotulo;

  const grupo = criar('div', 'opcoes');
  grupo.setAttribute('role', 'radiogroup');
  grupo.setAttribute('aria-labelledby', idRotulo);

  const name = nome || proximoId('opcao');
  const inputs = [];

  opcoes.forEach((opcao) => {
    const rotuloOpcao = criar('label', 'opcao');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = opcao.valor;
    if (`${opcao.valor}` === `${valorInicial}`) input.checked = true;
    const texto = criar('span', null, opcao.texto);
    rotuloOpcao.append(input, texto);
    grupo.appendChild(rotuloOpcao);
    inputs.push(input);
  });

  grupo.addEventListener('change', (evento) => {
    if (evento.target.matches('input[type="radio"]') && aoMudar) {
      aoMudar(evento.target.value);
    }
  });

  el.append(label, grupo);

  return {
    el,
    inputs,
    valor() {
      const marcado = inputs.find((i) => i.checked);
      return marcado ? marcado.value : null;
    },
  };
}

/**
 * Controle de semente: campo numérico, botão "nova semente" e opção de fixar.
 * Devolve { el, atual(), fixada(), definir(n) }.
 */
export function criarControleSemente({ valor = 2026, aoMudar } = {}) {
  const id = proximoId('semente');
  const el = criar('div', 'semente');

  const label = criar('label', null, 'Semente');
  label.htmlFor = id;

  const campo = document.createElement('input');
  campo.type = 'number';
  campo.id = id;
  campo.className = 'semente-campo';
  campo.inputMode = 'numeric';
  campo.min = '1';
  campo.max = '9999999';
  campo.step = '1';
  campo.value = String(normalizarSemente(valor));

  const botaoNova = criar('button', 'botao', 'nova semente');
  botaoNova.type = 'button';

  const rotuloFixar = criar('label', 'rotulo-fixar');
  const fixar = document.createElement('input');
  fixar.type = 'checkbox';
  const textoFixar = document.createElement('span');
  textoFixar.textContent = 'fixar semente';
  rotuloFixar.append(fixar, textoFixar);
  rotuloFixar.title = 'Com a semente fixada, a semente fica travada e os sorteios são reproduzíveis.';

  const notificar = (novoValor) => {
    if (aoMudar) aoMudar(novoValor);
  };

  campo.addEventListener('change', () => {
    const normalizado = normalizarSemente(campo.value, Number(campo.value) || 2026);
    campo.value = String(normalizado);
    notificar(normalizado);
  });

  botaoNova.addEventListener('click', () => {
    const semente = novaSemente();
    campo.value = String(semente);
    anunciar(`Nova semente: ${semente}.`);
    notificar(semente);
  });

  fixar.addEventListener('change', () => {
    campo.disabled = fixar.checked;
    botaoNova.disabled = fixar.checked;
  });

  el.append(label, campo, botaoNova, rotuloFixar);

  return {
    el,
    atual() {
      return normalizarSemente(campo.value);
    },
    fixada() {
      return fixar.checked;
    },
    definir(nova) {
      campo.value = String(normalizarSemente(nova));
      notificar(Number(campo.value));
    },
  };
}

/**
 * Observa a largura de um elemento e chama o desenho de novo quando ela muda.
 * Devolve a largura atual.
 */
export function observarLargura(elemento, redesenhar) {
  let largura = Math.max(0, Math.floor(elemento.clientWidth));
  let pendente = false;

  const agendar = () => {
    if (pendente) return;
    pendente = true;
    window.requestAnimationFrame(() => {
      pendente = false;
      const nova = Math.max(0, Math.floor(elemento.clientWidth));
      if (nova !== largura) {
        largura = nova;
        redesenhar(largura);
      }
    });
  };

  if ('ResizeObserver' in window) {
    const observador = new ResizeObserver(agendar);
    observador.observe(elemento);
  } else {
    window.addEventListener('resize', agendar);
  }

  return largura;
}

/** Cria uma tabela com classes do site. */
export function criarTabela(cabecalhos, linhas = []) {
  const wrap = criar('div', 'tabela-wrap');
  const tabela = criar('table', 'tabela tabela--widget');
  const thead = document.createElement('thead');
  const tr = document.createElement('tr');
  cabecalhos.forEach((cab) => {
    const th = document.createElement('th');
    th.textContent = cab.texto;
    if (cab.numerico) th.classList.add('num');
    tr.appendChild(th);
  });
  thead.appendChild(tr);
  tabela.appendChild(thead);

  const tbody = document.createElement('tbody');
  linhas.forEach((linha) => {
    const trCorpo = document.createElement('tr');
    linha.forEach((celula, indice) => {
      const td = document.createElement('td');
      td.textContent = celula;
      if (cabecalhos[indice]?.numerico) td.classList.add('num');
      trCorpo.appendChild(td);
    });
    tbody.appendChild(trCorpo);
  });
  tabela.appendChild(tbody);
  wrap.appendChild(tabela);
  return { wrap, tabela, corpo: tbody };
}


/** Atalho para criar um botão. */
export function criarBotao(texto, { classe = 'botao', tipo = 'button', titulo } = {}) {
  const botao = criar('button', classe, texto);
  botao.type = tipo;
  if (titulo) botao.title = titulo;
  return botao;
}

/**
 * Bloco de leituras numéricas. `itens` é uma lista de
 * { chave, rotulo, inicial, nota }.
 * Devolve { el, valores, notas, definir(chave, texto) }.
 */
export function criarLeitura(itens, { classe = 'leitura' } = {}) {
  const el = criar('div', classe);
  const valores = {};
  const notas = {};
  itens.forEach((item) => {
    const caixa = criar('div', 'leitura-item');
    caixa.appendChild(criar('span', 'leitura-rotulo', item.rotulo));
    const valor = criar('span', 'leitura-valor', item.inicial === undefined ? '—' : item.inicial);
    caixa.appendChild(valor);
    const nota = criar('span', 'leitura-nota', item.nota || '');
    caixa.appendChild(nota);
    el.appendChild(caixa);
    valores[item.chave] = valor;
    notas[item.chave] = nota;
  });
  return {
    el,
    valores,
    notas,
    definir(chave, texto) {
      if (valores[chave]) valores[chave].textContent = texto;
    },
    definirNota(chave, texto) {
      if (notas[chave]) notas[chave].textContent = texto;
    },
  };
}

/** Atalho para criar o parágrafo de "o que observar" interno ao widget. */
export function criarNota(texto) {
  return criar('p', 'nota-controlo', texto);
}
