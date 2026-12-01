# Prompt: site interativo de Metodologia Científica I (Medicina, FCM/UERJ Cabo Frio)

> Coloque este arquivo na raiz da pasta local que virará o repositório (sugestão de nome: `MCI`, publicado em `https://drhrf.github.io/MCI/`) e peça ao Claude Code: **"Leia PROMPT_site_MCI.md e execute a Fase 0 e a Fase 1. Pare ao final da Fase 1 para eu revisar."**

---

## 1. Contexto e objetivo

Você vai construir um site estático, hospedado no GitHub Pages, que apresenta os tópicos da disciplina **Metodologia Científica I** do curso de Medicina da FCM/UERJ (campus Cabo Frio), coordenada pelo Prof. Hércules Rezende Freitas.

O site **não substitui a aula nem o livro**. Ele é um material de estudo altamente didático e interativo: cada aula vira uma página com explicações curtas intercaladas com **simulações manipuláveis** (sliders, arrastar e soltar, animações passo a passo, pequenos jogos e quizzes de verificação). Cada página termina remetendo a capítulos e seções específicos do livro do professor, para aprofundamento:

**Metodologia Científica e Bioestatística (MCBS)** – https://drhrf.github.io/MCBS/ (bookdown/GitBook, pt-BR)

Público: estudantes do 1º período de Medicina, sem base em estatística ou programação, que acessam majoritariamente **pelo celular**.

Princípio pedagógico central: **"mexa primeiro, formalize depois"**. Cada conceito começa com uma pergunta-gancho ou uma intuição errada comum, o estudante manipula algo, observa o resultado e só então aparece a definição formal (com fórmula, quando houver).

---

## 2. Decisões técnicas (seguir, salvo justificativa forte)

- **Sem etapa de build.** HTML + CSS + JavaScript em módulos ES nativos. O professor precisa conseguir editar o conteúdo diretamente e publicar com `git push`, sem Node instalado.
- Bibliotecas via CDN (jsDelivr) com **versão fixada** e atributo `integrity` quando possível:
  - **D3 v7** para simulações e gráficos animados;
  - **KaTeX** para fórmulas (renderização automática de `$...$` e `$$...$$`);
  - **webR** (R compilado para WebAssembly) apenas na página da Aula 13, carregado sob demanda.
  - Nada de React/Vue/Svelte. Nada de jQuery.
- GitHub Pages servindo a partir da branch `main`, raiz (`/`). Incluir `.nojekyll`.
- Todos os caminhos **relativos** (o site vive em `/MCI/`, não na raiz do domínio).
- Servidor local para testes: `python3 -m http.server 8000`.
- Gerador de números aleatórios **com semente** (ex.: mulberry32) em todas as simulações, com botão "nova amostra" e opção de fixar a semente, para que o professor reproduza em sala exatamente o que o estudante vê em casa.
- Widgets inicializados de forma preguiçosa (`IntersectionObserver`) para não pesar no celular.

---

## 3. Estrutura do repositório

```
/
├── index.html                  # capa: apresentação, mapa da disciplina, acesso às aulas
├── cronograma.html             # cronograma, avaliações e simulador de notas
├── aulas/
│   ├── aula-01.html … aula-14.html
├── assets/
│   ├── css/
│   │   ├── base.css            # tokens de design, tipografia, layout
│   │   └── widgets.css
│   ├── js/
│   │   ├── core/
│   │   │   ├── nav.js          # menu, barra de progresso de leitura, anterior/próxima
│   │   │   ├── rng.js          # RNG com semente + utilidades (amostragem, normal, binomial)
│   │   │   ├── quiz.js         # quizzes a partir de JSON, com feedback explicativo
│   │   │   ├── livro.js        # componente "Aprofunde no livro" a partir de data/livro.json
│   │   │   ├── progress.js     # progresso do estudante em localStorage (com try/catch)
│   │   │   └── a11y.js         # prefers-reduced-motion, foco, aria-live
│   │   └── widgets/            # um arquivo por widget, exportando init(elemento, opções)
│   └── img/
├── data/
│   ├── cronograma.json         # datas, tópicos, avaliações (editável a cada semestre)
│   ├── livro.json              # mapa aula → capítulos/seções do MCBS
│   └── quizzes/aula-XX.json
├── tools/
│   └── check_links.py          # verifica se cada link do livro existe e se a âncora existe na página
├── README.md
├── DESIGN.md                   # direção visual (ver §4.1)
├── LICENSE                     # sugerir CC BY 4.0 para conteúdo e MIT para código; confirmar com o professor
└── .nojekyll
```

