/* console-r.js — Figura 13.2.
 *
 * Console de R no navegador com webR, carregado somente quando o estudante
 * pede. Os exercícios usam um conjunto fictício de tempos de internação.
 * A carga é pesada e roda localmente: nada é enviado a um servidor.
 */

import {
  criar,
  criarBotao,
  criarOpcoes,
} from './_comum.js';
import { anunciar } from '../core/a11y.js';

const WEBR_URL = 'https://webr.r-wasm.org/v0.6.1/webr.mjs';
const DADOS = [2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12, 30];

const EXERCICIOS = [
  {
    titulo: 'Objetos e vetores',
    enunciado:
      'Crie um objeto chamado tempos com os 12 tempos de internação e mostre o conteúdo do vetor.',
    codigo: `tempos <- c(${DADOS.join(', ')})\ntempos`,
    dica: 'Use c() para juntar os valores em um vetor e <- para guardar o resultado em um objeto.',
    verificar: async ({ r }) => {
      const comprimento = await r.evalRNumber('length(tempos)');
      const soma = await r.evalRNumber('sum(tempos)');
      return comprimento === DADOS.length && soma === DADOS.reduce((a, b) => a + b, 0);
    },
  },
  {
    titulo: 'Média, mediana e desvio-padrão',
    enunciado:
      'Calcule a média, a mediana e o desvio-padrão do objeto tempos.',
    codigo: 'mean(tempos)\nmedian(tempos)\nsd(tempos)',
    dica: 'As três funções recebem o vetor entre parênteses: mean(tempos), median(tempos) e sd(tempos).',
    verificar: async ({ saida }) => /8\.41/.test(saida) && /6\.5/.test(saida) && /7\.40/.test(saida),
  },
  {
    titulo: 'Resumo dos dados',
    enunciado:
      'Peça um resumo completo do vetor com summary().',
    codigo: 'summary(tempos)',
    dica: 'summary() devolve mínimo, quartis, mediana, média e máximo.',
    verificar: async ({ saida }) =>
      ['Min.', '1st Qu.', 'Median', 'Mean', '3rd Qu.', 'Max.'].every((marca) => saida.includes(marca)),
  },
  {
    titulo: 'Contagens com table()',
    enunciado:
      'Conte quantos pacientes ficaram até 7 dias e quantos ficaram mais de 7 dias.',
    codigo: 'table(tempos > 7)',
    dica: 'A comparação tempos > 7 cria TRUE/FALSE; table() conta quantos valores caem em cada categoria.',
    verificar: async ({ saida }) =>
      saida.includes('FALSE') && saida.includes('TRUE') && /\b7\b/.test(saida) && /\b5\b/.test(saida),
  },
  {
    titulo: 'Histograma e boxplot',
    enunciado:
      'Produza um histograma e um boxplot dos tempos de internação.',
    codigo:
      'hist(tempos, main = "Tempos de internação", xlab = "Dias")\nboxplot(tempos, main = "Tempos de internação", ylab = "Dias")',
    dica: 'Cada função de gráfico abre um dispositivo e desenha a figura; rode as duas linhas para gerar as duas imagens.',
    verificar: async ({ imagens }) => imagens.length >= 2,
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let webR = null;
  let carregando = false;
  let executando = false;
  let exercicio = 0;

  const aviso = criar('div', 'console-aviso');
  const tituloAviso = criar('h3', null, 'O R vai rodar dentro do navegador');
  const textoAviso = criar(
    'p',
    null,
    'O primeiro clique baixa o R compilado em WebAssembly — dezenas de megabytes — e pode demorar. Depois do download, os exercícios rodam localmente, sem enviar dados a nenhum servidor. Se a conexão estiver lenta, você pode usar o R instalado no computador; os comandos são os mesmos.',
  );
  const botaoIniciar = criarBotao('iniciar R');
  const status = criar('p', 'console-status');
  status.setAttribute('aria-live', 'polite');
  status.textContent = 'O console ainda não foi iniciado.';
  aviso.append(tituloAviso, textoAviso, botaoIniciar, status);

  const area = criar('div', 'console-area');
  area.hidden = true;

  const nav = criar('div', 'controles');
  const seletor = criarOpcoes({
    nome: 'r-exercicio',
    rotulo: 'Exercício',
    opcoes: EXERCICIOS.map((ex, i) => ({ valor: String(i), texto: `${i + 1}. ${ex.titulo}` })),
    valorInicial: '0',
    aoMudar: (valor) => {
      exercicio = Number(valor);
      selecionarExercicio();
    },
  });
  nav.appendChild(seletor.el);

  const enunciado = criar('p', 'r-enunciado');
  const rotuloEditor = criar('label', 'visualmente-oculto', 'Código R');
  rotuloEditor.htmlFor = 'r-codigo';
  const editor = document.createElement('textarea');
  editor.id = 'r-codigo';
  editor.className = 'r-editor';
  editor.rows = 6;
  editor.spellcheck = false;
  editor.setAttribute('spellcheck', 'false');
  editor.setAttribute('autocapitalize', 'off');
  editor.setAttribute('autocomplete', 'off');

  const acoes = criar('div', 'acoes');
  const botaoExecutar = criarBotao('executar');
  const botaoConferir = criarBotao('executar e conferir');
  acoes.append(botaoExecutar, botaoConferir);

  const saida = document.createElement('pre');
  saida.className = 'r-saida';
  saida.setAttribute('aria-live', 'polite');
  saida.textContent = 'A saída do R aparece aqui.';

  const graficos = criar('div', 'r-graficos');
  const feedback = criar('p', 'r-feedback');
  feedback.setAttribute('aria-live', 'polite');
  feedback.hidden = true;

  area.append(nav, enunciado, rotuloEditor, editor, acoes, saida, graficos, feedback);

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Os dados são fictícios e ficam apenas no seu navegador. Se um comando der erro, leia a mensagem: ela costuma indicar o objeto ou o parêntese que faltou.';

  raiz.append(aviso, area, nota);

  botaoIniciar.addEventListener('click', iniciar);
  botaoExecutar.addEventListener('click', () => executar(false));
  botaoConferir.addEventListener('click', () => executar(true));

  function selecionarExercicio() {
    const ex = EXERCICIOS[exercicio];
    enunciado.textContent = ex.enunciado;
    editor.value = ex.codigo;
    saida.textContent = 'A saída do R aparece aqui.';
    graficos.innerHTML = '';
    feedback.hidden = true;
    feedback.textContent = '';
  }

  async function iniciar() {
    if (webR || carregando) return;
    carregando = true;
    botaoIniciar.disabled = true;
    status.textContent = 'Baixando e preparando o R… isso pode levar alguns minutos na primeira vez.';
    anunciar('Iniciando o R no navegador. O download pode demorar.');
    try {
      const { WebR, ChannelType } = await import(WEBR_URL);
      webR = new WebR({ channelType: ChannelType.PostMessage });
      await webR.init();
      await webR.evalRVoid(`tempos <- c(${DADOS.join(', ')})`);
      status.textContent = 'R pronto. A carga é local: os exercícios não enviam dados a servidores.';
      area.hidden = false;
      tituloAviso.hidden = true;
      textoAviso.hidden = true;
      botaoIniciar.hidden = true;
      selecionarExercicio();
      editor.focus();
      anunciar('R iniciado. Escolha um exercício.');
    } catch (erro) {
      console.error('Falha ao iniciar o webR:', erro);
      status.textContent =
        'Não foi possível iniciar o R no navegador. Verifique a conexão e tente novamente; se persistir, use o R instalado no computador.';
      botaoIniciar.disabled = false;
      botaoIniciar.textContent = 'tentar novamente';
    } finally {
      carregando = false;
    }
  }

  function desenharImagens(imagens) {
    graficos.innerHTML = '';
    imagens.forEach((imagem, indice) => {
      const figura = document.createElement('figure');
      figura.className = 'r-grafico';
      const canvas = document.createElement('canvas');
      canvas.width = imagem.width;
      canvas.height = imagem.height;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `Gráfico ${indice + 1} produzido pelo código R.`);
      canvas.getContext('2d').drawImage(imagem, 0, 0);
      const legenda = document.createElement('figcaption');
      legenda.textContent = `Gráfico ${indice + 1}`;
      figura.append(canvas, legenda);
      graficos.appendChild(figura);
    });
  }

  function textoDaSaida(objetos) {
    return objetos
      .filter((obj) => obj.type === 'stdout' || obj.type === 'stderr')
      .map((obj) => (typeof obj.data === 'string' ? obj.data : ''))
      .join('');
  }

  async function executar(conferir) {
    if (!webR || executando) return;
    executando = true;
    botaoExecutar.disabled = true;
    botaoConferir.disabled = true;
    feedback.hidden = true;
    graficos.innerHTML = '';
    saida.textContent = 'Executando…';

    const ex = EXERCICIOS[exercicio];
    let texto = '';
    let imagens = [];
    let erroR = null;

    try {
      const shelter = await new webR.Shelter();
      const captura = await shelter.captureR(editor.value, {
        withAutoprint: true,
        captureGraphics: { width: 560, height: 360, pointsize: 14, bg: '#f8f4ec' },
      });
      texto = textoDaSaida(captura.output);
      imagens = captura.images;
      saida.textContent = texto.trim()
        ? texto
        : imagens.length
          ? 'Sem saída de texto; os gráficos aparecem abaixo.'
          : '(sem saída)';
      desenharImagens(imagens);
      shelter.purge();
    } catch (erro) {
      erroR = erro;
      saida.textContent = `Erro no R:\n${erro.message}`;
    }

    if (!conferir) {
      executando = false;
      botaoExecutar.disabled = false;
      botaoConferir.disabled = false;
      return;
    }

    let correto = false;
    if (!erroR) {
      try {
        correto = await ex.verificar({ saida: texto, imagens, r: webR });
      } catch (erro) {
        correto = false;
        if (!texto) saida.textContent = `${saida.textContent}\n\n${erro.message}`;
      }
    }

    feedback.hidden = false;
    feedback.className = correto ? 'r-feedback r-feedback--ok' : 'r-feedback r-feedback--erro';
    if (correto) {
      feedback.textContent = 'Correto. O resultado confere com o esperado.';
      anunciar('Resposta correta.');
    } else if (erroR) {
      feedback.textContent = `Ainda não. ${ex.dica}`;
      anunciar('A execução encontrou um erro. Leia a mensagem e tente de novo.');
    } else {
      feedback.textContent = `Ainda não. ${ex.dica}`;
      anunciar('Ainda não está correto. Leia a dica.');
    }

    executando = false;
    botaoExecutar.disabled = false;
    botaoConferir.disabled = false;
  }

  selecionarExercicio();
}
