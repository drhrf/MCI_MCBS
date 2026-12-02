/* construtor-grafico.js — Figura 10.6.
 *
 * Construção de um gráfico, passo a passo. O estudante escolhe os dados (cada
 * conjunto vem com uma pergunta), o tipo de gráfico e cinco ajustes: eixo a
 * partir de zero, ordem por valor, rótulos nos dados, título que responde à
 * pergunta e cor de destaque. A revisão embaixo do gráfico avalia cada escolha
 * para aquela pergunta: o que está adequado, o que pode melhorar e o que pede
 * revisão. O mesmo ajuste pode ser certo para uma pergunta e errado para outra.
 *
 * Todos os dados são fictícios. Os de pressão arterial são gerados com semente
 * fixa e se repetem iguais a cada visita.
 */

import { criar, criarOpcoes, fmtInt, observarLargura } from './_comum.js';
import { anunciar } from '../core/a11y.js';
import { novoGerador, media } from '../core/rng.js';
import { regressaoLinear } from '../core/estatistica.js';

/* ---------- Dados ---------- */

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const CASOS_DENGUE = [180, 340, 560, 640, 410, 170, 70, 40, 30, 35, 60, 120];

export const META_COBERTURA = 95;
const COBERTURA = [
  ['Areal', 96],
  ['Beira-Mar', 98],
  ['Centro', 97],
  ['Jardim Alto', 86],
  ['Morro Azul', 79],
  ['Porto Velho', 95],
  ['Sítio Novo', 73],
  ['Vila Nova', 99],
];

const INTERNACOES = [
  ['Causas externas', 14],
  ['Circulatórias', 18],
  ['Digestivas', 8],
  ['Gravidez e parto', 27],
  ['Outras', 12],
  ['Respiratórias', 21],
];

/* Pressão sistólica (mmHg) de 20 pacientes em cada unidade de saúde, com o
 * deslocamento horizontal de cada ponto (para que pontos iguais não se
 * escondam um atrás do outro). */
function gerarUnidades() {
  const g = novoGerador('construtor-grafico-unidades');
  return [
    ['Unidade A', 127],
    ['Unidade B', 130],
    ['Unidade C', 138],
  ].map(([rotulo, mu]) => {
    const valores = Array.from({ length: 20 }, () => Math.round(g.normal(mu, 14)));
    const desvios = Array.from({ length: 20 }, () => g.uniforme(-1, 1));
    return { rotulo, valores, desvios, valor: media(valores), destacar: rotulo === 'Unidade C' };
  });
}

/* Idade (anos) e pressão sistólica (mmHg) de 40 adultos. */
function gerarAdultos() {
  const g = novoGerador('construtor-grafico-idade');
  return Array.from({ length: 40 }, () => {
    const idade = g.inteiro(20, 80);
    return { idade, pressao: Math.round(96 + 0.6 * idade + g.normal(0, 11)) };
  });
}

export const FAIXAS = [
  { rotulo: '20–39 anos', min: 20, max: 39 },
  { rotulo: '40–59 anos', min: 40, max: 59 },
  { rotulo: '60–80 anos', min: 60, max: 80 },
];

const UNIDADES = gerarUnidades();
const ADULTOS = gerarAdultos();

const minimo = (valores) => Math.min(...valores);
const baseAbaixo = (valor, folga) => Math.floor((valor - folga) / 10) * 10;
const porcentagem = (v) => `${fmtInt(v)}%`;

/* ---------- Conjuntos: dados, pergunta e critérios de revisão ---------- */

const TEXTO_EIXO_PONTOS_SEM_ZERO = [
  'ok',
  'Em pontos, o eixo pode começar perto dos dados: a posição, e não o comprimento, carrega o valor.',
];

const TEXTO_EIXO_ESPREMIDO = [
  'atencao',
  'Começar em zero espreme os pontos numa faixa estreita. Em pontos e na dispersão, o eixo pode acompanhar os dados, desde que a escala esteja visível.',
];

const TEXTO_EIXO_ACOMPANHA = ['ok', 'O eixo acompanha os dados, e a escala visível permite ler cada valor.'];