Cada widget é declarado no HTML por um elemento com `data-widget="nome"` e parâmetros em `data-*`, para que o professor possa reutilizar um widget em outra página sem tocar em JavaScript.

---

## 4. Design e acessibilidade

- **Mobile first**; leitura confortável em 360 px de largura. Sliders grandes o bastante para o polegar.
- Tipografia legível (corpo 17–18 px, linha ~1,6, medida máxima ~70 caracteres). Fontes do sistema ou uma fonte aberta servida localmente.
- Paleta sóbria e acadêmica, com **cores das simulações seguras para daltonismo** (Okabe–Ito). Cor nunca é o único portador de significado: usar também forma, rótulo ou padrão.
- Modo claro e escuro (seguindo `prefers-color-scheme`, com botão de troca).
- `prefers-reduced-motion`: animações viram transições instantâneas ou passo a passo com botão.
- Sliders são `<input type="range">` com `<label>`, valor numérico visível e `aria-valuetext` descritivo. Todo widget deve ser operável por teclado.
- Resultados que mudam com a interação são anunciados em região `aria-live="polite"`.
- Cada gráfico tem uma frase de "o que observar" logo abaixo, em texto.
- Evitar efeitos gratuitos: animação só quando ela **ensina** algo (uma distribuição se formando, uma amostra sendo sorteada, um viés aparecendo).

### 4.1 Identidade visual: livro-texto científico, não "app gerado por IA"

O site deve parecer um **livro-texto de ciência bem diagramado com figuras que se mexem**, na linha de Tufte, das publicações explicativas interativas (*explorable explanations*) e de bons manuais impressos. **Não** deve parecer uma landing page de startup nem um painel SaaS. Antes de escrever CSS, defina a direção visual em `DESIGN.md` (paleta com valores, fontes, escala tipográfica, grade, estilo das figuras) e siga-a em todas as páginas.

**Proibido (marcas típicas de interfaces geradas por LLM):**
- gradientes roxo/índigo/azul-violeta, fundos com gradiente, texto com gradiente;
- *glassmorphism*, *blur* de fundo, brilhos, sombras difusas em todo cartão;
- grades de três cartões com ícone + título + frase curta; seções "Recursos", "Por que usar", "Comece agora";
- *hero* centralizado com título gigante, subtítulo cinza e dois botões;
- cantos muito arredondados em tudo (`border-radius` ≥ 12 px), botões em formato de pílula, *badges*/*chips* decorativos;
- emojis como ícones ou enfeites (✨🚀💡📊🎯), ícones genéricos de bibliotecas (Lucide, Heroicons, Font Awesome) espalhados para "decorar";
- a aparência padrão do Tailwind/shadcn (cinza-ardósia + índigo, fonte Inter, cartões brancos flutuando);
- animações de entrada em tudo (*fade-in*/*slide-up* ao rolar), contadores animados, efeitos de *hover* que inflam elementos;
- excesso de negrito, caixas coloridas de "dica"/"atenção" a cada parágrafo, tudo centralizado.

**Direção desejada:**
- **Tipografia como protagonista.** Corpo em serifa de leitura (p. ex., Source Serif 4, Literata ou Charter, servidas localmente), títulos na mesma família ou numa sem-serifa sóbria e não óbvia (evitar Inter, Poppins, Montserrat). Numeração de seções e figuras no estilo de livro ("4.2", "Figura 4.3"), versaletes ou caixa-alta espaçada para rótulos pequenos, algarismos tabulares nos resultados numéricos.
- **Página, não tela.** Fundo papel (off-white quente, não branco puro), tinta quase preta, texto alinhado à esquerda numa coluna de leitura, com **notas laterais na margem** (estilo Tufte) para definições, comentários e remissões ao livro; em telas estreitas, as notas viram notas expansíveis no fluxo do texto.
- **Paleta contida:** tinta, cinzas e **uma** cor de destaque escolhida com intenção (p. ex., um vermelho-óxido ou um verde-escuro), usada com parcimônia em links e no elemento que o estudante está manipulando. As cores categóricas dos gráficos (Okabe–Ito) ficam restritas às figuras.
- **Figuras como figuras científicas:** eixos finos, rótulos diretos nas séries em vez de legendas, sem molduras ou sombras, legenda numerada abaixo ("Figura 4.2 – Cada ponto é a média de uma amostra de *n* pacientes."). Os controles (sliders, botões) ficam junto da figura, discretos, com aparência de instrumento: linha fina, marcador simples, valor numérico ao lado.
- **Elementos estruturais com filetes**, não caixas: separadores finos, recuos, espaço em branco generoso e hierarquia tipográfica clara fazem o trabalho que cartões e sombras fariam.
- **Capa (`index.html`)**: como a folha de rosto de um livro ou o sumário de um manual — título, disciplina, instituição, semestre e o **sumário das aulas** numerado com data e uma linha descritiva cada. Nada de *hero*, ilustração genérica ou chamadas de marketing.
- Detalhes com personalidade que remetam à área, usados com moderação: pequenas ilustrações feitas à mão em SVG (por exemplo, ícones de pacientes no estilo pictograma de *icon array*), em vez de ícones de biblioteca.

