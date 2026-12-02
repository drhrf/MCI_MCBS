/* nav.js — espinha do site.
 *
 * Em todas as páginas: tema claro/escuro, masthead com sumário, barra de
 * progresso de leitura, rodapé, notas laterais expansíveis, carregamento
 * preguiçoso dos widgets e composição das fórmulas com KaTeX.
 *
 * Nas aulas: data e responsável lidos do cronograma, bibliografia, navegação
 * anterior/próxima e marcação de "aula concluída".
 */

import { anunciar } from './a11y.js';
import { MATERIAL, DISCIPLINAS, disciplinaAtual, outrasDisciplinas } from './disciplinas.js';
import { iniciarCapa, iniciarCronograma, criarItemBibliografia, dataLonga } from './paginas.js';
import { iniciarQuizzes } from './quiz.js';
import { iniciarLivro } from './livro.js';
import {
  estaConcluida,
  definirConcluida,
  armazenamentoDisponivel,
} from './progress.js';

const RAIZ = new URL('../../../', import.meta.url);
const DISCIPLINA = disciplinaAtual();
const CHAVE_TEMA = 'mci.tema';

let preferenciaDeTemaSalva = false;

/* ---------- Tema ---------- */

function temaInicial() {
  try {
    const salvo = localStorage.getItem(CHAVE_TEMA);
    if (salvo === 'claro' || salvo === 'escuro') {
      preferenciaDeTemaSalva = true;
      return salvo;
    }
  } catch (e) {
    /* sem armazenamento: segue o sistema */
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro';
}

function temaAtual() {
  return document.documentElement.dataset.tema === 'escuro' ? 'escuro' : 'claro';
}

/* No celular, a barra do navegador acompanha a cor do papel do tema ativo. */
function atualizarCorDoNavegador() {
  const cor = getComputedStyle(document.documentElement).getPropertyValue('--cor-papel').trim();
  if (!cor) return;
  let meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'theme-color';
    document.head.appendChild(meta);
  }
  meta.content = cor;
}

function aplicarTema(tema) {
  document.documentElement.dataset.tema = tema;
  atualizarCorDoNavegador();
  const botao = document.querySelector('[data-botao-tema]');
  if (!botao) return;
  const alvo = tema === 'escuro' ? 'claro' : 'escuro';
  botao.textContent = alvo;
  botao.setAttribute('aria-label', `Ativar modo ${alvo}`);
  botao.title = `Ativar modo ${alvo}`;
}

function iniciarTema() {
  aplicarTema(temaAtual());

  const botao = document.querySelector('[data-botao-tema]');
  if (botao) {
    botao.addEventListener('click', () => {
      const novo = temaAtual() === 'escuro' ? 'claro' : 'escuro';
      aplicarTema(novo);
      preferenciaDeTemaSalva = true;
      try {
        localStorage.setItem(CHAVE_TEMA, novo);
      } catch (e) {
        /* preferência vale só nesta sessão */
      }
      anunciar(novo === 'escuro' ? 'Modo escuro ativado.' : 'Modo claro ativado.');
    });
  }

  const consulta = window.matchMedia('(prefers-color-scheme: dark)');
  const aoMudarSistema = (evento) => {
    if (!preferenciaDeTemaSalva) {
      aplicarTema(evento.matches ? 'escuro' : 'claro');
    }
  };
  if (typeof consulta.addEventListener === 'function') {
    consulta.addEventListener('change', aoMudarSistema);
  }
}

/* ---------- Masthead ---------- */

