# Direção visual

Este site deve parecer um **livro-texto de ciência bem diagramado, com figuras que se
mexem**. A referência é a tradição de Edward Tufte, das *explorable explanations* e dos
bons manuais impressos: página, filete, tipografia e espaço em branco fazem o trabalho
que cartões coloridos e sombras fariam. Não é uma *landing page*, nem um painel de
software.

O texto do site é escrito para calouros de Medicina lendo no celular. A forma deve
servir à leitura: coluna estreita, serifa de livro, notas na margem, controles com
aparência de instrumento e figuras que só se animam quando a animação ensina algo.

---

## 1. Paleta

Uma cor de destaque só: **vermelho-óxido**. O resto é papel, tinta e cinzas quentes.
As cores categóricas das figuras vêm da paleta **Okabe–Ito**, reservada às figuras
científicas (nunca a botões, títulos ou caixas de texto).

### Modo claro

| Token | Valor | Uso |
|---|---|---|
| `--cor-papel` | `#f8f4ec` | fundo da página (off-white quente, nunca branco puro) |
| `--cor-tinta` | `#201c16` | texto principal (contraste 15,5:1) |
| `--cor-tinta-2` | `#5b5344` | texto secundário, legendas (contraste 6,9:1) |
| `--cor-tinta-3` | `#6f6655` | rótulos discretos, texto auxiliar (≥ 4,5:1) |
| `--cor-fio` | `#d8cfbc` | filetes finos, réguas de tabela |
| `--cor-fio-forte` | `#b1a58e` | eixos de gráfico, filetes estruturais |
| `--cor-acento` | `#8f3423` | links, numeração de seção, elemento manipulado (contraste 7,1:1) |
| `--cor-acento-forte` | `#732819` | estado ativo dos links |
| `--cor-lavagem` | `#efe8da` | preenchimento sutil de controles e linhas destacadas |
| `--cor-selecao` | `rgba(143, 52, 35, .16)` | seleção de texto |

### Modo escuro

Papel quente profundo, tinta clara. Os mesmos papéis semânticos, com contraste
verificado (texto 14,7:1; secundário 8,2:1; acento 7,1:1).

| Token | Valor |
|---|---|
| `--cor-papel` | `#191610` |
| `--cor-tinta` | `#eee7d7` |
| `--cor-tinta-2` | `#b9ae99` |
| `--cor-tinta-3` | `#8b806c` |
| `--cor-fio` | `#3b352a` |
| `--cor-fio-forte` | `#5a5142` |
| `--cor-acento` | `#dd8f72` |
| `--cor-acento-forte` | `#e8a084` |
| `--cor-lavagem` | `#231f18` |

### Cores de figura (Okabe–Ito)

Usadas **somente** dentro de figuras, para séries de dados. Toda série carrega também
uma forma (círculo, quadrado, traço contínuo/tracejado) e um rótulo direto; cor nunca
é o único canal de significado.

| Nome | Claro | Observação |
|---|---|---|
| azul | `#0072B2` | contraste 4,7:1 sobre o papel claro |
| laranja | `#E69F00` | usar em preenchimentos com rótulo, não em texto fino |
| verde | `#009E73` | contraste 3,1:1 (bom para traços grossos) |
| vermelho | `#D55E00` | contraste 3,5:1 |
| celeste | `#56B4E9` | — |
| rosa | `#CC79A7` | — |
| amarelo | `#F0E442` | só como preenchimento |

No modo escuro, o azul profundo é trocado pelo celeste Okabe–Ito (7,8:1) e o
vermelho/verde são mantidos (4,7:1 e 5,3:1). As formas e os rótulos diretos continuam
idênticos.

---

## 2. Tipografia

- **Texto e títulos**: *Source Serif 4*, servida localmente (OFL, em `assets/fonts/`),
  romanos 400–700 e itálicos 400–600, subsets latin, latin-ext e grego. Alternativas do
  sistema: Charter, Georgia, serif.