export const CONJUNTOS = [
  {
    id: 'dengue',
    rotulo: 'Dengue por mês',
    pergunta: 'Em que época do ano os casos de dengue sobem?',
    natureza: 'tempo',
    unidade: 'casos notificados',
    formatar: fmtInt,
    tituloGenerico: 'Casos de dengue por mês, 2025',
    tituloResposta: 'Os casos sobem de fevereiro a abril e caem de maio a setembro',
    subtitulo: 'Casos notificados em um município, por mês. Dados fictícios.',
    itens: MESES.map((mes, i) => ({ rotulo: mes, valor: CASOS_DENGUE[i], destacar: mes === 'abr' })),
    destaqueTexto: { padrao: 'o pico, em abril' },
    baseTruncada: () => 25,
    textoTruncado:
      'Barras precisam começar em zero: o olho compara comprimentos, e uma base deslocada distorce a proporção entre os meses.',
    forma: {
      barras: ['ok', 'Barras servem para contagens por mês, desde que comecem em zero e sigam o calendário.'],
      linha: ['ok', 'A linha liga meses consecutivos e mostra a subida e a queda ao longo do ano.'],
      pontos: ['atencao', 'Os pontos mostram cada mês, mas sem a linha a tendência fica menos evidente.'],
      pizza: ['revisar', 'A pizza perde a ordem dos meses, e doze fatias de tamanhos próximos são difíceis de comparar.'],
    },
    eixo: {
      sim: ['ok', 'Eixo em zero: a altura de cada ponto é proporcional ao número de casos.'],
      nao: [
        'atencao',
        'Em linha e em pontos, o eixo pode começar acima de zero se a escala estiver visível. Para contagens, porém, o zero costuma ser a escolha mais honesta.',
      ],
    },
    ordem: {
      sim: ['revisar', 'Meses têm ordem própria. Ordenar por valor desfaz a sequência do tempo e esconde a sazonalidade.'],
      nao: ['ok', 'Os meses seguem a ordem do calendário.'],
    },
  },
  {
    id: 'vacinacao',
    rotulo: 'Vacinação por bairro',
    pergunta: 'Quais bairros estão abaixo da meta de cobertura vacinal?',
    natureza: 'categorias',
    unidade: 'cobertura vacinal (%)',
    formatar: porcentagem,
    tituloGenerico: 'Cobertura vacinal por bairro',
    tituloResposta: 'Três bairros estão abaixo da meta de 95%',
    subtitulo: 'Cobertura de uma vacina do calendário infantil em oito bairros; meta de 95%. Dados fictícios.',
    itens: COBERTURA.map(([rotulo, valor]) => ({ rotulo, valor, destacar: valor < META_COBERTURA })),
    referencia: { valor: META_COBERTURA, rotulo: 'meta 95%' },
    destaqueTexto: { padrao: 'os três bairros abaixo da meta' },
    baseTruncada: () => 70,
    textoTruncado:
      'Com a base em 70%, Sítio Novo (73%) parece ter um décimo da cobertura de Vila Nova (99%). Barras precisam começar em zero.',
    forma: {
      barras: ['ok', 'Barras comparam a cobertura entre bairros. Na horizontal, os nomes ficam legíveis.'],
      linha: ['revisar', 'A linha liga bairros que não têm ordem entre si e sugere uma tendência que não existe.'],
      pontos: ['ok', 'Um ponto por bairro compara bem as coberturas e não exige o eixo em zero.'],
      pizza: ['revisar', 'Cada bairro tem a própria cobertura. Os valores não são partes de um todo e não somam 100%.'],
    },
    eixo: {
      sim: ['ok', 'Eixo de 0 a 100%: a escala inteira da cobertura.'],
      nao: TEXTO_EIXO_PONTOS_SEM_ZERO,
    },
    ordem: {
      sim: ['ok', 'Do maior para o menor: os bairros abaixo da meta ficam juntos, no fim da lista.'],
      nao: ['atencao', 'Em ordem alfabética, o leitor precisa procurar os menores valores um a um.'],
    },
  },
  {
    id: 'unidades',
    rotulo: 'Pressão por unidade',
    pergunta: 'A pressão sistólica dos pacientes difere entre as três unidades de saúde?',
    natureza: 'grupos',
    unidade: 'pressão sistólica (mmHg)',
    formatar: fmtInt,
    tituloGenerico: 'Pressão sistólica por unidade de saúde',
    tituloResposta: 'A unidade C tem a maior média, mas os valores das três unidades se sobrepõem',
    subtitulo: 'Pressão sistólica de 20 pacientes em cada unidade. Dados fictícios.',
    itens: UNIDADES,
    destaqueTexto: { padrao: 'a unidade C, a de maior média' },
    baseTruncada: (tipo) =>
      tipo === 'pontos'
        ? baseAbaixo(minimo(UNIDADES.flatMap((u) => u.valores)), 5)
        : baseAbaixo(minimo(UNIDADES.map((u) => u.valor)), 10),
    textoTruncado:
      'Com a base acima de zero, diferenças de poucos mmHg entre as médias parecem enormes. Barras precisam começar em zero.',
    forma: {
      barras: [
        'revisar',
        'A barra mostra só a média de cada unidade e esconde os 20 pacientes por trás dela: quanto os valores variam e quanto se sobrepõem.',
      ],
      linha: ['revisar', 'A linha liga unidades que não têm ordem entre si e mostra só as médias.'],
      pontos: ['ok', 'Cada ponto é um paciente: a figura mostra a média, a variação e a sobreposição entre as unidades.'],
      pizza: ['revisar', 'Médias de pressão não são partes de um todo; as fatias não têm significado.'],
    },
    eixo: { sim: TEXTO_EIXO_ESPREMIDO, nao: TEXTO_EIXO_ACOMPANHA },
    ordem: {
      sim: ['ok', 'Unidades em ordem de média. Com só três grupos, a ordem pesa pouco.'],
      nao: ['ok', 'Com só três grupos, a ordem alfabética não atrapalha a leitura.'],
    },
  },
  {
    id: 'idade',
    rotulo: 'Idade e pressão',
    pergunta: 'A pressão sistólica sobe com a idade?',
    natureza: 'dispersao',
    unidade: 'pressão sistólica (mmHg)',
    formatar: fmtInt,
    tituloGenerico: 'Idade e pressão sistólica',
    tituloResposta: 'A pressão sistólica tende a subir com a idade, com muita variação entre pessoas',
    subtitulo: 'Idade e pressão sistólica de 40 adultos. Dados fictícios.',
    pontos: ADULTOS,
    itens: FAIXAS.map((f) => ({
      rotulo: f.rotulo,
      valor: media(ADULTOS.filter((a) => a.idade >= f.min && a.idade <= f.max).map((a) => a.pressao)),
      destacar: f.min === 60,
    })),
    destaqueTexto: { padrao: 'a faixa de 60 a 80 anos', pontos: 'a tendência', linha: 'a tendência' },
    baseTruncada(tipo) {
      if (tipo === 'barras') return baseAbaixo(minimo(this.itens.map((i) => i.valor)), 10);
      return baseAbaixo(minimo(ADULTOS.map((a) => a.pressao)), 5);
    },
    textoTruncado:
      'Com a base em 100 mmHg, a barra dos mais velhos parece quase três vezes maior que a dos mais jovens; na verdade, a média deles é cerca de 20% maior. Barras precisam começar em zero.',
    forma: {
      barras: [
        'atencao',
        'Barras de médias por faixa resumem demais: escondem a variação entre pessoas e dependem de onde as faixas foram cortadas.',
      ],
      linha: ['revisar', 'Cada ponto é uma pessoa diferente. Ligar os pontos em ordem de idade cria um zigue-zague sem significado.'],
      pontos: ['ok', 'A dispersão mostra cada pessoa e a relação entre duas variáveis quantitativas.'],
      pizza: ['revisar', 'Médias de pressão por faixa não são partes de um todo; as fatias não têm significado.'],
    },
    eixo: { sim: TEXTO_EIXO_ESPREMIDO, nao: TEXTO_EIXO_ACOMPANHA },
    ordem: null,
    textoSemOrdem: 'A idade é numérica: a ordem vem do eixo ou das faixas, não do valor da pressão.',
  },
  {
    id: 'internacoes',
    rotulo: 'Causas de internação',
    pergunta: 'Que parte das internações cabe a cada grupo de causas?',
    natureza: 'partes',
    unidade: '% das internações',
    formatar: porcentagem,
    tituloGenerico: 'Internações por grupo de causas',
    tituloResposta: 'Gravidez e parto e doenças respiratórias somam quase metade das internações',
    subtitulo: 'Internações em um hospital geral, por grupo de causas. Dados fictícios.',
    itens: INTERNACOES.map(([rotulo, valor]) => ({
      rotulo,
      valor,
      destacar: rotulo === 'Gravidez e parto' || rotulo === 'Respiratórias',
    })),
    ultimo: 'Outras',
    destaqueTexto: { padrao: 'as duas maiores causas' },
    baseTruncada: () => 5,
    textoTruncado:
      'Com a base em 5%, Digestivas (8%) parece ter um sétimo das internações por gravidez e parto (27%); na verdade, tem quase um terço. Barras precisam começar em zero.',
    forma: {
      barras: ['ok', 'Barras ordenadas facilitam comparar causas de tamanhos próximos.'],
      linha: ['revisar', 'A linha liga causas que não têm ordem entre si e sugere uma tendência que não existe.'],
      pontos: ['ok', 'Um ponto por causa também serve: a posição de cada ponto carrega o valor.'],
      pizza: [
        'atencao',
        'As causas são partes de um todo, então a pizza é possível. Com seis fatias, porém, as barras comparam melhor valores próximos, como 14% e 12%.',
      ],
    },
    eixo: {
      sim: ['ok', 'Eixo a partir de 0%: a escala inteira.'],
      nao: TEXTO_EIXO_PONTOS_SEM_ZERO,
    },
    ordem: {
      sim: ['ok', 'Causas da maior para a menor, com “Outras” no fim: é um resto, não uma causa.'],
      nao: [
        'atencao',
        'Em ordem alfabética, o leitor compara tamanhos próximos sem referência, e “Outras” cai no meio da lista.',
      ],
    },
  },
];

