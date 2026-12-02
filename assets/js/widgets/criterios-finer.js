/* criterios-finer.js — Figura 3.1 de Metodologia Científica II.
 *
 * Seis perguntas de pesquisa candidatas. Para cada uma, o estudante indica o
 * critério FINER mais comprometido (ou que a pergunta atende aos cinco) e
 * recebe a explicação. Um contador acompanha os acertos.
 */

import { criar } from './_comum.js';
import { criarPergunta } from './_pergunta.js';
import { CRITERIOS_FINER, PERGUNTAS_FINER } from './_dados-mc2.js';

export function init(raiz) {
  raiz.innerHTML = '';
  const wrap = criar('div', 'finer');

  const legenda = criar('dl', 'finer-legenda');
  [
    ['F', 'Factível: cabe no tempo, no orçamento, na equipe e no número de participantes.'],
    ['I', 'Interessante: desperta o interesse de quem pesquisa e de quem vai ler.'],
    ['N', 'Nova: confirma, refuta ou amplia o que já se sabe.'],
    ['E', 'Ética: pode ser aprovada por um comitê de ética em pesquisa.'],
    ['R', 'Relevante: a resposta muda o conhecimento, a prática ou a política de saúde.'],
  ].forEach(([letra, texto]) => {
    legenda.append(criar('dt', null, letra), criar('dd', null, texto));
  });
  wrap.appendChild(legenda);

  const placar = criar('p', 'situacao finer-placar');
  placar.setAttribute('aria-live', 'polite');
  const respostas = new Map();
  const atualizar = () => {
    const acertos = [...respostas.values()].filter(Boolean).length;
    placar.textContent = respostas.size
      ? `Respondidas: ${respostas.size} de ${PERGUNTAS_FINER.length} · acertos: ${acertos}.`
      : 'Escolha, para cada pergunta, o critério mais comprometido.';
  };

  PERGUNTAS_FINER.forEach((item, i) => {
    const alternativas = CRITERIOS_FINER.map((c) => ({
      texto: c.texto,
      correta: c.valor === item.esperado,
      explicacao: c.valor === item.esperado ? item.explicacao : undefined,
    }));
    const pergunta = criarPergunta({
      enunciado: item.texto,
      numero: i + 1,
      rotuloNumero: 'Pergunta',
      alternativas,
      aoResponder: (acertou) => {
        respostas.set(i, acertou);
        atualizar();
      },
    });
    pergunta.el.classList.add('finer-pergunta');
    wrap.appendChild(pergunta.el);
  });

  atualizar();
  wrap.appendChild(placar);
  raiz.appendChild(wrap);
}