function montarMasthead() {
  const host = document.querySelector('.masthead');
  if (!host) return;

  const urlIndex = new URL(MATERIAL.capa, RAIZ).href;
  const urlCronograma = new URL(DISCIPLINA.cronograma, RAIZ).href;
  const naCronograma = document.body.dataset.pagina === 'cronograma';
  const outras = outrasDisciplinas(DISCIPLINA)
    .map((d) => `<p class="menu-rodape"><a href="${new URL(d.capa, RAIZ).href}">${d.titulo}</a></p>`)
    .join('');

  host.innerHTML = `
    <div class="masthead-conteudo">
      <a class="marca" href="${urlIndex}">
        <span class="marca-titulo">${MATERIAL.titulo}</span>
        <span class="marca-local">FCM/UERJ — Cabo Frio</span>
      </a>
      <nav class="nav-site" aria-label="Navegação do site">
        <details class="menu-sumario">
          <summary>Sumário</summary>
          <div class="menu-painel">
            <p class="menu-painel-titulo">${DISCIPLINA.titulo}</p>
            <ol data-menu-aulas><li><span class="menu-item-estatico">Carregando…</span></li></ol>
            <p class="menu-rodape"><a href="${urlCronograma}">Cronograma e avaliações</a></p>
            ${outras}
          </div>
        </details>
        <a class="nav-link-cronograma" href="${urlCronograma}"${naCronograma ? ' aria-current="page"' : ''}>Cronograma</a>
        <button class="botao-tema" type="button" data-botao-tema></button>
      </nav>
    </div>
    <div class="barra-progresso" aria-hidden="true"><span></span></div>
  `;

  iniciarTema();
  prepararMenu(host);
}

function prepararMenu(host) {
  const detalhes = host.querySelector('.menu-sumario');
  if (!detalhes) return;

  document.addEventListener('click', (evento) => {
    if (detalhes.open && !detalhes.contains(evento.target)) {
      detalhes.open = false;
    }
  });

  document.addEventListener('keydown', (evento) => {
    if (evento.key === 'Escape' && detalhes.open) {
      detalhes.open = false;
      const resumo = detalhes.querySelector('summary');
      if (resumo) resumo.focus();
    }
  });

  detalhes.querySelector('.menu-painel')?.addEventListener('click', (evento) => {
    if (evento.target.closest('a')) detalhes.open = false;
  });
}

function preencherMenu(dados, aulaAtual) {
  const lista = document.querySelector('[data-menu-aulas]');
  if (!lista) return;
  lista.innerHTML = '';

  const aulas = (dados.entradas || [])
    .filter((e) => e.tipo === 'aula')
    .sort((a, b) => (a.numero || 0) - (b.numero || 0));

  aulas.forEach((aula) => {
    const li = document.createElement('li');
    const numero = document.createElement('span');
    numero.className = 'menu-num';
    numero.textContent = String(aula.numero);

    if (aula.pagina) {
      const a = document.createElement('a');
      a.href = new URL(aula.pagina, RAIZ).href;
      if (aula.id === aulaAtual) a.setAttribute('aria-current', 'page');
      const titulo = document.createElement('span');
      titulo.textContent = aula.titulo_curto || aula.titulo;
      a.append(numero, titulo);

      if (estaConcluida(aula.id)) {
        const status = document.createElement('span');
        status.className = 'menu-status';
        status.textContent = 'concluída';
        titulo.appendChild(status);
      }

      li.appendChild(a);
    } else {
      const item = document.createElement('span');
      item.className = 'menu-item-estatico';
      const titulo = document.createElement('span');
      titulo.textContent = aula.titulo_curto || aula.titulo;
      const status = document.createElement('span');
      status.className = 'menu-status';
      status.textContent = 'em preparação';
      titulo.appendChild(status);
      item.append(numero, titulo);
      li.appendChild(item);
    }
    lista.appendChild(li);
  });
}

function erroMenu() {
  const lista = document.querySelector('[data-menu-aulas]');
  if (lista) {
    lista.innerHTML = '<li><span class="menu-item-estatico">Não foi possível carregar a lista de aulas.</span></li>';
  }
}

/* ---------- Índice da aula ("Nesta aula") ---------- */

/* Seções numeradas, "Erros comuns", quiz e "Aprofunde no livro", na ordem da
 * página. O título é copiado do h2 (sem o número), antes do KaTeX compor as
 * fórmulas, para que elas apareçam compostas também no índice. */
