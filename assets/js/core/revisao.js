/* revisao.js — o que muda entre as revisões das duas disciplinas.
 *
 * A Aula 14 de Metodologia Científica I e a Aula 10 de Metodologia Científica
 * II usam os mesmos quatro widgets: mapa conceitual, banco de questões,
 * glossário e treino dissertativo. Este módulo diz, para cada disciplina, de
 * onde vêm os dados, como se chama cada aula no banco, quais são os ramos do
 * mapa e em que chave do navegador ficam o histórico e os rascunhos.
 *
 * Nada aqui toca no DOM ao ser importado; os conferidores em tools/ leem
 * REVISOES direto pelo Node.
 *
 * Os links do mapa são relativos à pasta das aulas da disciplina (aulas/ ou
 * mc2/aulas/), como os do glossário e os das seções do treino dissertativo.
 */

import { disciplinaAtual } from './disciplinas.js';

const MAPA_MC1 = [
  {
    titulo: 'Conhecer e perguntar',
    descricao: 'O que torna uma afirmação científica e como transformar curiosidade em pergunta.',
    links: [
      { aula: 'Aula 1', texto: 'Formas de conhecimento', href: 'aula-01.html#sec-1-1' },
      { aula: 'Aula 1', texto: 'Ciclo hipotético-dedutivo', href: 'aula-01.html#sec-1-2' },
      { aula: 'Aula 1', texto: 'Falseabilidade e jogo 2-4-6', href: 'aula-01.html#sec-1-3' },
      { aula: 'Aula 1', texto: 'Indução, dedução e abdução', href: 'aula-01.html#sec-1-4' },
      { aula: 'Aula 3', texto: 'Abordagens quantitativa e qualitativa', href: 'aula-03.html#sec-3-1' },
      { aula: 'Aula 3', texto: 'Da pergunta ao desenho', href: 'aula-03.html#sec-3-2' },
      { aula: 'Aula 3', texto: 'PICO', href: 'aula-03.html#sec-3-6' },
    ],
  },
  {
    titulo: 'Ética e integridade',
    descricao: 'Como a pesquisa protege participantes e mantém o registro do que foi feito.',
    links: [
      { aula: 'Aula 2', texto: 'História dos marcos éticos', href: 'aula-02.html#sec-2-1' },
      { aula: 'Aula 2', texto: 'CEP, INAEP e CEUA', href: 'aula-02.html#sec-2-2' },
      { aula: 'Aula 2', texto: 'Consentimento e dados pessoais', href: 'aula-02.html#sec-2-3' },
      { aula: 'Aula 2', texto: 'Más condutas e más práticas', href: 'aula-02.html#sec-2-4' },
      { aula: 'Aula 2', texto: 'P-hacking e HARKing', href: 'aula-02.html#sec-2-5' },
      { aula: 'Aula 5', texto: 'Ética da coleta', href: 'aula-05.html#sec-5-4' },
    ],
  },
  {
    titulo: 'Dados e descrição',
    descricao: 'De onde vêm os dados, como classificá-los e como resumi-los sem perder a forma.',
    links: [
      { aula: 'Aula 5', texto: 'Fontes primárias e secundárias', href: 'aula-05.html#sec-5-1' },
      { aula: 'Aula 5', texto: 'Dimensões da qualidade', href: 'aula-05.html#sec-5-2' },
      { aula: 'Aula 5', texto: 'Limpeza e erros comuns', href: 'aula-05.html#sec-5-3' },
      { aula: 'Aula 6', texto: 'Tipos de variáveis', href: 'aula-06.html#sec-6-2' },
      { aula: 'Aula 6', texto: 'Viés e confusão', href: 'aula-06.html#sec-6-3' },
      { aula: 'Aula 7', texto: 'Média, mediana e moda', href: 'aula-07.html#sec-7-1' },
      { aula: 'Aula 8', texto: 'Dispersão e desvio-padrão', href: 'aula-08.html#sec-8-1' },
      { aula: 'Aula 10', texto: 'Escolha de gráficos', href: 'aula-10.html#sec-10-1' },
    ],
  },
  {
    titulo: 'Amostragem, frequência e probabilidade',
    descricao: 'Como estimar, comparar e lidar com a incerteza.',
    links: [
      { aula: 'Aula 4', texto: 'População, amostra e amostragem', href: 'aula-04.html#sec-4-1' },
      { aula: 'Aula 4', texto: 'Distribuição amostral', href: 'aula-04.html#sec-4-2' },
      { aula: 'Aula 4', texto: 'Viés de seleção', href: 'aula-04.html#sec-4-3' },
      { aula: 'Aula 4', texto: 'Tamanho amostral', href: 'aula-04.html#sec-4-4' },
      { aula: 'Aula 9', texto: 'Prevalência e incidência', href: 'aula-09.html#sec-9-1' },
      { aula: 'Aula 9', texto: 'RR, RC e RP', href: 'aula-09.html#sec-9-2' },
      { aula: 'Aula 11', texto: 'Binomial e normal', href: 'aula-11.html#sec-11-2' },
      { aula: 'Aula 11', texto: 'Teorema central do limite', href: 'aula-11.html#sec-11-4' },
      { aula: 'Aula 11', texto: 'Bayes e testes diagnósticos', href: 'aula-11.html#sec-11-5' },
    ],
  },
  {
    titulo: 'Informação em saúde e ferramentas',
    descricao: 'Os sistemas que produzem os dados do SUS e o ambiente para analisá-los.',
    links: [
      { aula: 'Aula 12', texto: 'Sistemas do SUS', href: 'aula-12.html#sec-12-1' },
      { aula: 'Aula 12', texto: 'Jornada do paciente', href: 'aula-12.html#sec-12-2' },
      { aula: 'Aula 12', texto: 'Do registro ao indicador', href: 'aula-12.html#sec-12-3' },
      { aula: 'Aula 12', texto: 'Prontuário e sigilo', href: 'aula-12.html#sec-12-4' },
      { aula: 'Aula 12', texto: 'Anonimização', href: 'aula-12.html#sec-12-5' },
      { aula: 'Aula 13', texto: 'Lógica de programação', href: 'aula-13.html#sec-13-1' },
      { aula: 'Aula 13', texto: 'R para descrever dados', href: 'aula-13.html#sec-13-3' },
      { aula: 'Aula 13', texto: 'Tabelas e gráficos no R', href: 'aula-13.html#sec-13-4' },
    ],
  },
];

