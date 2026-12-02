/* glossario.js — Figura 14.3 (MC I) e Figura 10.3 (MC II).
 *
 * Glossário com busca e filtro alfabético. Lê o glossário da disciplina
 * (data/glossario.json ou data/mc2/glossario.json, conforme
 * core/revisao.js), remete às seções das aulas e ao glossário do livro MCBS.
 */

import { criar, criarBotao, fmtInt } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { revisaoAtual } from '../core/revisao.js';

function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function init(raiz) {
  raiz.innerHTML = '';
  const revisao = revisaoAtual();

  let termos = [];
  let fonte = null;
  let letraAtiva = 'todas';
  let consulta = '';

  const wrap = criar('div', 'glossario');

  const intro = criar('p', 'glossario-intro');
  intro.textContent =
    'Busque um termo ou percorra o glossário por letra. Cada verbete aponta para a seção da aula em que o conceito aparece.';

  const linkLivroHost = criar('p', 'glossario-livro');

  const busca = criar('div', 'glossario-busca');
  const labelBusca = criar('label', 'controle-rotulo', 'Buscar termo');
  labelBusca.htmlFor = 'glossario-busca';
  const input = document.createElement('input');
  input.type = 'search';
  input.id = 'glossario-busca';
  input.className = 'glossario-campo';
  input.placeholder = revisao.exemploBusca;
  input.autocomplete = 'off';
  input.addEventListener('input', () => {
    consulta = input.value;
    render();
  });
  const limpar = criarBotao('Limpar busca', { classe: 'botao botao--texto' });
  limpar.addEventListener('click', () => {
    consulta = '';
    letraAtiva = 'todas';
    input.value = '';
    render(true);
    input.focus();
  });
  busca.append(labelBusca, input, limpar);

  const letrasHost = criar('div', 'glossario-letras');
  letrasHost.setAttribute('role', 'group');
  letrasHost.setAttribute('aria-label', 'Filtrar por letra');

  const status = criar('p', 'glossario-status');
  status.setAttribute('aria-live', 'polite');

  const listaHost = criar('div', 'glossario-lista');

  wrap.append(intro, linkLivroHost, busca, letrasHost, status, listaHost);
  raiz.appendChild(wrap);

  carregar();

  async function carregar() {
    status.textContent = 'Carregando o glossário…';
    try {
      const url = new URL(`../../../${revisao.glossario}`, import.meta.url);
      const resposta = await fetch(url);
      if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
      const dados = await resposta.json();
      termos = (dados.termos || []).filter((t) => t.termo && t.definicao);
      termos.sort((a, b) => a.termo.localeCompare(b.termo, 'pt-BR'));
      fonte = dados.fonte || null;
      construirFonte();
      construirLetras();
      render();
    } catch (erro) {
      console.error(`Falha ao carregar ${revisao.glossario}:`, erro);
      status.textContent = '';
      listaHost.innerHTML = '<p class="widget-erro">Não foi possível carregar o glossário. Recarregue a página.</p>';
    }
  }

  function construirFonte() {
    linkLivroHost.innerHTML = '';
    if (!fonte || !fonte.url) return;
    const a = document.createElement('a');
    a.href = fonte.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = fonte.texto;
    linkLivroHost.append(document.createTextNode('Glossário completo: '), a);
  }

  function construirLetras() {
    letrasHost.innerHTML = '';
    const letras = [...new Set(termos.map((t) => normalizar(t.termo)[0]?.toUpperCase()).filter(Boolean))];
    const opcoes = [{ id: 'todas', rotulo: 'Todas' }].concat(
      letras.map((l) => ({ id: l, rotulo: l })),
    );
    opcoes.forEach((opcao) => {
      const botao = criarBotao(opcao.rotulo, { classe: 'glossario-letra' });
      botao.dataset.letra = opcao.id;
      botao.addEventListener('click', () => {
        letraAtiva = opcao.id;
        render(true);
      });
      letrasHost.appendChild(botao);
    });
  }

  function filtrar() {
    const alvo = normalizar(consulta);
    return termos.filter((termo) => {
      const letra = normalizar(termo.termo)[0]?.toUpperCase() || '';
      if (letraAtiva !== 'todas' && letra !== letraAtiva) return false;
      if (!alvo) return true;
      return normalizar(`${termo.termo} ${termo.definicao}`).includes(alvo);
    });
  }

  function render(anunciarTroca = false) {
    const filtrados = filtrar();
    const botoes = letrasHost.querySelectorAll('.glossario-letra');
    botoes.forEach((botao) => {
      const ativo = botao.dataset.letra === letraAtiva;
      botao.classList.toggle('glossario-letra--ativa', ativo);
      botao.setAttribute('aria-pressed', String(ativo));
    });

    listaHost.innerHTML = '';
    if (filtrados.length === 0) {
      status.textContent = `Nenhum termo encontrado para “${consulta || letraAtiva}”.`;
      const vazio = criar('p', 'glossario-vazio');
      vazio.textContent = 'Tente outra palavra ou selecione “Todas” para ver o glossário inteiro.';
      listaHost.appendChild(vazio);
      return;
    }

    status.textContent =
      filtrados.length === termos.length
        ? `${fmtInt(termos.length)} termos.`
        : `${fmtInt(filtrados.length)} de ${fmtInt(termos.length)} termos.`;

    let letraCorrente = '';
    filtrados.forEach((termo) => {
      const letra = termo.termo[0]?.toUpperCase() || '#';
      if (letra !== letraCorrente) {
        letraCorrente = letra;
        listaHost.appendChild(criar('h3', 'glossario-letra-titulo', letra));
      }
      const item = criar('article', 'glossario-item');
      item.appendChild(criar('h4', 'glossario-termo', termo.termo));
      item.appendChild(criar('p', 'glossario-definicao', termo.definicao));
      if (termo.href) {
        const fonteItem = criar('p', 'glossario-fonte');
        const a = document.createElement('a');
        a.href = termo.href;
        a.textContent = `Ver na ${termo.aula}`;
        fonteItem.appendChild(a);
        item.appendChild(fonteItem);
      }
      listaHost.appendChild(item);
    });

    if (anunciarTroca) {
      anunciar(`${filtrados.length} ${filtrados.length === 1 ? 'termo' : 'termos'} encontrados.`);
    }
  }
}