export const TIPOS = [
  { id: 'barras', texto: 'Barras' },
  { id: 'linha', texto: 'Linha' },
  { id: 'pontos', texto: 'Pontos' },
  { id: 'pizza', texto: 'Pizza' },
];

export const AJUSTES = [
  { id: 'zero', texto: 'Eixo a partir de zero' },
  { id: 'ordenar', texto: 'Ordenar por valor' },
  { id: 'rotulos', texto: 'Rótulos nos dados' },
  { id: 'titulo', texto: 'Título que responde à pergunta' },
  { id: 'destaque', texto: 'Cor de destaque' },
];

export const ESTADOS = {
  ok: 'adequado',
  atencao: 'pode melhorar',
  revisar: 'revisar',
  na: 'não se aplica',
};

const TITULOS_CRITERIOS = {
  forma: 'Forma',
  escala: 'Escala',
  ordem: 'Ordem',
  rotulos: 'Rótulos',
  titulo: 'Título',
  destaque: 'Destaque',
};

/* ---------- Revisão ---------- */

/** Avalia as escolhas para a pergunta do conjunto: seis critérios. */
export function avaliar(conjunto, tipo, ajustes) {
  const itens = [];
  const incluir = (id, [estado, texto]) => itens.push({ id, titulo: TITULOS_CRITERIOS[id], estado, texto });
  const dispersao = conjunto.natureza === 'dispersao' && tipo !== 'barras' && tipo !== 'pizza';

  incluir('forma', conjunto.forma[tipo]);

  if (tipo === 'pizza') incluir('escala', ['na', 'A pizza não tem eixo de valores.']);
  else if (tipo === 'barras') {
    incluir(
      'escala',
      ajustes.zero
        ? ['ok', 'As barras começam em zero: o comprimento é proporcional ao valor.']
        : ['revisar', conjunto.textoTruncado],
    );
  } else incluir('escala', conjunto.eixo[ajustes.zero ? 'sim' : 'nao']);

  if (!conjunto.ordem) incluir('ordem', ['na', conjunto.textoSemOrdem]);
  else incluir('ordem', conjunto.ordem[ajustes.ordenar ? 'sim' : 'nao']);

  if (tipo === 'pizza') {
    incluir(
      'rotulos',
      ajustes.rotulos
        ? ['ok', 'Os rótulos dão o nome e o valor de cada fatia; ninguém precisa estimar ângulos.']
        : [
            'revisar',
            'Sem rótulos, a pizza depende só da cor e da legenda: o leitor vai e volta entre as duas, e quem não distingue bem as cores se perde.',
          ],
    );
  } else if (dispersao) {
    incluir(
      'rotulos',
      ajustes.rotulos
        ? ['revisar', 'Quarenta rótulos poluem o gráfico. Na dispersão, rotule só o ponto ou a tendência que interessa.']
        : ['ok', 'Sem rótulos, a nuvem de pontos fica legível; o eixo dá a escala.'],
    );
  } else if (conjunto.natureza === 'grupos' && tipo === 'pontos') {
    incluir(
      'rotulos',
      ajustes.rotulos
        ? ['ok', 'A média de cada unidade fica escrita acima dos pontos.']
        : ['atencao', 'O traço marca a média de cada unidade, mas sem o número o leitor precisa estimá-la pelo eixo.'],
    );
  } else {
    incluir(
      'rotulos',
      ajustes.rotulos
        ? ['ok', 'Os valores escritos junto às marcas dispensam a leitura no eixo.']
        : ['atencao', 'O eixo permite estimar os valores. Com poucas categorias, escrevê-los junto às marcas poupa trabalho ao leitor.'],
    );
  }

  incluir(
    'titulo',
    ajustes.titulo
      ? ['ok', 'O título responde à pergunta: o leitor sabe o que procurar antes de ler os eixos.']
      : [
          'atencao',
          'O título só nomeia as variáveis. Em aula, pôster ou relatório, um título que responde à pergunta orienta a leitura; em artigo, a legenda faz esse papel.',
        ],
  );

  const alvo = conjunto.destaqueTexto[tipo] || conjunto.destaqueTexto.padrao;
  let semDestaque = 'Todas as marcas têm o mesmo peso. Use a cor para apontar o que o leitor deve encontrar, não para enfeitar.';
  if (tipo === 'pizza') {
    semDestaque = 'Cada fatia tem uma cor, e nenhuma se destaca. Use a cor para apontar o que o leitor deve encontrar, não para enfeitar.';
  }
  incluir(
    'destaque',
    ajustes.destaque ? ['ok', `A cor de destaque aponta ${alvo}; o resto fica em cinza.`] : ['atencao', semDestaque],
  );

  return itens;
}

