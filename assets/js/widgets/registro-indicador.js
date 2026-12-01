/* registro-indicador.js — Figura 12.2.
 *
 * Contagens do SIM e do SINASC viram taxa de mortalidade infantil. Dois
 * sliders — óbitos em menores de 1 ano e nascidos vivos — mostram o efeito de
 * numerador e denominador no indicador.
 */

import { criar, criarControle, fmt, fmtInt } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { taxaMortalidadeInfantil } from '../core/indicadores.js';

export function init(raiz) {
  raiz.innerHTML = '';

  let obitos = 18;
  let nascidos = 3000;

  const wrap = criar('div', 'taxa');

  const intro = criar('p', 'taxa-intro');
  intro.textContent =
    'A taxa de mortalidade infantil combina óbitos de menores de 1 ano, registrados no SIM, com nascidos vivos, registrados no SINASC. Ajuste as duas contagens para ver o indicador mudar.';

  const controles = criar('div', 'controles');
  const controleObitos = criarControle({
    id: 'taxa-obitos',
    rotulo: 'Óbitos em menores de 1 ano (SIM)',
    min: 0,
    max: 200,
    valor: obitos,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} óbitos`,
    aoMudar: (valor) => {
      obitos = valor;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  const controleNascidos = criarControle({
    id: 'taxa-nascidos',
    rotulo: 'Nascidos vivos (SINASC)',
    min: 1000,
    max: 50000,
    passo: 500,
    valor: nascidos,
    formatar: (v) => fmtInt(v),
    aria: (v) => `${v} nascidos vivos`,
    aoMudar: (valor) => {
      nascidos = valor;
      atualizar();
    },
    aoConfirmar: () => anunciar(resumoFalado()),
  });
  controles.append(controleObitos.el, controleNascidos.el);

  const leitura = criar('div', 'taxa-leitura');
  leitura.setAttribute('aria-live', 'polite');
  const valor = criar('p', 'taxa-valor');
  const unidade = criar('p', 'taxa-unidade', 'óbitos por 1.000 nascidos vivos');
  const conta = criar('p', 'taxa-conta');
  leitura.append(valor, unidade, conta);

  const barra = criar('div', 'taxa-barra');
  barra.setAttribute('aria-hidden', 'true');
  const barraPreenchida = criar('span');
  barra.appendChild(barraPreenchida);

  const nota = criar('p', 'nota-controlo');
  nota.textContent =
    'A taxa é uma razão: o numerador vem do SIM e o denominador, do SINASC. Os dois precisam se referir ao mesmo município e ao mesmo período. O denominador não é a população geral.';

  wrap.append(intro, controles, leitura, barra, nota);
  raiz.appendChild(wrap);

  function taxa() {
    return taxaMortalidadeInfantil(obitos, nascidos);
  }

  function resumoFalado() {
    return `Com ${obitos} óbitos e ${nascidos} nascidos vivos, a taxa é ${fmt(taxa(), 1)} óbitos por mil nascidos vivos.`;
  }

  function atualizar() {
    const valorTaxa = taxa();
    valor.textContent = fmt(valorTaxa, 1);
    conta.textContent = `${fmtInt(obitos)} ÷ ${fmtInt(nascidos)} × 1.000 = ${fmt(valorTaxa, 1)}`;
    barraPreenchida.style.width = `${Math.min(100, (valorTaxa / 30) * 100)}%`;
    barra.setAttribute('aria-label', `${fmt(valorTaxa, 1)} óbitos por 1.000 nascidos vivos`);
  }

  atualizar();
}
