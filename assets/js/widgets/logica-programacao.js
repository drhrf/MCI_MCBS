/* logica-programacao.js — Figura 13.1.
 *
 * Três estruturas de lógica de programação — sequência, decisão e repetição —
 * aplicadas a um exemplo clínico de classificação da pressão sistólica.
 * O exemplo é didático e não substitui critérios clínicos completos.
 */

import { criar, criarBotao, criarControle, criarOpcoes, fmt, fmtInt } from './_comum.js';
import { anunciar } from '../core/a11y.js';

const PACIENTES = [
  { id: 1, pas: 118 },
  { id: 2, pas: 126 },
  { id: 3, pas: 142 },
  { id: 4, pas: 155 },
  { id: 5, pas: 110 },
];

function classificar(pas) {
  if (pas >= 140) return { id: 'hipertensao', rotulo: 'Hipertensão', curto: 'hipertensão' };
  if (pas >= 120) return { id: 'elevada', rotulo: 'Pressão elevada', curto: 'pressão elevada' };
  return { id: 'normal', rotulo: 'Normal', curto: 'normal' };
}

export function init(raiz) {
  raiz.innerHTML = '';

  let modo = 'decisao';

  const controles = criar('div', 'controles');
  const selecao = criarOpcoes({
    nome: 'logica-modo',
    rotulo: 'Estrutura da lógica',
    opcoes: [
      { valor: 'sequencia', texto: 'Sequência' },
      { valor: 'decisao', texto: 'Decisão' },
      { valor: 'repeticao', texto: 'Repetição' },
    ],
    valorInicial: modo,
    aoMudar: (valor) => {
      modo = valor;
      refletir();
      anunciar(`Estrutura: ${valor}.`);
    },
  });
  controles.appendChild(selecao.el);

  const host = criar('div', 'logica-host');
  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A classificação usa apenas a pressão sistólica para mostrar o caminho da lógica. Na prática, o diagnóstico de hipertensão considera a média de várias medidas e outros critérios.';

  raiz.append(controles, host, nota);

  const paineis = {
    sequencia: montarSequencia(),
    decisao: montarDecisao(),
    repeticao: montarRepeticao(),
  };
  Object.values(paineis).forEach((p) => host.appendChild(p.el));

  function refletir() {
    Object.entries(paineis).forEach(([chave, painel]) => {
      painel.el.hidden = chave !== modo;
    });
  }

  refletir();

  function montarSequencia() {
    const el = criar('div', 'logica-painel');
    const descricao = criar(
      'p',
      'logica-descricao',
      'Na sequência, os passos acontecem um depois do outro, sempre na mesma ordem. Clique para avançar.',
    );
    const fluxo = criar('div', 'fluxo fluxo--sequencia');
    const passos = [
      'Medir a pressão sistólica',
      'Repetir a medida após alguns minutos',
      'Calcular a média das medidas',
      'Registrar o resultado no prontuário',
    ];
    const nos = passos.map((texto, indice) => {
      const no = criar('div', 'fluxo-no', `${indice + 1}. ${texto}`);
      fluxo.appendChild(no);
      if (indice < passos.length - 1) {
        const seta = criar('div', 'fluxo-seta', '↓');
        seta.setAttribute('aria-hidden', 'true');
        fluxo.appendChild(seta);
      }
      return no;
    });

    let visiveis = 1;
    const resultado = criar('p', 'logica-resultado');
    resultado.setAttribute('aria-live', 'polite');
    resultado.textContent = 'Passo 1 de 4.';

    function refletirSequencia() {
      nos.forEach((no, indice) => {
        no.classList.toggle('visivel', indice < visiveis);
        no.classList.toggle('atual', indice === visiveis - 1);
      });
      resultado.textContent =
        visiveis === passos.length
          ? 'Sequência completa: os quatro passos foram executados na ordem.'
          : `Passo ${visiveis} de ${passos.length}.`;
    }

    const botao = criarBotao('próximo passo');
    botao.addEventListener('click', () => {
      if (visiveis < passos.length) {
        visiveis += 1;
        botao.textContent = visiveis === passos.length ? 'recomeçar' : 'próximo passo';
        anunciar(`Passo ${visiveis}: ${passos[visiveis - 1]}.`);
      } else {
        visiveis = 1;
        botao.textContent = 'próximo passo';
        anunciar('Sequência reiniciada.');
      }
      refletirSequencia();
    });

    const acoes = criar('div', 'acoes');
    acoes.appendChild(botao);
    el.append(descricao, fluxo, resultado, acoes);
    refletirSequencia();
    return { el };
  }

  function montarDecisao() {
    const el = criar('div', 'logica-painel');
    const descricao = criar(
      'p',
      'logica-descricao',
      'Na decisão, o caminho depende de uma condição. Ajuste a pressão sistólica e veja qual ramo é seguido.',
    );

    let pas = 130;
    const controle = criarControle({
      id: 'logica-pas',
      rotulo: 'Pressão sistólica · PAS',
      min: 90,
      max: 200,
      valor: pas,
      formatar: (v) => `${fmt(v, 0)} mmHg`,
      aria: (v) => `pressão sistólica ${v} milímetros de mercúrio`,
      aoMudar: (valor) => {
        pas = valor;
        refletirDecisao();
      },
    });

    const fluxo = criar('div', 'fluxo fluxo--decisao');
    const noMedir = criar('div', 'fluxo-no', 'Medir a PAS');
    const seta1 = criar('div', 'fluxo-seta', '↓');
    const decisao140 = criar('div', 'fluxo-decisao', 'PAS ≥ 140?');
    decisao140.dataset.no = 'd140';
    const ramo140 = criar('div', 'fluxo-ramo');
    const seta2 = criar('div', 'fluxo-seta', '↓ se não');
    const decisao120 = criar('div', 'fluxo-decisao', 'PAS ≥ 120?');
    decisao120.dataset.no = 'd120';
    const ramo120 = criar('div', 'fluxo-ramo');
    const seta3 = criar('div', 'fluxo-seta', '↓ se não');
    const terminalNormal = criar('div', 'fluxo-no fluxo-terminal', 'Normal');
    terminalNormal.dataset.no = 'normal';
    const terminalElevada = criar('div', 'fluxo-terminal-inline', 'Pressão elevada');
    terminalElevada.dataset.no = 'elevada';
    const terminalHipertensao = criar('div', 'fluxo-terminal-inline', 'Hipertensão');
    terminalHipertensao.dataset.no = 'hipertensao';

    ramo140.append(criar('span', 'fluxo-ramo-rotulo', 'se sim →'), terminalHipertensao);
    ramo120.append(criar('span', 'fluxo-ramo-rotulo', 'se sim →'), terminalElevada);
    fluxo.append(noMedir, seta1, decisao140, ramo140, seta2, decisao120, ramo120, seta3, terminalNormal);

    const resultado = criar('p', 'logica-resultado');
    resultado.setAttribute('aria-live', 'polite');

    function refletirDecisao() {
      const resultadoClinico = classificar(pas);
      const ativoD140 = resultadoClinico.id === 'hipertensao';
      const ativoD120 = resultadoClinico.id === 'elevada';
      decisao140.classList.toggle('ativo', true);
      decisao120.classList.toggle('ativo', !ativoD140);
      terminalNormal.classList.toggle('ativo', resultadoClinico.id === 'normal');
      terminalElevada.classList.toggle('ativo', ativoD120);
      terminalHipertensao.classList.toggle('ativo', ativoD140);
      ramo140.classList.toggle('ramo-ativo', ativoD140);
      ramo120.classList.toggle('ramo-ativo', ativoD120);
      resultado.textContent = `PAS ${fmt(pas, 0)} mmHg → ${resultadoClinico.rotulo}.`;
    }

    controle.input.addEventListener('change', () => anunciar(resultado.textContent));
    el.append(descricao, controle.el, fluxo, resultado);
    refletirDecisao();
    return { el };
  }

  function montarRepeticao() {
    const el = criar('div', 'logica-painel');
    const descricao = criar(
      'p',
      'logica-descricao',
      'Na repetição, o mesmo bloco é executado para cada item de uma lista. Classifique os cinco pacientes, um por vez.',
    );

    const fluxo = criar('div', 'fluxo fluxo--repeticao');
    const noInicio = criar('div', 'fluxo-no', 'Lista de pacientes');
    const seta1 = criar('div', 'fluxo-seta', '↓');
    const noPara = criar('div', 'fluxo-decisao', 'Para cada paciente');
    const seta2 = criar('div', 'fluxo-seta', '↓');
    const noClassificar = criar('div', 'fluxo-no', 'Medir e classificar');
    const seta3 = criar('div', 'fluxo-seta', '↓');
    const noRegistrar = criar('div', 'fluxo-no', 'Registrar resultado');
    const seta4 = criar('div', 'fluxo-seta', '↑ repete até o fim da lista');
    fluxo.append(noInicio, seta1, noPara, seta2, noClassificar, seta3, noRegistrar, seta4);

    const lista = criar('ol', 'logica-lista-pacientes');
    const linhas = PACIENTES.map((paciente) => {
      const li = criar('li', 'logica-paciente');
      li.textContent = `Paciente ${paciente.id}: PAS ${fmtInt(paciente.pas)} mmHg · aguardando`;
      lista.appendChild(li);
      return li;
    });

    let indice = 0;
    const botao = criarBotao('classificar próximo');
    const resultado = criar('p', 'logica-resultado');
    resultado.setAttribute('aria-live', 'polite');
    resultado.textContent = 'Nenhum paciente classificado ainda.';

    function refletirRepeticao() {
      linhas.forEach((li, i) => {
        li.classList.toggle('atual', i === indice && indice < PACIENTES.length);
        li.classList.toggle('concluido', i < indice);
      });
      botao.textContent = indice >= PACIENTES.length ? 'recomeçar' : 'classificar próximo';
      if (indice >= PACIENTES.length) {
        resultado.textContent = 'Lista concluída: o laço terminou e todos foram registrados.';
      } else if (indice === 0) {
        resultado.textContent = 'Nenhum paciente classificado ainda.';
      }
    }

    botao.addEventListener('click', () => {
      if (indice >= PACIENTES.length) {
        indice = 0;
        linhas.forEach((li, i) => {
          li.textContent = `Paciente ${PACIENTES[i].id}: PAS ${fmtInt(PACIENTES[i].pas)} mmHg · aguardando`;
        });
        resultado.textContent = 'Lista reiniciada.';
        refletirRepeticao();
        anunciar('Lista reiniciada.');
        return;
      }
      const paciente = PACIENTES[indice];
      const classificacao = classificar(paciente.pas);
      linhas[indice].textContent = `Paciente ${paciente.id}: PAS ${fmtInt(paciente.pas)} mmHg · ${classificacao.rotulo}`;
      indice += 1;
      refletirRepeticao();
      anunciar(`Paciente ${paciente.id}: ${classificacao.rotulo}.`);
    });

    const acoes = criar('div', 'acoes');
    acoes.appendChild(botao);
    el.append(descricao, fluxo, lista, resultado, acoes);
    refletirRepeticao();
    return { el };
  }
}
