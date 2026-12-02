/* phacking.js — Figura 2.3.
 *
 * Simulador do jardim dos caminhos que se bifurcam: os dados não têm efeito
 * verdadeiro, mas o estudante pode escolher desfecho, subgrupo e exclusão de
 * extremos. O contador registra quantas análises foram exploradas e mostra a
 * menor probabilidade encontrada.
 */

import {
  criar,
  criarBotao,
  criarControleSemente,
  criarLeitura,
  fmt,
  fmtInt,
  fmtPct,
} from './_comum.js';
import {
  DESFECHOS,
  SUBGRUPOS,
  TOTAL_ANALISES,
  gerarPacientes,
  analisar,
  todasAnalises,
  chaveAnalise,
  chanceAoMenosUm,
} from '../core/phacking.js';
import { anunciar, focar } from '../core/a11y.js';

export function init(raiz) {
  raiz.innerHTML = '';

  let semente = 2026;
  let pacientes = gerarPacientes(semente);
  let todas = todasAnalises(pacientes);
  let desfecho = 'dor';
  let subgrupo = 'todos';
  let excluirExtremos = false;
  const exploradas = new Set();

  const wrap = criar('div', 'phacking');

  const intro = criar('p', 'phacking-intro');
  intro.textContent =
    'Os dois grupos foram gerados sem diferença verdadeira. Mude o desfecho, o subgrupo ou a regra de exclusão e veja quantas análises você consegue explorar. O contador guarda a menor probabilidade que apareceu.';

  const controles = criar('div', 'controles');
  const linhaFiltros = criar('div', 'controles-linha phacking-filtros');

  const grupoDesfecho = criar('div', 'controle-grupo');
  const labelDesfecho = criar('label', 'controle-rotulo', 'Desfecho');
  labelDesfecho.htmlFor = 'phacking-desfecho';
  const selectDesfecho = document.createElement('select');
  selectDesfecho.id = 'phacking-desfecho';
  selectDesfecho.className = 'phacking-select';
  DESFECHOS.forEach((d) => {
    const o = document.createElement('option');
    o.value = d.id;
    o.textContent = d.nome;
    selectDesfecho.appendChild(o);
  });
  selectDesfecho.addEventListener('change', () => {
    desfecho = selectDesfecho.value;
    atualizar('desfecho');
  });
  grupoDesfecho.append(labelDesfecho, selectDesfecho);

  const grupoSubgrupo = criar('div', 'controle-grupo');
  const labelSubgrupo = criar('label', 'controle-rotulo', 'Subgrupo');
  labelSubgrupo.htmlFor = 'phacking-subgrupo';
  const selectSubgrupo = document.createElement('select');
  selectSubgrupo.id = 'phacking-subgrupo';
  selectSubgrupo.className = 'phacking-select';
  SUBGRUPOS.forEach((s) => {
    const o = document.createElement('option');
    o.value = s.id;
    o.textContent = s.nome;
    selectSubgrupo.appendChild(o);
  });
  selectSubgrupo.addEventListener('change', () => {
    subgrupo = selectSubgrupo.value;
    atualizar('subgrupo');
  });
  grupoSubgrupo.append(labelSubgrupo, selectSubgrupo);

  const grupoExtremos = criar('div', 'controle-grupo phacking-extremos');
  const labelExtremos = criar('label', 'opcao');
  const checkExtremos = document.createElement('input');
  checkExtremos.type = 'checkbox';
  const textoExtremos = criar('span', null, 'Excluir valores extremos (1,5 × IQR)');
  labelExtremos.append(checkExtremos, textoExtremos);
  checkExtremos.addEventListener('change', () => {
    excluirExtremos = checkExtremos.checked;
    atualizar('extremos');
  });
  grupoExtremos.appendChild(labelExtremos);

  linhaFiltros.append(grupoDesfecho, grupoSubgrupo, grupoExtremos);

  const linhaSemente = criar('div', 'controles-linha');
  const controleSemente = criarControleSemente({
    valor: semente,
    aoMudar: (nova) => {
      semente = nova;
      reiniciarDados();
    },
  });
  linhaSemente.appendChild(controleSemente.el);

  controles.append(linhaFiltros, linhaSemente);

  const leitura = criarLeitura(
    [
      { chave: 'tratamento', rotulo: 'Média tratamento', nota: 'n = —' },
      { chave: 'controle', rotulo: 'Média controle', nota: 'n = —' },
      { chave: 'diferenca', rotulo: 'Diferença', nota: 'tratamento − controle' },
      { chave: 'p', rotulo: 'p bilateral', nota: 'teste t de Welch' },
    ],
    { classe: 'leitura leitura--quatro phacking-leitura' },
  );

  const tabelaWrap = criar('div', 'tabela-wrap phacking-tabela');
  const tabela = document.createElement('table');
  tabela.className = 'tabela tabela--widget';
  tabela.innerHTML =
    '<thead><tr><th>Grupo</th><th class="num">n</th><th class="num">Média</th><th class="num">DP</th></tr></thead><tbody></tbody>';
  tabelaWrap.appendChild(tabela);

  const contador = criar('div', 'phacking-contador');
  contador.setAttribute('aria-live', 'polite');
  const linhaContagem = criar('p', 'phacking-contagem');
  const linhaMenor = criar('p', 'phacking-menor');
  const linhaChance = criar('p', 'phacking-chance');
  const barra = criar('div', 'phacking-barra');
  barra.setAttribute('aria-hidden', 'true');
  const barraPreenchida = criar('span');
  barra.appendChild(barraPreenchida);
  contador.append(linhaContagem, linhaMenor, linhaChance, barra);

  const status = criar('div', 'phacking-status');
  status.setAttribute('aria-live', 'polite');

  const acoes = criar('div', 'acao-linha');
  const botaoRevelar = criarBotao('Revelar o que está acontecendo', { classe: 'botao' });
  const botaoRecomecar = criarBotao('Recomeçar', { classe: 'botao botao--texto' });
  acoes.append(botaoRevelar, botaoRecomecar);

  const revelacao = criar('div', 'phacking-revelacao');
  revelacao.hidden = true;

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A probabilidade exibida é bilateral e usa o teste t de Welch. Os dados são fictícios e nenhuma diferença foi programada entre os grupos.';

  wrap.append(intro, controles, leitura.el, tabelaWrap, contador, status, acoes, revelacao, nota);
  raiz.appendChild(wrap);

  function formatarP(p) {
    if (!Number.isFinite(p)) return '—';
    if (p < 0.0001) return '< 0,0001';
    return fmt(p, 4);
  }

  function analiseAtual() {
    return todas.find(
      (a) =>
        a.desfecho === desfecho &&
        a.subgrupo === subgrupo &&
        a.excluirExtremos === excluirExtremos,
    );
  }

  function casasDoDesfecho() {
    const d = DESFECHOS.find((item) => item.id === desfecho);
    return d ? d.casas : 1;
  }

  function atualizar(origem = 'controle', anunciarMudanca = true) {
    const analise = analiseAtual();
    const chave = chaveAnalise({ desfecho, subgrupo, excluirExtremos });
    exploradas.add(chave);

    if (!analise || !analise.resultado) {
      leitura.definir('tratamento', '—');
      leitura.definir('controle', '—');
      leitura.definir('diferenca', '—');
      leitura.definir('p', '—');
      atualizarContadores();
      return;
    }

    const r = analise.resultado;
    const casas = casasDoDesfecho();
    const nomeDesfecho = DESFECHOS.find((d) => d.id === desfecho)?.nome || desfecho;
    const nomeSubgrupo = SUBGRUPOS.find((s) => s.id === subgrupo)?.nome || subgrupo;

    leitura.definir('tratamento', `${fmt(r.mediaA, casas)}`);
    leitura.definir('controle', `${fmt(r.mediaB, casas)}`);
    leitura.definir('diferenca', `${r.diferenca > 0 ? '+' : ''}${fmt(r.diferenca, casas)}`);
    leitura.definir('p', formatarP(r.p));
    leitura.definirNota('tratamento', `n = ${r.nA}`);
    leitura.definirNota('controle', `n = ${r.nB}`);

    const corpo = tabela.querySelector('tbody');
    corpo.innerHTML = '';
    [
      { nome: 'Tratamento', n: r.nA, media: r.mediaA, desvio: r.desvioA },
      { nome: 'Controle', n: r.nB, media: r.mediaB, desvio: r.desvioB },
    ].forEach((linha) => {
      const tr = document.createElement('tr');
      const nome = document.createElement('td');
      nome.textContent = linha.nome;
      const n = document.createElement('td');
      n.className = 'num';
      n.textContent = fmtInt(linha.n);
      const mediaTd = document.createElement('td');
      mediaTd.className = 'num';
      mediaTd.textContent = fmt(linha.media, casas);
      const dp = document.createElement('td');
      dp.className = 'num';
      dp.textContent = fmt(linha.desvio, casas);
      tr.append(nome, n, mediaTd, dp);
      corpo.appendChild(tr);
    });

    status.innerHTML = '';
    const caixa = criar('div', `feedback ${r.p < 0.05 ? 'feedback--errado' : 'feedback--certo'}`);
    caixa.appendChild(criar('span', 'rotulo', r.p < 0.05 ? 'p < 0,05' : 'p ≥ 0,05'));
    const texto = criar('p');
    if (r.p < 0.05) {
      texto.textContent = `Nesta análise, p = ${formatarP(r.p)}. O resultado parece “significativo”, mas ele foi escolhido depois de ver os dados. É o tipo de achado que o jardim dos caminhos produz por azar.`;
    } else {
      texto.textContent = `Nesta análise, p = ${formatarP(r.p)}. Nada de especial. O estudante pode tentar outra combinação e continuar procurando.`;
    }
    caixa.appendChild(texto);
    caixa.setAttribute('tabindex', '-1');
    status.appendChild(caixa);

    atualizarContadores();
    if (anunciarMudanca) {
      anunciar(
        `${nomeDesfecho}, ${nomeSubgrupo}${excluirExtremos ? ', sem extremos' : ''}: p ${formatarP(r.p)}. ${exploradas.size} análises exploradas.`,
      );
    }
  }

  function atualizarContadores() {
    const k = exploradas.size;
    const menor = Math.min(
      ...todas
        .filter((a) => exploradas.has(a.chave) && a.resultado)
        .map((a) => a.resultado.p),
    );
    linhaContagem.textContent = `Análises exploradas: ${fmtInt(k)} de ${fmtInt(TOTAL_ANALISES)} possíveis.`;
    linhaMenor.textContent = `Menor p encontrado até agora: ${Number.isFinite(menor) ? formatarP(menor) : '—'}.`;
    const chance = chanceAoMenosUm(k);
    linhaChance.textContent = `Se os testes fossem independentes, a chance de ao menos um p < 0,05 seria ${fmtPct(chance * 100, 1)}. Eles não são independentes; o número serve de ilustração.`;
    barraPreenchida.style.width = `${(k / TOTAL_ANALISES) * 100}%`;
    barra.setAttribute(
      'aria-label',
      `${k} de ${TOTAL_ANALISES} análises exploradas`,
    );
  }

  function revelar() {
    revelacao.hidden = false;
    revelacao.innerHTML = '';

    const significativas = todas
      .filter((a) => a.resultado && a.resultado.p < 0.05)
      .sort((a, b) => a.resultado.p - b.resultado.p);

    revelacao.appendChild(criar('p', 'rotulo', 'O jardim dos caminhos'));
    revelacao.appendChild(
      criar(
        'p',
        null,
        'Os 80 pacientes vieram da mesma distribuição nos dois grupos: não existe efeito verdadeiro do tratamento. Ainda assim, entre as 60 análises possíveis, algumas produzem p < 0,05 por variação aleatória.',
      ),
    );

    const resumo = criar('p');
    const quantidadeExplorada = `${fmtInt(exploradas.size)} ${exploradas.size === 1 ? 'análise' : 'análises'}`;
    resumo.textContent = `Nesta amostra, ${fmtInt(significativas.length)} de ${fmtInt(TOTAL_ANALISES)} análises alcançam p < 0,05. Você explorou ${quantidadeExplorada}.`;
    revelacao.appendChild(resumo);

    if (significativas.length > 0) {
      const lista = document.createElement('ul');
      lista.className = 'phacking-lista';
      significativas.forEach((a) => {
        const li = document.createElement('li');
        li.textContent = `${a.desfechoNome} · ${a.subgrupoNome}${a.excluirExtremos ? ' · sem extremos' : ''}: p = ${formatarP(a.resultado.p)}`;
        lista.appendChild(li);
      });
      revelacao.appendChild(lista);
    }

    const licao = criar('p');
    licao.textContent =
      'O problema não é fazer várias análises; é escolher a que será relatada depois de ver os dados e apresentá-la como se fosse a única planejada. Registro prévio, hipótese definida antes e relato de todas as análises mudam o significado do p.';
    revelacao.appendChild(licao);

    const notaFinal = criar('p', 'nota-controlo');
    notaFinal.textContent =
      'O contador de análises não mede significância: mede oportunidades. Quanto mais combinações se testam, maior a chance de que alguma pareça interessante por acaso.';
    revelacao.appendChild(notaFinal);

    anunciar(
      `Revelação: não existe efeito verdadeiro. ${significativas.length} de ${TOTAL_ANALISES} análises alcançam p < 0,05 por azar.`,
    );
    focar(revelacao);
  }

  function reiniciarDados() {
    pacientes = gerarPacientes(semente);
    todas = todasAnalises(pacientes);
    exploradas.clear();
    revelacao.hidden = true;
    revelacao.innerHTML = '';
    atualizar('semente', false);
    anunciar(`Nova amostra com semente ${semente}. ${exploradas.size} análise explorada.`);
  }

  function recomecar() {
    semente = 2026;
    controleSemente.definir(2026);
    desfecho = 'dor';
    subgrupo = 'todos';
    excluirExtremos = false;
    selectDesfecho.value = 'dor';
    selectSubgrupo.value = 'todos';
    checkExtremos.checked = false;
    pacientes = gerarPacientes(semente);
    todas = todasAnalises(pacientes);
    exploradas.clear();
    revelacao.hidden = true;
    revelacao.innerHTML = '';
    atualizar('reinicio', false);
    anunciar('Simulador reiniciado: semente 2026, desfecho dor, todos os participantes.');
  }

  botaoRevelar.addEventListener('click', revelar);
  botaoRecomecar.addEventListener('click', recomecar);

  atualizar('inicio', false);
}