/** Frase-resumo da revisão. */
export function resumir(itens) {
  const revisar = itens.filter((i) => i.estado === 'revisar').length;
  const atencao = itens.filter((i) => i.estado === 'atencao').length;
  if (revisar === 0 && atencao === 0) return 'Tudo adequado para esta pergunta.';
  const partes = [];
  if (revisar) partes.push(`${revisar} ${revisar === 1 ? 'item pede' : 'itens pedem'} revisão`);
  if (atencao) partes.push(`${atencao} ${atencao === 1 ? 'item pode' : 'itens podem'} melhorar`);
  return `${partes.join(' e ')}.`;
}

/** Itens na ordem de exibição; "Outras" fica sempre no fim. */
export function itensOrdenados(conjunto, ordenar) {
  const itens = conjunto.itens.slice();
  if (!ordenar || !conjunto.ordem) return itens;
  return itens.sort((a, b) => {
    if (a.rotulo === conjunto.ultimo) return 1;
    if (b.rotulo === conjunto.ultimo) return -1;
    return b.valor - a.valor;
  });
}

/** Inclinação da reta de tendência da pressão sobre a idade (mmHg por ano). */
export function tendenciaIdade() {
  return regressaoLinear(
    ADULTOS.map((a) => a.idade),
    ADULTOS.map((a) => a.pressao),
  );
}

/* ---------- Desenho ---------- */

const PALETA = [
  'var(--fig-azul)',
  'var(--fig-laranja)',
  'var(--fig-verde)',
  'var(--fig-vermelho)',
  'var(--fig-celeste)',
  'var(--fig-rosa)',
  'var(--fig-amarelo)',
  'var(--cor-tinta-3)',
];

function classeMarca(item, ajustes) {
  if (!ajustes.destaque) return 'cg-serie';
  return item.destacar ? 'cg-destaque' : 'cg-neutro';
}

function estilizarEixo(g) {
  g.selectAll('text').attr('class', 'eixo-texto');
  g.selectAll('line').attr('class', 'eixo-linha');
  g.select('.domain').attr('class', 'eixo-linha');
}

/* Domínio do eixo de valores: começa em zero ou na base truncada do conjunto
 * (escrita no próprio eixo, para que o corte fique visível). */
function dominio(conjunto, tipo, ajustes, valores) {
  const maximo = Math.max(...valores, conjunto.referencia ? conjunto.referencia.valor : -Infinity);
  const inicio = ajustes.zero ? 0 : conjunto.baseTruncada(tipo);
  const fim = d3.scaleLinear().domain([inicio, maximo]).nice(5).domain()[1];
  const escala = d3.scaleLinear().domain([inicio, fim]);
  const marcas = [inicio, ...escala.ticks(5).filter((t) => t > inicio + (fim - inicio) * 0.06)];
  return { inicio, fim, marcas };
}

function tituloDoEixo(svg, texto, x, y, vertical) {
  const t = svg.append('text').attr('class', 'eixo-titulo').attr('text-anchor', 'middle').text(texto);
  if (vertical) t.attr('transform', `translate(${x},${y}) rotate(-90)`);
  else t.attr('x', x).attr('y', y);
}

function listarValores(conjunto, itens) {
  return itens.map((i) => `${i.rotulo}: ${conjunto.formatar(i.valor)}`).join('; ');
}

