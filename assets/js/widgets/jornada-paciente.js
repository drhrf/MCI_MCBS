/* jornada-paciente.js — Figura 12.1.
 *
 * Linha da vida de uma pessoa fictícia: nascimento, consulta na atenção básica,
 * doença de notificação compulsória, internação, procedimento ambulatorial e
 * óbito. Cada evento acende o sistema do SUS que o registra e mostra as
 * variáveis guardadas. O prontuário aparece como registro clínico local.
 */

import { criar } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const EVENTOS = [
  {
    ano: '1990',
    titulo: 'Nascimento',
    sistema: 'SINASC',
    nomeSistema: 'Sistema de Informação sobre Nascidos Vivos',
    documento: 'Declaração de Nascido Vivo (DNV)',
    texto:
      'O nascimento é registrado na DNV e entra no SINASC. Esse sistema fornece denominadores para indicadores como a mortalidade infantil e descreve condições ao nascer.',
    variaveis: [
      'Data e município de nascimento',
      'Sexo, peso ao nascer e idade gestacional',
      'Apgar, tipo de parto e gestação múltipla',
      'Idade, escolaridade e consultas de pré-natal da mãe',
    ],
    prontuario:
      'No prontuário da maternidade ficam o partograma, as evoluções, os exames e a identificação da mãe e do recém-nascido.',
    link: 'https://datasus.saude.gov.br/informacoes-de-saude-tabnet/',
    textoLink: 'TabNet/DATASUS',
  },
  {
    ano: '2024',
    titulo: 'Consulta na atenção básica',
    sistema: 'SISAB',
    nomeSistema: 'Sistema de Informação em Saúde para a Atenção Básica',
    documento: 'e-SUS APS (CDS ou prontuário eletrônico do cidadão)',
    texto:
      'A consulta gera registros de produção e de acompanhamento da equipe. O SISAB reúne dados individualizados da atenção básica e permite calcular indicadores por equipe e território.',
    variaveis: [
      'Motivo da consulta e data de atendimento',
      'Pressão arterial, peso e outras medidas',
      'Condições crônicas acompanhadas e prescrições',
      'Visitas domiciliares, vacinação e pré-natal',
    ],
    prontuario:
      'O prontuário local guarda a história clínica completa; o sistema recebe uma parte padronizada desses dados para fins de gestão e monitoramento.',
    link: 'https://sisab.saude.gov.br/',
    textoLink: 'SISAB',
  },
  {
    ano: '2025',
    titulo: 'Dengue notificada',
    sistema: 'SINAN',
    nomeSistema: 'Sistema de Informação de Agravos de Notificação',
    documento: 'Ficha de Notificação e Investigação',
    texto:
      'A dengue é um agravo de notificação compulsória. A ficha registra o caso suspeito, a investigação e o encerramento. O SINAN alimenta a vigilância e os boletins epidemiológicos.',
    variaveis: [
      'Data dos primeiros sintomas e data da notificação',
      'Município de residência e local provável de infecção',
      'Idade, sexo e sinais clínicos',
      'Classificação final, critério de confirmação e evolução',
    ],
    prontuario:
      'O prontuário registra a consulta, os exames e a conduta clínica. A ficha do SINAN é um documento de vigilância, não uma cópia do prontuário.',
    link: 'https://portalsinan.saude.gov.br/',
    textoLink: 'SINAN',
  },
  {
    ano: '2026',
    titulo: 'Internação hospitalar',
    sistema: 'SIH-SUS',
    nomeSistema: 'Sistema de Informações Hospitalares do SUS',
    documento: 'Autorização de Internação Hospitalar (AIH)',
    texto:
      'A internação financiada pelo SUS é registrada na AIH. O SIH permite descrever morbidade hospitalar, tempo de permanência e gastos, mas está voltado ao faturamento.',
    variaveis: [
      'Data de internação e de saída',
      'Diagnóstico principal e secundário (CID)',
      'Procedimentos realizados e UTI',
      'Tempo de permanência, desfecho e valor pago',
    ],
    prontuario:
      'O prontuário hospitalar contém a evolução diária, os exames e a prescrição. A AIH resume o que será cobrado, não tudo o que aconteceu.',
    link: 'https://datasus.saude.gov.br/transferencia-de-arquivos/',
    textoLink: 'DATASUS — transferência de arquivos',
  },
  {
    ano: '2026',
    titulo: 'Procedimento ambulatorial',
    sistema: 'SIA-SUS',
    nomeSistema: 'Sistema de Informações Ambulatoriais do SUS',
    documento: 'Registro de produção ambulatorial',
    texto:
      'Consultas especializadas, exames e procedimentos ambulatoriais financiados pelo SUS entram no SIA. A base mensal permite analisar produção, cobertura e gastos ambulatoriais.',
    variaveis: [
      'Procedimento realizado e quantidade',
      'Data e município de atendimento',
      'Estabelecimento e profissional executante',
      'Valor aprovado e financiamento',
    ],
    prontuario:
      'O prontuário do serviço guarda o resultado do exame, a evolução e as orientações. O SIA registra a produção para pagamento.',
    link: 'https://datasus.saude.gov.br/transferencia-de-arquivos/',
    textoLink: 'DATASUS — transferência de arquivos',
  },
  {
    ano: '2026',
    titulo: 'Óbito',
    sistema: 'SIM',
    nomeSistema: 'Sistema de Informação sobre Mortalidade',
    documento: 'Declaração de Óbito (DO)',
    texto:
      'O óbito é registrado na DO por médico e entra no SIM. A causa básica, codificada pela CID, é a base das estatísticas de mortalidade. O sistema é fundamental para o cálculo de taxas.',
    variaveis: [
      'Data, hora e local do óbito',
      'Causa básica e causas associadas (CID)',
      'Idade, sexo e estado civil',
      'Município de residência e de ocorrência',
    ],
    prontuario:
      'O prontuário registra a assistência e a evolução até o óbito. A DO é o documento que alimenta o sistema de mortalidade; os dois não se substituem.',
    link: 'https://datasus.saude.gov.br/informacoes-de-saude-tabnet/',
    textoLink: 'TabNet/DATASUS',
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let ativo = 0;

  const wrap = criar('div', 'jornada');

  const intro = criar('p', 'jornada-intro');
  intro.textContent =
    'Acompanhe a vida de uma pessoa fictícia. Cada evento é registrado em um sistema diferente do SUS. Toque em um evento para ver o sistema, o documento e as variáveis.';

  const trilha = criar('ol', 'jornada-trilha');
  trilha.setAttribute('aria-label', 'Eventos da jornada');

  const detalhe = criar('div', 'jornada-detalhe');
  detalhe.setAttribute('tabindex', '-1');

  const botoes = EVENTOS.map((evento, indice) => {
    const li = criar('li', 'jornada-item');
    const botao = criar('button', 'jornada-evento');
    botao.type = 'button';
    botao.setAttribute('aria-pressed', 'false');
    botao.innerHTML = `<span class="jornada-ano">${evento.ano}</span><span class="jornada-titulo">${evento.titulo}</span><span class="jornada-sistema">${evento.sistema}</span>`;
    botao.addEventListener('click', () => mostrar(indice, true));
    li.appendChild(botao);
    trilha.appendChild(li);
    return botao;
  });

  wrap.append(intro, trilha, detalhe);
  raiz.appendChild(wrap);

  function mostrar(indice, anunciarTroca = false) {
    ativo = indice;
    const evento = EVENTOS[indice];
    botoes.forEach((botao, i) => {
      const selecionado = i === indice;
      botao.classList.toggle('jornada-evento--ativo', selecionado);
      botao.setAttribute('aria-pressed', String(selecionado));
    });

    detalhe.innerHTML = '';
    detalhe.appendChild(criar('p', 'rotulo', `${evento.ano} · ${evento.titulo}`));
    detalhe.appendChild(criar('h3', 'jornada-sistema-nome', `${evento.sistema} — ${evento.nomeSistema}`));
    detalhe.appendChild(criar('p', 'jornada-documento', `Documento: ${evento.documento}`));
    detalhe.appendChild(criar('p', null, evento.texto));

    const variaveis = criar('div', 'jornada-variaveis');
    variaveis.appendChild(criar('p', 'rotulo', 'O que o sistema guarda'));
    const lista = document.createElement('ul');
    evento.variaveis.forEach((variavel) => lista.appendChild(criar('li', null, variavel)));
    variaveis.appendChild(lista);
    detalhe.appendChild(variaveis);

    const prontuario = criar('div', 'jornada-prontuario');
    prontuario.appendChild(criar('p', 'rotulo', 'No prontuário'));
    prontuario.appendChild(criar('p', null, evento.prontuario));
    detalhe.appendChild(prontuario);

    const link = document.createElement('a');
    link.href = evento.link;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = `Consulta oficial: ${evento.textoLink}`;
    detalhe.appendChild(link);

    const nota = criar('p', 'nota-tecnica');
    nota.textContent =
      'O sistema de informação é alimentado por um documento padronizado e não contém tudo o que está no prontuário. A distância entre o registro clínico e o dado administrativo é uma fonte de limitação para a pesquisa.';
    detalhe.appendChild(nota);

    if (anunciarTroca) {
      anunciar(`${evento.titulo}. Sistema ${evento.sistema}. ${evento.texto}`);
      focar(detalhe);
    }
  }

  mostrar(ativo, false);
}