function alvosDoIndice(principal) {
  const alvos = [];
  principal.querySelectorAll('.secao > h2[id], .erros-comuns > h2[id], section.quiz, section.livro').forEach((el) => {
    if (el.tagName === 'H2') {
      const conteudo = [...el.childNodes].filter((no) => !(no.nodeType === 1 && no.classList.contains('num-sec')));
      alvos.push({
        id: el.id,
        numero: el.querySelector('.num-sec')?.textContent.trim() || '',
        conteudo,
        elemento: el,
      });
      return;
    }
    const titulo = el.getAttribute('aria-label');
    if (!titulo) return;
    if (!el.id) {
      const id = el.classList.contains('quiz') ? 'verifique' : 'aprofunde';
      if (document.getElementById(id)) return;
      el.id = id;
    }
    alvos.push({ id: el.id, numero: '', conteudo: [document.createTextNode(titulo)], elemento: el });
  });
  return alvos;
}

function montarIndiceAula() {
  const principal = document.querySelector('main.pagina--aula');
  if (!principal) return;
  const alvos = alvosDoIndice(principal);
  if (alvos.length < 2) return;

  const criarLista = (classeNumero) => {
    const ol = document.createElement('ol');
    alvos.forEach((alvo) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${alvo.id}`;
      const numero = document.createElement('span');
      numero.className = classeNumero;
      numero.textContent = alvo.numero;
      const titulo = document.createElement('span');
      alvo.conteudo.forEach((no) => titulo.appendChild(no.cloneNode(true)));
      a.append(numero, titulo);
      li.appendChild(a);
      ol.appendChild(li);
    });
    return ol;
  };

  /* Margem esquerda, nas telas largas. */
  const nav = document.createElement('nav');
  nav.className = 'indice-aula';
  nav.setAttribute('aria-label', 'Nesta aula');
  const conteudo = document.createElement('div');
  conteudo.className = 'indice-aula-conteudo';
  const rotulo = document.createElement('p');
  rotulo.className = 'rotulo';
  rotulo.textContent = 'Nesta aula';
  conteudo.append(rotulo, criarLista('indice-num'));
  nav.appendChild(conteudo);
  principal.prepend(nav);

  /* Dentro do Sumário, para o celular e o tablet. */
  const painel = document.querySelector('.menu-painel');
  const tituloAulas = painel?.querySelector('.menu-painel-titulo');
  if (painel && tituloAulas) {
    const tituloSecoes = document.createElement('p');
    tituloSecoes.className = 'menu-painel-titulo menu-secoes-titulo';
    tituloSecoes.textContent = 'Nesta aula';
    const lista = criarLista('menu-num');
    lista.className = 'menu-secoes';
    lista.setAttribute('data-menu-secoes', '');
    painel.insertBefore(tituloSecoes, tituloAulas);
    painel.insertBefore(lista, tituloAulas);
  }

  /* Marca a seção em leitura nas duas listas. */
  const links = [...document.querySelectorAll('.indice-aula a, [data-menu-secoes] a')];
  let atual;
  let pendente = false;
  const atualizar = () => {
    pendente = false;
    const limite = window.innerHeight * 0.3;
    let escolhido = null;
    for (const alvo of alvos) {
      if (alvo.elemento.getBoundingClientRect().top > limite) break;
      escolhido = alvo.id;
    }
    if (escolhido === atual) return;
    atual = escolhido;
    links.forEach((a) => {
      if (escolhido && a.getAttribute('href') === `#${escolhido}`) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  };
  const agendar = () => {
    if (pendente) return;
    pendente = true;
    window.requestAnimationFrame(atualizar);
  };
  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);
  atualizar();
}

/* ---------- Barra de progresso de leitura ---------- */

function iniciarBarra() {
  const barra = document.querySelector('.barra-progresso span');
  if (!barra) return;

  let pendente = false;

  const atualizar = () => {
    pendente = false;
    const doc = document.documentElement;
    const maximo = doc.scrollHeight - window.innerHeight;
    const fracao = maximo > 0 ? Math.min(1, Math.max(0, window.scrollY / maximo)) : 0;
    barra.style.width = `${(fracao * 100).toFixed(2)}%`;
  };

  const agendar = () => {
    if (pendente) return;
    pendente = true;
    window.requestAnimationFrame(atualizar);
  };

  window.addEventListener('scroll', agendar, { passive: true });
  window.addEventListener('resize', agendar);
  atualizar();
}

/* ---------- Rodapé ---------- */

function montarRodape() {
  const host = document.querySelector('.rodape');
  if (!host) return;
  const urlMcbs = 'https://drhrf.github.io/MCBS/';
  const urlLicenca = new URL('LICENSE', RAIZ).href;
  host.innerHTML = `
    <div class="rodape-conteudo">
      <p class="rodape-assinatura">${MATERIAL.titulo} · ${MATERIAL.curso}<br>
        FCM/UERJ — Campus Cabo Frio<br>
        Coordenação: Prof. Hércules Rezende Freitas</p>
      <p>Material de apoio ao estudo. Não substitui a aula nem o livro-texto.
        Livro de referência: <a href="${urlMcbs}" target="_blank" rel="noopener noreferrer">Metodologia Científica e Bioestatística</a>.</p>
      <p>Conteúdo original licenciado em CC BY 4.0; código em MIT (licença provisória, a confirmar).
        <a href="${urlLicenca}">Licença</a>.</p>
    </div>
  `;
}

/* ---------- Notas laterais ---------- */

function iniciarNotas() {
  document.querySelectorAll('.nota').forEach((nota, indice) => {
    const corpo = nota.querySelector('.nota-corpo');
    if (!corpo) return;

    if (!corpo.id) {
      corpo.id = nota.id ? `${nota.id}-corpo` : `nota-corpo-${indice + 1}`;
    }

    const textoNumero = nota.querySelector('.nota-numero')?.textContent.trim() || '';
    const numero = textoNumero.match(/\d+/)?.[0] || String(indice + 1);
    const abertaNoHash = Boolean(nota.id) && window.location.hash === `#${nota.id}`;

    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'nota-botao';
    botao.textContent = `Nota ${numero}`;
    botao.setAttribute('aria-controls', corpo.id);
    botao.setAttribute('aria-expanded', String(abertaNoHash));

    nota.insertBefore(botao, corpo);
    nota.classList.add('nota--interativa');

    const refletir = (aberta) => {
      nota.classList.toggle('nota--fechada', !aberta);
      nota.classList.toggle('nota--aberta', aberta);
      botao.setAttribute('aria-expanded', String(aberta));
    };

    refletir(abertaNoHash);

    botao.addEventListener('click', () => {
      refletir(nota.classList.contains('nota--fechada'));
    });
  });

  document.addEventListener('click', (evento) => {
    const link = evento.target.closest('a[href^="#"]');
    if (!link) return;
    const alvo = document.querySelector(link.getAttribute('href'));
    if (!alvo || !alvo.classList.contains('nota')) return;
    const corpo = alvo.querySelector('.nota-corpo');
    const botao = alvo.querySelector('.nota-botao');
    if (corpo && botao) {
      alvo.classList.remove('nota--fechada');
      alvo.classList.add('nota--aberta');
      botao.setAttribute('aria-expanded', 'true');
    }
  });
}

/* ---------- Matemática (KaTeX) ---------- */

function comporMatematica() {
  if (typeof window.renderMathInElement !== 'function') {
    window.addEventListener('load', comporMatematica, { once: true });
    return;
  }
  try {
    window.renderMathInElement(document.body, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false },
      ],
      throwOnError: false,
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code'],
    });
  } catch (erro) {
    console.warn('KaTeX não conseguiu compor uma fórmula:', erro);
  }
}

