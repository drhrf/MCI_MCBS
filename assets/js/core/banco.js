/* banco.js — regras do banco de questões das revisões (Aula 14 de MC I e
 * Aula 10 de MC II).
 *
 * Identificadores estáveis das questões, seleção com semente e filtros,
 * correção do modo prova e histórico salvo no navegador. Nada aqui toca no
 * DOM: as funções puras são conferidas pelo Node em
 * tools/conferir_valores_fase5.mjs. O histórico fica em localStorage, sempre
 * protegido por try/catch, e nunca sai do navegador do estudante. Cada
 * disciplina tem a sua chave (core/revisao.js); sem chave, vale a de MC I.
 */

import { novoGerador } from './rng.js';

const CHAVE_PADRAO = 'mci.banco.v1';
const MAX_SESSOES = 20;

export const CRITERIOS = ['todas', 'erradas', 'novas'];

/** FNV-1a de 32 bits, escrito em base 36. */
function resumoTexto(texto) {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36);
}

/**
 * Identificador estável de uma questão: depende da aula e do enunciado, não
 * da posição no arquivo. Reordenar um quiz não apaga o histórico; reescrever
 * o enunciado cria uma questão nova, o que é o comportamento desejado.
 */
export function idQuestao(aula, enunciado) {
  const numero = String(aula).padStart(2, '0');
  const texto = String(enunciado || '').normalize('NFC').replace(/\s+/g, ' ').trim();
  return `a${numero}-${resumoTexto(texto)}`;
}

/** Índice da alternativa correta (ou −1 se o dado estiver malformado). */
export function indiceCorreta(questao) {
  return (questao?.alternativas || []).findIndex((a) => a.correta);
}

/**
 * Restringe as questões pelo histórico.
 * - todas: sem restrição;
 * - erradas: a última resposta registrada foi errada (ou em branco);
 * - novas: nunca respondidas neste navegador.
 */
export function filtrarPorCriterio(questoes, criterio, historico) {
  const registros = historico?.questoes || {};
  if (criterio === 'erradas') {
    return questoes.filter((q) => registros[q.id] && registros[q.id].ultima === false);
  }
  if (criterio === 'novas') {
    return questoes.filter((q) => !registros[q.id]);
  }
  return questoes.slice();
}

/**
 * Sorteia até `quantidade` questões com a semente dada. A chamada repete a
 * da versão anterior do banco: a mesma semente e o mesmo conjunto de entrada
 * produzem a mesma seleção.
 */
export function sortearQuestoes(questoes, { quantidade, semente }) {
  const embaralhadas = novoGerador(`banco|${semente}`).embaralhar(questoes);
  return embaralhadas.slice(0, Math.max(0, Math.min(quantidade, embaralhadas.length)));
}

/**
 * Corrige o modo prova. `respostas[i]` é o índice escolhido na questão i, ou
 * null quando ficou em branco. Questões em branco contam como não acertadas.
 */
export function corrigirProva(questoes, respostas) {
  const itens = questoes.map((questao, i) => {
    const correta = indiceCorreta(questao);
    const escolhida = Number.isInteger(respostas[i]) ? respostas[i] : null;
    let situacao = 'branco';
    if (escolhida !== null) situacao = escolhida === correta ? 'certa' : 'errada';
    return { questao, escolhida, correta, situacao };
  });
  const contar = (situacao) => itens.filter((item) => item.situacao === situacao).length;
  return {
    itens,
    total: itens.length,
    acertos: contar('certa'),
    erradas: contar('errada'),
    brancos: contar('branco'),
  };
}

/* ---------- Histórico (funções puras) ---------- */

export function historicoVazio() {
  return { versao: 1, questoes: {}, sessoes: [] };
}

function normalizarHistorico(dados) {
  if (!dados || typeof dados !== 'object') return historicoVazio();
  const questoes = dados.questoes && typeof dados.questoes === 'object' && !Array.isArray(dados.questoes)
    ? dados.questoes
    : {};
  const sessoes = Array.isArray(dados.sessoes) ? dados.sessoes.slice(-MAX_SESSOES) : [];
  return { versao: 1, questoes, sessoes };
}

