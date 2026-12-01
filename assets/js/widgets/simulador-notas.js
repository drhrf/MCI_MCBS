/* simulador-notas.js — simulador da página de cronograma.
 *
 * Regras (2026.1): AV 1 e AV 2 valem até 2,5 pontos; AV 3, até 5,0.
 * NT = AV 1 + AV 2 + AV 3. Aprovação direta com NT ≥ 7,0.
 * Com NT < 7,0: NF = (AV F + 2 × NT) / 3, e a aprovação exige NF ≥ 5,0,
 * logo AV F ≥ 15,0 − 2 × NT.
 *
 * Trabalhamos em décimos de ponto para evitar erros de ponto flutuante.
 */

import { criarControle, criar, fmt } from './_comum.js';
import { anunciar } from '../core/a11y.js';

const MAX_AVF_DECIMOS = 100; // 10,0 pontos
const MINIMO_NF_DECIMOS = 50; // 5,0 pontos
const APROVACAO_DIRETA_DECIMOS = 70; // 7,0 pontos

function pontos(dezimos) {
  return fmt(dezimos / 10, 1);
}

export function init(raiz) {
  raiz.innerHTML = '';

  const estado = {
    av1: 18, // 1,8 ponto
    av2: 16, // 1,6 ponto
    av3: 32, // 3,2 pontos
  };

  const controles = criar('div', 'controles');

  const criarControleNota = (id, rotulo, maximoDecimos, chave) =>
    criarControle({
      id,
      rotulo,
      min: 0,
      max: maximoDecimos,
      passo: 1,
      valor: estado[chave],
      formatar: (v) => pontos(v),
      aria: (v) => `${pontos(v)} de ${pontos(maximoDecimos)} pontos`,
      aoMudar: (v) => {
        estado[chave] = v;
        atualizar();
      },
      aoConfirmar: () => anunciar(resumoFalado()),
    });

  const av1 = criarControleNota('sim-nota-av1', 'AV 1 · até 2,5', 25, 'av1');
  const av2 = criarControleNota('sim-nota-av2', 'AV 2 · até 2,5', 25, 'av2');
  const av3 = criarControleNota('sim-nota-av3', 'AV 3 · até 5,0', 50, 'av3');
  controles.append(av1.el, av2.el, av3.el);

  const leitura = criar('div', 'leitura');
  const itemNT = criar('div', 'leitura-item');
  itemNT.appendChild(criar('span', 'leitura-rotulo', 'Nota do semestre · NT'));
  const valorNT = criar('span', 'leitura-valor leitura-valor--destaque');
  itemNT.appendChild(valorNT);

  const itemAvf = criar('div', 'leitura-item');
  itemAvf.appendChild(criar('span', 'leitura-rotulo', 'Mínimo na AV F'));
  const valorAvf = criar('span', 'leitura-valor');
  itemAvf.appendChild(valorAvf);

  const itemNf = criar('div', 'leitura-item');
  itemNf.appendChild(criar('span', 'leitura-rotulo', 'Média final com AV F = 10,0'));
  const valorNf = criar('span', 'leitura-valor');
  itemNf.appendChild(valorNf);

  leitura.append(itemNT, itemAvf, itemNf);

  const formula = criar('p', 'calculo-formula');
  const situacao = criar('div', 'situacao');

  raiz.append(controles, leitura, formula, situacao);

  function calcular() {
    const ntDecimos = estado.av1 + estado.av2 + estado.av3;
    const aprovadoDireto = ntDecimos >= APROVACAO_DIRETA_DECIMOS;
    const avfNecessariaDecimos = MINIMO_NF_DECIMOS * 3 - 2 * ntDecimos;
    const nfComDez = (MAX_AVF_DECIMOS + 2 * ntDecimos) / 3;
    return {
      ntDecimos,
      aprovadoDireto,
      avfNecessariaDecimos,
      avfImpossivel: avfNecessariaDecimos > MAX_AVF_DECIMOS,
      nfComDez,
    };
  }

  function atualizar() {
    const r = calcular();
    valorNT.textContent = pontos(r.ntDecimos);

    formula.textContent = `NT = ${pontos(estado.av1)} + ${pontos(estado.av2)} + ${pontos(estado.av3)} = ${pontos(r.ntDecimos)}.`;

    if (r.aprovadoDireto) {
      valorAvf.textContent = '—';
      itemAvf.querySelector('.leitura-rotulo').textContent = 'AV F';
      valorNf.textContent = '—';
      itemNf.hidden = true;
      situacao.innerHTML = '';
      const forte = criar('strong', null, `Aprovado direto com NT = ${pontos(r.ntDecimos)}.`);
      situacao.append(
        forte,
        document.createTextNode(' A AV F não é necessária; a nota final do semestre é a NT.'),
      );
      return;
    }

    itemAvf.querySelector('.leitura-rotulo').textContent = 'Mínimo na AV F';
    itemNf.hidden = false;
    valorNf.textContent = pontos(Math.round(r.nfComDez));

    situacao.innerHTML = '';

    if (r.avfImpossivel) {
      valorAvf.textContent = '—';
      const forte = criar('strong', null, 'Insuficiente mesmo com 10,0 na AV F.');
      situacao.append(
        forte,
        document.createTextNode(
          ` Com NT = ${pontos(r.ntDecimos)}, seriam necessários ${pontos(r.avfNecessariaDecimos)} pontos na AV F, acima do máximo de 10,0. Com a nota máxima, a média final seria ${pontos(Math.round(r.nfComDez))}.`,
        ),
      );
      return;
    }

    valorAvf.textContent = pontos(r.avfNecessariaDecimos);
    const forte = criar('strong', null, `A AV F é necessária.`);
    situacao.append(
      forte,
      document.createTextNode(
        ` Com NT = ${pontos(r.ntDecimos)}, a nota mínima na AV F é ${pontos(r.avfNecessariaDecimos)} para chegar à média final 5,0. Com AV F = 10,0, a média final seria ${pontos(Math.round(r.nfComDez))}.`,
      ),
    );
  }

  function resumoFalado() {
    const r = calcular();
    if (r.aprovadoDireto) {
      return `Nota do semestre ${pontos(r.ntDecimos)}. Aprovado direto, sem AV F.`;
    }
    if (r.avfImpossivel) {
      return `Nota do semestre ${pontos(r.ntDecimos)}. Mesmo com 10 na AV F, a média não alcança 5.`;
    }
    return `Nota do semestre ${pontos(r.ntDecimos)}. São necessários ${pontos(r.avfNecessariaDecimos)} pontos na AV F.`;
  }

  atualizar();
}
