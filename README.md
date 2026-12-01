# Metodologia Científica I — site de estudo

Site estático de apoio à disciplina **Metodologia Científica I** do curso de
Medicina da FCM/UERJ, Campus Cabo Frio. Cada aula vira uma página com
explicações curtas, figuras manipuláveis e um quiz. O material remete ao livro
[Metodologia Científica e Bioestatística (MCBS)](https://drhrf.github.io/MCBS/),
sem copiar seus trechos.

- Linguagem: HTML, CSS e JavaScript (módulos ES nativos), **sem etapa de build**.
- Bibliotecas por CDN, com versão fixa e `integrity`: D3 v7.9.2 e KaTeX
  0.16.47. Fontes servidas localmente (Source Serif 4, licença OFL).
- **webR** v0.6.1 (R compilado em WebAssembly), carregado apenas quando o
  estudante clica em “iniciar R” na Aula 13. O módulo é fixado pela URL
  versionada; o navegador não aplica SRI aos assets auxiliares (worker e
  binários) carregados pelo próprio webR.
- Publicação prevista: GitHub Pages, branch `main`, pasta raiz, em
  `https://drhrf.github.io/MCI/`.
- Todos os caminhos são relativos.

## Estado do projeto

| Fase | Conteúdo | Situação |
|---|---|---|
| 0 | Esqueleto, capa, cronograma, dados, ferramentas | concluída |
| 1 | Aula 4 (população e amostra), página-piloto | concluída (aprovada pelo professor) |
| 2 | Aulas 6, 7, 8, 9, 10 | concluída |
| 3 | Aulas 11 e 13 | concluída |
| 4 | Aulas 1, 2, 3, 5, 12 | pendente |
| 5 | Aula 14, mapa conceitual, banco de questões, glossário | pendente |

Estão publicadas as Aulas 4, 6, 7, 8, 9, 10, 11 e 13. As demais aparecem como
“em preparação” no sumário. O cronograma completo, as regras de aprovação e o
simulador de notas já funcionam.

## Como abrir localmente

Na raiz do repositório:

```bash
python3 -m http.server 8000
```

Abra <http://localhost:8000/>. Não abra os arquivos com `file://`: os módulos
ES e o `fetch` dos JSON precisam de um servidor HTTP.

As páginas de aula carregam D3 e/ou KaTeX pela CDN quando as figuras usam essas
bibliotecas; é preciso conexão com a internet. Fontes, CSS e JavaScript do site
são locais. A capa e o cronograma não carregam bibliotecas pesadas. A Aula 13
só baixa o webR quando o estudante pede; até lá, a página é leve.

## Estrutura

```
/
├── index.html                  # capa e sumário
├── cronograma.html             # calendário, regras e simulador
├── aulas/
│   ├── aula-04.html            # página-piloto (Aula 4)
│   ├── aula-06.html            # Aulas 6 a 10
│   ├── aula-07.html
│   ├── aula-08.html
│   ├── aula-09.html
│   ├── aula-10.html
│   ├── aula-11.html            # probabilidade e distribuições
│   └── aula-13.html            # introdução ao R
├── assets/
│   ├── css/base.css            # tokens, tipografia, página, capa, cronograma
│   ├── css/widgets.css         # controles e gráficos
│   ├── js/core/nav.js          # masthead, tema, notas, widgets, página de aula
│   ├── js/core/rng.js          # gerador com semente e utilidades estatísticas
│   ├── js/core/estatistica.js  # medidas descritivas, 2×2, correlação, KDE
│   ├── js/core/probabilidade.js # binomial, normal e testes diagnósticos
│   ├── js/core/quiz.js         # quizzes a partir de data/quizzes
│   ├── js/core/livro.js        # “Aprofunde no livro”
│   ├── js/core/progress.js     # progresso em localStorage
│   ├── js/core/a11y.js         # movimento reduzido, anúncios, foco
│   ├── js/core/paginas.js      # renderização da capa e do cronograma
│   ├── js/core/amostra-calc.js # fórmulas puras de tamanho de amostra
│   ├── js/widgets/             # um arquivo por widget + helpers internos
│   ├── fonts/                  # Source Serif 4 (woff2) + OFL
│   └── img/favicon.svg
├── data/
│   ├── cronograma.json         # datas, aulas, avaliações, bibliografia
│   ├── livro.json              # aula → seções do MCBS
│   └── quizzes/                # aulas publicadas
├── tools/
│   ├── check_links.py          # confere as âncoras do livro ao vivo
│   ├── conferir_valores.mjs    # confere os números da Aula 4
│   ├── conferir_valores_fase2.mjs # conferência das Aulas 6 a 10
│   └── conferir_valores_fase3.mjs # conferência das Aulas 11 e 13
├── tests/valores_esperados.md
├── DESIGN.md
├── LICENSE
└── .nojekyll
```

## Como editar o conteúdo

### Calendário e avaliações

Tudo vem de `data/cronograma.json`. Para o próximo semestre, troque
`semestre`, as datas e, se necessário, `titulo`, `titulo_curto`, `descricao`,
`topicos`, `estudo` e `responsavel`. A entrada de cada aula usa `id`
(`aula-04`), `numero`, `data` no formato `AAAA-MM-DD` e `pagina` (caminho da
página publicada ou `null`). Apenas aulas com `pagina` preenchida viram links
no sumário, no menu e na navegação anterior/próxima.

As avaliações usam `tipo: "avaliacao"`, com `id`, `data`, `titulo`,
`descricao`, `formato` e `peso`. Feriados usam `tipo: "feriado"`. As regras de
aprovação aparecem em `regras` e a bibliografia em `bibliografia`.

> **Datas do semestre 2026.1.** As datas de aula seguem um calendário-base de
> quartas-feiras montado a partir das datas de avaliação informadas (AV 1 em
> 29/04, AV 2 em 17/06, AV 3 em 08/07, AV F em 15/07, segunda época em 22 e
> 29/07, feriado em 22/04). Confirme com o cronograma oficial antes de
> publicar. A segunda época está marcada como **[A CONFIRMAR]**.

O simulador de notas usa as regras de 2026.1 codificadas em
`assets/js/widgets/simulador-notas.js`. Se as regras mudarem, atualize o JSON,
o widget e `tests/valores_esperados.md`.

### Aulas

Cada página em `aulas/` segue a estrutura descrita no prompt do projeto:
cabeçalho, objetivos, pergunta-gancho, seções com figura e formalização,
erros comuns, quiz, remissões ao livro, bibliografia, navegação e marcação de
aula concluída.

Para publicar uma aula nova:

1. Copie a estrutura de `aulas/aula-04.html` (e ajuste `data-aula`, título e
   conteúdo).
2. Preencha `pagina` no `cronograma.json` (ex.: `"aulas/aula-06.html"`).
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
| 10 | `mesmos-dados-graficos.js` (10.1), `anscombe.js` (10.2), `graficos-enganosos.js` (10.3), `quadro-tabela-grafico.js` (10.4), `escolha-do-grafico.js` (10.5) |
| 11 | `galton.js` (11.1), `binomial.js` (11.2), `normal.js` (11.3), `tcl.js` (11.4), `bayes.js` (11.5) |
| 13 | `logica-programacao.js` (13.1), `console-r.js` (13.2) |
| cronograma | `simulador-notas.js` |

Os arquivos `_comum.js`, `_populacao.js` e `_dados-fase2.js` são helpers
internos, não widgets. `_populacao.js` e `_dados-fase2.js` são puros (sem DOM)
e podem ser importados pelo Node nos testes. As fórmulas descritivas ficam em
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

## Verificação

```bash
# Âncoras do livro (precisa de internet)
python3 tools/check_links.py

# Números das simulações e fórmulas (Node 18+)
node tools/conferir_valores.mjs
node tools/conferir_valores_fase2.mjs
node tools/conferir_valores_fase3.mjs
```

Antes de publicar, faça também a checagem manual:

- abrir capa, cronograma e Aulas 4, 6–11 e 13 em 360 px e no desktop;
- console sem erros;
- navegação completa por teclado em pelo menos uma página;
- modo escuro e claro;
- `prefers-reduced-motion` ligado;
- na Aula 13, iniciar o webR, rodar os cinco exercícios e conferir as respostas;
- revisar a lista de proibições do §4.1 do prompt em `DESIGN.md`.

Os valores de referência estão em `tests/valores_esperados.md`.

## Publicação no GitHub Pages

O repositório remoto ainda **não** foi criado e nenhum `push` foi feito.

1. `git init` e commits locais (já feitos no desenvolvimento).
2. O professor cria o repositório `drhrf/MCI` (ou autoriza
   `gh repo create drhrf/MCI --public --source=. --push`).
3. Em *Settings → Pages*: branch `main`, pasta `/ (root)`.
4. Conferir `https://drhrf.github.io/MCI/` e rodar `check_links.py` de novo
   contra o site publicado.
5. Opcional: incluir no MCBS um link de volta para o site da disciplina.

O arquivo `.nojekyll` evita o processamento pelo Jekyll e mantém os caminhos
com acentos e as pastas como estão.

## Decisões e pendências

- **Licença**: `LICENSE` traz uma proposta provisória (conteúdo CC BY 4.0,
  código MIT), a confirmar com o professor.
- **Datas de aula** de 2026.1 são um calendário-base; ver acima.
- **Segunda época**: datas e peso **[A CONFIRMAR]**.
- **Conteúdo normativo** (Aula 2: CEP/CONEP, Lei 14.874/2024, Lei
  11.794/2008; Aula 12: SUS e LGPD) precisa ser conferido em fontes oficiais
  e datado antes da publicação dessas páginas.
- **Aula 5** será ajustável pela Profa. Dra. Raphaela Pires; a página ainda não
  existe.
- **webR**: versão 0.6.1 fixada na URL e carregada sob demanda apenas na Aula
  13. O R roda em Web Worker; nada é enviado a servidor. Não há SRI possível
  para os assets auxiliares (worker e binários) que o próprio módulo baixa.
- **Fase 4** (Aulas 1, 2, 3, 5 e 12) e **Fase 5** (Aula 14, mapa conceitual,
  banco de questões e glossário) seguem pendentes.
- **Fontes**: Source Serif 4, cópia local autorizada pela SIL OFL; ver
  `assets/fonts/OFL.txt`.
- **Dados**: toda a população é fictícia. Nenhum dado de paciente é usado.

## Créditos

Coordenação: Prof. Hércules Rezende Freitas (FCM/UERJ — Campus Cabo Frio).
Livro de referência: *Metodologia Científica e Bioestatística*.
D3 (BSD-3-Clause) e KaTeX (MIT) via jsDelivr. Tipografia Source Serif 4
(Adobe, SIL OFL).
