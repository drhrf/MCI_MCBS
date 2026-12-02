/* bayes.js — Figura 11.5.
 *
 * Teorema de Bayes em frequências naturais: sensibilidade, especificidade e
 * prevalência definem quantos positivos são verdadeiros em 1.000 pessoas.
 * O valor preditivo positivo é a leitura que muda com a prevalência.
 */

import {
  criar,
  criarControle,
  criarLeitura,
  criarTabela,
  fmtInt,
  fmtPct,
  observarLargura,
} from './_comum.js';
import { frequenciasTeste } from '../core/probabilidade.js';
import { anunciar } from '../core/a11y.js';

export function init(raiz) {
  raiz.innerHTML = '';

  let sensibilidade = 0.9;
  let especificidade = 0.95;
  let prevalencia = 0.01;

  const controles = criar('div', 'controles');

  const controleSens = criarControle({
    id: 'bayes-sens',
    rotulo: 'Sensibilidade',
    min: 50,
    max: 99,
    valor: Math.round(sensibilidade * 100),
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `sensibilidade ${v} por cento`,
    aoMudar: (valor) => {
      sensibilidade = valor / 100;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controleEsp = criarControle({
    id: 'bayes-esp',
    rotulo: 'Especificidade',
    min: 50,
    max: 99,
    valor: Math.round(especificidade * 100),
    formatar: (v) => fmtPct(v, 0),
    aria: (v) => `especificidade ${v} por cento`,
    aoMudar: (valor) => {
      especificidade = valor / 100;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  const controlePrev = criarControle({
    id: 'bayes-prev',
    rotulo: 'Prevalência',
    min: 1,
    max: 200,
    passo: 1,
    valor: Math.round(prevalencia * 1000),
    formatar: (v) => fmtPct(v / 10, 1),
    aria: (v) => `prevalência ${fmtPct(v / 10, 1)}`,
    aoMudar: (valor) => {
      prevalencia = valor / 1000;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });

  controles.append(controleSens.el, controleEsp.el, controlePrev.el);

  const destaque = criar('p', 'resultado-destaque');
  destaque.setAttribute('aria-live', 'polite');

  const leitura = criarLeitura(
    [
      { chave: 'ppv', rotulo: 'Valor preditivo positivo' },
      { chave: 'npv', rotulo: 'Valor preditivo negativo' },
      { chave: 'positivos', rotulo: 'Testes positivos' },
      { chave: 'acuracia', rotulo: 'Acurácia' },
    ],
    { classe: 'leitura leitura--quatro' },
  );

  const icones = criar('div', 'bayes-icones');
  const legenda = criar('ul', 'bayes-legenda');
  const tabelaHost = criar('div', 'bayes-tabela');
  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'Sensibilidade e especificidade descrevem o teste. O valor preditivo positivo depende também da prevalência: com doença rara, mesmo um teste muito bom pode ter muitos falsos positivos.';

  raiz.append(controles, destaque, icones, legenda, leitura.el, tabelaHost, nota);

  function resumoFalado() {
    const f = frequenciasTeste({ sensibilidade, especificidade, prevalencia });
    return `Em ${fmtInt(f.total)} pessoas, ${fmtInt(f.positivos)} testam positivo; ${fmtPct((f.ppv || 0) * 100, 1)} dos positivos têm a doença.`;
  }

  function atualizar() {
    construir();
  }

  function construir() {
    const f = frequenciasTeste({ sensibilidade, especificidade, prevalencia });
    const largura = Math.max(260, Math.floor(icones.clientWidth || 560));
    icones.innerHTML = '';

    const colunas = 40;
    const linhas = 25;
    const passo = 10;
    const raio = 3.1;

    const svg = d3
      .select(icones)
      .append('svg')
      .attr('viewBox', `0 0 ${colunas * passo} ${linhas * passo}`)
      .attr('role', 'img');

    const grupos = [
      { tipo: 'tp', quantidade: f.verdadeirosPositivos, classe: 'cor-azul', forma: 'circulo' },
      { tipo: 'fn', quantidade: f.falsosNegativos, classe: 'icone-fn', forma: 'circulo' },
      { tipo: 'fp', quantidade: f.falsosPositivos, classe: 'cor-laranja', forma: 'quadrado' },
      { tipo: 'tn', quantidade: f.verdadeirosNegativos, classe: 'icone-tn', forma: 'quadrado' },
    ];

    let indice = 0;
    grupos.forEach((grupo) => {
      for (let i = 0; i < grupo.quantidade && indice < colunas * linhas; i++) {
        const coluna = indice % colunas;
        const linha = Math.floor(indice / colunas);
        const cx = coluna * passo + passo / 2;
        const cy = linha * passo + passo / 2;
        if (grupo.forma === 'circulo') {
          svg
            .append('circle')
            .attr('class', grupo.classe)
            .attr('cx', cx)
            .attr('cy', cy)
            .attr('r', raio);
        } else {
          svg
            .append('rect')
            .attr('class', grupo.classe)
            .attr('x', cx - raio)
            .attr('y', cy - raio)
            .attr('width', raio * 2)
            .attr('height', raio * 2);
        }
        indice += 1;
      }
    });

    svg.attr(
      'aria-label',
      `Em ${fmtInt(f.total)} pessoas, ${fmtInt(f.doentes)} têm a doença. ` +
        `${fmtInt(f.verdadeirosPositivos)} têm a doença e testam positivo; ` +
        `${fmtInt(f.falsosNegativos)} têm a doença e testam negativo; ` +
        `${fmtInt(f.falsosPositivos)} não têm a doença e testam positivo; ` +
        `${fmtInt(f.verdadeirosNegativos)} não têm a doença e testam negativo.`,
    );

    legenda.innerHTML = '';
    [
      { classe: 'cor-azul', forma: 'circulo', texto: `doentes com positivo (${fmtInt(f.verdadeirosPositivos)})` },
      { classe: 'icone-fn', forma: 'circulo', texto: `doentes com negativo (${fmtInt(f.falsosNegativos)})` },
      { classe: 'cor-laranja', forma: 'quadrado', texto: `saudáveis com positivo (${fmtInt(f.falsosPositivos)})` },
      { classe: 'icone-tn', forma: 'quadrado', texto: `saudáveis com negativo (${fmtInt(f.verdadeirosNegativos)})` },
    ].forEach((item) => {
      const li = criar('li', 'bayes-legenda-item');
      const simbolo = criar('span', `bayes-simbolo ${item.classe}${item.forma === 'circulo' ? ' bayes-simbolo--circulo' : ''}`);
      li.append(simbolo, document.createTextNode(item.texto));
      legenda.appendChild(li);
    });

    const ppvTexto = f.ppv === null ? '—' : fmtPct(f.ppv * 100, 1);
    destaque.innerHTML = '';
    destaque.append(
      document.createTextNode('Entre os testes positivos, '),
    );
    const valorDestaque = criar('strong', null, ppvTexto);
    destaque.append(
      valorDestaque,
      document.createTextNode(` têm a doença (${fmtInt(f.verdadeirosPositivos)} de ${fmtInt(f.positivos)}).`),
    );

    leitura.definir('ppv', ppvTexto);
    leitura.definir('npv', f.npv === null ? '—' : fmtPct(f.npv * 100, 1));
    leitura.definir('positivos', fmtInt(f.positivos));
    leitura.definir('acuracia', f.acuracia === null ? '—' : fmtPct(f.acuracia * 100, 1));

    tabelaHost.innerHTML = '';
    const tabela = criarTabela(
      [
        { texto: '' },
        { texto: 'Doente', numerico: true },
        { texto: 'Saudável', numerico: true },
      ],
      [
        ['Teste positivo', fmtInt(f.verdadeirosPositivos), fmtInt(f.falsosPositivos)],
        ['Teste negativo', fmtInt(f.falsosNegativos), fmtInt(f.verdadeirosNegativos)],
      ],
    );
    tabelaHost.appendChild(tabela.wrap);
  }

  const larguraInicial = icones.clientWidth;
  construir();
  observarLargura(icones, (largura) => {
    if (largura > 0 && largura !== larguraInicial) construir();
  });
}
