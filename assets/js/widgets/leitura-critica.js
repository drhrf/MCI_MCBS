/* leitura-critica.js — Figura 2.4 de Metodologia Científica II.
 *
 * Um resumo fictício de ensaio clínico com problemas típicos. O estudante
 * classifica cada item da lista de checagem como adequado, problema ou não
 * informado e confere com o gabarito comentado.
 */

import { criar, criarBotao, criarOpcoes } from './_comum.js';
import { anunciar, focar } from '../core/a11y.js';
import { RESUMO_CRITICO } from './_dados-mc2.js';

export function init(raiz) {
  raiz.innerHTML = '';
  const { titulo, partes, opcoes, itens } = RESUMO_CRITICO;

  const wrap = criar('div', 'leitura-critica');

  const resumo = criar('article', 'leitura-resumo');
  resumo.setAttribute('aria-label', 'Resumo fictício');
  resumo.appendChild(criar('p', 'leitura-resumo-titulo', titulo));
  partes.forEach((parte) => {
    const p = criar('p', 'leitura-resumo-parte');
    p.append(criar('span', 'rotulo', parte.rotulo), document.createTextNode(` ${parte.texto}`));
    resumo.appendChild(p);
  });
  wrap.appendChild(resumo);

  wrap.appendChild(criar('p', 'rotulo leitura-titulo-lista', 'Lista de checagem'));
  const lista = criar('ol', 'leitura-lista');
  const grupos = itens.map((item) => {
    const li = criar('li', 'leitura-item');
    const grupo = criarOpcoes({ nome: `leitura-${item.id}`, rotulo: item.pergunta, opcoes, valorInicial: null });
    const retorno = criar('div', 'leitura-retorno');
    li.append(grupo.el, retorno);
    lista.appendChild(li);
    return { item, grupo, retorno };
  });
  wrap.appendChild(lista);

  const acoes = criar('div', 'acoes');
  const conferir = criarBotao('Conferir minha leitura', { classe: 'botao botao--acento' });
  const recomecar = criarBotao('Recomeçar', { classe: 'botao botao--texto' });
  acoes.append(conferir, recomecar);
  wrap.appendChild(acoes);

  const placar = criar('p', 'situacao leitura-placar');
  placar.setAttribute('aria-live', 'polite');
  placar.tabIndex = -1;
  wrap.appendChild(placar);

  const rotuloDe = (valor) => opcoes.find((o) => o.valor === valor)?.texto || '';

  conferir.addEventListener('click', () => {
    let iguais = 0;
    let respondidos = 0;
    grupos.forEach(({ item, grupo, retorno }) => {
      const escolha = grupo.valor();
      retorno.innerHTML = '';
      const igual = escolha === item.esperado;
      if (escolha) respondidos += 1;
      if (igual) iguais += 1;
      const classe = !escolha ? 'feedback' : `feedback ${igual ? 'feedback--certo' : 'feedback--errado'}`;
      const caixa = criar('div', classe);
      const situacao = !escolha ? 'Sem resposta' : igual ? 'Igual ao gabarito' : `Gabarito: ${rotuloDe(item.esperado).toLowerCase()}`;
      caixa.appendChild(criar('span', 'rotulo', situacao));
      caixa.appendChild(criar('p', null, item.explicacao));
      retorno.appendChild(caixa);
    });
    placar.innerHTML = '';
    placar.append(
      criar('strong', null, `${iguais} de ${itens.length} itens iguais ao gabarito`),
      document.createTextNode(
        respondidos < itens.length ? ` (${itens.length - respondidos} sem resposta).` : '. Leia as explicações dos itens em que você divergiu.',
      ),
    );
    anunciar(`${iguais} de ${itens.length} itens iguais ao gabarito.`);
    focar(placar);
  });

  recomecar.addEventListener('click', () => {
    grupos.forEach(({ grupo, retorno }) => {
      grupo.inputs.forEach((input) => {
        input.checked = false;
      });
      retorno.innerHTML = '';
    });
    placar.textContent = '';
    anunciar('Lista de checagem reiniciada.');
  });

  raiz.appendChild(wrap);
}