### 4.2 Texto sem marcas de IA

- Não usar aberturas e fechos formulaicos ("Neste módulo, vamos explorar…", "Vamos mergulhar…", "Em resumo…", "Pronto para começar?").
- Não usar a estrutura "Não é só X, é Y", tríades retóricas em série, perguntas retóricas em sequência ou frases de efeito no fim de cada seção.
- Não abusar de travessões, negrito, listas com marcadores e subtítulos; preferir parágrafos curtos e encadeados, como um professor escreveria.
- Títulos de seção descritivos e concretos ("Por que a média muda a cada amostra"), não chamativos ("Desvendando o mistério da amostragem!").
- Vocabulário do Brasil e da Medicina; exemplos com nomes, números e situações plausíveis de serviços de saúde brasileiros.

### 4.3 Verificação do design

Ao final da Fase 1, tirar capturas de tela da capa e da Aula 4 (desktop e 360 px) e conferir item por item contra a lista "Proibido" do §4.1. Se algum item aparecer, corrigir antes de pedir a revisão do professor.

---

## 5. Modelo de cada página de aula

Toda página `aulas/aula-XX.html` segue a mesma espinha:

1. **Cabeçalho**: número da aula, título, data (lida de `cronograma.json`), tempo estimado de estudo.
2. **Objetivos de aprendizagem** (3–5, com verbos observáveis: classificar, calcular, interpretar, identificar).
3. **Pergunta-gancho**: uma situação clínica ou cotidiana curta que gera dúvida ou expõe uma intuição errada.
4. **Seções conceituais** (2–4), cada uma com: texto curto → widget interativo → "o que observar" → formalização (definição, fórmula em KaTeX, exemplo clínico).
5. **Erros comuns** (caixa destacada, 3–5 itens).
6. **Verifique seu entendimento**: quiz de 4–6 questões com feedback que explica por que cada alternativa está certa ou errada.
7. **Aprofunde no livro**: cartões gerados por `livro.js` com capítulo, seção e uma linha dizendo o que o estudante vai encontrar ali. Links abrem a seção exata do MCBS.
8. **Bibliografia básica da aula** (a do cronograma, ver §7).
9. Navegação anterior/próxima e marcação "aula concluída" (salva em `localStorage`).

Redação: português do Brasil, frases curtas, tom de professor conversando com calouros, exemplos de Medicina e de saúde pública brasileira. Sem jargão não definido. Sem floreios, sem frases de efeito genéricas, sem listas de "dicas" vazias. **Não copiar trechos do livro MCBS nem de outras obras**: escrever explicações originais e remeter ao livro.

---

## 6. Conteúdo por aula: widgets e remissões ao livro

As âncoras abaixo estão em forma legível (com acentos). No código, montar a URL como `https://drhrf.github.io/MCBS/` + `encodeURI(arquivo)` + `#` + `encodeURIComponent(ancora)`. Todas devem passar no `tools/check_links.py` antes da publicação.

**Arquivos dos capítulos do MCBS**

| Cap. | Título | Arquivo |
|---|---|---|
| 2 | Introdução à metodologia científica | `introdução-à-metodologia-científica.html` |
| 3 | Formulação de problemas e hipóteses | `formulação-de-problemas-e-hipóteses.html` |
| 4 | Desenhos de pesquisa | `desenhos-de-pesquisa.html` |
| 5 | Bioestatística descritiva | `bioestatística-descritiva.html` |
| 6 | Bioestatística inferencial | `bioestatística-inferencial.html` |
| 7 | Relações entre variáveis | `análise-de-dados.html` (o nome do arquivo difere do título) |
| 8 | Uso de softwares estatísticos | `uso-de-softwares-estatísticos.html` |
| 9 | Comunicação científica | `comunicação-científica.html` |
| 10 | Ética e boas práticas em pesquisa | `ética-e-boas-práticas-em-pesquisa.html` |
| 11 | Aplicações práticas e estudos de caso | `aplicações-práticas-e-estudos-de-caso.html` |
| 12 | Tópicos avançados em bioestatística | `tópicos-avançados-em-bioestatística.html` |
| 13 | Recursos adicionais | `recursos-adicionais.html` |

