/* _dados-mc2.js — dados fictícios e textos das figuras de Metodologia
 * Científica II. Módulo puro (sem DOM): as figuras o importam e
 * tools/conferir_valores_mc2.mjs confere os números contra o texto das aulas.
 */

/* ---------- Aula 1 · Tabela 1 de um ensaio fictício ---------- */

export const TABELA_UM = {
  titulo: 'Tabela 1. Características dos participantes no início do estudo',
  estudo:
    'Ensaio fictício: caminhada supervisionada três vezes por semana × orientação usual, em adultos com hipertensão.',
  grupos: [
    { rotulo: 'Caminhada', n: 120 },
    { rotulo: 'Orientação usual', n: 118 },
  ],
  linhas: [
    {
      id: 'idade',
      rotulo: 'Idade, anos',
      resumo: 'média (DP)',
      tipo: 'media',
      valores: [[58.4, 9.1], [57.9, 9.6]],
      explicacao:
        'Média e desvio-padrão resumem variáveis numéricas de distribuição mais ou menos simétrica. Com média de 58,4 e DP de 9,1, cerca de dois terços do grupo caminhada têm entre 49 e 68 anos. Os dois grupos são parecidos, como se espera depois do sorteio.',
    },
    {
      id: 'mulheres',
      rotulo: 'Mulheres',
      resumo: 'n (%)',
      tipo: 'contagem',
      valores: [66, 63],
      explicacao:
        'Variáveis categóricas aparecem como contagem e percentual. O denominador é o n do grupo: 66 de 120 (55,0%) e 63 de 118 (53,4%). Quando faltam dados, o denominador muda, e a tabela deveria dizer.',
    },
    {
      id: 'imc',
      rotulo: 'IMC, kg/m²',
      resumo: 'média (DP)',
      tipo: 'media',
      valores: [[29.1, 4.8], [28.7, 5.0]],
      explicacao:
        'Outra variável numérica de distribuição aproximadamente simétrica. Uma diferença de 0,4 kg/m² entre os grupos não tem importância clínica.',
    },
    {
      id: 'pas',
      rotulo: 'Pressão sistólica, mmHg',
      resumo: 'média (DP)',
      tipo: 'media',
      valores: [[148.2, 12.5], [147.6, 13.1]],
      explicacao:
        'É a variável que a intervenção pretende mudar; o desfecho será a pressão sistólica depois de 12 semanas. Os grupos partem de valores quase iguais, 148,2 e 147,6 mmHg.',
    },
    {
      id: 'diagnostico',
      rotulo: 'Tempo de diagnóstico, anos',
      resumo: 'mediana [IIQ]',
      tipo: 'mediana',
      valores: [[6, 3, 11], [5, 2, 10]],
      explicacao:
        'O tempo desde o diagnóstico é assimétrico: muita gente com poucos anos e alguns com muitos. Por isso a tabela usa mediana e intervalo interquartil. Metade do grupo caminhada tem até 6 anos de diagnóstico, e a metade central fica entre 3 e 11 anos.',
    },
    {
      id: 'diabetes',
      rotulo: 'Diabetes',
      resumo: 'n (%)',
      tipo: 'contagem',
      valores: [31, 28],
      explicacao:
        'O diabetes aumenta o risco cardiovascular e pode mudar a resposta à intervenção. Proporções parecidas, 25,8% e 23,7%, indicam que o sorteio distribuiu bem esse fator.',
    },
    {
      id: 'fumo',
      rotulo: 'Fumo atual',
      resumo: 'n (%)',
      tipo: 'contagem',
      valores: [14, 16],
      explicacao:
        'Diferenças pequenas entre os grupos, como 11,7% e 13,6%, aparecem por acaso. Num ensaio randomizado, elas não pedem teste estatístico: a pergunta é se são grandes o bastante para pesar no desfecho.',
    },
    {
      id: 'escolaridade',
      rotulo: 'Escolaridade de 11 anos ou mais',
      resumo: 'n (%)',
      tipo: 'contagem',
      valores: [52, 49],
      explicacao:
        'Características sociais ajudam a julgar a validade externa: o leitor compara estes participantes com os pacientes que atende.',
    },
  ],
  perguntas: [
    {
      enunciado: 'No grupo orientação usual, quantas pessoas têm diabetes?',
      alternativas: [
        { texto: '28 pessoas, 23,7% do grupo', correta: true, explicacao: 'O n vem antes; o percentual usa como denominador os 118 do grupo.' },
        { texto: '31 pessoas, 25,8% do grupo', explicacao: 'Esses são os números do grupo caminhada.' },
        { texto: '28 de 120 pessoas', explicacao: 'O denominador do grupo orientação usual é 118, não 120.' },
        { texto: '23,7 pessoas', explicacao: '23,7 é o percentual; a contagem é um número inteiro, 28.' },
      ],
    },
    {
      enunciado: 'Por que o tempo de diagnóstico aparece como mediana [IIQ]?',
      alternativas: [
        { texto: 'Porque a distribuição é assimétrica, e a média seria puxada pelos poucos com muitos anos', correta: true, explicacao: 'Em dados assimétricos, mediana e intervalo interquartil descrevem melhor o centro e a dispersão.' },
        { texto: 'Porque é uma variável categórica', explicacao: 'Anos de diagnóstico é uma variável numérica; categóricas aparecem como n (%).' },
        { texto: 'Porque o grupo é pequeno', explicacao: 'O tamanho do grupo não decide o resumo; a forma da distribuição decide.' },
        { texto: 'Porque a mediana é sempre mais precisa que a média', explicacao: 'Não é. Em dados simétricos, a média é a escolha usual e usa toda a informação.' },
      ],
    },
    {
      enunciado: 'O fumo atual é 11,7% num grupo e 13,6% no outro. O que fazer com essa diferença?',
      alternativas: [
        { texto: 'Julgar se ela é grande o bastante para pesar no desfecho, sem testar a significância', correta: true, explicacao: 'Depois de um sorteio, toda diferença inicial é acaso por definição; o teste não acrescenta nada. Importa o tamanho.' },
        { texto: 'Calcular um valor p e descartar o estudo se p < 0,05', explicacao: 'Testar diferenças iniciais num ensaio randomizado não faz sentido: a hipótese nula é verdadeira por construção.' },
        { texto: 'Concluir que a randomização falhou', explicacao: 'Diferenças de poucos pontos percentuais são esperadas no acaso de um sorteio.' },
        { texto: 'Excluir os fumantes da análise', explicacao: 'Excluir participantes depois do sorteio quebra a comparabilidade criada por ele.' },
      ],
    },
  ],
};