/* Barras, linha ou pontos com as categorias no eixo horizontal. */
function desenharVertical(svg, largura, conjunto, tipo, ajustes) {
  const itens = itensOrdenados(conjunto, ajustes.ordenar);
  const girar = conjunto.natureza === 'categorias' || conjunto.natureza === 'partes';
  const margem = { topo: 20, direita: 16, base: girar ? 88 : 42, esquerda: 56 };
  const altura = 300 + (girar ? 46 : 0);
  const lp = largura - margem.esquerda - margem.direita;
  const ap = altura - margem.topo - margem.base;
  svg.attr('viewBox', `0 0 ${largura} ${altura}`);

  const { inicio, fim, marcas } = dominio(conjunto, tipo, ajustes, itens.map((i) => i.valor));
  const y = d3.scaleLinear().domain([inicio, fim]).range([ap, 0]);
  const x = d3
    .scaleBand()
    .domain(itens.map((i) => i.rotulo))
    .range([0, lp])
    .padding(tipo === 'barras' ? 0.28 : 0.1);
  const centro = (item) => x(item.rotulo) + x.bandwidth() / 2;

  const eixo = svg
    .append('g')
    .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
    .call(d3.axisLeft(y).tickValues(marcas).tickFormat(fmtInt).tickSizeOuter(0));
  estilizarEixo(eixo);
  tituloDoEixo(svg, conjunto.unidade, 13, margem.topo + ap / 2, true);

  const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
  plot.append('line').attr('class', 'eixo-linha').attr('x1', 0).attr('x2', lp).attr('y1', ap).attr('y2', ap);

  itens.forEach((item) => {
    const texto = plot.append('text').attr('class', 'eixo-texto').text(item.rotulo);
    if (girar) {
      texto
        .attr('transform', `translate(${centro(item)},${ap + 10}) rotate(-40)`)
        .attr('text-anchor', 'end')
        .attr('dy', '0.35em');
    } else {
      texto.attr('x', centro(item)).attr('y', ap + 17).attr('text-anchor', 'middle');
    }
  });

  if (conjunto.referencia) {
    const yr = y(conjunto.referencia.valor);
    plot.append('line').attr('class', 'linha-referencia').attr('x1', 0).attr('x2', lp).attr('y1', yr).attr('y2', yr);
    plot
      .append('text')
      .attr('class', 'rotulo-referencia halo')
      .attr('x', lp)
      .attr('y', yr - 5)
      .attr('text-anchor', 'end')
      .text(conjunto.referencia.rotulo);
  }

  if (tipo === 'barras') {
    itens.forEach((item) => {
      const topo = y(Math.max(item.valor, inicio));
      plot
        .append('rect')
        .attr('class', classeMarca(item, ajustes))
        .attr('x', x(item.rotulo))
        .attr('y', topo)
        .attr('width', x.bandwidth())
        .attr('height', Math.max(0, ap - topo));
    });
  } else {
    if (tipo === 'linha') {
      plot
        .append('path')
        .attr('class', ajustes.destaque ? 'cg-linha cg-linha--neutra' : 'cg-linha')
        .attr('d', d3.line()(itens.map((item) => [centro(item), y(item.valor)])));
    }
    itens.forEach((item) => {
      plot
        .append('circle')
        .attr('class', `${classeMarca(item, ajustes)} cg-ponto`)
        .attr('cx', centro(item))
        .attr('cy', y(item.valor))
        .attr('r', tipo === 'linha' ? 3.6 : 5.5);
    });
  }

  if (ajustes.rotulos) {
    itens.forEach((item) => {
      plot
        .append('text')
        .attr('class', 'rotulo-serie halo')
        .attr('x', centro(item))
        .attr('y', y(item.valor) - 9)
        .attr('text-anchor', 'middle')
        .text(conjunto.formatar(item.valor));
    });
  }

  const nomes = { barras: 'barras verticais', linha: 'linha', pontos: 'pontos' };
  return `Gráfico de ${nomes[tipo]}. ${listarValores(conjunto, itens)}.${ajustes.zero ? '' : ` O eixo começa em ${fmtInt(inicio)}.`}`;
}

/* Barras ou pontos com as categorias no eixo vertical (nomes longos). */
function desenharHorizontal(svg, largura, conjunto, tipo, ajustes) {
  const itens = itensOrdenados(conjunto, ajustes.ordenar);
  const maiorRotulo = Math.max(...itens.map((i) => i.rotulo.length));
  const margem = {
    topo: conjunto.referencia ? 24 : 8,
    direita: ajustes.rotulos ? 46 : 18,
    base: 44,
    esquerda: Math.min(132, Math.round(maiorRotulo * 6.4 + 14)),
  };
  const altura = margem.topo + margem.base + itens.length * 34;
  const lp = largura - margem.esquerda - margem.direita;
  const ap = altura - margem.topo - margem.base;
  svg.attr('viewBox', `0 0 ${largura} ${altura}`);

  const { inicio, fim, marcas } = dominio(conjunto, tipo, ajustes, itens.map((i) => i.valor));
  const x = d3.scaleLinear().domain([inicio, fim]).range([0, lp]);
  const y = d3
    .scaleBand()
    .domain(itens.map((i) => i.rotulo))
    .range([0, ap])
    .padding(0.3);
  const meio = (item) => y(item.rotulo) + y.bandwidth() / 2;

  const eixo = svg
    .append('g')
    .attr('transform', `translate(${margem.esquerda},${margem.topo + ap})`)
    .call(d3.axisBottom(x).tickValues(marcas).tickFormat(fmtInt).tickSizeOuter(0));
  estilizarEixo(eixo);
  tituloDoEixo(svg, conjunto.unidade, margem.esquerda + lp / 2, altura - 8, false);

  const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);

  itens.forEach((item) => {
    plot
      .append('text')
      .attr('class', 'eixo-texto')
      .attr('x', -8)
      .attr('y', meio(item))
      .attr('dy', '0.35em')
      .attr('text-anchor', 'end')
      .text(item.rotulo);
    if (tipo === 'pontos') {
      plot.append('line').attr('class', 'cg-guia').attr('x1', 0).attr('x2', lp).attr('y1', meio(item)).attr('y2', meio(item));
    }
  });
  plot.append('line').attr('class', 'eixo-linha').attr('x1', 0).attr('x2', 0).attr('y1', 0).attr('y2', ap);

  if (conjunto.referencia) {
    const xr = x(conjunto.referencia.valor);
    plot.append('line').attr('class', 'linha-referencia').attr('x1', xr).attr('x2', xr).attr('y1', -6).attr('y2', ap);
    plot
      .append('text')
      .attr('class', 'rotulo-referencia halo')
      .attr('x', xr)
      .attr('y', -11)
      .attr('text-anchor', 'middle')
      .text(conjunto.referencia.rotulo);
  }

  itens.forEach((item) => {
    const fimMarca = x(Math.max(item.valor, inicio));
    if (tipo === 'barras') {
      plot
        .append('rect')
        .attr('class', classeMarca(item, ajustes))
        .attr('x', 0)
        .attr('y', y(item.rotulo))
        .attr('width', Math.max(0, fimMarca))
        .attr('height', y.bandwidth());
    } else {
      plot
        .append('circle')
        .attr('class', `${classeMarca(item, ajustes)} cg-ponto`)
        .attr('cx', fimMarca)
        .attr('cy', meio(item))
        .attr('r', 5.5);
    }
    if (ajustes.rotulos) {
      plot
        .append('text')
        .attr('class', 'rotulo-serie halo')
        .attr('x', fimMarca + (tipo === 'barras' ? 5 : 9))
        .attr('y', meio(item))
        .attr('dy', '0.35em')
        .text(conjunto.formatar(item.valor));
    }
  });

  const nome = tipo === 'barras' ? 'barras horizontais' : 'pontos';
  return `Gráfico de ${nome}. ${listarValores(conjunto, itens)}.${ajustes.zero ? '' : ` O eixo começa em ${fmtInt(inicio)}.`}`;
}