---

### Aula 1 – Boas-vindas / Metodologia científica e a construção do conhecimento
Conteúdo: concepções racionalista, empirista e construtivista; o método científico.

Widgets:
- **Jogo 2-4-6 (tarefa de Wason)**: o estudante propõe sequências para descobrir a regra oculta; ao final, o site mostra quantas tentativas foram de *confirmação* e quantas de *refutação*. Gancho para falseabilidade (Popper).
- **Ciclo hipotético-dedutivo animado**: observação → problema → hipótese → predição → teste → corroboração/refutação, com um exemplo clínico percorrido passo a passo.
- **Classificador arrastar-e-soltar**: afirmações curtas para encaixar em racionalismo, empirismo ou construtivismo, com feedback.
- **Indução × dedução × abdução**: três cartões com o mesmo cenário clínico raciocinado de três formas.

Livro: Cap. 2 – `formas-de-conhecimento`, `o-método-científico`, `indução`, `dedução`, `o-método-hipotético-dedutivo`, `falseabilidade`, `abdução-e-a-geração-de-hipóteses`, `paradigmas-científicos`, `kuhn-e-as-revoluções-científicas`, `ciência-e-pseudociência`; Cap. 1 – `sobre-o-projeto.html` (apresentação do livro).

### Aula 2 – Ética na pesquisa científica
Conteúdo: CEP/CONEP, CEUA, registro de ensaios clínicos, ética na publicação.

Widgets:
- **Linha do tempo rolável** dos marcos éticos (Nuremberg, Helsinque, Tuskegee, Relatório Belmont, normas brasileiras), cada marco com um "por que isso importa hoje".
- **Árvore de decisão "Meu projeto precisa passar pelo CEP?"**: perguntas sim/não levando a CEP, CEUA ou dispensa, com justificativa.
- **Simulador de p-hacking ("jardim dos caminhos que se bifurcam")**: dados gerados *sem* efeito verdadeiro; o estudante pode trocar desfecho, excluir "outliers", escolher subgrupos; um contador mostra como a chance de achar p < 0,05 cresce. Gancho para registro prévio e HARKing.
- **Cartões de casos de má conduta** (fabricação, falsificação, plágio, autoria fantasma): o estudante classifica cada caso.

Verificar a vigência das normas citadas (p. ex., Res. CNS 466/2012 e 510/2016, Lei 14.874/2024, Lei 11.794/2008, LGPD) antes de publicar e citar a fonte oficial.

Livro: Cap. 10 – `uma-breve-história`, `o-sistema-brasileiro`, `o-que-precisa-passar-pelo-comitê-de-ética`, `o-consentimento-livre-e-esclarecido`, `pesquisa-com-animais`, `plágio-e-integridade-acadêmica`, `práticas-questionáveis-de-pesquisa`, `autoria-conflitos-de-interesse-e-uso-de-ferramentas`; Cap. 3 – `harking-e-registro-prévio`; Cap. 13 – `diretrizes-registros-e-integridade`.

### Aula 3 – Tipos de pesquisa / Estrutura de trabalhos acadêmicos / Busca bibliográfica
Conteúdo: quantitativa (survey transversal e longitudinal, experimental) e qualitativa (exploratória); monografias, dissertações, teses e artigos; PubMed/MEDLINE, Scopus, Web of Science, ClinicalTrials.gov, Google Scholar.

Widgets:
- **"Da pergunta ao desenho"**: o estudante responde a perguntas (o pesquisador intervém? há seguimento no tempo? parte da exposição ou do desfecho?) e o fluxograma acende o desenho correspondente.
- **Montador IMRaD**: parágrafos embaralhados de um artigo fictício para arrastar até Introdução, Métodos, Resultados ou Discussão.
- **Construtor de busca booleana com diagrama de Venn animado**: termos e operadores AND/OR/NOT; o Venn mostra o conjunto recuperado; gera a string pronta e um botão "abrir no PubMed".
- **Construtor PICO**: preenche P, I, C, O e recebe uma sugestão de estratégia de busca.

