/* livro.js — componente "Aprofunde no livro".
 *
 * Lê data/livro.json e monta, em cada <section data-livro="aula-04">, a lista
 * de seções do livro MCBS correspondentes. Os links abrem a seção exata:
 * base + encodeURI(arquivo) + "#" + encodeURIComponent(ancora).
 */

const BASE_PADRAO = 'https://drhrf.github.io/MCBS/';

let promessaDados = null;

function carregarDados() {
  if (!promessaDados) {
    promessaDados = fetch(new URL('../../../data/livro.json', import.meta.url)).then((r) => {
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return r.json();
    });
  }
  return promessaDados;
}

function urlDoItem(base, item) {
  const raiz = base.endsWith('/') ? base : `${base}/`;
  let url = raiz + encodeURI(item.arquivo);
  if (item.ancora) url += `#${encodeURIComponent(item.ancora)}`;
  return url;
}

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function montarSecao(alvo, itens, base, capitulos) {
  alvo.innerHTML = '';

  const titulo = criar('h2', null, 'Aprofunde no livro');
  alvo.appendChild(titulo);

  const intro = criar('p', 'livro-intro');
  intro.append(
    document.createTextNode('Estas seções do livro '),
  );
  const linkLivro = criar('a', null, 'Metodologia Científica e Bioestatística');
  linkLivro.href = base;
  linkLivro.target = '_blank';
  linkLivro.rel = 'noopener noreferrer';
  intro.append(linkLivro, document.createTextNode(' tratam do mesmo assunto desta aula. Os links abrem o trecho exato.'));

  if (itens.length === 0) {
    alvo.appendChild(intro);
    alvo.appendChild(criar('p', 'livro-intro', 'As remissões desta aula serão publicadas em breve.'));
    return;
  }

  alvo.appendChild(intro);

  const lista = criar('ul', 'lista-livro');
  itens.forEach((item) => {
    const li = criar('li', 'item-livro');

    const capitulo = capitulos[String(item.capitulo)] || {};
    const rotulo = criar('span', 'cap');
    rotulo.textContent = `Cap. ${item.capitulo}${capitulo.titulo ? ` · ${capitulo.titulo}` : ''}`;
    li.appendChild(rotulo);

    const link = criar('a', null, item.titulo || (capitulo.titulo ?? `Capítulo ${item.capitulo}`));
    link.href = urlDoItem(base, item);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const oculto = criar('span', 'visualmente-oculto', ' (abre em nova aba)');
    link.appendChild(oculto);
    li.appendChild(link);

    if (item.porque) {
      li.appendChild(criar('p', 'porque', item.porque));
    }

    lista.appendChild(li);
  });
  alvo.appendChild(lista);
}

/** Inicializa todos os blocos "Aprofunde no livro" da página. */
export async function iniciarLivro() {
  const alvos = [...document.querySelectorAll('[data-livro]')];
  if (alvos.length === 0) return;

  let dados;
  try {
    dados = await carregarDados();
  } catch (erro) {
    console.error('Falha ao carregar data/livro.json:', erro);
    for (const alvo of alvos) {
      alvo.innerHTML = '<h2>Aprofunde no livro</h2><p class="widget-erro">Não foi possível carregar as remissões ao livro agora. Recarregue a página.</p>';
    }
    return;
  }

  const base = typeof dados._base === 'string' ? dados._base : BASE_PADRAO;
  const capitulos = dados._capitulos && typeof dados._capitulos === 'object' ? dados._capitulos : {};

  for (const alvo of alvos) {
    const id = alvo.dataset.livro;
    const itens = Array.isArray(dados[id]) ? dados[id] : [];
    montarSecao(alvo, itens, base, capitulos);
  }
}
