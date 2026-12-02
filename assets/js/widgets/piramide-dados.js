/* piramide-dados.js — Figura 6.1.
 *
 * Passo a passo pela hierarquia dados → informação → conhecimento usando um
 * caso clínico de glicemia. Sem sorteio: a interação é a navegação pelos
 * degraus.
 */

import { criar, criarBotao } from './_comum.js';

const PASSOS = [
  {
    rotulo: 'Dados',
    corpo:
      'Os registros brutos: o que foi medido, digitado ou anotado, sem interpretação. ' +
      'Um valor isolado ainda não diz o que a pessoa tem.',
    exemplo:
      'Glicemia de jejum 142 mg/dL; idade 52 anos; duas consultas em março.',
    destaque:
      'Dados são a matéria-prima. Sozinhos, não têm significado clínico.',
  },
  {
    rotulo: 'Informação',
    corpo:
      'Dados organizados, comparados com um critério e colocados em contexto; já respondem ' +
      'a uma pergunta. A informação descreve, mas ainda não explica nem prevê.',
    exemplo:
      'A glicemia ficou acima do ponto de corte de 126 mg/dL nas duas medidas.',
    destaque:
      'Aqui o dado virou informação porque foi comparado a uma referência.',
  },
  {
    rotulo: 'Conhecimento',
    corpo:
      'Regras generalizáveis, construídas e testadas em muitos casos, que orientam decisões. ' +
      'O conhecimento conecta o caso individual a evidências de outros pacientes.',
    exemplo:
      'Em adultos com duas medidas de glicemia ≥ 126 mg/dL, o diagnóstico de diabetes é ' +
      'provável e o acompanhamento reduz complicações.',
    destaque:
      'Conhecimento não brota dos dados: exige método, comparação e repetição.',
  },
];

const POLIGONOS = [
  '20,232 340,232 301,166 59,166',
  '59,166 301,166 267,100 93,100',
  '93,100 267,100 236,34 124,34',
];

const ALTURAS_TEXTO = [206, 140, 74];

export function init(raiz) {
  raiz.innerHTML = '';

  let atual = 0;

  const layout = criar('div', 'piramide-layout');

  const svgHost = criar('div', 'piramide-svg');
  svgHost.innerHTML = `
    <svg viewBox="0 0 360 260" role="img" aria-label="Pirâmide de três degraus: dados na base, informação no meio e conhecimento no topo.">
      ${PASSOS.map(
        (passo, i) => `
        <g class="piramide-nivel" data-passo="${i}" tabindex="0" role="button"
           aria-label="Degrau ${i + 1}: ${passo.rotulo}" aria-pressed="false">
          <polygon class="piramide-nivel-poly" points="${POLIGONOS[i]}"></polygon>
          <text class="piramide-nivel-texto" x="180" y="${ALTURAS_TEXTO[i]}" text-anchor="middle">${passo.rotulo.toUpperCase()}</text>
        </g>`,
      ).join('')}
    </svg>
  `;

  const painel = criar('div', 'piramide-texto');
  painel.setAttribute('aria-live', 'polite');

  const passoRotulo = criar('p', 'rotulo');
  const titulo = criar('p', 'piramide-titulo');
  const corpo = criar('p', 'piramide-corpo');
  const exemplo = criar('p', 'piramide-exemplo');
  const destaque = criar('p', 'nota-controlo');

  const acoes = criar('div', 'acao-linha');
  const anterior = criarBotao('Degrau anterior', { classe: 'botao' });
  const proximo = criarBotao('Próximo degrau', { classe: 'botao botao--acento' });
  acoes.append(anterior, proximo);

  painel.append(passoRotulo, titulo, corpo, exemplo, destaque, acoes);
  layout.append(svgHost, painel);
  raiz.appendChild(layout);

  const niveis = [...svgHost.querySelectorAll('.piramide-nivel')];

  function refletir() {
    const passo = PASSOS[atual];
    passoRotulo.textContent = `Degrau ${atual + 1} de ${PASSOS.length}`;
    titulo.textContent = passo.rotulo;
    corpo.textContent = passo.corpo;
    exemplo.textContent = passo.exemplo;
    destaque.textContent = passo.destaque;

    niveis.forEach((nivel, i) => {
      const ativo = i === atual;
      nivel.classList.toggle('piramide-nivel--ativo', ativo);
      nivel.setAttribute('aria-pressed', String(ativo));
    });

    anterior.disabled = atual === 0;
    proximo.disabled = atual === PASSOS.length - 1;
    proximo.textContent = atual === PASSOS.length - 1 ? 'Fim da pirâmide' : 'Próximo degrau';
  }

  function irPara(indice) {
    atual = Math.max(0, Math.min(PASSOS.length - 1, indice));
    refletir();
  }

  niveis.forEach((nivel, i) => {
    nivel.addEventListener('click', () => irPara(i));
    nivel.addEventListener('keydown', (evento) => {
      if (evento.key === 'Enter' || evento.key === ' ') {
        evento.preventDefault();
        irPara(i);
      }
    });
  });

  anterior.addEventListener('click', () => irPara(atual - 1));
  proximo.addEventListener('click', () => irPara(atual + 1));

  refletir();
}