Livro: Cap. 4 – `da-pergunta-ao-desenho`, `uma-classificação-dos-desenhos`, `estudos-observacionais`, `estudos-experimentais`; Cap. 9 – `a-estrutura-imrad`, `estrutura-de-relatórios-de-pesquisa`, `dissertações-e-teses`; Cap. 3 – `estruturando-a-pergunta`, `revisão-da-literatura`, `onde-buscar`, `como-buscar`, `organizar-e-avaliar`; Cap. 13 – `bases-bibliográficas-e-de-evidências`.

### Aula 4 – População e amostra  ← **página-piloto (Fase 1)**
Conteúdo: população × amostra, técnicas de amostragem, erros e viés, tamanho amostral, representatividade e generalização.

Widgets:
- **População virtual**: grade de ~1.000 "pacientes" (ícones) com atributos (idade, sexo, pressão arterial, bairro). Botões para amostragem aleatória simples, sistemática, estratificada e por conglomerados, com animação do sorteio e comparação da média amostral com o parâmetro.
- **Distribuição amostral se formando**: repetir a amostragem 1, 10, 100, 1.000 vezes; o histograma das médias vai se formando; slider de *n* mostra o estreitamento.
- **Viés de seleção**: alternar entre "amostrar da população" e "amostrar só de quem está internado"; a estimativa se desloca e não melhora com *n* maior (viés ≠ erro aleatório).
- **Calculadora de tamanho amostral** (para proporção e para diferença de médias) com sliders de nível de confiança, margem de erro/efeito, poder e perda prevista; curva *n* × margem de erro.

Livro: Cap. 6 – `população-amostra-e-variabilidade-amostral`, `erros-nível-de-significância-e-poder`; Cap. 4 – `erro-aleatório`, `viés`; Cap. 11 – `tamanho-amostral-em-ensaios-clínicos`.

### Aula 5 – Fontes de dados (Profa. Dra. Raphaela Pires)
Conteúdo: fontes primárias e secundárias, qualidade e limitações, aspectos éticos da coleta.

Widgets:
- **Classificador de fontes** (questionário próprio, prontuário, DATASUS, registro de ensaio, entrevista…): primária ou secundária, com prós e contras.
- **"Caça aos erros"**: planilha pequena com dados sujos (valores impossíveis, faltantes, duplicatas, unidades trocadas); o estudante clica nas células problemáticas.
- **Dimensões de qualidade** (completude, validade, oportunidade, consistência) ilustradas com um mesmo conjunto de dados.

Deixar esta página com texto mais enxuto e uma nota editável indicando que a aula é ministrada pela Profa. Raphaela Pires, para que ela possa ajustar o conteúdo.

Livro: Cap. 11 – `dados-secundários-em-saúde-pública`; Cap. 10 – `proteção-de-dados-pessoais`; Cap. 12 – `grandes-bases-de-dados`.

### Aula 6 – Dados e informação: tipos de variáveis / Viés
Conteúdo: dados × informação; variáveis qualitativas e quantitativas; viés × confusão, tipos de viés, controle.

Widgets:
- **Pirâmide dados → informação → conhecimento** com um exemplo clínico subindo os degraus.
- **Classificador de variáveis** (cartões: tipo sanguíneo, escala de dor, número de filhos, glicemia, estágio do câncer…) em nominal, ordinal, discreta e contínua, com explicação a cada erro.
- **Simulador de confusão (paradoxo de Simpson)**: associação bruta entre café e infarto; ao ativar a estratificação por tabagismo, a associação some ou se inverte. Diagrama causal (DAG) simples animado mostrando o caminho de confusão.
- **Galeria de vieses** (seleção, informação/memória, aferição, sobrevivência) com mini-cenários e controle possível de cada um.

Livro: Cap. 5 – `desc-tipos`; Cap. 4 – `validade-erro-aleatório-viés-e-confusão`, `viés`, `confusão`, `da-associação-à-causalidade`.

### Aula 7 – Análise exploratória e medidas de tendência central
Widgets:
- **Reta numérica arrastável**: pontos que o estudante arrasta; média, mediana e moda se atualizam em tempo real. Botão "adicionar um outlier" (ex.: um paciente com tempo de internação de 120 dias).
- **Média como ponto de equilíbrio**: gangorra que se inclina até a média.
- **Assimetria**: slider de assimetria que gera dados e mostra média e mediana se separando.

Livro: Cap. 5 – `medidas-de-tendência-central`, `média`, `mediana`, `moda`, `comparando-média-mediana-e-moda`, `como-relatar-estatísticas-descritivas`.

