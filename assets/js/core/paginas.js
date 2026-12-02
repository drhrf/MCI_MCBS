/* paginas.js — renderização específica da capa e do cronograma.
 *
 * Tudo é montado a partir de data/cronograma.json para que o professor
 * consiga trocar datas e tópicos de um semestre para o outro num só arquivo.
 */

import { aulasConcluidas } from './progress.js';

const DIAS = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

const MESES = [
  'janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function criar(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function dataDe(iso) {
  if (!iso) return null;
  const d = new Date(`${iso}T12:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/* Disciplinas ainda sem calendário publicam as aulas sem o campo "data". */
export function dataCurta(iso) {
  if (!iso) return 'a definir';
  const d = dataDe(iso);
  if (!d) return iso;
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function dataLonga(iso) {
  if (!iso) return 'data a definir';
  const d = dataDe(iso);
  if (!d) return iso;
  return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
}

function diaDaSemana(iso) {
  const d = dataDe(iso);
  return d ? DIAS[d.getDay()] : '';
}

function linkDaPagina(pagina, raiz) {
  if (!pagina) return null;
  const a = document.createElement('a');
  a.href = new URL(pagina, raiz).href;
  return a;
}

/* Por data; entradas sem data (ou com a mesma data) seguem o número da aula. */
function ordenarEntradas(dados) {
  return (dados.entradas || []).slice().sort((a, b) => {
    const porData = String(a.data || '').localeCompare(String(b.data || ''));
    return porData || (a.numero || 0) - (b.numero || 0);
  });
}

function detalheAvaliacao(entrada) {
  const partes = [];
  if (entrada.descricao) partes.push(entrada.descricao);
  if (entrada.formato) partes.push(entrada.formato);
  if (entrada.peso) partes.push(entrada.peso);
  return partes.join(' · ');
}

/** Monta um <li> de referência bibliográfica a partir do cronograma. */
export function criarItemBibliografia(ref) {
  const li = criar('li');
  const autoria = String(ref.autoria || '').trim();
  li.appendChild(document.createTextNode(`${autoria}${autoria.endsWith('.') ? '' : '.'} `));
  const em = document.createElement('em');
  em.textContent = ref.titulo;
  li.appendChild(em);
  li.appendChild(document.createTextNode('. '));
  /* Edição, local, editora e ano entram quando existem; sem o ano, a
   * referência termina na editora. */
  const partes = [];
  if (ref.edicao) partes.push(ref.edicao);
  const publicacao = [ref.local, ref.editora].filter(Boolean).join(': ');
  const imprenta = [publicacao, ref.ano].filter(Boolean).join(', ');
  if (imprenta) partes.push(`${imprenta}.`);
  if (partes.length) li.appendChild(document.createTextNode(partes.join(' ')));
  if (ref.aulas) {
    li.appendChild(criar('span', 'bib-aulas', ` Aulas ${ref.aulas}.`));
  }
  return li;
}

/* ---------- Capa ---------- */

/* `escopo` é a seção da disciplina na capa comum (ou o documento inteiro). */
export function iniciarCapa(dados, raiz, escopo = document) {
  escopo.querySelectorAll('[data-semestre]').forEach((el) => {
    el.textContent = dados.semestre || '';
  });

  const concluidas = new Set(aulasConcluidas());
  const hostSumario = escopo.querySelector('[data-sumario-aulas]');

  if (hostSumario) {
    hostSumario.innerHTML = '';
    const aulas = (dados.entradas || [])
      .filter((e) => e.tipo === 'aula')
      .sort((a, b) => (a.numero || 0) - (b.numero || 0));

    const frag = document.createDocumentFragment();
    aulas.forEach((aula) => {
      const li = criar('li', 'sumario-item');
      const dentro = linkDaPagina(aula.pagina, raiz) || criar('div', 'sumario-estatico');
      if (aula.pagina) dentro.className = 'sumario-link';

      dentro.appendChild(criar('span', 'sumario-numero', String(aula.numero)));

      dentro.appendChild(criar('span', 'sumario-titulo', aula.titulo));

      const data = criar('span', 'sumario-data');
      data.appendChild(document.createTextNode(dataCurta(aula.data)));
      const concluida = concluidas.has(aula.id);
      if (concluida) {
        data.appendChild(criar('span', 'sumario-status sumario-status--concluida', 'concluída'));
      } else if (!aula.pagina) {
        data.appendChild(criar('span', 'sumario-status', 'em preparação'));
      }
      dentro.appendChild(data);

      dentro.appendChild(criar('span', 'sumario-desc', aula.descricao || ''));

      li.appendChild(dentro);
      frag.appendChild(li);
    });
    hostSumario.appendChild(frag);
  }

  const bibCapa = escopo.querySelector('[data-bibliografia-disciplina]');
  if (bibCapa && Array.isArray(dados.bibliografia)) {
    bibCapa.innerHTML = '';
    const ul = criar('ul');
    dados.bibliografia.forEach((ref) => ul.appendChild(criarItemBibliografia(ref)));
    bibCapa.appendChild(ul);
  }

  const hostAvaliacoes = escopo.querySelector('[data-resumo-avaliacoes]');
  if (hostAvaliacoes) {
    hostAvaliacoes.innerHTML = '';
    const avaliacoes = (dados.entradas || []).filter(
      (e) => e.tipo === 'avaliacao' && ['av1', 'av2', 'av3', 'avf'].includes(e.id),
    );
    avaliacoes.forEach((av) => {
      const li = criar('li');
      const esquerda = criar('span', 'resumo-titulo');
      esquerda.appendChild(document.createTextNode(av.titulo || 'Avaliação'));
      if (av.peso) esquerda.appendChild(criar('span', 'resumo-peso', av.peso));
      const data = criar('span', 'data', dataCurta(av.data));
      li.append(esquerda, data);
      hostAvaliacoes.appendChild(li);
    });
  }
}

/* ---------- Cronograma ---------- */

function montarEntrada(entrada, raiz) {
  const li = criar('li', `entrada entrada--${entrada.tipo || 'aula'}`);

  const dataCell = criar('div', 'entrada-data');
  const dia = criar('span', 'entrada-dia', dataCurta(entrada.data));
  dataCell.appendChild(dia);
  if (entrada.data2) {
    dataCell.appendChild(criar('span', null, `e ${dataCurta(entrada.data2)}`));
  }
  dataCell.appendChild(criar('span', null, diaDaSemana(entrada.data)));
  li.appendChild(dataCell);

  const conteudo = criar('div', 'entrada-conteudo');

  let tipoTexto = 'Aula';
  if (entrada.tipo === 'avaliacao') tipoTexto = 'Avaliação';
  if (entrada.tipo === 'feriado') tipoTexto = 'Feriado';
  if (entrada.tipo === 'aula' && entrada.numero) tipoTexto = `Aula ${entrada.numero}`;
  conteudo.appendChild(criar('p', 'entrada-tipo', tipoTexto));

  const titulo = criar('p', 'entrada-titulo');
  if (entrada.pagina) {
    const a = document.createElement('a');
    a.href = new URL(entrada.pagina, raiz).href;
    a.textContent = entrada.titulo;
    titulo.appendChild(a);
  } else {
    titulo.textContent = entrada.titulo;
  }
  conteudo.appendChild(titulo);

  let descricao = '';
  if (entrada.tipo === 'avaliacao') descricao = detalheAvaliacao(entrada);
  else if (entrada.tipo === 'feriado') descricao = entrada.descricao || 'Não há aula.';
  else descricao = entrada.topicos || entrada.descricao || '';

  if (descricao) conteudo.appendChild(criar('p', 'entrada-desc', descricao));

  if (entrada.tipo === 'aula' && !entrada.pagina) {
    conteudo.appendChild(criar('p', 'status-pagina', 'página da aula em preparação'));
  }

  li.appendChild(conteudo);
  return li;
}

export function iniciarCronograma(dados, raiz) {
  document.querySelectorAll('[data-semestre]').forEach((el) => {
    el.textContent = dados.semestre || '';
  });

  const aviso = document.querySelector('[data-observacao-cronograma]');
  if (aviso && dados.observacao) {
    aviso.textContent = dados.observacao;
  }

  const lista = document.querySelector('[data-linha-tempo]');
  if (lista) {
    lista.innerHTML = '';
    ordenarEntradas(dados).forEach((entrada) => {
      lista.appendChild(montarEntrada(entrada, raiz));
    });
  }

  const regrasHost = document.querySelector('[data-regras-avaliacao]');
  if (regrasHost && Array.isArray(dados.regras)) {
    regrasHost.innerHTML = '';
    const dl = criar('dl', 'definicoes');
    dados.regras.forEach((regra) => {
      dl.appendChild(criar('dt', null, regra.rotulo));
      dl.appendChild(criar('dd', null, regra.texto));
    });
    regrasHost.appendChild(dl);
  }

  const bibHost = document.querySelector('[data-bibliografia-disciplina]');
  if (bibHost && Array.isArray(dados.bibliografia)) {
    bibHost.innerHTML = '';
    const ul = criar('ul');
    dados.bibliografia.forEach((ref) => ul.appendChild(criarItemBibliografia(ref)));
    bibHost.appendChild(ul);
  }
}