/* Os ramos seguem o caminho de um estudo: a pergunta, quem participa, o que
 * se mede, o ensaio, a análise, a leitura do artigo e a codificação. */
const MAPA_MC2 = [
  {
    titulo: 'Da pergunta ao desenho',
    descricao: 'Como uma dúvida clínica vira pergunta estruturada, hipótese e plano de estudo.',
    links: [
      { aula: 'Aula 3', texto: 'Tema, problema e pergunta', href: 'aula-03.html#sec-3-1' },
      { aula: 'Aula 3', texto: 'Critérios FINER', href: 'aula-03.html#sec-3-2' },
      { aula: 'Aula 3', texto: 'PICO e desfecho principal', href: 'aula-03.html#sec-3-3' },
      { aula: 'Aula 3', texto: 'Hipóteses e objetivos', href: 'aula-03.html#sec-3-4' },
      { aula: 'Aula 3', texto: 'Escolha do desenho', href: 'aula-03.html#sec-3-5' },
      { aula: 'Aula 7', texto: 'Tamanho de amostra', href: 'aula-07.html#sec-7-4' },
    ],
  },
  {
    titulo: 'Quem participa',
    descricao: 'Quem o estudo quer representar, quem entra, quem é convidado e quem fica até o fim.',
    links: [
      { aula: 'Aula 4', texto: 'Da população-alvo à amostra efetiva', href: 'aula-04.html#sec-4-1' },
      { aula: 'Aula 4', texto: 'Critérios de inclusão e de exclusão', href: 'aula-04.html#sec-4-2' },
      { aula: 'Aula 4', texto: 'Amostragem', href: 'aula-04.html#sec-4-3' },
      { aula: 'Aula 4', texto: 'Recrutamento e perdas', href: 'aula-04.html#sec-4-4' },
      { aula: 'Aula 2', texto: 'Validade externa', href: 'aula-02.html#sec-2-6' },
    ],
  },
  {
    titulo: 'Medir bem',
    descricao: 'Escalas, erro aleatório e erro sistemático, concordância e validade do instrumento.',
    links: [
      { aula: 'Aula 5', texto: 'Escalas de medida', href: 'aula-05.html#sec-5-1' },
      { aula: 'Aula 5', texto: 'Precisão e acurácia', href: 'aula-05.html#sec-5-2' },
      { aula: 'Aula 5', texto: 'Reprodutibilidade e kappa', href: 'aula-05.html#sec-5-3' },
      { aula: 'Aula 5', texto: 'Validade', href: 'aula-05.html#sec-5-4' },
      { aula: 'Aula 5', texto: 'Estratégias para medir melhor', href: 'aula-05.html#sec-5-5' },
    ],
  },
  {
    titulo: 'O ensaio randomizado',
    descricao: 'Grupos comparáveis pelo sorteio, alocação protegida e análise de todos os sorteados.',
    links: [
      { aula: 'Aula 6', texto: 'Por que randomizar', href: 'aula-06.html#sec-6-1' },
      { aula: 'Aula 6', texto: 'Como randomizar', href: 'aula-06.html#sec-6-2' },
      { aula: 'Aula 6', texto: 'Ocultação da alocação e cegamento', href: 'aula-06.html#sec-6-3' },
      { aula: 'Aula 6', texto: 'Controle e desfecho', href: 'aula-06.html#sec-6-4' },
      { aula: 'Aula 6', texto: 'Intenção de tratar', href: 'aula-06.html#sec-6-5' },
    ],
  },
  {
    titulo: 'Acaso, poder e incerteza',
    descricao: 'Separar o efeito do acaso, dizer quanto a estimativa é incerta e escolher o teste.',
    links: [
      { aula: 'Aula 7', texto: 'Lógica do teste de hipóteses', href: 'aula-07.html#sec-7-1' },
      { aula: 'Aula 7', texto: 'O que o valor p não é', href: 'aula-07.html#sec-7-2' },
      { aula: 'Aula 7', texto: 'Erros tipo I e II e poder', href: 'aula-07.html#sec-7-3' },
      { aula: 'Aula 7', texto: 'Intervalo de confiança', href: 'aula-07.html#sec-7-5' },
      { aula: 'Aula 7', texto: 'Significância e relevância clínica', href: 'aula-07.html#sec-7-6' },
      { aula: 'Aula 8', texto: 'Que teste usar', href: 'aula-08.html#sec-8-1' },
      { aula: 'Aula 8', texto: 'Teste t para duas médias', href: 'aula-08.html#sec-8-2' },
      { aula: 'Aula 8', texto: 'Dados pareados e testes não paramétricos', href: 'aula-08.html#sec-8-3' },
      { aula: 'Aula 8', texto: 'Duas proporções', href: 'aula-08.html#sec-8-4' },
      { aula: 'Aula 8', texto: 'Os testes no R', href: 'aula-08.html#sec-8-5' },
    ],
  },
  {
    titulo: 'Ler um artigo',
    descricao: 'Da Tabela 1 aos gráficos e ao resultado principal: o que conferir antes de acreditar.',
    links: [
      { aula: 'Aula 1', texto: 'Tabela 1', href: 'aula-01.html#sec-1-1' },
      { aula: 'Aula 1', texto: 'Média ou mediana', href: 'aula-01.html#sec-1-2' },
      { aula: 'Aula 1', texto: 'Desvio-padrão, erro-padrão e IC', href: 'aula-01.html#sec-1-3' },
      { aula: 'Aula 1', texto: 'Um gráfico para cada pergunta', href: 'aula-01.html#sec-1-4' },
      { aula: 'Aula 1', texto: 'Gráficos que enganam', href: 'aula-01.html#sec-1-5' },
      { aula: 'Aula 2', texto: 'Pergunta, desenho e lugar', href: 'aula-02.html#sec-2-1' },
      { aula: 'Aula 2', texto: 'Validade interna', href: 'aula-02.html#sec-2-2' },
      { aula: 'Aula 2', texto: 'Tamanho do efeito e NNT', href: 'aula-02.html#sec-2-3' },
      { aula: 'Aula 2', texto: 'Muitas análises, um resultado', href: 'aula-02.html#sec-2-4' },
    ],
  },
  {
    titulo: 'Nomear e codificar',
    descricao: 'Os sistemas que padronizam termos para buscar a literatura, contar doenças e trocar dados.',
    links: [
      { aula: 'Aula 9', texto: 'Por que padronizar', href: 'aula-09.html#sec-9-1' },
      { aula: 'Aula 9', texto: 'MeSH e DeCS', href: 'aula-09.html#sec-9-2' },
      { aula: 'Aula 9', texto: 'CID-10 e CID-11', href: 'aula-09.html#sec-9-3' },
      { aula: 'Aula 9', texto: 'SNOMED CT e LOINC', href: 'aula-09.html#sec-9-4' },
      { aula: 'Aula 9', texto: 'Interoperabilidade', href: 'aula-09.html#sec-9-5' },
    ],
  },
];