/**
 * Aplica uma lista de respostas { id, acertou } ao histórico e devolve uma
 * cópia. Cada questão guarda tentativas, acertos, o resultado da última
 * tentativa e a data.
 */
export function aplicarRespostas(historico, respostas, data) {
  const base = normalizarHistorico(historico);
  const novo = { versao: 1, questoes: { ...base.questoes }, sessoes: base.sessoes.slice() };
  respostas.forEach(({ id, acertou }) => {
    if (!id) return;
    const anterior = novo.questoes[id] || {};
    novo.questoes[id] = {
      tentativas: (Number(anterior.tentativas) || 0) + 1,
      acertos: (Number(anterior.acertos) || 0) + (acertou ? 1 : 0),
      ultima: Boolean(acertou),
      data,
    };
  });
  return novo;
}

/** Acrescenta o resumo de uma sessão, mantendo só as mais recentes. */
export function aplicarSessao(historico, sessao) {
  const base = normalizarHistorico(historico);
  const sessoes = [...base.sessoes, sessao].slice(-MAX_SESSOES);
  return { versao: 1, questoes: { ...base.questoes }, sessoes };
}

/** Proporção de acertos, para comparar sessões de tamanhos diferentes. */
function aproveitamento(sessao) {
  return sessao.total > 0 ? sessao.acertos / sessao.total : 0;
}

/**
 * Resume o histórico em relação às questões disponíveis hoje: ids de
 * questões removidas ou reescritas não entram na contagem.
 */
export function resumirHistorico(historico, questoes) {
  const base = normalizarHistorico(historico);
  const ids = new Set(questoes.map((q) => q.id));
  let respondidas = 0;
  let paraRevisar = 0;
  Object.entries(base.questoes).forEach(([id, registro]) => {
    if (!ids.has(id)) return;
    respondidas += 1;
    if (registro && registro.ultima === false) paraRevisar += 1;
  });
  const corrigidas = base.sessoes.filter(
    (s) => (s.modo === 'simulado' || s.modo === 'prova') && s.total > 0,
  );
  const ultima = corrigidas.length ? corrigidas[corrigidas.length - 1] : null;
  const melhor = corrigidas.reduce((atual, s) => {
    if (!atual) return s;
    const diferenca = aproveitamento(s) - aproveitamento(atual);
    if (diferenca > 1e-9) return s;
    if (Math.abs(diferenca) <= 1e-9 && s.total > atual.total) return s;
    return atual;
  }, null);
  return { respondidas, paraRevisar, total: questoes.length, ultima, melhor };
}

/* ---------- Histórico (armazenamento) ---------- */

export function lerHistorico(chave = CHAVE_PADRAO) {
  try {
    const bruto = localStorage.getItem(chave);
    if (!bruto) return historicoVazio();
    return normalizarHistorico(JSON.parse(bruto));
  } catch (e) {
    return historicoVazio();
  }
}

function gravar(dados, chave) {
  try {
    localStorage.setItem(chave, JSON.stringify(dados));
    return true;
  } catch (e) {
    return false;
  }
}

function hoje() {
  return new Date().toISOString().slice(0, 10);
}

/** Salva respostas; devolve o histórico atualizado ou null se não salvou. */
export function salvarRespostas(respostas, chave = CHAVE_PADRAO) {
  const novo = aplicarRespostas(lerHistorico(chave), respostas, hoje());
  return gravar(novo, chave) ? novo : null;
}

/** Salva o resumo de uma sessão; devolve o histórico ou null. */
export function salvarSessao(resumo, chave = CHAVE_PADRAO) {
  const novo = aplicarSessao(lerHistorico(chave), { ...resumo, data: hoje() });
  return gravar(novo, chave) ? novo : null;
}

/** Apaga o histórico do banco neste navegador. */
export function apagarHistorico(chave = CHAVE_PADRAO) {
  try {
    localStorage.removeItem(chave);
    return true;
  } catch (e) {
    return false;
  }
}
