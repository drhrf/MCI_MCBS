/* _pergunta.js — pergunta de múltipla escolha dentro de uma figura.
 *
 * Mesmo visual do quiz das aulas (fieldset, alternativas separadas por
 * filetes, feedback com “Correto”/“Incorreto” e explicação). Usado pelas
 * figuras de Metodologia Científica II que pedem uma decisão do estudante.
 */

import { criar, criarBotao } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';

const LETRAS = 'ABCDEFGH';
let contador = 0;

/**
 * @param {{enunciado:string, contexto?:string, numero?:number, rotuloNumero?:string,
 *   alternativas:{texto:string, correta?:boolean, explicacao?:string}[],
 *   aoResponder?:(acertou:boolean)=>void}} opcoes
 * Devolve { el, reiniciar() }.
 */
export function criarPergunta({ enunciado, contexto, numero, rotuloNumero = 'Questão', alternativas, aoResponder }) {
  contador += 1;
  const nome = `pergunta-figura-${contador}`;
  const correta = alternativas.findIndex((a) => a.correta);

  const campo = criar('fieldset', 'questao questao--figura');
  const legenda = criar('legend');
  if (numero) legenda.appendChild(criar('span', 'questao-num', `${rotuloNumero} ${numero}`));
  legenda.appendChild(document.createTextNode(enunciado));
  campo.appendChild(legenda);
  if (contexto) campo.appendChild(criar('p', 'questao-contexto', contexto));

  const lista = criar('div', 'alternativas');
  alternativas.forEach((alternativa, i) => {
    const rotulo = criar('label', 'alternativa');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = nome;
    input.value = String(i);
    rotulo.append(input, criar('span', 'alternativa-letra', LETRAS[i]), criar('span', null, alternativa.texto));
    lista.appendChild(rotulo);
  });
  campo.appendChild(lista);

  const acoes = criar('div', 'questao-acoes');
  const botao = criarBotao('Conferir', { classe: 'botao botao--acento' });
  const aviso = criar('span', 'questao-aviso');
  aviso.setAttribute('aria-live', 'polite');
  acoes.append(botao, aviso);
  campo.appendChild(acoes);

  const retorno = criar('div', 'questao-retorno');
  campo.appendChild(retorno);

  botao.addEventListener('click', () => {
    const marcada = lista.querySelector('input:checked');
    if (!marcada) {
      aviso.textContent = 'Escolha uma alternativa antes de conferir.';
      return;
    }
    aviso.textContent = '';
    const escolhida = Number(marcada.value);
    const acertou = escolhida === correta;
    [...lista.children].forEach((el, j) => {
      el.classList.toggle('alternativa--correta', j === correta);
      el.classList.toggle('alternativa--errada-escolhida', j === escolhida && !acertou);
    });

    retorno.innerHTML = '';
    const feedback = criar('div', `feedback ${acertou ? 'feedback--certo' : 'feedback--errado'}`);
    feedback.appendChild(criar('span', 'rotulo', acertou ? 'Correto' : 'Incorreto'));
    if (!acertou && alternativas[escolhida].explicacao) {
      feedback.appendChild(criar('p', null, `Sobre a sua escolha: ${alternativas[escolhida].explicacao}`));
    }
    if (alternativas[correta].explicacao) {
      feedback.appendChild(criar('p', null, alternativas[correta].explicacao));
    }
    feedback.tabIndex = -1;
    retorno.appendChild(feedback);
    anunciar(acertou ? 'Correto.' : 'Incorreto.');
    focar(feedback);
    if (aoResponder) aoResponder(acertou);
  });

  return {
    el: campo,
    reiniciar() {
      lista.querySelectorAll('input').forEach((input) => {
        input.checked = false;
      });
      [...lista.children].forEach((el) => el.classList.remove('alternativa--correta', 'alternativa--errada-escolhida'));
      retorno.innerHTML = '';
      aviso.textContent = '';
    },
  };
}