- **Rótulos, controles, legendas**: pilha de sans-serif do sistema (`ui-sans-serif`,
  `-apple-system`, `Segoe UI`, Roboto). Não carregamos sans externa; nada de Inter,
  Poppins ou Montserrat.
- **Código e console R**: pilha monoespaçada do sistema.

Escala (mobile → desktop): corpo `clamp(1.0625rem, 1rem + .25vw, 1.125rem)` (17–18 px),
entrelinha 1,62; h1 `2.1rem`/1,15; h2 `1.45rem`; h3 `1.17rem`; legendas `0,82rem`.
Medida de leitura: **36 rem** (≈ 62–68 caracteres). Títulos alinhados à esquerda, sem
centralização.

Detalhes de livro: número de seção ("4.2") em vermelho-óxido, algarismos romanos
pequenos e maiúsculas espaçadas para rótulos ("FIGURA 4.1", "OBJETIVOS"), algarismos
**tabulares** em todos os valores numéricos de resultados, versaletes ocasionais para
remissões ao livro. Sem negrito de enfeite: o negrito fica para os termos definidos e
para o início de itens de lista.

---

## 3. Página e grade

- Fundo papel contínuo, sem texturas, gradientes ou sombras.
- Coluna de leitura de 36 rem à esquerda dentro de uma página de 54 rem de conteúdo;
  a margem direita (15 rem, com 3 rem de respiro) recebe **notas laterais** no estilo
  Tufte: definições, remissões e comentários em sans 0,8 rem.
- Em telas com menos de 64 em, as notas viram blocos expansíveis no fluxo do texto
  (botão "Nota 3", `aria-expanded`); sem JavaScript, aparecem abertas e legíveis.
- Espaço em branco generoso antes de cada seção (2,6–3,2 rem). Filetes de 1 px
  (0,75 px quando possível) separam blocos estruturais; nada de caixas com cantos
  arredondados.
- Largura mínima suportada: 360 px. Alvos de toque ≥ 44 px para botões e opções;
  sliders com trilho de 2 px e polegar de 22 px.

---

## 4. Elementos

### Capa (`index.html`)

Folha de rosto + sumário de manual. Bloco de título com instituição em versaletes,
título grande em serifa, subtítulo, semestre e coordenação, separados por filetes
curtos. Abaixo, uma **lista-sumário numerada**: número da aula, título, data e uma
linha descritiva; aulas ainda não publicadas aparecem como "em preparação", sem link.
Nada de hero, ilustração genérica ou chamada de marketing. Uma única ilustração
vetorial discreta (curva de distribuição amostral com pontos) pode acompanhar o bloco
de abertura.

### Masthead

Faixa fina no topo, fundo papel sólido (sem blur), filete inferior e barra de progresso
de leitura de 2 px na cor de acento. À esquerda, o nome da disciplina em versaletes;
à direita, "Sumário" (um `<details>` nativo com a lista das aulas), "Cronograma" e o
botão de tema ("escuro"/"claro"). Sem ícones de biblioteca.

### Seções e notas

Cabeçalhos com número na cor de acento. Notas laterais numeradas, em sans pequeno;
a posição na margem e a numeração identificam a nota, sem moldura. Remissões ao livro
em versaletes ("cap. 6, §6.1").

### Figuras

Figuras como figuras científicas: eixos finos (1 px), ticks curtos, rótulos das séries
**diretos** (na ponta da série, sem caixa de legenda), sem moldura e sem fundo
próprio. Legenda abaixo, separada por filete: "FIGURA 4.2" em versaletes + frase
descritiva que diz o que a figura mostra e o que cada marca representa. Logo abaixo,
em texto, o bloco "O que observar" — nunca só a cor ou a animação carrega o sentido.

