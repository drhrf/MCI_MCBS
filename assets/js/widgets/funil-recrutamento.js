/* funil-recrutamento.js — Figura 4.1 de Metodologia Científica II.
 *
 * Da população fictícia de 1.024 adultos (a mesma da Aula 4 de MC I) até os
 * participantes incluídos num ensaio sobre hipertensão. O estudante muda o
 * critério de exclusão, o local de recrutamento e a aceitação, e compara a
 * amostra incluída com a população-alvo.
 */

import {
  criar,
  criarControle,
  criarOpcoes,
  criarControleSemente,
  criarTabela,
  fmt,
  fmtInt,
  fmtPct,
  fmtSinal,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { novoGerador } from '../core/rng.js';
import { populacaoPadrao, N_POPULACAO } from './_populacao.js';

export const CONVITES = 80;

/** População-alvo do ensaio: 40 a 69 anos e pressão sistólica de 140 mmHg ou mais. */
export function populacaoAlvo(pessoas) {
  return pessoas.filter((p) => p.idade >= 40 && p.idade <= 69 && p.pas >= 140);
}

/** Resumo usado na tabela de comparação. */
export function perfil(grupo) {
  const n = grupo.length;
  if (n === 0) return { n: 0 };
  const soma = (f) => grupo.reduce((s, p) => s + f(p), 0);
  return {
    n,
    idade: soma((p) => p.idade) / n,
    idosos: (100 * grupo.filter((p) => p.idade >= 60).length) / n,
    mulheres: (100 * grupo.filter((p) => p.sexo === 'F').length) / n,
    pas: soma((p) => p.pas) / n,
    hospital: (100 * grupo.filter((p) => p.usaHospital).length) / n,
  };
}

/**
 * Simula o recrutamento. Devolve as etapas do funil e o grupo incluído.
 * local: 'comunidade' (sorteio no cadastro) ou 'ambulatorio' (consecutivos de
 * quem passa pelo serviço); aceitacao em %; saudavel: a chance de aceitar cai
 * com a pressão (voluntário saudável).
 */
export function recrutar(pessoas, { excluirHospital, local, aceitacao, saudavel, semente }) {
  const rng = novoGerador(`recrutamento|${semente}`);
  const alvo = populacaoAlvo(pessoas);
  let elegiveis = alvo;
  if (excluirHospital && local !== 'ambulatorio') elegiveis = elegiveis.filter((p) => !p.usaHospital);
  const quadro = local === 'ambulatorio' ? elegiveis.filter((p) => p.usaHospital) : elegiveis;
  const convidados = rng.embaralhar(quadro).slice(0, Math.min(CONVITES, quadro.length));

  const pesos = convidados.map((p) => (saudavel ? Math.exp(-0.04 * (p.pas - 150)) : 1));
  const pesoMedio = pesos.reduce((s, w) => s + w, 0) / (pesos.length || 1);
  const incluidos = convidados.filter((p, i) => rng.aleatorio() < Math.min(1, (aceitacao / 100) * (pesos[i] / pesoMedio)));

  return { alvo, elegiveis, quadro, convidados, incluidos };
}

export function init(raiz) {
  raiz.innerHTML = '';
  const pessoas = populacaoPadrao().pessoas;

  const estado = { excluirHospital: false, local: 'comunidade', aceitacao: 70, saudavel: false, semente: 2026 };

  const controles = criar('div', 'controles');
  const grade = criar('div', 'controles-linha');

  const especificacao = criar('div', 'controle-grupo');
  especificacao.appendChild(criar('span', 'controle-rotulo', 'Especificação'));
  especificacao.appendChild(criar('p', 'funil-criterio', 'Inclusão: 40 a 69 anos e pressão sistólica de 140 mmHg ou mais na triagem.'));
  const rotuloExclusao = criar('label', 'funil-check');
  const exclusao = document.createElement('input');
  exclusao.type = 'checkbox';
  rotuloExclusao.append(exclusao, criar('span', null, 'Exclusão: atendimento hospitalar no último ano'));
  especificacao.appendChild(rotuloExclusao);
  const avisoExclusao = criar('p', 'nota-controlo');
  especificacao.appendChild(avisoExclusao);

  const local = criarOpcoes({
    rotulo: 'Onde e como convidar',
    opcoes: [
      { valor: 'comunidade', texto: 'Sorteio no cadastro da comunidade' },
      { valor: 'ambulatorio', texto: 'Consecutivos no ambulatório do hospital' },
    ],
    valorInicial: estado.local,
    aoMudar: (valor) => {
      estado.local = valor;
      atualizar(true);
    },
  });

  const aceitacao = criarControle({
    id: 'funil-aceitacao',
    rotulo: 'Aceitação do convite',
    min: 30,
    max: 100,
    passo: 5,
    valor: estado.aceitacao,
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `${v} por cento`,
    aoMudar: (v) => {
      estado.aceitacao = v;
      atualizar(false);
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const rotuloSaudavel = criar('label', 'funil-check');
  const saudavel = document.createElement('input');
  saudavel.type = 'checkbox';
  rotuloSaudavel.append(saudavel, criar('span', null, 'Quem tem pressão mais baixa aceita mais (voluntário saudável)'));

  const semente = criarControleSemente({
    valor: estado.semente,
    aoMudar: (v) => {
      estado.semente = v;
      atualizar(true);
    },
  });

  grade.append(especificacao, local.el);
  controles.append(grade, aceitacao.el, rotuloSaudavel, semente.el);

  const funil = criar('div', 'funil');
  funil.setAttribute('role', 'img');
  const resumo = criar('p', 'situacao');
  resumo.setAttribute('aria-live', 'polite');
  const tabela = criarTabela([
    { texto: 'Característica' },
    { texto: 'População-alvo', numerico: true },
    { texto: 'Incluídos', numerico: true },
  ]);
  tabela.tabela.classList.add('funil-tabela');
  const nota = criar('p', 'nota-controlo',
    'Pessoas fictícias, geradas com semente fixa. A população-alvo é quem o ensaio quer representar; os incluídos são os que efetivamente entram. Cada passo do recrutamento pode afastar um do outro.');

  raiz.append(controles, funil, resumo, tabela.wrap, nota);

  exclusao.addEventListener('change', () => {
    estado.excluirHospital = exclusao.checked;
    atualizar(true);
  });
  saudavel.addEventListener('change', () => {
    estado.saudavel = saudavel.checked;
    atualizar(true);
  });

  let ultimo = null;

  function resumoFalado() {
    if (!ultimo || ultimo.incluidos.length === 0) return 'Nenhum participante incluído.';
    const a = perfil(ultimo.alvo);
    const b = perfil(ultimo.incluidos);
    return `${b.n} incluídos. Pressão média ${fmt(b.pas, 1)} mmHg, contra ${fmt(a.pas, 1)} na população-alvo; ${fmtPct(b.idosos, 0)} com 60 anos ou mais, contra ${fmtPct(a.idosos, 0)}.`;
  }

  function atualizar(falar) {
    const ambulatorio = estado.local === 'ambulatorio';
    exclusao.disabled = ambulatorio;
    avisoExclusao.textContent = ambulatorio
      ? 'No ambulatório, todos tiveram atendimento hospitalar: a exclusão esvaziaria a amostra e fica desligada.'
      : '';

    const r = recrutar(pessoas, estado);
    ultimo = r;

    const etapas = [
      { rotulo: 'População', n: N_POPULACAO },
      { rotulo: 'População-alvo', n: r.alvo.length },
      { rotulo: ambulatorio ? 'Elegíveis no ambulatório' : 'Elegíveis', n: r.quadro.length },
      { rotulo: 'Convidados', n: r.convidados.length },
      { rotulo: 'Incluídos', n: r.incluidos.length },
    ];
    funil.innerHTML = '';
    etapas.forEach((etapa, i) => {
      const linha = criar('div', 'funil-linha');
      linha.appendChild(criar('span', 'funil-rotulo', etapa.rotulo));
      const trilho = criar('span', 'funil-trilho');
      const barra = criar('span', `funil-barra${i === etapas.length - 1 ? ' funil-barra--final' : ''}`);
      barra.style.width = `${Math.max(0.6, (100 * etapa.n) / N_POPULACAO)}%`;
      trilho.appendChild(barra);
      linha.append(trilho, criar('span', 'funil-n', fmtInt(etapa.n)));
      funil.appendChild(linha);
    });
    funil.setAttribute('aria-label', etapas.map((e) => `${e.rotulo}: ${e.n}`).join('; '));

    const a = perfil(r.alvo);
    const b = perfil(r.incluidos);
    const linhas = [
      ['Pessoas', fmtInt(a.n), fmtInt(b.n)],
      ['Idade média, anos', fmt(a.idade, 1), b.n ? fmt(b.idade, 1) : '—'],
      ['60 anos ou mais', fmtPct(a.idosos, 1), b.n ? fmtPct(b.idosos, 1) : '—'],
      ['Mulheres', fmtPct(a.mulheres, 1), b.n ? fmtPct(b.mulheres, 1) : '—'],
      ['Pressão sistólica média, mmHg', fmt(a.pas, 1), b.n ? fmt(b.pas, 1) : '—'],
      ['Atendimento hospitalar no último ano', fmtPct(a.hospital, 1), b.n ? fmtPct(b.hospital, 1) : '—'],
    ];
    tabela.corpo.innerHTML = '';
    linhas.forEach((linha) => {
      const tr = document.createElement('tr');
      linha.forEach((celula, j) => tr.appendChild(criar('td', j ? 'num' : null, celula)));
      tabela.corpo.appendChild(tr);
    });

    resumo.textContent = b.n
      ? `${b.n} incluídos de ${r.convidados.length} convidados. Diferença de pressão média em relação à população-alvo: ${fmtSinal(b.pas - a.pas, 1)} mmHg.`
      : 'Nenhum participante incluído com essa combinação.';
    if (falar) anunciar(resumoFalado());
  }

  atualizar(false);
}