/* ---------- Widgets com carregamento preguiçoso ---------- */

function iniciarWidgets() {
  const alvos = [...document.querySelectorAll('[data-widget]')];
  if (alvos.length === 0) return;

  const carregar = async (elemento) => {
    if (elemento.dataset.carregando === 'sim') return;
    elemento.dataset.carregando = 'sim';
    elemento.innerHTML = '<p class="widget-carregando">Carregando figura interativa…</p>';

    const nome = elemento.dataset.widget;
    if (!/^[a-z0-9-]+$/.test(nome || '')) {
      elemento.innerHTML = '<p class="widget-erro">Figura interativa desconhecida.</p>';
      return;
    }

    try {
      const modulo = await import(new URL(`../widgets/${nome}.js`, import.meta.url));
      const iniciar = modulo.init || modulo.default;
      if (typeof iniciar !== 'function') throw new Error(`Widget ${nome} sem função init.`);
      elemento.innerHTML = '';
      await iniciar(elemento, { ...elemento.dataset, raiz: RAIZ });
    } catch (erro) {
      console.error(`Falha ao iniciar o widget "${nome}":`, erro);
      elemento.innerHTML = '<p class="widget-erro">Não foi possível carregar esta figura interativa. Recarregue a página ou tente um navegador atualizado.</p>';
    }
  };

  if (!('IntersectionObserver' in window)) {
    alvos.forEach(carregar);
    return;
  }

  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        if (entrada.isIntersecting) {
          observador.unobserve(entrada.target);
          carregar(entrada.target);
        }
      });
    },
    { rootMargin: '400px 0px' },
  );

  alvos.forEach((elemento) => observador.observe(elemento));
}