/* ---------- Aula 2 · Leitura crítica de um resumo fictício ---------- */

export const RESUMO_CRITICO = {
  titulo: 'Vitamina D reduz infecções respiratórias em adultos: ensaio clínico',
  partes: [
    { rotulo: 'Métodos', texto: 'Adultos de 18 a 65 anos atendidos em duas unidades de saúde receberam vitamina D 2.000 UI/dia ou nenhuma suplementação por seis meses. A alocação seguiu o dia da consulta: dias pares, vitamina D; dias ímpares, controle. Participantes e médicos sabiam o grupo. O desfecho principal foi o número de dias com sintomas respiratórios relatados pelo participante.' },
    { rotulo: 'Resultados', texto: 'Dos 300 participantes alocados (150 por grupo), 212 completaram o estudo: 120 no grupo vitamina D e 92 no controle. A análise incluiu quem completou. Os dias com sintomas foram menos frequentes com vitamina D (média de 4,1 contra 5,6 dias; p = 0,04). Numa análise de subgrupos, o efeito foi maior em mulheres com mais de 50 anos (p = 0,01).' },
    { rotulo: 'Conclusão', texto: 'A vitamina D previne infecções respiratórias e deve ser recomendada a todos os adultos.' },
    { rotulo: 'Financiamento', texto: 'Fabricante do suplemento.' },
  ],
  opcoes: [
    { valor: 'adequado', texto: 'Adequado' },
    { valor: 'problema', texto: 'Problema' },
    { valor: 'nao-informado', texto: 'Não informado' },
  ],
  itens: [
    { id: 'pergunta', pergunta: 'A pergunta (população, intervenção, comparação, desfecho) está clara?', esperado: 'adequado', explicacao: 'Adultos de 18 a 65 anos, vitamina D contra nenhuma suplementação, dias com sintomas em seis meses: dá para escrever o PICO a partir do resumo.' },
    { id: 'alocacao', pergunta: 'A alocação foi aleatória e imprevisível?', esperado: 'problema', explicacao: 'Alternar por dia par e ímpar não é randomização. Quem recruta sabe o grupo do próximo paciente e pode, mesmo sem querer, escolher quem entra em cada dia.' },
    { id: 'cegamento', pergunta: 'Participantes e avaliadores estavam cegos para o grupo?', esperado: 'problema', explicacao: 'Sem placebo e sem cegamento, quem sabe que toma vitamina D pode relatar menos sintomas. Com desfecho autorrelatado, esse viés de aferição pesa muito.' },
    { id: 'desfecho', pergunta: 'O desfecho principal é medido de forma objetiva?', esperado: 'problema', explicacao: 'Dias com sintomas relatados pelo próprio participante dependem de percepção e memória. Confirmação por consulta ou exame, ou cegamento, reduziria o risco de viés.' },
    { id: 'perdas', pergunta: 'As perdas foram pequenas e parecidas entre os grupos?', esperado: 'problema', explicacao: 'Saíram 30 de 150 no grupo vitamina D (20%) e 58 de 150 no controle (38,7%). Perdas grandes e desiguais desfazem o equilíbrio que o sorteio criaria.' },
    { id: 'analise', pergunta: 'A análise seguiu a intenção de tratar?', esperado: 'problema', explicacao: 'Analisar só quem completou é análise por protocolo. A intenção de tratar inclui todos os alocados, no grupo para o qual foram alocados.' },
    { id: 'efeito', pergunta: 'O resultado traz o tamanho do efeito com sua incerteza?', esperado: 'problema', explicacao: 'O resumo dá médias e um valor p, mas não a diferença entre os grupos com intervalo de confiança. Sem o intervalo, não se sabe se o efeito pode ser desprezível ou grande.' },
    { id: 'subgrupo', pergunta: 'O subgrupo foi planejado e interpretado com cautela?', esperado: 'problema', explicacao: 'Um subgrupo sem registro prévio, com um valor p isolado, gera hipótese; não confirma nada. Entre muitos subgrupos possíveis, algum terá p baixo por acaso.' },
    { id: 'conclusao', pergunta: 'A conclusão corresponde aos resultados?', esperado: 'problema', explicacao: 'O estudo mediu dias com sintomas em adultos de duas unidades. A conclusão fala em prevenir infecções e recomenda a suplementação a todos os adultos: extrapola o desfecho e a população.' },
    { id: 'registro', pergunta: 'O protocolo foi registrado antes do início?', esperado: 'nao-informado', explicacao: 'O resumo não cita registro, por exemplo no ReBEC ou no ClinicalTrials.gov. Sem registro, não dá para conferir se o desfecho e os subgrupos foram definidos antes.' },
    { id: 'financiamento', pergunta: 'O financiamento e os conflitos de interesse estão declarados?', esperado: 'adequado', explicacao: 'Estão: o fabricante financiou. Declarar é o mínimo; o leitor deve redobrar a atenção a escolhas que favorecem o produto, como as deste resumo.' },
  ],
};