Os controles ficam junto da figura, com aparência de instrumento: rótulo pequeno à
esquerda, valor tabular à direita, slider fino, botões retangulares de 2 px de raio.
O botão da ação principal usa o vermelho-óxido; ações secundárias, só o filete de
tinta.

### Tabelas e resultados

Filete forte no topo, filete fino no cabeçalho e entre linhas; sem zebra, sem bordas
externas. Números alinhados à direita e tabulares. Unidades no cabeçalho ou no valor.
Leituras principais (a estimativa, o n) em corpo maior, com rótulo em versalete.

### Quiz

Perguntas em `<fieldset>` com legendas numeradas; alternativas separadas por filetes,
rádio visível e área clicável ampla. Depois de conferir, cada questão ganha uma linha
de feedback com a palavra "Correto"/"Incorreto" (nunca só verde/vermelho) e uma
explicação que cobre a alternativa escolhida e a correta. Sem animações de acerto.

### "Erros comuns" e blocos de destaque

Seções com filete duplo no topo, título em versaletes e lista numerada. Fundo de papel,
sem caixa colorida. No máximo um filete de acento à esquerda quando o bloco for uma
citação de caso.

---

## 5. Movimento

Animação só quando **ensina**: um sorteio sendo feito, uma distribuição se formando,
um viés aparecendo. Sem *fade-in* na entrada de seções, sem contadores animados, sem
efeitos de hover que aumentam elementos. Transições de estado de controle: 120 ms.
`prefers-reduced-motion`: todas as animações viram mudanças instantâneas; quando o
passo a passo importa, oferecemos botão ("próximo passo") em vez de autoplay.

---

## 6. Acessibilidade

- Contraste mínimo 4,5:1 para texto, 3:1 para elementos gráficos essenciais.
- Foco visível de 2 px na cor de acento em todos os controles, inclusive nos
  `<input type="range">` e nas opções de quiz.
- Sliders com `<label>`, valor visível e `aria-valuetext` descritivo em português.
- Resultados que mudam por interação em `aria-live="polite"`.
- Todo widget operável por teclado; gráficos com resumo textual e leitura numérica
  em tabela; nenhuma informação exclusivamente visual.
- Modo claro/escuro com botão; segue `prefers-color-scheme` quando não há preferência
  salva.

---

## 7. Lista de proibições (verificação no fim da Fase 1)

Antes de publicar, conferir cada item:

1. Sem gradientes (fundos, textos, botões).
2. Sem *glassmorphism*, blur de fundo, brilhos ou sombras difusas em cartões.
3. Sem grade de três cartões "ícone + título + frase"; sem seções "Recursos",
   "Por que usar", "Comece agora".
4. Sem hero centralizado com título gigante, subtítulo cinza e dois botões.
5. Sem `border-radius` ≥ 12 px em tudo; sem botões-pílula; sem badges decorativos.
6. Sem emojis como ícones; sem ícones genéricos de biblioteca.
7. Sem a aparência Tailwind/shadcn (ardósia + índigo, Inter, cartões brancos flutuantes).
8. Sem animações de entrada ao rolar, contadores animados ou hover que infla elementos.
9. Sem excesso de negrito, caixas coloridas de "dica"/"atenção" a cada parágrafo ou
   tudo centralizado.
10. Texto sem aberturas formulaicas ("Neste módulo, vamos explorar…"), sem "não é só X,
    é Y", sem tríades retóricas e frases de efeito no fim das seções.

---

## 8. Decisões técnicas visuais

- Fontes locais (sem CDN de fonte): Source Serif 4 em woff2; licença OFL em
  `assets/fonts/OFL.txt`.
- D3 v7.9.2 e KaTeX 0.16.47 via jsDelivr com versão fixa e `integrity`; carregados
  somente nas páginas que usam.
- Sem etapa de build; CSS e JavaScript editáveis à mão pelo professor.
- Caminhos relativos; o site funciona em `/MCI/` no GitHub Pages.