### Aula 8 – Análise exploratória e medidas de dispersão
Widgets:
- **Mesmas médias, dispersões diferentes**: dois grupos com média igual e slider de desvio-padrão.
- **Desvios ao quadrado como quadrados**: cada ponto desenha o quadrado do seu desvio; a variância é a área média.
- **Por que n − 1?**: simulação repetida comparando a variância com divisor *n* e *n* − 1 ao parâmetro verdadeiro.
- **Boxplot montado a partir dos pontos**: quartis aparecem passo a passo.
- **Coeficiente de variação**: comparar variabilidade de grandezas em escalas diferentes (peso de recém-nascidos × peso de adultos).
- **Desvio-padrão × erro-padrão**: slider de *n* mostra que o EP encolhe e o DP não.

Livro: Cap. 5 – `medidas-de-dispersão`, `amplitude`, `desc-quantis`, `variância`, `por-que-dividir-por-n---1`, `desvio-padrão`, `coeficiente-de-variação`, `desvio-padrão-não-é-erro-padrão`, `forma-da-distribuição-assimetria-e-curtose`.

### Aula 9 – Medidas de frequência e de associação
Conteúdo: prevalência × incidência; risco relativo (RR), razão de chances (RC/OR), razão de prevalência (RP).

Widgets:
- **"Banheira" da prevalência**: torneira = incidência; ralos = cura e óbito; nível da água = prevalência. Sliders mostram, por exemplo, como um tratamento que prolonga a vida sem curar *aumenta* a prevalência.
- **Tabela 2×2 editável**: o estudante altera a, b, c, d (ou sliders de risco nos expostos e não expostos) e vê RR, RC e RP calculados, com diagrama de ícones (100 pessoas) para cada grupo.
- **Quando RC ≈ RR**: slider de frequência do desfecho mostrando a divergência quando o desfecho é comum.
- **Qual medida para qual desenho?**: ligar coorte, caso-controle e transversal à medida adequada.

Livro: Cap. 4 – `medidas-de-frequência-e-de-associação`, `prevalência-e-incidência`, `medidas-de-associação-em-tabelas-2-2`, `estudos-transversais`, `estudos-de-coorte`, `estudos-de-caso-controle`; Cap. 11 – `intervalos-de-confiança-para-medidas-de-associação`.

### Aula 10 – Visualização de dados (quadros, tabelas e gráficos)
Widgets:
- **Mesmos dados, vários gráficos**: alternar entre barras de média, pontos individuais, boxplot, violino e histograma; o gráfico de barras esconde a bimodalidade que os pontos revelam.
- **Quarteto de Anscombe** (ou conjuntos gerados no mesmo espírito): estatísticas iguais, gráficos completamente diferentes.
- **Gráficos enganosos**: botão para truncar o eixo *y*, trocar escala, usar 3D/pizza; o estudante vê o efeito na percepção.
- **Quadro × tabela × gráfico**: quando usar cada um, com exemplos de uma mesma informação nos três formatos.
- **Escolha o gráfico**: dado o tipo das variáveis (de novo a Aula 6), o site sugere formas adequadas.

Livro: Cap. 5 – `representações-gráficas`, `histogramas`, `boxplots`, `gráficos-de-dispersão`; Cap. 8 – `visualização-de-dados-e-figuras-científicas`, `começar-pela-pergunta`, `como-percebemos-os-gráficos`, `mostrar-os-dados`, `cor`.

### Aula 11 – Variável aleatória e distribuições
Conteúdo: probabilidade, variáveis aleatórias discretas e contínuas, parâmetros, aplicações.

Widgets:
- **Tabuleiro de Galton animado**: bolinhas caindo formam a binomial; slider de número de fileiras e de probabilidade de desvio.
- **Binomial com sliders** *n* e *p* (ex.: número de pacientes que respondem ao tratamento em 20).
- **Normal com sliders** μ e σ; arrastar limites para sombrear a área e ler a probabilidade; regra 68–95–99,7.
- **Teorema central do limite**: escolher uma população bem assimétrica e ver a distribuição das médias ficar normal à medida que *n* cresce.
- **Bônus – Bayes e testes diagnósticos**: sliders de sensibilidade, especificidade e prevalência, com diagrama de frequências naturais (1.000 pessoas) mostrando o valor preditivo positivo.

Livro: Cap. 6 – `conceitos-de-probabilidade`, `regras-básicas`, `variáveis-aleatórias-esperança-e-variância`, `distribuições-de-probabilidade`, `distribuição-binomial`, `distribuição-normal`, `o-teorema-central-do-limite`, `teorema-de-bayes-e-testes-diagnósticos`; Cap. 11 – `acurácia-de-testes-diagnósticos`.