/* ---------- Página de aula ---------- */

function preencherMeta(entrada) {
  if (!entrada) return;
  const data = document.querySelector('[data-data-aula]');
  if (data) data.textContent = dataLonga(entrada.data);

  const estudo = document.querySelector('[data-estudo-aula]');
  if (estudo && entrada.estudo) estudo.textContent = `${entrada.estudo} de estudo`;

  const responsavel = document.querySelector('[data-responsavel-aula]');
  if (responsavel && entrada.responsavel) responsavel.textContent = entrada.responsavel;
}

function preencherBibliografiaAula(dados, entrada) {
  const host = document.querySelector('[data-bibliografia-aula]');
  if (!host) return;

  const ids = Array.isArray(entrada?.bibliografia) ? entrada.bibliografia : [];
  const refs = ids
    .map((id) => (dados.bibliografia || []).find((ref) => ref.id === id))
    .filter(Boolean);

  host.innerHTML = '';
  if (refs.length === 0) return;

  const titulo = document.createElement('h2');
  titulo.textContent = 'Bibliografia básica';
  const ul = document.createElement('ul');
  refs.forEach((ref) => ul.appendChild(criarItemBibliografia(ref)));

  host.appendChild(titulo);
  host.appendChild(ul);
}

function montarNavAula(dados, entradaAtual) {
  const host = document.querySelector('[data-nav-aula]');
  if (!host) return;

  const aulas = (dados.entradas || [])
    .filter((e) => e.tipo === 'aula')
    .sort((a, b) => (a.numero || 0) - (b.numero || 0));
  const indice = aulas.findIndex((a) => a.id === entradaAtual.id);
  const anteriores = indice > 0 ? aulas.slice(0, indice) : [];
  const seguintes = indice >= 0 ? aulas.slice(indice + 1) : [];

  const anterior = [...anteriores].reverse().find((a) => a.pagina);
  const proxima = seguintes.find((a) => a.pagina);

  host.innerHTML = '';

  const nav = document.createElement('nav');
  nav.className = 'nav-aula';
  nav.setAttribute('aria-label', 'Navegação entre aulas');

  const criarLink = (aula, classe, rotulo) => {
    const a = document.createElement('a');
    a.className = classe;
    a.href = new URL(aula.pagina, RAIZ).href;
    const rotuloEl = document.createElement('span');
    rotuloEl.className = 'rotulo';
    rotuloEl.textContent = rotulo;
    const titulo = document.createElement('strong');
    titulo.textContent = `Aula ${aula.numero} · ${aula.titulo_curto || aula.titulo}`;
    a.append(rotuloEl, titulo);
    return a;
  };

  if (anterior) nav.appendChild(criarLink(anterior, 'nav-anterior', 'Anterior'));
  if (proxima) nav.appendChild(criarLink(proxima, 'nav-proximo', 'Próxima'));

  if (!anterior && !proxima) {
    const voltar = document.createElement('a');
    voltar.className = 'nav-simples';
    voltar.href = new URL(DISCIPLINA.capa, RAIZ).href;
    voltar.textContent = 'Voltar ao sumário das aulas';
    nav.appendChild(voltar);
  }

  host.appendChild(nav);
}