/* ---------- Aula 3 · Critérios FINER ---------- */

export const CRITERIOS_FINER = [
  { valor: 'F', texto: 'Factível' },
  { valor: 'I', texto: 'Interessante' },
  { valor: 'N', texto: 'Nova' },
  { valor: 'E', texto: 'Ética' },
  { valor: 'R', texto: 'Relevante' },
  { valor: 'ok', texto: 'Atende aos cinco' },
];

export const PERGUNTAS_FINER = [
  {
    texto: 'Um estudante do 2º período, sem financiamento e com um semestre de prazo, propõe: a dieta mediterrânea por dez anos, comparada à dieta usual, reduz a mortalidade de adultos de Cabo Frio?',
    esperado: 'F',
    explicacao: 'A pergunta é importante, mas exige milhares de pessoas acompanhadas por uma década. Com um semestre e sem verba, não é factível; um desfecho intermediário ou um estudo-piloto caberiam no prazo.',
  },
  {
    texto: 'A metformina reduz a glicemia de jejum em adultos com diabetes tipo 2?',
    esperado: 'N',
    explicacao: 'Essa pergunta já foi respondida por muitos ensaios e metanálises. Um novo estudo só se justificaria com um ângulo diferente, como outra população, outro desfecho ou outra dose.',
  },
  {
    texto: 'Gestantes fumantes têm filhos de menor peso? Para responder, sorteamos gestantes para fumar ou não durante a gravidez.',
    esperado: 'E',
    explicacao: 'Expor alguém a um dano conhecido não é aceitável. A pergunta continua válida, mas o desenho tem de ser observacional, como uma coorte de gestantes.',
  },
  {
    texto: 'Qual cor de jaleco os residentes de um hospital preferem?',
    esperado: 'R',
    explicacao: 'É factível, ética e talvez nova, mas a resposta não muda o cuidado, a saúde nem o conhecimento científico. Falta relevância.',
  },
  {
    texto: 'O orientador sugere um tema que o estudante não conhece e que não lhe desperta curiosidade nenhuma; ele aceita para cumprir horas.',
    esperado: 'I',
    explicacao: 'O I do FINER é o interesse de quem pesquisa. Um estudo leva meses e enfrenta contratempos; sem curiosidade genuína, a chance de abandono ou de trabalho apressado cresce.',
  },
  {
    texto: 'Entre adultos com hipertensão atendidos pela Estratégia Saúde da Família de Cabo Frio, um lembrete por mensagem no celular aumenta a adesão ao anti-hipertensivo em seis meses, comparado ao cuidado usual?',
    esperado: 'ok',
    explicacao: 'População acessível, intervenção barata, desfecho mensurável em seis meses, sem risco relevante e com resposta útil para o serviço. Ainda assim vale conferir na literatura se já foi feito na mesma população.',
  },
];