### Aula 12 – Sistemas de informação em saúde do SUS / Prontuário médico do paciente
Conteúdo: SINASC, SIM, SINAN, SIH-SUS, SIA-SUS, SISAB e DATASUS; prontuário: estrutura, fonte de dados, sigilo, confidencialidade e legislação. (No cronograma em PDF aparece "siligo"; corrigir para "sigilo".)

Widgets:
- **Jornada do paciente**: linha da vida de uma pessoa fictícia (nascimento → consulta na atenção básica → doença de notificação compulsória → internação → procedimento ambulatorial → óbito); clicar em cada evento acende o sistema que o registra e mostra que variáveis ele guarda.
- **Do registro ao indicador**: como contagens do SINASC e do SIM viram taxas (ex.: mortalidade infantil), com sliders de numerador e denominador.
- **Anonimização**: um registro de prontuário fictício; o estudante marca os campos que identificam a pessoa e vê o efeito de cada técnica (remoção, generalização).
- Links diretos para o TabNet/DATASUS e para documentação oficial de cada sistema (verificar URLs atuais).

Livro: Cap. 11 – `dados-secundários-em-saúde-pública`; Cap. 12 – `grandes-bases-de-dados`; Cap. 13 – `dados-de-saúde`; Cap. 10 – `proteção-de-dados-pessoais`.

### Aula 13 – Introdução ao R para análise de dados
Conteúdo: lógica de programação, linguagem R, recursos básicos para análise exploratória.

Widgets:
- **Lógica de programação sem código**: fluxograma interativo (sequência, decisão, repetição) com um exemplo clínico (classificar pressão arterial).
- **Console R no navegador (webR)**: carregado apenas quando o estudante clicar em "iniciar R" (o download é pesado; avisar). Exercícios encadeados com código pré-preenchido e botão "executar": objetos e vetores → `mean()`, `median()`, `sd()` → `summary()` → `table()` → `hist()` e `boxplot()` num conjunto de dados pequeno embutido no site (dados simulados, nunca dados reais de pacientes).
- **Verificação automática** simples: comparar o resultado do estudante com o esperado e dar dica.
- Mensagem explícita sobre frustração ao aprender a programar, remetendo à seção do livro.

Livro: Cap. 8 – `r-para-análise-estatística`, `aprendendo-a-programar`, `a-importância-de-lidar-com-a-frustração`, `instalando-o-r-e-o-rstudio`, `sintaxe-básica-e-operações-no-r`, `importando-dados`, `usando-r-para-estatísticas-descritivas`, `fundamentos-da-visualização-de-dados-em-r`.

### Aula 14 – Revisão para a avaliação individual (AV 3)
- **Mapa conceitual navegável** ligando todos os tópicos (clicar leva à seção correspondente do site).
- **Banco de questões** sorteando itens dos quizzes de todas as aulas, com modo "simulado" e modo "flashcards".
- **Glossário** com busca, remetendo ao Cap. 13 – `glossário-de-termos`.

---

## 7. Página de cronograma e avaliações (`cronograma.html`)

- Linha do tempo do semestre lida de `data/cronograma.json` (aulas, feriado de 22/04 – Tiradentes/São Jorge, avaliações). As datas devem ser fáceis de trocar a cada semestre; o semestre atual do PDF é 2026.1.
- Avaliações:
  - AV 1 (29/04): resumo, introdução e métodos – peso 25% (2,5 pontos), em grupo;
  - AV 2 (17/06): resultados e discussão – peso 25% (2,5 pontos), em grupo;
  - AV 3 (08/07): individual e dissertativa – peso 50% (5,0 pontos);
  - NT = AV 1 + AV 2 + AV 3; aprovação direta com NT ≥ 7,0;
  - AV F (15/07): NF = (AV F + 2·NT)/3, mínimo 5,0;
  - Segunda época (22/07 e 29/07): [A CONFIRMAR], peso 100%, mínimo 5,0.