export const REVISOES = {
  mc1: {
    disciplina: 'mc1',
    titulo: 'Metodologia Científica I',
    /* Quizzes em data/quizzes/<id>.json. */
    quizzes: [
      'aula-01', 'aula-02', 'aula-03', 'aula-04', 'aula-05', 'aula-06',
      'aula-07', 'aula-08', 'aula-09', 'aula-10', 'aula-11', 'aula-12',
      'aula-13',
    ],
    nomes: {
      1: 'Conhecimento e método',
      2: 'Ética em pesquisa',
      3: 'Pesquisa e busca',
      4: 'População e amostra',
      5: 'Fontes de dados',
      6: 'Variáveis e viés',
      7: 'Tendência central',
      8: 'Dispersão',
      9: 'Frequência e associação',
      10: 'Visualização de dados',
      11: 'Probabilidade e distribuições',
      12: 'Sistemas de saúde e prontuário',
      13: 'Introdução ao R',
    },
    mapa: MAPA_MC1,
    glossario: 'data/glossario.json',
    dissertativas: 'data/dissertativas.json',
    exemploBusca: 'Ex.: viés, amostra, p-valor',
    chaveBanco: 'mci.banco.v1',
    chaveDissertativas: 'mci.dissertativas.v1',
  },
  mc2: {
    disciplina: 'mc2',
    titulo: 'Metodologia Científica II',
    quizzes: [
      'mc2-aula-01', 'mc2-aula-02', 'mc2-aula-03', 'mc2-aula-04', 'mc2-aula-05',
      'mc2-aula-06', 'mc2-aula-07', 'mc2-aula-08', 'mc2-aula-09',
    ],
    nomes: {
      1: 'Gráficos e tabelas',
      2: 'Leitura crítica',
      3: 'Pergunta de pesquisa',
      4: 'Sujeitos da pesquisa',
      5: 'Aferições',
      6: 'Ensaio randomizado',
      7: 'Testes, poder e IC',
      8: 'Dois grupos',
      9: 'Terminologias',
    },
    mapa: MAPA_MC2,
    glossario: 'data/mc2/glossario.json',
    dissertativas: 'data/mc2/dissertativas.json',
    exemploBusca: 'Ex.: kappa, poder, LOINC',
    chaveBanco: 'mci.banco.mc2.v1',
    chaveDissertativas: 'mci.dissertativas.mc2.v1',
  },
};

/** Revisão da disciplina da página atual (a de MC I por padrão). */
export function revisaoAtual() {
  return REVISOES[disciplinaAtual().id] || REVISOES.mc1;
}