function montarConclusao(idAula) {
  const host = document.querySelector('[data-conclusao]');
  if (!host) return;

  const podeSalvar = armazenamentoDisponivel();
  const status = document.createElement('span');
  const botao = document.createElement('button');
  botao.type = 'button';
  botao.className = 'botao';

  const refletir = () => {
    const concluida = estaConcluida(idAula);
    status.textContent = concluida ? 'Aula concluída.' : 'Aula ainda não concluída.';
    botao.textContent = concluida ? 'Desmarcar conclusão' : 'Marcar aula como concluída';
    botao.classList.toggle('botao--acento', !concluida);
  };

  if (!podeSalvar) {
    status.textContent = 'Este navegador não permite salvar o progresso.';
    botao.disabled = true;
    botao.textContent = 'Marcar aula como concluída';
  } else {
    botao.addEventListener('click', () => {
      const novo = !estaConcluida(idAula);
      const resultado = definirConcluida(idAula, novo);
      if (resultado === null) {
        anunciar('Não foi possível salvar o progresso neste navegador.');
        return;
      }
      refletir();
      anunciar(novo ? 'Aula marcada como concluída.' : 'Aula desmarcada.');
    });
    refletir();
  }

  host.innerHTML = '';
  host.appendChild(status);
  host.appendChild(botao);
}

function iniciarAula(dados, idAula) {
  const entrada = (dados.entradas || []).find((e) => e.id === idAula);
  if (!entrada) return;
  preencherMeta(entrada);
  preencherBibliografiaAula(dados, entrada);
  montarNavAula(dados, entrada);
  montarConclusao(idAula);
}

/* ---------- Dados da página ---------- */

async function carregarCronograma(disciplina) {
  const resposta = await fetch(new URL(disciplina.dados, RAIZ));
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  return resposta.json();
}

/* A capa é comum às duas disciplinas: cada <section data-parte> recebe o
 * sumário, o semestre e as avaliações do próprio cronograma. */
async function iniciarPartesDaCapa(dadosDaAtual) {
  const secoes = [...document.querySelectorAll('[data-parte]')];
  await Promise.all(
    secoes.map(async (secao) => {
      const parte = DISCIPLINAS[secao.dataset.parte];
      if (!parte) return;
      try {
        const dados = parte.id === DISCIPLINA.id && dadosDaAtual ? dadosDaAtual : await carregarCronograma(parte);
        iniciarCapa(dados, RAIZ, secao);
      } catch (erro) {
        console.error(`Falha ao montar ${parte.titulo} na capa:`, erro);
        const lista = secao.querySelector('[data-sumario-aulas]');
        if (lista) {
          lista.innerHTML =
            '<li class="sumario-item"><div class="sumario-estatico"><span class="sumario-numero">—</span>' +
            '<span class="sumario-titulo">Não foi possível carregar a lista de aulas.</span></div></li>';
        }
      }
    }),
  );
}

async function iniciarDadosPagina() {
  let dados = null;
  try {
    dados = await carregarCronograma(DISCIPLINA);
  } catch (erro) {
    console.error(`Falha ao carregar ${DISCIPLINA.dados}:`, erro);
    erroMenu();
  }

  const pagina = document.body.dataset.pagina;
  const aulaAtual = document.body.dataset.aula;

  if (dados) preencherMenu(dados, aulaAtual);

  if (pagina === 'capa') {
    await iniciarPartesDaCapa(dados);
    return;
  }

  if (!dados) return;

  try {
    if (pagina === 'cronograma') {
      iniciarCronograma(dados, RAIZ);
    }

    if (aulaAtual) {
      iniciarAula(dados, aulaAtual);
    }
  } catch (erro) {
    console.error('Falha ao montar a página a partir do cronograma:', erro);
  }
}

/* ---------- Início ---------- */

function principal() {
  aplicarTema(temaInicial());
  montarMasthead();
  montarIndiceAula();
  iniciarBarra();
  montarRodape();
  iniciarNotas();
  comporMatematica();
  iniciarWidgets();
  iniciarQuizzes();
  iniciarLivro();
  iniciarDadosPagina();
}

principal();