- **Simulador de notas**: sliders para AV 1, AV 2 e AV 3 mostram NT e a situação; se NT < 7, mostra a nota mínima necessária na AV F. (Deixar claro que é uma ferramenta de apoio e que vale o regulamento oficial.)
- Bibliografia básica da disciplina (do cronograma):
  - Popper KR. *A lógica da pesquisa científica*. 2. ed. São Paulo: Cultrix; 2013. (Aulas 1–2)
  - Guyatt G, Rennie D, Meade MO, Cook DJ. *Diretrizes para utilização da literatura médica: manual para prática da medicina baseada em evidências*. 2. ed. Porto Alegre: Artmed; 2011. (Aula 3)
  - Zar JH. *Biostatistical Analysis*. 5th ed. Pearson; 2014. (Aulas 4–10 e 13)
  - Fletcher RH et al. *Epidemiologia clínica: elementos essenciais*. 5. ed. Porto Alegre: Artmed; 2014. (Aulas 11–12)

---

## 8. Dados de apoio

`data/livro.json` – um objeto por aula, no formato:

```json
{
  "aula-04": [
    {
      "capitulo": 6,
      "arquivo": "bioestatística-inferencial.html",
      "ancora": "população-amostra-e-variabilidade-amostral",
      "titulo": "6.1 População, amostra e variabilidade amostral",
      "porque": "Formaliza a ideia de que cada amostra dá um resultado diferente."
    }
  ]
}
```

Preencher a partir das remissões da §6. O campo `porque` deve ser uma frase específica, não genérica.

`data/cronograma.json` – datas, número da aula, título, tópicos (coluna "Observação" do PDF), local, bibliografia e tipo (aula, avaliação, feriado).

`data/quizzes/aula-XX.json` – questões de múltipla escolha com `enunciado`, `alternativas`, `correta`, `explicacao` (e explicação por alternativa errada, quando útil). Priorizar questões que testem **interpretação** em cenários clínicos, não memorização de definições.

---

## 9. Qualidade e verificação

- **Corretude estatística**: toda fórmula e todo cálculo dos widgets deve ser conferido com um exemplo numérico calculado à parte (registrar os valores esperados em comentários ou num `tests/valores_esperados.md`). Atenção especial a: variância amostral (n − 1), RR/RC/RP, tamanho amostral, probabilidades da normal e da binomial, VPP.
- **Links do livro**: `tools/check_links.py` (Python, só biblioteca padrão + `urllib`) baixa cada página do MCBS citada em `livro.json` e confirma que existe um elemento com `id` igual à âncora. Rodar antes de cada publicação e listar falhas.
- **Validação**: HTML sem erros graves; nenhum erro no console; teste manual em largura de 360 px e em desktop; navegação completa por teclado em pelo menos uma página.
- **Desempenho**: página de aula carregando rápido no celular; nenhuma biblioteca pesada carregada fora da página que a usa.
- **Conteúdo normativo** (ética, SUS, LGPD): conferir em fontes oficiais e citar a fonte no próprio texto.

---

## 10. Fases de trabalho

**Fase 0 – Esqueleto.** `DESIGN.md` com a direção visual (§4.1), estrutura de pastas, `base.css` com tokens de design, `nav.js`, `rng.js`, `quiz.js`, `livro.js`, `progress.js`, `a11y.js`, `index.html`, `cronograma.html` com simulador de notas, `cronograma.json` e `livro.json` completos, `check_links.py`, `README.md` (como rodar localmente, como editar uma aula, como publicar no GitHub Pages).

**Fase 1 – Página-piloto: Aula 4 (População e amostra)**, completa, com todos os widgets descritos e quiz. Ela define o padrão visual e de interação das demais. **Parar aqui e pedir revisão do professor.**

**Fase 2 – Estatística descritiva e associação:** Aulas 6, 7, 8, 9, 10.

**Fase 3 – Probabilidade e R:** Aulas 11 e 13.

**Fase 4 – Fundamentos, ética e dados em saúde:** Aulas 1, 2, 3, 5, 12.

**Fase 5 – Revisão e acabamento:** Aula 14 (mapa conceitual, banco de questões, glossário), verificação final de links, acessibilidade e desempenho.

Ao final de cada fase: rodar o servidor local, abrir as páginas novas, conferir console e links, e resumir o que foi feito e o que ficou pendente. Fazer commits pequenos e descritivos em português. Não criar o repositório remoto nem fazer `push` sem pedido explícito.

---

## 11. Publicação

1. `git init`, primeiro commit.
2. Criar o repositório `MCI` no GitHub (o professor faz ou autoriza `gh repo create drhrf/MCI --public --source=. --push`).
3. Em *Settings → Pages*: branch `main`, pasta `/ (root)`.
4. Conferir `https://drhrf.github.io/MCI/` e rodar `check_links.py` contra o site publicado.
5. Opcional: adicionar no MCBS um link de volta para o site da disciplina.