/* Um ponto por paciente em cada unidade, com um traço na média. */
function desenharGrupos(svg, largura, conjunto, ajustes) {
  const grupos = itensOrdenados(conjunto, ajustes.ordenar);
  const margem = { topo: 26, direita: 16, base: 42, esquerda: 56 };
  const altura = 320;
  const lp = largura - margem.esquerda - margem.direita;
  const ap = altura - margem.topo - margem.base;
  svg.attr('viewBox', `0 0 ${largura} ${altura}`);

  const { inicio, fim, marcas } = dominio(conjunto, 'pontos', ajustes, grupos.flatMap((g) => g.valores));
  const y = d3.scaleLinear().domain([inicio, fim]).range([ap, 0]);
  const x = d3
    .scaleBand()
    .domain(grupos.map((g) => g.rotulo))
    .range([0, lp])
    .padding(0.3);

  const eixo = svg
    .append('g')
    .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
    .call(d3.axisLeft(y).tickValues(marcas).tickFormat(fmtInt).tickSizeOuter(0));
  estilizarEixo(eixo);
  tituloDoEixo(svg, conjunto.unidade, 13, margem.topo + ap / 2, true);

  const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
  plot.append('line').attr('class', 'eixo-linha').attr('x1', 0).attr('x2', lp).attr('y1', ap).attr('y2', ap);

  grupos.forEach((grupo) => {
    const c = x(grupo.rotulo) + x.bandwidth() / 2;
    const meia = x.bandwidth() / 2;
    plot.append('text').attr('class', 'eixo-texto').attr('x', c).attr('y', ap + 17).attr('text-anchor', 'middle').text(grupo.rotulo);
    grupo.valores.forEach((valor, i) => {
      plot
        .append('circle')
        .attr('class', `${classeMarca(grupo, ajustes)} cg-ponto`)
        .attr('cx', c + grupo.desvios[i] * meia * 0.55)
        .attr('cy', y(valor))
        .attr('r', 3.6);
    });
    const ym = y(grupo.valor);
    plot.append('line').attr('class', 'cg-media').attr('x1', c - meia * 0.7).attr('x2', c + meia * 0.7).attr('y1', ym).attr('y2', ym);
    if (ajustes.rotulos) {
      plot
        .append('text')
        .attr('class', 'rotulo-serie halo')
        .attr('x', c)
        .attr('y', y(Math.max(...grupo.valores)) - 10)
        .attr('text-anchor', 'middle')
        .text(`média ${fmtInt(grupo.valor)}`);
    }
  });

  const medias = grupos.map((g) => `${g.rotulo} ${fmtInt(g.valor)}`).join(', ');
  return `Gráfico de pontos: um ponto por paciente, 20 em cada unidade, com um traço na média. Médias: ${medias} mmHg.`;
}