/* ---------- Aula 6 · Adesão e intenção de tratar ---------- */

/** Parâmetros do ensaio fictício da figura 6.2. */
export const ENSAIO_ADESAO = {
  riscoAlto: 0.4,
  riscoBaixo: 0.15,
  fracaoAlto: 0.5,
  rrVerdadeiro: 0.6,
  porGrupo: 200,
};

/**
 * Riscos esperados num ensaio grande. Metade dos participantes é de risco alto.
 * Quem não adere ao tratamento fica com o risco de base. Se o abandono estiver
 * ligado ao prognóstico, quem tem risco alto abandona 1,5 vez a taxa média e
 * quem tem risco baixo, 0,5 vez.
 */
export function modeloAdesao({ naoAdesao, ligadoAoPrognostico }) {
  const { riscoAlto, riscoBaixo, fracaoAlto, rrVerdadeiro } = ENSAIO_ADESAO;
  const qAlto = Math.min(1, ligadoAoPrognostico ? 1.5 * naoAdesao : naoAdesao);
  const qBaixo = ligadoAoPrognostico ? Math.max(0, 0.5 * naoAdesao) : naoAdesao;
  const fracaoBaixo = 1 - fracaoAlto;

  const controle = fracaoAlto * riscoAlto + fracaoBaixo * riscoBaixo;
  const tratadoAlto = (1 - qAlto) * rrVerdadeiro * riscoAlto + qAlto * riscoAlto;
  const tratadoBaixo = (1 - qBaixo) * rrVerdadeiro * riscoBaixo + qBaixo * riscoBaixo;
  const itt = fracaoAlto * tratadoAlto + fracaoBaixo * tratadoBaixo;

  const aderentes = fracaoAlto * (1 - qAlto) + fracaoBaixo * (1 - qBaixo);
  const protocolo =
    aderentes > 0
      ? (fracaoAlto * (1 - qAlto) * rrVerdadeiro * riscoAlto + fracaoBaixo * (1 - qBaixo) * rrVerdadeiro * riscoBaixo) / aderentes
      : NaN;

  return {
    controle,
    itt,
    protocolo,
    aderentes,
    rrItt: itt / controle,
    rrProtocolo: protocolo / controle,
    rrVerdadeiro,
  };
}

/* ---------- Aula 9 · Um conceito em cada sistema ---------- */

/* Códigos conferidos em 02/12/2026: MeSH no id.nlm.nih.gov; CID-10 na tabela do
 * DATASUS; CID-11 (MMS 2026-01), SNOMED CT (International) no servidor de
 * terminologias do HL7 (tx.fhir.org); LOINC na API Clinical Tables da NLM. */
export const SISTEMAS = [
  { id: 'mesh', rotulo: 'MeSH / DeCS', uso: 'indexar e buscar a literatura' },
  { id: 'cid10', rotulo: 'CID-10', uso: 'classificar doenças e causas de morte' },
  { id: 'cid11', rotulo: 'CID-11', uso: 'a revisão atual da classificação da OMS' },
  { id: 'snomed', rotulo: 'SNOMED CT', uso: 'registrar a clínica no prontuário eletrônico' },
  { id: 'loinc', rotulo: 'LOINC', uso: 'identificar exames e medidas' },
];

