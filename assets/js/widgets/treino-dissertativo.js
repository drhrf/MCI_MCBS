/* treino-dissertativo.js — Figura 14.4.
 *
 * Questões dissertativas de treino para a AV 3, lidas de
 * data/dissertativas.json. O estudante escreve a resposta, compara com os
 * pontos esperados, marca o que contemplou e, se quiser, lê uma
 * resposta-modelo. Rascunhos e marcações ficam no localStorage do navegador,
 * protegidos por try/catch, sem envio para servidor.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';
import { armazenamentoDisponivel } from '../core/progress.js';

const CHAVE = 'mci.dissertativas.v1';

const NOMES = {
  1: 'Conhecimento e método',
  2: 'Ética em pesquisa',
  3: 'Pesquisa e busca',
  4: 'População e amostra',
  5: 'Fontes de dados',
  6: 'Variáveis e viés',
  7: 'Tendência central',
  8: 'Dispersão',
  9: 'Frequência e associação',
  10: 'Visualização de dados',
  11: 'Probabilidade e distribuições',
  12: 'Sistemas de saúde e prontuário',
  13: 'Introdução ao R',
};

/* ---------- Armazenamento ---------- */

function vazio() {
  return { versao: 1, respostas: {}, pontos: {}, comparadas: {}, ultima: null };
}

function ler() {
  try {
    const dados = JSON.parse(localStorage.getItem(CHAVE) || 'null');
    if (!dados || typeof dados !== 'object') return vazio();
    const objeto = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
    return {
      versao: 1,
      respostas: objeto(dados.respostas),
      pontos: objeto(dados.pontos),
      comparadas: objeto(dados.comparadas),
      ultima: typeof dados.ultima === 'string' ? dados.ultima : null,
    };
  } catch (e) {
    return vazio();
  }
}

function gravar(dados) {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
    return true;
  } catch (e) {
    return false;
  }
}

/* ---------- Texto ---------- */

