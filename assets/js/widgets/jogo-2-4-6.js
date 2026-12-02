/* jogo-2-4-6.js — Figura 1.2.
 *
 * Tarefa de Wason (2-4-6). O estudante propõe sequências para descobrir a
 * regra oculta. O widget separa os testes que confirmam a hipótese declarada
 * dos que poderiam refutá-la; ao final, mostra a regra e o vício de confirmação.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const REGRA = (a, b, c) => a < b && b < c;

const HIPOTESES = [
  {
    id: 'pares',
    texto: 'Três números pares em ordem crescente',
    teste: (a, b, c) => a % 2 === 0 && b % 2 === 0 && c % 2 === 0 && a < b && b < c,
    resumo: 'Essa hipótese é mais estreita que a regra verdadeira: ela descreve uma parte dos casos, mas não todos.',
  },
  {
    id: 'crescente',
    texto: 'Três números inteiros em ordem crescente',
    teste: (a, b, c) => a < b && b < c,
    resumo: 'Essa é a regra verdadeira: basta que os três números sejam inteiros e estejam em ordem crescente.',
  },
  {
    id: 'soma',
    texto: 'A soma dos três números é 12',
    teste: (a, b, c) => a + b + c === 12,
    resumo: 'A soma não faz parte da regra. 2, 4 e 6 somam 12, mas 5, 7 e 9 não somam e também seguem a regra.',
  },
  {
    id: 'soma-terceiro',
    texto: 'O primeiro mais o segundo é igual ao terceiro',
    teste: (a, b, c) => a + b === c,
    resumo: '2 + 4 = 6, mas a regra não exige que o terceiro seja a soma dos dois primeiros: 3, 5 e 9 também valem.',
  },
];

const HIPOTESE_VAZIA = 'nenhuma';

export function init(raiz) {
  raiz.innerHTML = '';

  const estado = {
    hipotese: HIPOTESE_VAZIA,
    historia: [],
    confirmacoes: 0,
    refutacoes: 0,
    exploratorios: 0,
    revelada: false,
  };

  const wrap = criar('div', 'jogo246');

  const intro = criar('p', 'jogo246-intro');
  intro.textContent =
    'O experimentador disse que a sequência 2, 4, 6 segue a regra. Teste outras sequências e tente descobrir qual é a regra. Antes de testar, diga qual hipótese você está usando: o quadro compara seus testes com ela.';

  const linhaHipotese = criar('div', 'jogo246-hipotese');
  const rotuloHipotese = criar('label', null, 'Minha hipótese');
  rotuloHipotese.htmlFor = 'jogo246-hipotese';
  const escolha = document.createElement('select');
  escolha.id = 'jogo246-hipotese';
  escolha.className = 'jogo246-select';
  const opcaoVazia = document.createElement('option');
  opcaoVazia.value = HIPOTESE_VAZIA;
  opcaoVazia.textContent = 'Ainda não formei uma hipótese';
  escolha.appendChild(opcaoVazia);
  HIPOTESES.forEach((h) => {
    const o = document.createElement('option');
    o.value = h.id;
    o.textContent = h.texto;
    escolha.appendChild(o);
  });
  escolha.addEventListener('change', () => {
    estado.hipotese = escolha.value;
    notificarHipotese();
  });
  linhaHipotese.append(rotuloHipotese, escolha);

  const form = criar('div', 'jogo246-form');
  const campos = criar('div', 'jogo246-campos');
  const entradas = [0, 1, 2].map((i) => {
    const label = criar('label', 'jogo246-campo');
    const rotulo = criar('span', 'controle-rotulo', ['Primeiro', 'Segundo', 'Terceiro'][i]);
    const input = document.createElement('input');
    input.type = 'number';
    input.min = '0';
    input.max = '30';
    input.step = '1';
    input.inputMode = 'numeric';
    input.value = String([2, 4, 6][i]);
    input.setAttribute('aria-label', `${['Primeiro', 'Segundo', 'Terceiro'][i]} número da sequência`);
    label.append(rotulo, input);
    campos.appendChild(label);
    return input;
  });

  const acoes = criar('div', 'acao-linha');
  const botaoTestar = criarBotao('Testar sequência', { classe: 'botao botao--acento' });
  const botaoRevelar = criarBotao('Revelar a regra', { classe: 'botao' });
  const botaoRecomecar = criarBotao('Recomeçar', { classe: 'botao botao--texto' });
  acoes.append(botaoTestar, botaoRevelar, botaoRecomecar);

  const contador = criar('p', 'jogo246-contador');
  contador.setAttribute('aria-live', 'polite');

  const feedbackHost = criar('div', 'jogo246-feedback');
  feedbackHost.setAttribute('aria-live', 'polite');

  const revelacao = criar('div', 'jogo246-revelacao');
  revelacao.hidden = true;

  const historicoWrap = criar('div', 'jogo246-historico');
  historicoWrap.hidden = true;
  const historicoTitulo = criar('p', 'rotulo');
  historicoTitulo.textContent = 'Sequências testadas';
  const historicoTabela = document.createElement('table');
  historicoTabela.className = 'tabela tabela--widget jogo246-tabela';
  historicoTabela.innerHTML =
    '<thead><tr><th>Sequência</th><th>Segue a regra?</th><th>Em relação à sua hipótese</th></tr></thead><tbody></tbody>';
  historicoWrap.append(historicoTitulo, historicoTabela);

  form.append(campos, acoes);
  wrap.append(intro, linhaHipotese, form, contador, feedbackHost, revelacao, historicoWrap);
  raiz.appendChild(wrap);

  function hipoteseAtual() {
    return HIPOTESES.find((h) => h.id === estado.hipotese) || null;
  }

  function notificarHipotese() {
    if (estado.revelada) return;
    const h = hipoteseAtual();
    feedbackHost.innerHTML = '';
    const nota = criar('p', 'nota-controlo');
    nota.textContent = h
      ? `Hipótese escolhida: ${h.texto}. Os próximos testes serão classificados em relação a ela.`
      : 'Sem hipótese declarada, os testes contam como exploração. Escolha uma hipótese para ver o balanço entre confirmação e refutação.';
    feedbackHost.appendChild(nota);
    anunciar(nota.textContent);
  }

  function lerSequencia() {
    const valores = entradas.map((input) => Number(String(input.value).trim()));
    if (valores.some((v) => !Number.isInteger(v) || v < 0 || v > 30)) {
      return null;
    }
    return valores;
  }

  function atualizarContador() {
    const total = estado.historia.length;
    contador.textContent = `Testes: ${fmtInt(total)} · confirmações: ${fmtInt(estado.confirmacoes)} · refutações: ${fmtInt(estado.refutacoes)} · exploração: ${fmtInt(estado.exploratorios)}`;
  }

  function adicionarHistorico(a, b, c, segue, relacao) {
    const corpo = historicoTabela.querySelector('tbody');
    const tr = document.createElement('tr');
    const seq = document.createElement('td');
    seq.textContent = `${a}, ${b}, ${c}`;
    const regra = document.createElement('td');
    regra.textContent = segue ? 'Segue' : 'Não segue';
    const rel = document.createElement('td');
    rel.textContent = relacao;
    tr.append(seq, regra, rel);
    corpo.prepend(tr);
    historicoWrap.hidden = estado.historia.length === 0;
  }

  function testar() {
    if (estado.revelada) return;
    const sequencia = lerSequencia();
    if (!sequencia) {
      feedbackHost.innerHTML = '';
      const erro = criar('p', 'feedback feedback--errado');
      erro.appendChild(criar('span', 'rotulo', 'Não foi possível testar'));
      erro.appendChild(
        criar('p', null, 'Use três números inteiros entre 0 e 30. A regra é sobre números inteiros, mas o jogo aceita esse intervalo para facilitar a digitação.'),
      );
      feedbackHost.appendChild(erro);
      anunciar('Use três números inteiros entre 0 e 30.');
      return;
    }

    const [a, b, c] = sequencia;
    const segue = REGRA(a, b, c);
    const h = hipoteseAtual();
    let relacao = 'Exploração';
    if (h) {
      const consistente = h.teste(a, b, c);
      if (consistente) {
        estado.confirmacoes += 1;
        relacao = 'Confirma';
      } else {
        estado.refutacoes += 1;
        relacao = 'Refuta';
      }
    } else {
      estado.exploratorios += 1;
    }

    estado.historia.push({ a, b, c, segue, relacao, hipotese: h ? h.id : null });
    atualizarContador();
    adicionarHistorico(a, b, c, segue, relacao);

    feedbackHost.innerHTML = '';
    const feedback = criar('div', 'feedback feedback--certo');
    feedback.appendChild(criar('span', 'rotulo', segue ? 'Segue a regra' : 'Não segue a regra'));
    const linha = criar('p');
    linha.appendChild(document.createTextNode(`A sequência ${a}, ${b}, ${c} ${segue ? 'segue' : 'não segue'} a regra.`));
    if (h) {
      linha.appendChild(
        document.createTextNode(
          ` Em relação à sua hipótese (${h.texto.toLowerCase()}), este teste ${relacao === 'Confirma' ? 'confirma a hipótese' : 'a desafia'}.`,
        ),
      );
    } else {
      linha.appendChild(document.createTextNode(' Como você não declarou uma hipótese, este teste conta como exploração.'));
    }
    feedback.appendChild(linha);
    feedback.setAttribute('tabindex', '-1');
    feedbackHost.appendChild(feedback);

    if (h && estado.historia.length >= 4 && estado.refutacoes === 0) {
      const alerta = criar('p', 'nota-controlo');
      alerta.textContent =
        'Nenhum teste desafiou sua hipótese até agora. Uma hipótese que só é testada em casos que ela já prevê não fica mais forte: experimente uma sequência que, se a hipótese estiver certa, não deveria seguir a regra.';
      feedbackHost.appendChild(alerta);
    }

    anunciar(
      `Sequência ${a}, ${b}, ${c}: ${segue ? 'segue' : 'não segue'} a regra. ${relacao === 'Exploração' ? 'Teste exploratório.' : `${relacao} a hipótese.`}`,
    );
    focar(feedback);
  }

  function revelar() {
    estado.revelada = true;
    botaoTestar.disabled = true;
    botaoRevelar.disabled = true;
    escolha.disabled = true;
    entradas.forEach((input) => {
      input.disabled = true;
    });

    revelacao.hidden = false;
    revelacao.innerHTML = '';
    revelacao.appendChild(criar('p', 'rotulo', 'A regra oculta'));
    revelacao.appendChild(
      criar(
        'p',
        'jogo246-regra',
        'Três números inteiros em ordem crescente: o primeiro menor que o segundo, e o segundo menor que o terceiro. Paridade, soma e diferenças não importam.',
      ),
    );

    const total = estado.historia.length;
    const resumo = criar('p');
    if (total === 0) {
      resumo.textContent = 'Você revelou a regra antes de testar qualquer sequência. Na próxima, teste pelo menos uma sequência que possa derrubar sua hipótese.';
    } else {
      resumo.textContent = `Você testou ${fmtInt(total)} ${total === 1 ? 'sequência' : 'sequências'}: ${fmtInt(estado.confirmacoes)} confirmaram sua hipótese, ${fmtInt(estado.refutacoes)} a desafiaram e ${fmtInt(estado.exploratorios)} foram exploratórias.`;
    }
    revelacao.appendChild(resumo);

    const h = hipoteseAtual();
    if (h) {
      const nota = criar('p');
      nota.textContent = h.resumo;
      revelacao.appendChild(nota);
    }

    const licao = criar('p', 'jogo246-licao');
    licao.textContent =
      'Procura-se confirmação, mas o teste decisivo é o que poderia refutar. Foi essa a lição que Popper tirou da lógica científica: uma hipótese que não pode ser contrariada por nenhum resultado não é uma boa hipótese científica.';
    revelacao.appendChild(licao);

    const recomecar = criarBotao('Jogar de novo', { classe: 'botao botao--acento' });
    recomecar.addEventListener('click', reiniciar);
    revelacao.appendChild(recomecar);
    anunciar('Regra revelada: três números inteiros em ordem crescente.');
    focar(revelacao);
  }

  function reiniciar() {
    estado.hipotese = HIPOTESE_VAZIA;
    estado.historia = [];
    estado.confirmacoes = 0;
    estado.refutacoes = 0;
    estado.exploratorios = 0;
    estado.revelada = false;
    escolha.value = HIPOTESE_VAZIA;
    escolha.disabled = false;
    botaoTestar.disabled = false;
    botaoRevelar.disabled = false;
    entradas.forEach((input, i) => {
      input.disabled = false;
      input.value = String([2, 4, 6][i]);
    });
    historicoTabela.querySelector('tbody').innerHTML = '';
    historicoWrap.hidden = true;
    feedbackHost.innerHTML = '';
    revelacao.hidden = true;
    revelacao.innerHTML = '';
    atualizarContador();
    anunciar('Jogo reiniciado. A sequência 2, 4, 6 segue a regra.');
    focar(escolha);
  }

  botaoTestar.addEventListener('click', testar);
  botaoRevelar.addEventListener('click', revelar);
  botaoRecomecar.addEventListener('click', reiniciar);
  campos.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      testar();
    }
  });

  atualizarContador();
  notificarHipotese();
}
