/* inducao-deducao-abducao.js — Figura 1.4.
 *
 * O mesmo surto de diarreia em uma creche, raciocinado por indução, dedução
 * e abdução. Três painéis selecionáveis mostram premissas, conclusão e o que
 * cada forma de raciocínio ganha e deixa em aberto.
 */

import { criar } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const CENARIO =
  'Uma creche de Cabo Frio registrou 12 casos de diarreia em uma semana. Onze das 12 crianças com diarreia usavam o mesmo bebedouro; entre as 30 crianças que não usavam, nenhuma adoeceu.';

const FORMAS = [
  {
    id: 'inducao',
    rotulo: 'Indução',
    resumo: 'Do particular para o geral',
    blocos: [
      {
        rotulo: 'O que se observa',
        texto:
          'Casos de diarreia se concentram entre crianças que usaram o bebedouro; entre as que não usaram, não houve caso.',
      },
      {
        rotulo: 'Conclusão',
        texto:
          'Hipótese geral: a água do bebedouro é a provável fonte do surto. A conclusão vale para o conjunto observado e orienta a investigação.',
      },
      {
        rotulo: 'O que ganha',
        texto:
          'A indução produz uma generalização útil a partir de casos concretos. É a base das descrições epidemiológicas e das primeiras hipóteses.',
      },
      {
        rotulo: 'O que falta',
        texto:
          'A generalização é provisória. Os casos observados não esgotam o mundo: outras causas possíveis precisam ser testadas. A indução não prova a regra; ela a propõe.',
      },
    ],
  },
  {
    id: 'deducao',
    rotulo: 'Dedução',
    resumo: 'Do geral para o particular',
    blocos: [
      {
        rotulo: 'Premissas',
        texto:
          'Se a água do bebedouro está contaminada, então as crianças que beberam dela devem ter risco maior de diarreia. A água está contaminada (hipótese).',
      },
      {
        rotulo: 'Conclusão',
        texto:
          'Logo, deve haver mais casos entre as crianças que usaram o bebedouro. Essa é uma previsão testável.',
      },
      {
        rotulo: 'O que ganha',
        texto:
          'A dedução transforma uma hipótese em consequência observável. É a engrenagem que liga a ideia ao teste no ciclo hipotético-dedutivo.',
      },
      {
        rotulo: 'O que falta',
        texto:
          'A validade da conclusão depende das premissas. Se a hipótese for falsa, a previsão pode não se confirmar; se a previsão falhar, é a hipótese que precisa ser revista. O raciocínio dedutivo não inventa a hipótese.',
      },
    ],
  },
  {
    id: 'abducao',
    rotulo: 'Abdução',
    resumo: 'A melhor explicação disponível',
    blocos: [
      {
        rotulo: 'O achado',
        texto:
          'O surto é incomum, começa em uma semana e se concentra em crianças que compartilham um bebedouro. Há um padrão que pede explicação.',
      },
      {
        rotulo: 'Conclusão',
        texto:
          'A hipótese mais plausível é a contaminação do bebedouro. Outras explicações — alimento, vírus, contato entre crianças — precisam ser comparadas e testadas.',
      },
      {
        rotulo: 'O que ganha',
        texto:
          'A abdução gera hipóteses novas diante de um achado surpreendente. É o raciocínio do plantão que pergunta “o que pode explicar isto?” e propõe uma causa para investigar.',
      },
      {
        rotulo: 'O que falta',
        texto:
          'A hipótese mais plausível não é a mais verdadeira. Abdução é criativa e falível; ela precisa passar pelo teste, como qualquer outra hipótese.',
      },
    ],
  },
];

export function init(raiz) {
  raiz.innerHTML = '';

  let ativa = FORMAS[0].id;

  const wrap = criar('div', 'raciocinios');

  const cenario = criar('p', 'raciocinios-cenario');
  cenario.appendChild(criar('span', 'rotulo', 'O mesmo cenário'));
  cenario.appendChild(document.createTextNode(` ${CENARIO}`));

  const abas = criar('div', 'raciocinios-abas');
  abas.setAttribute('role', 'tablist');
  abas.setAttribute('aria-label', 'Formas de raciocínio');

  /* Um único painel serve às três abas: o id é fixo, para que o aria-controls
   * de todas as abas aponte para um elemento que existe. */
  const painel = criar('div', 'raciocinios-painel');
  painel.id = 'raciocinio-painel';
  painel.setAttribute('role', 'tabpanel');
  painel.setAttribute('tabindex', '-1');

  const botoes = FORMAS.map((forma) => {
    const botao = criar('button', 'raciocinio-aba');
    botao.type = 'button';
    botao.id = `raciocinio-aba-${forma.id}`;
    botao.setAttribute('role', 'tab');
    botao.setAttribute('aria-selected', 'false');
    botao.setAttribute('aria-controls', 'raciocinio-painel');
    botao.innerHTML = `<span class="raciocinio-aba-rotulo">${forma.rotulo}</span><span class="raciocinio-aba-resumo">${forma.resumo}</span>`;
    botao.addEventListener('click', () => mostrar(forma.id, true));
    botao.addEventListener('keydown', (evento) => {
      const indice = FORMAS.findIndex((f) => f.id === ativa);
      if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
        evento.preventDefault();
        const proximo = (indice + 1) % FORMAS.length;
        mostrar(FORMAS[proximo].id, true);
        botoes[proximo].focus();
      }
      if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
        evento.preventDefault();
        const anterior = (indice - 1 + FORMAS.length) % FORMAS.length;
        mostrar(FORMAS[anterior].id, true);
        botoes[anterior].focus();
      }
      if (evento.key === 'Home') {
        evento.preventDefault();
        mostrar(FORMAS[0].id, true);
        botoes[0].focus();
      }
      if (evento.key === 'End') {
        evento.preventDefault();
        const ultimo = FORMAS.length - 1;
        mostrar(FORMAS[ultimo].id, true);
        botoes[ultimo].focus();
      }
    });
    abas.appendChild(botao);
    return botao;
  });

  wrap.append(cenario, abas, painel);
  raiz.appendChild(wrap);

  function mostrar(id, anunciarTroca = false) {
    ativa = id;
    const forma = FORMAS.find((f) => f.id === id);
    botoes.forEach((botao, indice) => {
      const selecionado = FORMAS[indice].id === id;
      botao.setAttribute('aria-selected', String(selecionado));
      botao.tabIndex = selecionado ? 0 : -1;
      botao.classList.toggle('raciocinio-aba--ativa', selecionado);
    });

    painel.setAttribute('aria-labelledby', `raciocinio-aba-${forma.id}`);
    painel.innerHTML = '';
    painel.appendChild(criar('h3', 'raciocinio-titulo', `${forma.rotulo}: ${forma.resumo.toLowerCase()}`));

    forma.blocos.forEach((bloco) => {
      const caixa = criar('div', 'raciocinio-bloco');
      caixa.appendChild(criar('p', 'raciocinio-rotulo', bloco.rotulo));
      caixa.appendChild(criar('p', null, bloco.texto));
      painel.appendChild(caixa);
    });

    if (anunciarTroca) {
      anunciar(`${forma.rotulo}. ${forma.blocos[0].texto}`);
      focar(painel);
    }
  }

  mostrar(ativa, false);
}