/** Converte trechos entre crases em <code>, sem interpretar HTML. */
function comCodigo(texto) {
  const fragmento = document.createDocumentFragment();
  String(texto || '').split(/`([^`]+)`/).forEach((parte, i) => {
    if (!parte) return;
    if (i % 2 === 1) fragmento.appendChild(criar('code', null, parte));
    else fragmento.appendChild(document.createTextNode(parte));
  });
  return fragmento;
}

function contarPalavras(texto) {
  const limpo = String(texto || '').trim();
  return limpo ? limpo.split(/\s+/).length : 0;
}

function listarAulas(aulas) {
  if (aulas.length === 1) return `Aula ${aulas[0]}`;
  const ordenadas = aulas.slice().sort((a, b) => a - b);
  return `Aulas ${ordenadas.slice(0, -1).join(', ')} e ${ordenadas[ordenadas.length - 1]}`;
}

/** "aula-03.html#sec-3-2" → "Aula 3, seção 3.2". */
function rotuloSecao(href) {
  const achado = String(href).match(/aula-(\d+)\.html#sec-(\d+)-(\d+)/);
  if (!achado) return href;
  return `Aula ${Number(achado[1])}, seção ${achado[2]}.${achado[3]}`;
}

function validar(questao) {
  return (
    questao &&
    typeof questao.id === 'string' &&
    typeof questao.enunciado === 'string' &&
    Array.isArray(questao.aulas) &&
    questao.aulas.length > 0 &&
    Array.isArray(questao.pontos) &&
    questao.pontos.length > 0 &&
    typeof questao.modelo === 'string'
  );
}

export async function init(raiz) {
  raiz.innerHTML = '';
  const podeSalvar = armazenamentoDisponivel();
  let estado = ler();
  let questoes = [];

  try {
    const resposta = await fetch(new URL('../../../data/dissertativas.json', import.meta.url));
    if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
    const dados = await resposta.json();
    questoes = (dados.questoes || []).filter(validar);
  } catch (erro) {
    console.error('Treino dissertativo: não foi possível carregar as questões.', erro);
  }

  if (questoes.length === 0) {
    raiz.appendChild(
      criar('p', 'widget-erro', 'Não foi possível carregar as questões dissertativas. Recarregue a página.'),
    );
    return;
  }

  const wrap = criar('div', 'dissertativas');

  /* Controles */
  const controles = criar('div', 'controles dissertativas-controles');
  const linha = criar('div', 'controles-linha dissertativas-filtros');

  const grupoFiltro = criar('div', 'controle-grupo');
  const labelFiltro = criar('label', 'controle-rotulo', 'Aula');
  labelFiltro.htmlFor = 'diss-filtro';
  const selectFiltro = document.createElement('select');
  selectFiltro.id = 'diss-filtro';
  selectFiltro.className = 'banco-select';
  const adicionarOpcao = (select, valor, texto) => {
    const o = document.createElement('option');
    o.value = valor;
    o.textContent = texto;
    select.appendChild(o);
    return o;
  };
  adicionarOpcao(selectFiltro, 'todas', `Todas as aulas (${questoes.length})`);
  const numerosAulas = [...new Set(questoes.flatMap((q) => q.aulas))].sort((a, b) => a - b);
  numerosAulas.forEach((n) => {
    const total = questoes.filter((q) => q.aulas.includes(n)).length;
    adicionarOpcao(selectFiltro, String(n), `Aula ${n} — ${NOMES[n] || 'Aula'} (${total})`);
  });
  const integradoras = questoes.filter((q) => q.aulas.length > 1).length;
  if (integradoras > 0) {
    adicionarOpcao(selectFiltro, 'integracao', `Integração entre aulas (${integradoras})`);
  }
  grupoFiltro.append(labelFiltro, selectFiltro);

  const grupoQuestao = criar('div', 'controle-grupo');
  const labelQuestao = criar('label', 'controle-rotulo', 'Questão');
  labelQuestao.htmlFor = 'diss-questao';
  const selectQuestao = document.createElement('select');
  selectQuestao.id = 'diss-questao';
  selectQuestao.className = 'banco-select';
  grupoQuestao.append(labelQuestao, selectQuestao);
  linha.append(grupoFiltro, grupoQuestao);

  const navegacao = criar('div', 'acao-linha');
  const anterior = criarBotao('Anterior', { classe: 'botao' });
  const proxima = criarBotao('Próxima', { classe: 'botao' });
  const progresso = criar('p', 'banco-status dissertativas-progresso');
  navegacao.append(anterior, proxima, progresso);
  controles.append(linha, navegacao);

  /* Questão */
  const artigo = criar('div', 'dissertativas-questao');
  const cabecalho = criar('p', 'rotulo dissertativas-cabecalho');
  const enunciado = criar('p', 'dissertativas-enunciado');
  const labelResposta = criar('label', 'controle-rotulo dissertativas-rotulo', 'Sua resposta');
  labelResposta.htmlFor = 'diss-resposta';
  const campo = document.createElement('textarea');
  campo.id = 'diss-resposta';
  campo.className = 'dissertativas-campo';
  campo.rows = 8;
  campo.spellcheck = true;
  campo.setAttribute('aria-describedby', 'diss-contagem');
  const contagem = criar('p', 'banco-status dissertativas-contagem');
  contagem.id = 'diss-contagem';

  const acoes = criar('div', 'acao-linha');
  const comparar = criarBotao('Comparar com os pontos esperados', { classe: 'botao botao--acento' });
  const apagar = criarBotao('Apagar resposta', { classe: 'botao botao--texto' });
  acoes.append(comparar, apagar);

  const aviso = criar('p', 'dissertativas-aviso');
  aviso.hidden = true;

  const correcao = criar('div', 'dissertativas-correcao');
  correcao.hidden = true;

  artigo.append(cabecalho, enunciado, labelResposta, campo, contagem, acoes, aviso, correcao);

  const nota = criar(
    'p',
    'nota-controlo',
    podeSalvar
      ? 'O rascunho e as marcações ficam salvos só neste navegador. Nada é enviado ao professor nem a servidor.'
      : 'Este navegador não permite salvar: o rascunho se perde ao recarregar a página.',
  );

  wrap.append(controles, artigo, nota);
  raiz.appendChild(wrap);

  /* ---------- Estado da tela ---------- */

  let lista = [];
  let atual = null;
  let confirmarVazio = false;
  let confirmarApagar = null;
  let salvarAgendado = null;

  function filtrar() {
    const filtro = selectFiltro.value;
    if (filtro === 'todas') return questoes;
    if (filtro === 'integracao') return questoes.filter((q) => q.aulas.length > 1);
    const n = Number(filtro);
    return questoes.filter((q) => q.aulas.includes(n));
  }

  /** Rótulo curto para a lista: o cabeçalho da questão traz os detalhes. */
  function rotuloOpcao(questao, indice) {
    const marcados = estado.pontos[questao.id];
    const comparada = estado.comparadas[questao.id];
    let sufixo = '';
    if (comparada && Array.isArray(marcados)) {
      sufixo = ` · ${marcados.length}/${questao.pontos.length}`;
    } else if ((estado.respostas[questao.id] || '').trim()) {
      sufixo = ' · rascunho';
    }
    const origem = questao.aulas.length > 1 ? 'integração' : `Aula ${questao.aulas[0]}`;
    return `${indice + 1}. ${questao.tema} (${origem})${sufixo}`;
  }

  function textoCabecalho() {
    const indice = lista.indexOf(atual);
    const partes = [`Questão ${indice + 1} de ${lista.length}`, listarAulas(atual.aulas)];
    const marcados = estado.pontos[atual.id];
    if (estado.comparadas[atual.id] && Array.isArray(marcados)) {
      partes.push(`última comparação: ${marcados.length} de ${atual.pontos.length} pontos`);
    }
    return partes.join(' · ');
  }

  function montarLista(preferido) {
    lista = filtrar();
    selectQuestao.innerHTML = '';
    lista.forEach((q, i) => adicionarOpcao(selectQuestao, q.id, rotuloOpcao(q, i)));
    const alvo = lista.find((q) => q.id === preferido) || lista[0];
    selectQuestao.value = alvo.id;
    mostrar(alvo.id);
  }

  function atualizarOpcoes() {
    [...selectQuestao.options].forEach((opcao, i) => {
      opcao.textContent = rotuloOpcao(lista[i], i);
    });
    const comparadas = questoes.filter((q) => estado.comparadas[q.id]).length;
    progresso.textContent = `Você já comparou ${fmtInt(comparadas)} de ${fmtInt(questoes.length)} questões.`;
  }

  function atualizarContagem() {
    const palavras = contarPalavras(campo.value);
    const salvo = podeSalvar && campo.value.trim() ? ' · rascunho salvo neste navegador' : '';
    contagem.textContent = `${fmtInt(palavras)} ${palavras === 1 ? 'palavra' : 'palavras'}${salvo}`;
  }

  function salvarRascunho() {
    if (!atual || !podeSalvar) return;
    const texto = campo.value;
    if (texto.trim()) estado.respostas[atual.id] = texto;
    else delete estado.respostas[atual.id];
    gravar(estado);
    atualizarOpcoes();
  }

  function mostrar(id) {
    if (salvarAgendado) {
      window.clearTimeout(salvarAgendado);
      salvarAgendado = null;
      salvarRascunho();
    }
    atual = lista.find((q) => q.id === id) || lista[0];
    const indice = lista.indexOf(atual);
    estado.ultima = atual.id;
    if (podeSalvar) gravar(estado);

    cabecalho.textContent = textoCabecalho();
    enunciado.innerHTML = '';
    enunciado.appendChild(comCodigo(atual.enunciado));
    campo.value = estado.respostas[atual.id] || '';
    atualizarContagem();

    confirmarVazio = false;
    cancelarApagar();
    aviso.hidden = true;
    correcao.hidden = true;
    correcao.innerHTML = '';
    const comparadaAntes = estado.comparadas[atual.id];
    comparar.textContent = comparadaAntes ? 'Comparar de novo' : 'Comparar com os pontos esperados';

    anterior.disabled = indice <= 0;
    proxima.disabled = indice >= lista.length - 1;
    atualizarOpcoes();
  }

  function mostrarCorrecao() {
    correcao.innerHTML = '';
    const titulo = criar('p', 'rotulo', 'Pontos esperados');
    titulo.id = 'diss-pontos-titulo';
    const instrucao = criar(
      'p',
      'nota-controlo',
      'Releia sua resposta e marque os pontos que ela contempla. A marcação é sua: serve para localizar o que falta, não para dar nota.',
    );

    const grupo = criar('div', 'dissertativas-pontos');
    grupo.setAttribute('role', 'group');
    grupo.setAttribute('aria-labelledby', 'diss-pontos-titulo');
    const marcados = new Set(estado.pontos[atual.id] || []);
    const caixas = atual.pontos.map((ponto, i) => {
      const rotulo = criar('label', 'dissertativas-ponto');
      const caixa = document.createElement('input');
      caixa.type = 'checkbox';
      caixa.value = String(i);
      caixa.checked = marcados.has(i);
      const texto = criar('span');
      texto.appendChild(comCodigo(ponto));
      rotulo.append(caixa, texto);
      grupo.appendChild(rotulo);
      return caixa;
    });

    const placar = criar('p', 'dissertativas-placar');
    placar.setAttribute('aria-live', 'polite');
    const refletirPlacar = () => {
      const n = caixas.filter((c) => c.checked).length;
      placar.textContent = n === atual.pontos.length
        ? `${n} de ${atual.pontos.length} pontos marcados. A resposta cobre o essencial.`
        : `${n} de ${atual.pontos.length} pontos marcados. Os que faltaram indicam o que revisar.`;
    };
    grupo.addEventListener('change', () => {
      estado.pontos[atual.id] = caixas.filter((c) => c.checked).map((c) => Number(c.value));
      if (podeSalvar) gravar(estado);
      refletirPlacar();
      atualizarOpcoes();
      cabecalho.textContent = textoCabecalho();
    });
    refletirPlacar();

    const modelo = document.createElement('details');
    modelo.className = 'dissertativas-modelo';
    const resumo = document.createElement('summary');
    resumo.textContent = 'Ver uma resposta-modelo';
    const textoModelo = criar('p');
    textoModelo.appendChild(comCodigo(atual.modelo));
    const avisoModelo = criar(
      'p',
      'nota-controlo',
      'Uma resposta possível, não a única. Outras redações valem se cobrirem os mesmos pontos com correção.',
    );
    modelo.append(resumo, textoModelo, avisoModelo);

    const secoes = criar('p', 'dissertativas-secoes');
    secoes.appendChild(document.createTextNode('Para revisar: '));
    (atual.secoes || []).forEach((href, i) => {
      if (i > 0) secoes.appendChild(document.createTextNode(i === atual.secoes.length - 1 ? ' e ' : ', '));
      const link = criar('a', null, rotuloSecao(href));
      link.href = new URL(href, window.location.href).href;
      secoes.appendChild(link);
    });
    secoes.appendChild(document.createTextNode('.'));

    correcao.append(titulo, instrucao, grupo, placar, modelo);
    if ((atual.secoes || []).length > 0) correcao.appendChild(secoes);
    correcao.hidden = false;

    estado.comparadas[atual.id] = new Date().toISOString().slice(0, 10);
    if (!Array.isArray(estado.pontos[atual.id])) estado.pontos[atual.id] = [];
    if (podeSalvar) gravar(estado);
    comparar.textContent = 'Comparar de novo';
    atualizarOpcoes();
    cabecalho.textContent = textoCabecalho();
    anunciar(`Pontos esperados: ${atual.pontos.length}. Marque os que sua resposta contempla.`);
    focar(titulo);
  }

  /* ---------- Eventos ---------- */

  selectFiltro.addEventListener('change', () => {
    montarLista(atual?.id);
    anunciar(`${lista.length} ${lista.length === 1 ? 'questão' : 'questões'} neste filtro.`);
  });

  selectQuestao.addEventListener('change', () => {
    mostrar(selectQuestao.value);
    anunciar(cabecalho.textContent);
  });

  const irPara = (passo) => {
    const indice = lista.indexOf(atual) + passo;
    if (indice < 0 || indice >= lista.length) return;
    selectQuestao.value = lista[indice].id;
    mostrar(lista[indice].id);
    anunciar(`${cabecalho.textContent}. ${atual.tema}.`);
    if (passo < 0 && anterior.disabled) focar(proxima);
    if (passo > 0 && proxima.disabled) focar(anterior);
  };
  anterior.addEventListener('click', () => irPara(-1));
  proxima.addEventListener('click', () => irPara(1));

  campo.addEventListener('input', () => {
    atualizarContagem();
    if (confirmarVazio && campo.value.trim()) {
      confirmarVazio = false;
      aviso.hidden = true;
      comparar.textContent = estado.comparadas[atual.id] ? 'Comparar de novo' : 'Comparar com os pontos esperados';
    }
    if (salvarAgendado) window.clearTimeout(salvarAgendado);
    salvarAgendado = window.setTimeout(() => {
      salvarAgendado = null;
      salvarRascunho();
    }, 400);
  });

  comparar.addEventListener('click', () => {
    if (!campo.value.trim() && !confirmarVazio) {
      confirmarVazio = true;
      aviso.textContent =
        'Você ainda não escreveu nada. Tentar responder antes de ver os pontos é o que fixa o conteúdo; se preferir, clique de novo para ver os pontos assim mesmo.';
      aviso.hidden = false;
      comparar.textContent = 'Ver os pontos assim mesmo';
      anunciar(aviso.textContent);
      return;
    }
    confirmarVazio = false;
    aviso.hidden = true;
    if (salvarAgendado) {
      window.clearTimeout(salvarAgendado);
      salvarAgendado = null;
      salvarRascunho();
    }
    mostrarCorrecao();
  });

  function cancelarApagar() {
    if (confirmarApagar) window.clearTimeout(confirmarApagar);
    confirmarApagar = null;
    apagar.textContent = 'Apagar resposta';
  }

  apagar.addEventListener('click', () => {
    if (!campo.value.trim()) {
      anunciar('Não há resposta para apagar.');
      return;
    }
    if (!confirmarApagar) {
      apagar.textContent = 'Confirmar: apagar a resposta';
      anunciar('Clique de novo para apagar o texto desta questão.');
      confirmarApagar = window.setTimeout(cancelarApagar, 6000);
      return;
    }
    cancelarApagar();
    campo.value = '';
    salvarRascunho();
    atualizarContagem();
    anunciar('Resposta apagada.');
    focar(campo);
  });
  apagar.addEventListener('blur', cancelarApagar);

  montarLista(estado.ultima);
}
