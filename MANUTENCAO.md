# Metodologia Científica — manutenção do site

Instruções técnicas do site de estudo **Metodologia Científica** (FCM/UERJ,
Campus Cabo Frio), que reúne as disciplinas Metodologia Científica I e II. A
apresentação e a lista de aulas estão no
[README](README.md). Cada aula é uma página com explicações curtas, figuras
manipuláveis e um quiz. O material remete ao livro
[Metodologia Científica e Bioestatística (MCBS)](https://drhrf.github.io/MCBS/),
sem copiar seus trechos.

- Linguagem: HTML, CSS e JavaScript (módulos ES nativos), **sem etapa de build**.
- Bibliotecas por CDN, com versão fixa e `integrity`: D3 v7.9.2 e KaTeX
  0.16.47. Fontes servidas localmente (Source Serif 4, licença OFL).
- **webR** v0.6.1 (R compilado em WebAssembly), carregado apenas quando o
  estudante clica em “iniciar R” na Aula 13 de MC I ou na Aula 8 de MC II. O módulo é fixado pela URL
  versionada; o navegador não aplica SRI aos assets auxiliares (worker e
  binários) carregados pelo próprio webR.
- Publicação: GitHub Pages do repositório
  [`drhrf/MCI_MCBS`](https://github.com/drhrf/MCI_MCBS), branch `main`, pasta
  raiz, em `https://drhrf.github.io/MCI_MCBS/`.
- Todos os caminhos são relativos.

## Estado do projeto

| Fase | Conteúdo | Situação |
|---|---|---|
| 0 | Esqueleto, capa, dados, ferramentas | concluída |
| 1 | Aula 4 (população e amostra), página-piloto | concluída (aprovada pelo professor) |
| 2 | Aulas 6, 7, 8, 9, 10 | concluída |
| 3 | Aulas 11 e 13 | concluída |
| 4 | Aulas 1, 2, 3, 5, 12 | concluída |
| 5 | Aula 14, mapa conceitual, banco de questões, glossário | concluída |

As 14 aulas estão publicadas no sumário. A Aula 14 é a revisão: reúne o mapa
conceitual, o banco de 75 questões (Aulas 1 a 13, com simulado, prova e
flashcards e histórico salvo no navegador), o glossário de 88 termos e o treino
de 30 questões dissertativas.

**Metodologia Científica II** está em `mc2/`, com dez aulas. As nove primeiras
cobrem os itens da ementa: estatística descritiva com interpretação de gráficos
e tabelas, análise crítica de artigo, pergunta de pesquisa, escolha dos
sujeitos, aferições, ensaio clínico randomizado, testes de hipóteses com poder
e intervalo de confiança, comparação de dois grupos e sistemas terminológicos.
A Aula 10 é a revisão, com mapa conceitual, banco de 54 questões (Aulas 1 a 9),
glossário de 90 termos e treino de 22 questões dissertativas. A bibliografia é
a da ementa (Dawson e Trapp, Hulley e colaboradores, Dalgaard).

O site não traz cronograma, datas nem avaliações: cada disciplina tem apenas a
lista de aulas.

O material se chama **Metodologia Científica**. A capa (`index.html`) é comum
às duas disciplinas e traz uma seção para cada uma; a divisão entre I e II
aparece no conteúdo: nas seções da capa, no rótulo de cada aula
(“Metodologia Científica II · Aula 3”) e no Sumário.

## Como abrir localmente

Na raiz do repositório:

```bash
python3 -m http.server 8000
```

Abra <http://localhost:8000/>. Não abra os arquivos com `file://`: os módulos
ES e o `fetch` dos JSON precisam de um servidor HTTP.

As páginas de aula carregam D3 e/ou KaTeX pela CDN quando as figuras usam essas
bibliotecas; é preciso conexão com a internet. Fontes, CSS e JavaScript do site
são locais. A capa não carrega bibliotecas pesadas. A Aula 13
só baixa o webR quando o estudante pede; até lá, a página é leve.

## Estrutura

```
/
├── index.html                  # capa comum: uma seção por disciplina
├── mc2/                        # Metodologia Científica II
│   ├── index.html              # só redireciona para a capa (index.html#mc2)
│   └── aulas/aula-01…10.html   # as nove aulas da ementa e a revisão
├── aulas/
│   ├── aula-01.html            # conhecimento e método
│   ├── aula-02.html            # ética em pesquisa
│   ├── aula-03.html            # pesquisa, IMRaD e busca
│   ├── aula-04.html            # página-piloto (população e amostra)
│   ├── aula-05.html            # fontes de dados (Profa. Raphaela Pires)
│   ├── aula-06.html            # variáveis, confusão e viés
│   ├── aula-07.html            # tendência central
│   ├── aula-08.html            # dispersão
│   ├── aula-09.html            # frequência e associação
│   ├── aula-10.html            # visualização
│   ├── aula-11.html            # probabilidade e distribuições
│   ├── aula-12.html            # sistemas do SUS e prontuário
│   ├── aula-13.html            # introdução ao R
│   └── aula-14.html            # revisão: mapa, banco, glossário e treino
├── assets/
│   ├── css/base.css            # tokens, tipografia, página, capa e aulas
│   ├── css/widgets.css         # controles e gráficos
│   ├── js/core/nav.js          # masthead, tema, notas, widgets, página de aula
│   ├── js/core/rng.js          # gerador com semente e utilidades estatísticas
│   ├── js/core/estatistica.js  # medidas descritivas, 2×2, correlação, KDE
│   ├── js/core/probabilidade.js # binomial, normal e testes diagnósticos
│   ├── js/core/quiz.js         # quizzes a partir de data/quizzes
│   ├── js/core/livro.js        # “Aprofunde no livro”
│   ├── js/core/progress.js     # progresso em localStorage
│   ├── js/core/a11y.js         # movimento reduzido, anúncios, foco
│   ├── js/core/paginas.js      # sumário da capa e bibliografia das aulas
│   ├── js/core/amostra-calc.js # fórmulas puras de tamanho de amostra
│   ├── js/core/phacking.js     # dados e teste t do simulador de p-hacking
│   ├── js/core/indicadores.js  # taxas de saúde (mortalidade infantil)
│   ├── js/core/banco.js        # banco das revisões: ids, sorteio, prova, histórico
│   ├── js/core/revisao.js      # configuração da revisão de cada disciplina
│   ├── js/core/inferencia.js   # t, qui-quadrado, testes, poder e kappa (MC II)
│   ├── js/core/disciplinas.js  # nome do material; título e dados de cada disciplina
│   ├── js/widgets/             # um arquivo por widget + helpers internos
│   ├── fonts/                  # Source Serif 4 (woff2) + OFL
│   └── img/favicon.svg
├── data/
│   ├── aulas.json              # aulas e bibliografia de MC I
│   ├── mc2/aulas.json          # aulas e bibliografia de MC II
│   ├── livro.json              # aula → seções do MCBS
│   ├── glossario.json          # 88 termos da revisão de MC I
│   ├── dissertativas.json      # 30 questões dissertativas de treino (Aula 14)
│   ├── mc2/glossario.json      # 90 termos da revisão de MC II
│   ├── mc2/dissertativas.json  # 22 questões dissertativas (Aula 10 de MC II)
│   └── quizzes/                # 13 quizzes de MC I e 9 de MC II (mc2-aula-XX)
├── tools/
│   ├── check_links.py          # confere as âncoras do livro ao vivo
│   ├── check_links_externos.py # confere normas, sistemas do SUS, bases e CDNs
│   ├── auditoria_navegador.mjs # auditoria em Chrome real, sem dependências
│   ├── _navegador.mjs          # servidor estático e cliente CDP da auditoria
│   ├── conferir_valores.mjs    # confere os números da Aula 4
│   ├── conferir_valores_fase2.mjs # conferência das Aulas 6 a 10
│   ├── conferir_valores_fase3.mjs # conferência das Aulas 11 e 13
│   ├── conferir_valores_fase4.mjs # p-hacking e taxa de mortalidade infantil
│   ├── conferir_valores_fase5.mjs # revisão de MC I: banco, dissertativas, glossário e mapa
│   └── conferir_valores_mc2.mjs # Metodologia Científica II (números × R e revisão)
├── tests/valores_esperados.md
├── README.md                   # apresentação e lista de aulas
├── MANUTENCAO.md               # este arquivo
├── DESIGN.md
├── LICENSE
└── .nojekyll
```

## Como editar o conteúdo

### Lista de aulas

Cada disciplina tem uma lista de aulas: `data/aulas.json` (MC I) e
`data/mc2/aulas.json` (MC II). Cada entrada de `aulas` usa `id` (`aula-04` ou
`mc2-aula-04`), `numero`, `titulo`, `titulo_curto`, `descricao`, `topicos`,
`estudo`, `responsavel`, `bibliografia` (ids da lista `bibliografia` do mesmo
arquivo) e `pagina` (caminho da página publicada ou `null`). A ordem é a do
`numero`. Apenas aulas com `pagina` preenchida viram links no sumário, no menu
e na navegação anterior/próxima; as outras aparecem como “em preparação”.

### Metodologia Científica II

As páginas ficam em `mc2/` e usam os mesmos CSS, JavaScript e figuras de MC I.
O `<body>` de cada página leva `data-disciplina="mc2"`; com isso, o Sumário
mostra as aulas da disciplina certa e a lista de aulas é lida de
`data/mc2/aulas.json`. O masthead e o rodapé mostram só o nome do
material, “Metodologia Científica”, definido em `assets/js/core/disciplinas.js`.

A capa comum tem duas seções, `<section data-parte="mc1">` e
`<section data-parte="mc2">`. O `nav.js` lê a lista de aulas de cada
disciplina e monta, dentro da seção, o sumário (`data-sumario-aulas`). Links
antigos para `mc2/` caem em `mc2/index.html`, que redireciona para
`index.html#mc2`. As aulas usam ids `mc2-aula-01` a `mc2-aula-10`: os quizzes
das Aulas 1 a 9 estão em `data/quizzes/mc2-aula-XX.json` e as remissões ao
livro, nas chaves `mc2-aula-XX` de `data/livro.json`.

### Aulas

Cada página em `aulas/` segue a estrutura descrita no prompt do projeto:
cabeçalho, objetivos, pergunta-gancho, seções com figura e formalização,
erros comuns, quiz, remissões ao livro, bibliografia, navegação e marcação de
aula concluída. As revisões (Aula 14 de MC I e Aula 10 de MC II) são a
exceção: no lugar de um quiz próprio, usam o banco de questões que reúne os
quizzes das outras aulas da disciplina.

Para publicar uma aula nova:

1. Copie a estrutura de `aulas/aula-04.html` (e ajuste `data-aula`, título e
   conteúdo).
2. Preencha `pagina` na lista de aulas (`data/aulas.json`; ex.:
   `"aulas/aula-06.html"`).
3. Crie `data/quizzes/aula-06.json` e declare
   `<section class="quiz" data-quiz="aula-06">`.
4. Preencha as remissões em `data/livro.json` e rode `check_links.py`.
5. Inclua D3 e/ou KaTeX apenas se a página usar; copie as tags do cabeçalho da
   Aula 4 mantendo as versões e os hashes.
6. Marque a entrada em `data/livro.json` e a data no teste de valores, se
   houver novas simulações.

### Quiz

`data/quizzes/aula-04.json`:

```json
{
  "aula": 4,
  "titulo": "Verifique seu entendimento",
  "introducao": "Uma frase de contexto.",
  "questoes": [
    {
      "enunciado": "Situação clínica ou de pesquisa…",
      "contexto": "Opcional.",
      "alternativas": [
        { "texto": "…", "correta": false, "explicacao": "Por que está errada." },
        { "texto": "…", "correta": true, "explicacao": "Por que está certa." }
      ]
    }
  ]
}
```

Deve haver **exatamente uma** alternativa correta por questão; o site recusa
um quiz inválido e mostra uma mensagem de erro. O melhor resultado de cada aula
fica no `localStorage` do estudante, sem envio para servidor.

### Revisão de cada disciplina

A Aula 14 de MC I e a Aula 10 de MC II usam os mesmos quatro widgets: mapa
conceitual, banco de questões, glossário e treino dissertativo. O que muda entre
as disciplinas fica em `assets/js/core/revisao.js`: os quizzes que o banco
reúne, o nome curto de cada aula, os ramos e as ligações do mapa, os arquivos
do glossário e do treino, o exemplo da busca e as chaves do `localStorage`. Os
widgets escolhem a configuração pelo `data-disciplina` da página. Depois de
mexer no mapa, rode o validador da disciplina (`conferir_valores_fase5.mjs` para
MC I, `conferir_valores_mc2.mjs` para MC II), que confere as âncoras.

### Glossário da revisão

`data/glossario.json` (MC I) e `data/mc2/glossario.json` (MC II) têm a chave
`fonte` (link para o glossário do MCBS) e `termos`, uma lista com `termo`,
`definicao`, `aula` e `href` (link relativo para a seção). Para acrescentar um
verbete, insira o objeto e rode o validador da disciplina; o script confere
termos duplicados, links e âncoras. O banco é montado automaticamente a partir
dos quizzes listados em `revisao.js`; não há lista de questões para manter à
mão.

O banco guarda no `localStorage` do estudante (chave `mci.banco.v1` em MC I e
`mci.banco.mc2.v1` em MC II) o resultado da última tentativa em cada questão e as últimas 20 sessões. Cada
questão é identificada pela aula e por um resumo do enunciado: reordenar um
quiz não apaga o histórico, mas reescrever um enunciado cria uma questão nova.

### Questões dissertativas da revisão

`data/dissertativas.json` alimenta o treino da Figura 14.4 de MC I, e
`data/mc2/dissertativas.json`, o da Figura 10.4 de MC II. Cada questão tem:

```json
{
  "id": "a04-vies-selecao",
  "aulas": [4],
  "tema": "Viés de seleção e erro aleatório",
  "enunciado": "…",
  "pontos": ["…", "…", "…"],
  "modelo": "Uma resposta possível, em um parágrafo.",
  "secoes": ["aula-04.html#sec-4-3", "aula-04.html#sec-4-1"]
}
```

O `id` não deve ser reaproveitado, porque o rascunho do estudante fica salvo
por ele (chave `mci.dissertativas.v1` em MC I e `mci.dissertativas.mc2.v1` em
MC II). Questões com mais de uma aula aparecem
no filtro “Integração entre aulas” e no filtro de cada aula citada. Trechos de
código vão entre crases (`` `mean(tempos)` ``). Os validadores
(`conferir_valores_fase5.mjs` e `conferir_valores_mc2.mjs`) conferem ids, 3 a 5
pontos, tamanho da resposta-modelo, links das seções e os números citados nas
respostas-modelo, recalculados com os módulos do site.

### Remissões ao livro

`data/livro.json` tem uma chave por aula (`aula-04`), com `capitulo`,
`arquivo`, `ancora`, `titulo` e `porque`. As chaves `_base` e `_capitulos` são
metadados usados pelo componente; não apague. O link é montado como
`_base + encodeURI(arquivo) + "#" + encodeURIComponent(ancora)`.

Antes de publicar, rode:

```bash
python3 tools/check_links.py
```

O script baixa cada página citada, uma vez por arquivo, e confirma que o `id`
da âncora existe. Use `--aula aula-04` para conferir só uma aula.

### Widgets

No HTML, um widget é um contêiner com `data-widget` e parâmetros `data-*`:

```html
<div data-widget="populacao-virtual"></div>
```

O `nav.js` detecta o elemento, carrega `assets/js/widgets/<nome>.js` quando ele
se aproxima da tela (IntersectionObserver) e chama `init(elemento, opções)`. Os
parâmetros de `data-*` chegam em `opções` como texto.

A Aula 4 usa os parâmetros para deixar o estado inicial configurável no HTML:

```html
<div data-widget="populacao-virtual" data-n="60" data-semente="2026"></div>
<div data-widget="distribuicao-amostral" data-n="40" data-semente="2026"></div>
<div data-widget="vies-selecao" data-n="60" data-semente="2026" data-quadro="populacao"></div>
<div data-widget="tamanho-amostral" data-modo="proporcao"></div>
```

- `data-n`: tamanho inicial da amostra (múltiplo de 10; 20–200 no primeiro e
  10–200 nos demais).
- `data-semente`: semente inicial do sorteio.
- `data-quadro`: `populacao` ou `hospital` (Figura 4.3).
- `data-modo`: `proporcao` ou `medias` (Figura 4.4).

Widgets por aula:

| Aula | Arquivos |
|---|---|
| 4 | `populacao-virtual.js` (4.1), `distribuicao-amostral.js` (4.2), `vies-selecao.js` (4.3), `tamanho-amostral.js` (4.4) |
| 6 | `piramide-dados.js` (6.1), `classificador-variaveis.js` (6.2), `simpson.js` (6.3), `galeria-vieses.js` (6.4) |
| 7 | `reta-central.js` (7.1), `gangorra-media.js` (7.2), `assimetria.js` (7.3) |
| 8 | `mesma-media-dispersao.js` (8.1), `quadrados-desvios.js` (8.2), `por-que-n-menos-1.js` (8.3), `montar-boxplot.js` (8.4), `coeficiente-variacao.js` (8.5), `dp-versus-ep.js` (8.6) |
| 9 | `banheira-prevalencia.js` (9.1), `tabela-2x2.js` (9.2), `rc-versus-rr.js` (9.3), `medida-e-desenho.js` (9.4) |
| 10 | `mesmos-dados-graficos.js` (10.1), `anscombe.js` (10.2), `graficos-enganosos.js` (10.3), `quadro-tabela-grafico.js` (10.4), `escolha-do-grafico.js` (10.5), `construtor-grafico.js` (10.6) |
| 11 | `galton.js` (11.1), `binomial.js` (11.2), `normal.js` (11.3), `tcl.js` (11.4), `bayes.js` (11.5) |
| 13 | `logica-programacao.js` (13.1), `console-r.js` (13.2) |
| 1 | `classificador-concepcoes.js` (1.1), `ciclo-hipotetico-dedutivo.js` (1.2), `jogo-2-4-6.js` (1.3), `inducao-deducao-abducao.js` (1.4) |
| 2 | `linha-tempo-etica.js` (2.1), `arvore-cep.js` (2.2), `cartoes-ma-conduta.js` (2.3), `phacking.js` (2.4) |
| 3 | `da-pergunta-ao-desenho.js` (3.1), `montador-imrad.js` (3.2), `busca-booleana.js` (3.3), `construtor-pico.js` (3.4) |
| 5 | `classificador-fontes.js` (5.1), `dimensoes-qualidade.js` (5.2), `caca-erros.js` (5.3) |
| 12 | `jornada-paciente.js` (12.1), `registro-indicador.js` (12.2), `anonimizacao.js` (12.3) |
| 14 | `mapa-conceitual.js` (14.1), `banco-questoes.js` (14.2), `glossario.js` (14.3), `treino-dissertativo.js` (14.4) |

Metodologia Científica II (`mc2/aulas/`):

| Aula | Arquivos (novos em negrito) |
|---|---|
| 1 | **`tabela-um.js`** (1.1), `assimetria.js` (1.2), `escolha-do-grafico.js` (1.3), `mesmos-dados-graficos.js` (1.4), `graficos-enganosos.js` (1.5) |
| 2 | `galeria-vieses.js` (2.1), **`risco-absoluto.js`** (2.2), `phacking.js` (2.3), **`leitura-critica.js`** (2.4) |
| 3 | **`criterios-finer.js`** (3.1), `construtor-pico.js` (3.2), `da-pergunta-ao-desenho.js` (3.3) |
| 4 | **`funil-recrutamento.js`** (4.1), `populacao-virtual.js` (4.2) |
| 5 | **`alvo-afericao.js`** (5.1), **`concordancia-kappa.js`** (5.2) |
| 6 | **`randomizacao.js`** (6.1), **`itt-protocolo.js`** (6.2) |
| 7 | **`valor-p.js`** (7.1), **`poder-estatistico.js`** (7.2), **`cobertura-ic.js`** (7.3) |
| 8 | **`comparar-medias.js`** (8.1), **`comparar-proporcoes.js`** (8.2), `console-r.js` com `data-exercicios="mc2-dois-grupos"` (8.3) |
| 9 | `busca-booleana.js` (9.1), **`terminologias.js`** (9.2) |
| 10 | `mapa-conceitual.js` (10.1), `banco-questoes.js` (10.2), `glossario.js` (10.3), `treino-dissertativo.js` (10.4) |

Os arquivos `_comum.js`, `_populacao.js`, `_dados-fase2.js`, `_dados-mc2.js` e
`_pergunta.js` são helpers internos, não widgets. `_populacao.js`,
`_dados-fase2.js` e `_dados-mc2.js` são puros (sem DOM) e podem ser importados
pelo Node nos testes; `_pergunta.js` monta as perguntas com correção usadas
dentro das figuras de MC II. As fórmulas descritivas ficam em
`core/estatistica.js` e as de probabilidade em `core/probabilidade.js`, também
sem DOM. O `console-r.js` importa o webR dinamicamente; nenhum outro widget
depende dele.

### Sementes e reprodutibilidade

- A população virtual é sempre a mesma (`SEMENTE_POPULACAO = 20260101` em
  `_populacao.js`). O estudante e o professor veem os mesmos 1.024 adultos.
- As Aulas 7, 8 e 10 usam conjuntos fixos (por exemplo, os dias de internação
  3, 5, 5, 8, 12) ou gerados com semente (`_dados-fase2.js`). A mesma semente
  reproduz o mesmo conjunto; os números de referência estão em
  `tests/valores_esperados.md`.
- O tabuleiro de Galton e a simulação do teorema central do limite usam
  sementes visíveis na Aula 11. Mudar as fileiras, o tamanho da amostra ou a
  população zera as simulações, para não misturar desenhos diferentes.
- Cada sorteio usa uma semente visível no controle. A reprodução exige a mesma
  semente, a mesma técnica e o mesmo **n**. O professor pode ditar “semente
  482913, estratificada, n = 60” e todos chegam ao mesmo resultado.
- Com “fixar semente” marcado, o botão repete a amostra. Para outra, use “nova
  semente” ou desmarque.
- Na figura de viés, o gráfico de funil tem semente de simulação própria,
  exibida abaixo e renovável pelo botão “refazer simulação”.
- Mudar `n` ou a semente zera o histograma da Figura 4.2, porque médias de
  tamanhos diferentes não devem ser misturadas.
- O simulador de p-hacking (Aula 2) usa a semente `2026` por padrão. Mudar a
  semente gera outra amostra e zera o conjunto de análises exploradas. Os
  valores de referência estão em `tests/valores_esperados.md`.
- O banco de questões (Aula 14 de MC I e Aula 10 de MC II) usa uma semente
  visível. A mesma semente, o
  mesmo filtro e a mesma quantidade produzem a mesma seleção de questões. Os
  filtros “só as que errei por último” e “só as que nunca respondi” dependem do histórico
  de cada navegador; para reproduzir em sala, use “todas as questões”.

## Verificação

```bash
# Âncoras do livro (precisa de internet)
python3 tools/check_links.py

# Links externos: normas, sistemas do SUS, bases e CDNs (precisa de internet)
python3 tools/check_links_externos.py

# Números das simulações e fórmulas (Node 18+)
node tools/conferir_valores.mjs
node tools/conferir_valores_fase2.mjs
node tools/conferir_valores_fase3.mjs
node tools/conferir_valores_fase4.mjs
node tools/conferir_valores_fase5.mjs
node tools/conferir_valores_mc2.mjs

# Auditoria em navegador real (Node 22+ e Google Chrome; precisa de internet)
node tools/auditoria_navegador.mjs
```

O `check_links_externos.py` classifica cada endereço como ok, desviado (o link
agora abre outra página, como um PDF que passou a cair na página inicial do
portal), bloqueado (o servidor recusa robôs; confira no navegador), instável ou
falha. Termina com erro só em “desviado” e “falha”.

A `auditoria_navegador.mjs` não instala nada: sobe um servidor estático próprio,
abre o Chrome sem janela e fala com ele pelo protocolo de depuração. Ela abre as
25 páginas (a capa comum e as aulas das duas disciplinas) em 1440 px e 360 px, nos modos claro e escuro (uma das configurações com movimento
reduzido), carrega todas as figuras e confere console, rede, rolagem horizontal,
um h1, IDs únicos, nomes acessíveis, referências ARIA, figuras com erro,
animações com movimento reduzido e ausência de bibliotecas externas na capa. Em
360 px o toque fica ligado, como num celular: a auditoria exige
alvos de toque com 44 px e campos com fonte de 16 px (abaixo disso o iOS amplia
a página ao focar o campo). Nas aulas, confere o índice “Nesta aula” na margem a
1440 px e dentro do Sumário no celular. Depois roda cenários de teclado (link
“pular”, Sumário, Escape e o índice marcando a seção em leitura), do banco
(simulado, refazer erradas, histórico após recarregar, prova com questões em
branco, flashcards e apagar histórico), do treino dissertativo, da capa comum
(as duas seções, sem cronograma nem avaliações, e o redirecionamento de
`mc2/`), do construtor de gráfico da Aula 10, uma interação em cada figura nova
de MC II (NNT, lista de checagem, FINER, kappa, valor p, poder, cobertura dos
intervalos, duas proporções e terminologias) e da revisão de MC II (mapa,
banco, glossário e treino da disciplina, com histórico separado do de MC I). Opções úteis: `--rapido` (duas configurações), `--paginas
aula-14,mc2-aula-07`, `--so-cenarios`, `--capturas pasta` e `--webr`, que inclui
os consoles R da Aula 13 de MC I (cinco exercícios) e da Aula 8 de MC II (seis
exercícios), baixando dezenas de MB. O Chrome é procurado nos locais comuns;
para outro caminho, use `CHROME=/caminho node tools/auditoria_navegador.mjs`.

O que continua manual antes de publicar:

- passar por pelo menos uma aula com leitor de tela (VoiceOver ou NVDA);
- abrir o site em Safari/iOS e Firefox, e em um celular real;
- rodar `node tools/auditoria_navegador.mjs --webr` ou testar os cinco
  exercícios da Aula 13 à mão;
- revisar a lista de proibições do §4.1 do prompt em `DESIGN.md`.

Os valores de referência estão em `tests/valores_esperados.md`.

## Publicação no GitHub Pages

O site é publicado pelo GitHub Pages a partir do branch `main` do repositório
[`drhrf/MCI_MCBS`](https://github.com/drhrf/MCI_MCBS), pasta raiz, em
<https://drhrf.github.io/MCI_MCBS/>. Cada mudança entra por pull request; depois
do merge em `main`, o site se republica sozinho em alguns minutos. Confira então
o endereço publicado e rode `check_links.py` de novo.

O arquivo `.nojekyll` evita o processamento pelo Jekyll e mantém os caminhos com
acentos e as pastas como estão. Como todos os caminhos são relativos, o nome do
repositório só muda o endereço do site.

## Decisões e pendências

- **Licença**: `LICENSE` traz uma proposta provisória (conteúdo CC BY 4.0,
  código MIT), a confirmar com o professor.
- **Conteúdo normativo**: as Aulas 2 e 12 foram conferidas em fontes oficiais
  em 01/12/2026 (Lei 14.874/2024, Decreto 12.651/2025, Res. CNS 466/2012 e
  510/2016, Lei 11.794/2008, LGPD, Lei 13.787/2018 e sistemas do DATASUS). O
  registro detalhado está em `.claude/VERIFICACAO-AULAS-2-12.md`. Como a
  regulamentação está em transição, reconfira a cada nova turma.
- **Aula 5** é editável pela Profa. Dra. Raphaela Pires; a página traz uma nota
  visível com essa orientação e o texto foi mantido mais enxuto.
- **Revisões**: a última aula de cada disciplina é uma revisão. Em MC I (Aula
  14), o banco carrega 13 quizzes (75 questões), o glossário tem 88 termos e o
  treino, 30 questões dissertativas; em MC II (Aula 10), 9 quizzes (54
  questões), 90 termos e 22 questões. O banco tem os modos
  simulado, prova e flashcards e guarda o histórico no `localStorage` do
  estudante, separado por disciplina. As questões dissertativas foram escritas
  para o site e esperam a revisão do professor (as da Aula 5 de MC I, também a
  da Profa. Raphaela).
- **Metodologia Científica II** (02/12/2026, a pedido do professor): nove aulas
  em `mc2/`, uma por item da ementa (a Aula 10, de revisão, veio depois), com 13 figuras novas e 10 reaproveitadas de
  MC I, quizzes de seis questões e remissões ao MCBS. Os números das aulas foram
  recalculados com `assets/js/core/inferencia.js` e conferidos no R
  (`tools/conferir_valores_mc2.mjs`); os códigos da Aula 9 (MeSH, CID-10,
  CID-11, SNOMED CT e LOINC) foram conferidos nas fontes oficiais. Pendências:
  revisão do conteúdo pelo professor; ano e cidade da edição brasileira do Dawson e Trapp, que a
  referência deixa em branco por não terem sido confirmados.
- **Paleta e telas** (01/12/2026, a pedido do professor): a interface passou
  do papel creme com vermelho-óxido para cinzas frios com azul-petróleo, e o
  botão da ação principal ficou cheio. Dentro das figuras, o destaque continua
  quente (`--fig-destaque`, vermelho-tijolo) para não se confundir com as
  séries em azul Okabe–Ito. Isso substitui o “off-white quente” do §4.1 do
  prompt; os valores, contrastes e regras de uso estão em `DESIGN.md`. Para
  computador, as aulas ganharam o índice “Nesta aula” na margem esquerda a
  partir de 1440 px, e a página cresce um pouco a partir de 1600 px. Para
  celular, o mesmo índice entra no Sumário, os campos usam 16 px e os alvos de
  toque têm 44 px.
- **Links oficiais**: em 01/12/2026, os PDFs das Resoluções CNS 466/2012 e
  510/2016 passaram para `www.gov.br/conselho-nacional-de-saude/…`; os
  endereços antigos caíam na página inicial do CNS. O
  `check_links_externos.py` agora detecta esse tipo de desvio.
- **webR**: versão 0.6.1 fixada na URL e carregada sob demanda apenas na Aula
  13. O R roda em Web Worker; nada é enviado a servidor. Não há SRI possível
  para os assets auxiliares (worker e binários) que o próprio módulo baixa.
- **Publicação**: o repositório `drhrf/MCI_MCBS` foi criado pelo professor; MC I
  e MC II entraram por pull request e estão no ar desde 02/12/2026. Falta a
  revisão final do professor (dissertativas e licença).
- **Nome do material** (02/12/2026, a pedido do professor): o site passou a se
  chamar Metodologia Científica, com capa comum às duas disciplinas. O README
  ficou só com a apresentação e as aulas; as instruções técnicas vieram para
  este arquivo.
- **Sem cronograma** (02/12/2026, a pedido do professor): o site mostra só a
  lista de aulas de cada disciplina, sem datas, avaliações, feriados ou
  período. Saíram `cronograma.html`, `mc2/cronograma.html` e o simulador de
  notas; os dados foram para `data/aulas.json` e `data/mc2/aulas.json`, e a
  última aula de cada disciplina passou a ser só uma revisão.
- **Figuras novas** (02/12/2026): o construtor de gráfico da Aula 10 de MC I
  (figura 10.6), o NNT em 1.000 pessoas da Aula 2 de MC II (figura 2.2) e o
  valor p como área da Aula 7 de MC II (figura 7.1). As figuras seguintes
  dessas duas aulas foram renumeradas. Os dados do construtor são fictícios.
- **Fontes**: Source Serif 4, cópia local autorizada pela SIL OFL; ver
  `assets/fonts/OFL.txt`.
- **Dados**: toda a população é fictícia. Nenhum dado de paciente é usado.

## Créditos

Coordenação: Prof. Hércules Rezende Freitas (FCM/UERJ — Campus Cabo Frio).
Livro de referência: *Metodologia Científica e Bioestatística*.
D3 (BSD-3-Clause) e KaTeX (MIT) via jsDelivr. Tipografia Source Serif 4
(Adobe, SIL OFL).