/* Dispersão (ou os mesmos pontos ligados em ordem de idade). */
function desenharDispersao(svg, largura, conjunto, tipo, ajustes) {
  const pontos = conjunto.pontos.slice().sort((a, b) => a.idade - b.idade);
  const margem = { topo: 18, direita: 18, base: 46, esquerda: 56 };
  const altura = 320;
  const lp = largura - margem.esquerda - margem.direita;
  const ap = altura - margem.topo - margem.base;
  svg.attr('viewBox', `0 0 ${largura} ${altura}`);

  const { inicio, fim, marcas } = dominio(conjunto, tipo, ajustes, pontos.map((p) => p.pressao));
  const y = d3.scaleLinear().domain([inicio, fim]).range([ap, 0]);
  const x = d3.scaleLinear().domain([20, 80]).range([0, lp]);

  const eixoY = svg
    .append('g')
    .attr('transform', `translate(${margem.esquerda},${margem.topo})`)
    .call(d3.axisLeft(y).tickValues(marcas).tickFormat(fmtInt).tickSizeOuter(0));
  estilizarEixo(eixoY);
  const eixoX = svg
    .append('g')
    .attr('transform', `translate(${margem.esquerda},${margem.topo + ap})`)
    .call(d3.axisBottom(x).ticks(6).tickFormat(fmtInt).tickSizeOuter(0));
  estilizarEixo(eixoX);
  tituloDoEixo(svg, conjunto.unidade, 13, margem.topo + ap / 2, true);
  tituloDoEixo(svg, 'idade (anos)', margem.esquerda + lp / 2, altura - 8, false);

  const plot = svg.append('g').attr('transform', `translate(${margem.esquerda},${margem.topo})`);
  const classe = ajustes.destaque ? 'cg-neutro' : 'cg-serie';

  if (tipo === 'linha') {
    plot
      .append('path')
      .attr('class', ajustes.destaque ? 'cg-linha cg-linha--neutra' : 'cg-linha')
      .attr('d', d3.line()(pontos.map((p) => [x(p.idade), y(p.pressao)])));
  }
  pontos.forEach((p) => {
    plot
      .append('circle')
      .attr('class', `${classe} cg-ponto`)
      .attr('cx', x(p.idade))
      .attr('cy', y(p.pressao))
      .attr('r', tipo === 'linha' ? 2.8 : 4.2);
  });

  if (ajustes.rotulos) {
    pontos.forEach((p) => {
      plot
        .append('text')
        .attr('class', 'cg-rotulo-pequeno')
        .attr('x', x(p.idade) + 5)
        .attr('y', y(p.pressao) - 5)
        .text(fmtInt(p.pressao));
    });
  }

  let tendencia = '';
  if (ajustes.destaque) {
    const reta = tendenciaIdade();
    const yDe = (idade) => reta.intercepto + reta.inclinacao * idade;
    plot
      .append('line')
      .attr('class', 'cg-tendencia')
      .attr('x1', x(20))
      .attr('x2', x(80))
      .attr('y1', y(yDe(20)))
      .attr('y2', y(yDe(80)));
    const porDecada = `+${fmtInt(reta.inclinacao * 10)} mmHg a cada 10 anos`;
    plot
      .append('text')
      .attr('class', 'cg-rotulo-destaque halo')
      .attr('x', x(80))
      .attr('y', y(yDe(80)) - 10)
      .attr('text-anchor', 'end')
      .text(porDecada);
    tendencia = ` Reta de tendência em destaque: ${porDecada}.`;
  }

  const pressoes = pontos.map((p) => p.pressao);
  const forma = tipo === 'linha' ? 'Linha que liga os 40 adultos em ordem de idade' : 'Dispersão de 40 adultos';
  return `${forma}: idade de 20 a 80 anos no eixo horizontal; pressão sistólica de ${fmtInt(Math.min(...pressoes))} a ${fmtInt(Math.max(...pressoes))} mmHg no vertical.${tendencia}`;
}

function desenharPizza(svg, largura, conjunto, ajustes, legenda) {
  const itens = itensOrdenados(conjunto, ajustes.ordenar);
  const rotulos = itens.map((i) => [i.rotulo, conjunto.formatar(i.valor)]);
  const maiorRotulo = Math.max(...rotulos.map(([nome, valor]) => Math.max(nome.length, valor.length)));
  const raio = Math.max(50, Math.min(112, largura / 2 - 24 - (ajustes.rotulos ? maiorRotulo * 6.3 : 0)));
  const altura = raio * 2 + (ajustes.rotulos ? 76 : 24);
  const cx = largura / 2;
  const cy = raio + (ajustes.rotulos ? 38 : 12);
  svg.attr('viewBox', `0 0 ${largura} ${altura}`);

  const fatias = d3
    .pie()
    .sort(null)
    .value((d) => d.valor)(itens);
  const arco = d3.arc().innerRadius(0).outerRadius(raio);
  const g = svg.append('g').attr('transform', `translate(${cx},${cy})`);
  const corDe = (i) => PALETA[i % PALETA.length];

  fatias.forEach((fatia, i) => {
    const caminho = g.append('path').attr('d', arco(fatia)).attr('stroke', 'var(--cor-papel)').attr('stroke-width', 1.5);
    if (ajustes.destaque) caminho.attr('class', classeMarca(fatia.data, ajustes));
    else caminho.attr('fill', corDe(i));
  });

  if (ajustes.rotulos) {
    fatias.forEach((fatia, i) => {
      if (fatia.endAngle - fatia.startAngle < 0.2) return;
      const angulo = (fatia.startAngle + fatia.endAngle) / 2;
      const tx = Math.sin(angulo) * (raio + 10);
      const ty = -Math.cos(angulo) * (raio + 10);
      const ancora = Math.abs(tx) < 10 ? 'middle' : tx > 0 ? 'start' : 'end';
      const texto = g
        .append('text')
        .attr('class', 'rotulo-serie')
        .attr('x', tx)
        .attr('y', ty + (ty < 0 ? -8 : 4))
        .attr('text-anchor', ancora);
      texto.append('tspan').attr('x', tx).text(rotulos[i][0]);
      texto.append('tspan').attr('x', tx).attr('dy', '1.15em').text(rotulos[i][1]);
    });
  } else {
    legenda.hidden = false;
    itens.forEach((item, i) => {
      const li = criar('li');
      const amostra = criar('span', 'cg-amostra');
      amostra.setAttribute('aria-hidden', 'true');
      if (ajustes.destaque) amostra.classList.add(item.destacar ? 'cg-amostra--destaque' : 'cg-amostra--neutra');
      else amostra.style.background = corDe(i);
      li.append(amostra, document.createTextNode(item.rotulo));
      legenda.appendChild(li);
    });
  }

  return `Gráfico de pizza. ${listarValores(conjunto, itens)}.`;
}