export const CONCEITOS = [
  {
    id: 'hipertensao',
    rotulo: 'Hipertensão essencial',
    codigos: {
      mesh: { codigo: 'D006973', termo: 'Hypertension (DeCS: Hipertensão)' },
      cid10: { codigo: 'I10', termo: 'Hipertensão essencial (primária)' },
      cid11: { codigo: 'BA00', termo: 'Essential hypertension' },
      snomed: { codigo: '38341003', termo: 'Hypertensive disorder' },
      loinc: { nota: 'Não se aplica: o LOINC identifica a medida, não o diagnóstico. A pressão sistólica é 8480-6.' },
    },
  },
  {
    id: 'diabetes2',
    rotulo: 'Diabetes mellitus tipo 2',
    codigos: {
      mesh: { codigo: 'D003924', termo: 'Diabetes Mellitus, Type 2 (DeCS: Diabetes Mellitus Tipo 2)' },
      cid10: { codigo: 'E11', termo: 'Diabetes mellitus não-insulino-dependente' },
      cid11: { codigo: '5A11', termo: 'Type 2 diabetes mellitus' },
      snomed: { codigo: '44054006', termo: 'Type 2 diabetes mellitus' },
      loinc: { nota: 'Não se aplica ao diagnóstico. O acompanhamento usa exames com código LOINC, como a hemoglobina glicada (4548-4).' },
    },
  },
  {
    id: 'glicemia',
    rotulo: 'Glicemia de jejum (exame)',
    codigos: {
      mesh: { codigo: 'D001786', termo: 'Blood Glucose (DeCS: Glicemia)' },
      cid10: { nota: 'Não se aplica: a CID classifica diagnósticos, não exames.' },
      cid11: { nota: 'Não se aplica, pelo mesmo motivo.' },
      snomed: { codigo: '271062006', termo: 'Fasting blood glucose measurement (procedimento)' },
      loinc: { codigo: '1558-6', termo: 'Fasting glucose [Mass/volume] in Serum or Plasma' },
    },
  },
  {
    id: 'pas',
    rotulo: 'Pressão arterial sistólica (medida)',
    codigos: {
      mesh: { codigo: 'D001794', termo: 'Blood Pressure (DeCS: Pressão Arterial)' },
      cid10: { nota: 'Não se aplica: a medida não é um diagnóstico.' },
      cid11: { nota: 'Não se aplica.' },
      snomed: { codigo: '271649006', termo: 'Systolic blood pressure (entidade observável)' },
      loinc: { codigo: '8480-6', termo: 'Systolic blood pressure' },
    },
  },
];

export const SITUACOES_TERMINOLOGIA = [
  {
    texto: 'Recuperar no PubMed os artigos sobre diabetes tipo 2, inclusive os que escrevem “type II diabetes” ou “NIDDM”.',
    esperado: 'mesh',
    explicacao: 'O descritor MeSH reúne sinônimos sob um termo controlado; a busca pelo descritor acha artigos que usam palavras diferentes.',
  },
  {
    texto: 'Registrar a causa básica numa declaração de óbito que vai para o SIM.',
    esperado: 'cid',
    explicacao: 'O SIM codifica as causas de morte pela CID. A CID existe para comparar estatísticas de morbidade e mortalidade entre lugares e anos.',
  },
  {
    texto: 'O laboratório envia à RNDS o resultado de uma hemoglobina glicada.',
    esperado: 'loinc',
    explicacao: 'O modelo de resultado de exame da RNDS identifica o exame por LOINC (ou pelo código do GAL): 4548-4 diz exatamente qual dosagem foi feita, em qual material.',
  },
  {
    texto: 'O prontuário eletrônico registra a hipertensão com detalhes clínicos que um sistema de apoio à decisão consiga usar.',
    esperado: 'snomed',
    explicacao: 'O SNOMED CT é uma terminologia clínica: conceitos com relações lógicas entre si, feitos para registrar a clínica com detalhe e ser lidos por sistemas.',
  },
  {
    texto: 'Contar as internações por doenças hipertensivas no SIH para um relatório do município.',
    esperado: 'cid',
    explicacao: 'O diagnóstico principal da AIH é codificado pela CID; as categorias I10–I15 agrupam as doenças hipertensivas.',
  },
  {
    texto: 'Buscar na LILACS, em português, artigos sobre glicemia em gestantes.',
    esperado: 'mesh',
    explicacao: 'Na BVS, os descritores do DeCS (a versão da BIREME baseada no MeSH) funcionam em português, espanhol e inglês.',
  },
];

export const OPCOES_TERMINOLOGIA = [
  { valor: 'mesh', texto: 'MeSH / DeCS' },
  { valor: 'cid', texto: 'CID' },
  { valor: 'snomed', texto: 'SNOMED CT' },
  { valor: 'loinc', texto: 'LOINC' },
];