/* ---------- Widget ---------- */

let instancias = 0;

export function init(raiz) {
  raiz.innerHTML = '';
  instancias += 1;
  const prefixo = `construtor-grafico-${instancias}`;

  const estado = {
    conjunto: 'vacinacao',
    tipo: 'barras',
    ajustes: { zero: true, ordenar: false, rotulos: false, titulo: false, destaque: false },
  };
  const conjuntoAtual = () => CONJUNTOS.find((c) => c.id === estado.conjunto);

  const controles = criar('div', 'controles');
  const seletorDados = criarOpcoes({
    nome: `${prefixo}-dados`,
    rotulo: 'Dados e pergunta',
    opcoes: CONJUNTOS.map((c) => ({ valor: c.id, texto: c.rotulo })),
    valorInicial: estado.conjunto,
    aoMudar: (valor) => {
      estado.conjunto = valor;
      atualizar(true);
    },
  });
  const pergunta = criar('p', 'cg-pergunta');
  const seletorTipo = criarOpcoes({
    nome: `${prefixo}-tipo`,
    rotulo: 'Tipo de gráfico',
    opcoes: TIPOS.map((t) => ({ valor: t.id, texto: t.texto })),
    valorInicial: estado.tipo,
    aoMudar: (valor) => {
      estado.tipo = valor;
      atualizar(true);
    },
  });

  const grupoAjustes = criar('div', 'controle-grupo');
  const rotuloAjustes = criar('span', 'controle-rotulo', 'Ajustes');
  rotuloAjustes.id = `${prefixo}-ajustes`;
  const caixas = criar('div', 'cg-ajustes');
  caixas.setAttribute('role', 'group');
  caixas.setAttribute('aria-labelledby', rotuloAjustes.id);
  AJUSTES.forEach((ajuste) => {
    const label = criar('label', 'caixa-marcar');
    const caixa = document.createElement('input');
    caixa.type = 'checkbox';
    caixa.checked = estado.ajustes[ajuste.id];
    caixa.addEventListener('change', () => {
      estado.ajustes[ajuste.id] = caixa.checked;
      atualizar(true);
    });
    label.append(caixa, document.createTextNode(ajuste.texto));
    caixas.appendChild(label);
  });
  grupoAjustes.append(rotuloAjustes, caixas);
  controles.append(seletorDados.el, pergunta, seletorTipo.el, grupoAjustes);

  const cabecalho = criar('div', 'cg-cabecalho');
  const titulo = criar('p', 'cg-titulo');
  const subtitulo = criar('p', 'cg-subtitulo');
  cabecalho.append(titulo, subtitulo);

  const grafico = criar('div', 'grafico');
  const legenda = criar('ul', 'cg-legenda');
  legenda.hidden = true;

  const revisao = criar('div', 'cg-revisao');
  const resumo = criar('p', 'cg-resumo');
  const lista = criar('ul', 'cg-lista');
  revisao.append(resumo, lista);

  raiz.append(controles, cabecalho, grafico, legenda, revisao);

  let larguraAtual = 0;

  function desenhar(largura) {
    larguraAtual = Math.max(280, Math.round(largura || grafico.clientWidth || 560));
    const conjunto = conjuntoAtual();
    const { tipo, ajustes } = estado;
    grafico.innerHTML = '';
    legenda.innerHTML = '';
    legenda.hidden = true;

    const svg = d3.select(grafico).append('svg').attr('role', 'img');
    let descricao;
    if (tipo === 'pizza') descricao = desenharPizza(svg, larguraAtual, conjunto, ajustes, legenda);
    else if (conjunto.natureza === 'dispersao' && tipo !== 'barras') {
      descricao = desenharDispersao(svg, larguraAtual, conjunto, tipo, ajustes);
    } else if (conjunto.natureza === 'grupos' && tipo === 'pontos') descricao = desenharGrupos(svg, larguraAtual, conjunto, ajustes);
    else if ((conjunto.natureza === 'categorias' || conjunto.natureza === 'partes') && tipo !== 'linha') {
      descricao = desenharHorizontal(svg, larguraAtual, conjunto, tipo, ajustes);
    } else descricao = desenharVertical(svg, larguraAtual, conjunto, tipo, ajustes);
    svg.attr('aria-label', `${titulo.textContent}. ${descricao}`);
  }

  function atualizar(anunciarResumo) {
    const conjunto = conjuntoAtual();
    pergunta.textContent = '';
    pergunta.append(criar('span', 'rotulo', 'Pergunta'), document.createTextNode(` ${conjunto.pergunta}`));
    titulo.textContent = estado.ajustes.titulo ? conjunto.tituloResposta : conjunto.tituloGenerico;
    subtitulo.textContent = conjunto.subtitulo;

    desenhar(larguraAtual || grafico.clientWidth);

    const itens = avaliar(conjunto, estado.tipo, estado.ajustes);
    const frase = resumir(itens);
    resumo.textContent = '';
    resumo.append(criar('strong', null, 'Revisão. '), document.createTextNode(frase));
    lista.innerHTML = '';
    itens.forEach((item) => {
      const li = criar('li', 'cg-item');
      li.dataset.estado = item.estado;
      const marca = criar('span', 'cg-estado', ESTADOS[item.estado]);
      const texto = criar('span', 'cg-texto');
      texto.append(criar('strong', null, `${item.titulo}. `), document.createTextNode(item.texto));
      li.append(marca, texto);
      lista.appendChild(li);
    });
    if (anunciarResumo) anunciar(`Revisão: ${frase}`);
  }

  atualizar(false);

  observarLargura(grafico, (largura) => {
    if (largura > 0) desenhar(largura);
  });
}
