# Valores esperados das simulações

Este arquivo registra os números usados nas figuras e nos quizzes, calculados
fora do navegador. Serve para conferir se uma alteração de código não mudou as
respostas sem querer.

Verificação automática:

```bash
node tools/conferir_valores.mjs
node tools/conferir_valores_fase2.mjs
node tools/conferir_valores_fase3.mjs
node tools/conferir_valores_fase4.mjs
node tools/conferir_valores_fase5.mjs
node tools/conferir_valores_mc2.mjs
python3 tools/check_links.py
```

As sete devem terminar com sucesso antes de publicar.

---

## 1. População virtual (Aula 4)

Gerada por `assets/js/widgets/_populacao.js` com semente fixa `20260101`.
População fictícia de 1.024 adultos, 8 bairros × 4 quarteirões × 32 pessoas.
A idade segue uma normal truncada por bairro (18 a 90 anos); a pressão
sistólica é `104 + 0,55 × idade + 7 (homens) + efeito do bairro + ruído N(0, 12)`,
truncada entre 85 e 220 mmHg. O quadro hospitalar ("passou por atendimento
hospitalar no último ano") segue um modelo logístico com idade e pressão.

| Grandeza | Valor exato |
|---|---|
| N | 1.024 |
| Média populacional μ, PAS | 130,759765625 mmHg |
| Desvio-padrão populacional σ (divisor N) | 15,290574300694804 mmHg |
| Faixa 18–39 anos | 444 pessoas (43,36%), média 122,60 mmHg |
| Faixa 40–59 anos | 465 pessoas (45,41%), média 135,04 mmHg |
| Faixa 60 anos ou mais | 115 pessoas (11,23%), média 144,97 mmHg |
| Quadro hospitalar | 309 pessoas (30,18%), média 139,71521035598707 mmHg |

Amostras com semente do sorteio `2026` (o site usa o texto `2026|técnica|n`):

| Técnica | n | Média da PAS | Composição por faixa | Observação |
|---|---|---|---|---|
| Aleatória simples | 60 | 136,0667 | 20 / 28 / 12 | — |
| Sistemática | 60 | 127,9167 | 26 / 27 / 7 | passo 17, início 11, índices 11, 28, …, 1014 |
| Estratificada | 60 | 128,2667 | 26 / 27 / 7 | cotas proporcionais arredondadas por maior resto |
| Conglomerados | 64 | 129,9844 | 28 / 27 / 9 | quarteirões 6 e 31 inteiros |

Erros padrão teóricos sem correção: n = 40 → 2,4177 mmHg; n = 160 → 1,2088;
n = 200 → 1,0812. Como o sorteio é sem reposição em uma população finita
(N = 1.024), a Figura 4.2 aplica o fator √((N − n)/(N − 1)): n = 40 → 2,3711;
n = 160 → 1,1109; n = 200 → 0,9704. O teste de 500 médias de n = 40 (semente
`teste-conferencia`) produz média 130,8016 e desvio 2,3148, próximo do valor
corrigido 2,3711 (o desvio observado de 500 médias tem erro próprio de
amostragem).

## 2. Distribuição normal padrão

| Função | Valor |
|---|---|
| zInverso(0,975) | 1,959963984540054 |
| zInverso(0,95) | 1,6448536269514722 |
| zInverso(0,8) | 0,8416212335729143 |
| zInverso(0,9) | 1,2815515655446004 |
| Φ(1,96) | 0,9750021048517795 |

## 3. Tamanho de amostra

Fórmulas de `assets/js/core/amostra-calc.js`. Arredondamento para cima apenas
depois de repor as perdas. Perdas de 10% significam dividir o n calculado por
0,9.

### Proporção: n0 = z² · p(1 − p) / E²

| Cenário | n0 | n final |
|---|---|---|
| p = 0,5; 95%; E = 5 pp; sem perdas | 384,1459 | 385 |
| p = 0,5; 95%; E = 5 pp; perdas 10% | 426,8288 | 427 |
| p = 0,5; 95%; E = 4 pp; sem perdas | 600,2279 | 601 (quiz, Q5) |
| p = 0,3; 95%; E = 4 pp; perdas 10% | 560,2127 | 561 |

### Duas médias: n0 por grupo = 2(zα/2 + zβ)²σ²/Δ²

| Cenário | n0 por grupo | n por grupo (10% de perdas) | Total |
|---|---|---|---|
| σ = 15; Δ = 5; 95%; poder 80% | 141,2798 | 157 | 314 |
| σ = 15; Δ = 5; 95%; poder 80%; sem perdas | 141,2798 | 142 | 284 |
| σ = 15; Δ = 5; 95%; poder 90% | 189,1336 | 190 | 380 |

Nota: o site exibe o n final **com** perdas (157 por grupo, 314 no total). O
valor sem perdas (142) serve de conferência intermediária.

## 4. Quiz da Aula 4

| Questão | Correta | Ideia testada |
|---|---|---|
| 1 | B | viés de seleção em amostra de serviço de saúde |
| 2 | B | identificação de amostragem sistemática |
| 3 | A | efeito de quadruplicar n sobre o erro padrão |
| 4 | C | n grande não corrige amostra de conveniência |
| 5 | B | cálculo de n para proporção (601) |
| 6 | B | n é inversamente proporcional a E² |

## 5. Tendência central e dispersão (Aulas 7 e 8)

Valores usados nas figuras e nos quizzes, calculados por
`assets/js/core/estatistica.js`. Quantis pela interpolação linear tipo 7 (R e
`d3.quantile`).

| Conjunto | Média | Mediana | Moda |
|---|---|---|---|
| `[3, 5, 5, 8, 12]` (dias) | 6,6 | 5,0 | 5 (2×) |
| `[3, 5, 5, 8, 12, 120]` | 25,5 | 6,5 | 5 (2×) |

| Grandeza (conjunto `[2, 4, 4, 6, 9]`, n = 5) | Valor |
|---|---|
| Média | 5,0 |
| Soma dos desvios ao quadrado | 28,0 |
| Variância com divisor n | 5,6 |
| Desvio-padrão com divisor n | 2,3664319132398464 |
| Variância com divisor n − 1 | 7,0 |
| Desvio-padrão com divisor n − 1 | 2,6457513110645907 |

Boxplot da Aula 8, `[2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12, 30]` (n = 12):
Q1 = 4,75; mediana = 6,5; Q3 = 9,25; IQR = 4,5. Cerca superior =
9,25 + 1,5 × 4,5 = 16,0; os bigodes vão de 2 a 12 e o 30 é outlier.

Coeficiente de variação (desvio-padrão amostral ÷ média): recém-nascidos
0,5/3,2 = 15,625%; adultos 10/70 = 14,2857%. O quiz 3 da Aula 8 usa 900/9 =
100 como variância amostral.

Desvio-padrão × erro-padrão, com DP dos indivíduos fixo em 15 mmHg:
n = 9 → EP = 5,0; n = 36 → 2,5; n = 100 → 1,5.

## 6. Confusão e associação (Aulas 6 e 9)

Simulador de confusão (Aula 6), modelo com 1.000 não fumantes, 500 fumantes e
400 cafeicultores; risco de infarto de 5% nos não fumantes e 30% nos fumantes
dentro de cada estrato. Com 80% de fumantes entre os que tomam café:

| Estrato | Café | Sem café |
|---|---|---|
| Não fumantes | 4 casos / 80 | 46 casos / 920 |
| Fumantes | 96 casos / 320 | 54 casos / 180 |

Assim, o risco bruto é 100/400 = 25% entre os que tomam café e 100/1.100 =
9,09% entre os demais: RR bruto = 2,75. Estratificado por tabagismo, o RR é
1,00 em ambos os estratos. Com 50% de fumantes entre os cafeicultores, o risco
bruto cai para 70/400 = 17,5% contra 130/1.100 = 11,82% (RR = 1,48), e o RR
estratificado continua 1,00.

Tabela 2×2 padrão (a = 20, b = 80, c = 10, d = 90): risco nos expostos = 20%,
nos não expostos = 10%, RR = 2,00, OR = 2,25. Com c = 0, o RR é infinito e a
OR não é definida.

Relação entre OR e RR com RR fixo em 2,00: risco basal de 1% → OR = 2,02041;
10% → OR = 2,25; 40% → OR = 6,00. É o que a Figura 9.3 mostra.

## 7. Quarteto de Anscombe e gráficos (Aula 10)

Médias, correlação de Pearson e reta de mínimos quadrados dos quatro conjuntos:

| Conjunto | Média x | Média y | r | Inclinação | Intercepto |
|---|---|---|---|---|---|
| I | 9,0 | 7,500909 | 0,816421 | 0,500091 | 3,000091 |
| II | 9,0 | 7,500909 | 0,816237 | 0,500000 | 3,000909 |
| III | 9,0 | 7,500000 | 0,816287 | 0,499727 | 3,002455 |
| IV | 9,0 | 7,500909 | 0,816521 | 0,499909 | 3,001727 |

As unidades A e B da Figura 10.1 têm 32 pacientes cada e média 135 mmHg por
construção. A unidade A é bimodal, com desvio-padrão amostral 17,9244; a B é
unimodal e estreita, com desvio-padrão 5,4164.

Dados de assimetria da Aula 7 (240 valores, semente `assimetria`, sigma 0,60):
média 11,7592 e mediana 10,1414. Com sigma 1,20, média 19,5329 e mediana
10,2849 — a cauda cresce e a média se afasta da mediana. A densidade estimada
por núcleo (KDE gaussiano) integra aproximadamente 1 na grade usada no teste.

### Construtor de gráfico (Figura 10.6)

Dados fictícios de `assets/js/widgets/construtor-grafico.js`, conferidos por
`conferir_valores_fase2.mjs`:

| Conjunto | Dados | O que a revisão e os títulos afirmam |
|---|---|---|
| Dengue por mês | 180, 340, 560, 640, 410, 170, 70, 40, 30, 35, 60, 120 casos (jan a dez) | sobe de fevereiro a abril (pico de 640) e cai de maio a setembro |
| Vacinação por bairro | Areal 96, Beira-Mar 98, Centro 97, Jardim Alto 86, Morro Azul 79, Porto Velho 95, Sítio Novo 73, Vila Nova 99 (%; meta 95) | três bairros abaixo da meta; com o eixo a partir de 70, a barra de Sítio Novo fica com um décimo da de Vila Nova (3/29) |
| Pressão por unidade | semente `construtor-grafico-unidades`, 20 por unidade; médias 129,95 (104 a 154), 124,40 (105 a 151) e 142,25 mmHg (128 a 156) | a unidade C tem a maior média, mas os valores das três se sobrepõem |
| Idade e pressão | semente `construtor-grafico-idade`, 40 adultos; reta 99,89 + 0,527 × idade (r = 0,64); médias por faixa 112,5, 127,3 e 136,2 mmHg | cerca de +5 mmHg por década; com a base em 100, a barra dos mais velhos parece 2,9 vezes a dos mais jovens, mas a média é só 21% maior |
| Causas de internação | gravidez e parto 27, respiratórias 21, circulatórias 18, causas externas 14, digestivas 8, outras 12 (%) | soma 100; as duas maiores somam 48, quase metade; “Outras” fica sempre no fim |

São 640 combinações (5 conjuntos × 4 tipos × 32 ajustes); todas produzem a
revisão sem erro, e cada conjunto tem ao menos uma combinação sem item a
revisar. O ponto de partida (vacinação, barras, só “eixo a partir de zero”)
mostra quatro itens que podem melhorar; com os cinco ajustes, tudo fica
adequado.

## 8. Quiz das Aulas 6 a 10

Respostas corretas, na ordem das questões. As explicações de cada alternativa
estão em `data/quizzes/`.

| Aula | Respostas |
|---|---|
| 6 | B, A, B, A, A, B |
| 7 | B, A, A, B, A |
| 8 | B, A, B, A, B, A |
| 9 | B, B, A, A, A, A |
| 10 | B, A, A, A, A |

## 9. Probabilidade e distribuições (Aula 11)

Distribuição binomial, com `assets/js/core/probabilidade.js`:

| Grandeza | Valor |
|---|---|
| C(20, 6) | 38.760 |
| P(X = 6) para Binomial(20; 0,3) | 0,19163898275344238 |
| P(X = 10) para Binomial(20; 0,3) | 0,030817080900085007 |
| P(X ≤ 4) para Binomial(20; 0,3) | 0,23750777887760133 |
| P(X ≤ 6) para Binomial(20; 0,3) | 0,6080098122009232 |
| Média · variância · DP (20; 0,3) | 6 · 4,2 · 2,0493901531919194 |
| P(X = 5) para Binomial(10; 0,5) | 0,24609375 (quiz 1) |

Normal padrão: densidade em 0 = 0,3989422804014327; P(μ ± 1σ) = 0,6826894921;
P(μ ± 2σ) = 0,9544997361; P(μ ± 3σ) = 0,9973002039. Para N(135; 15), o
intervalo de 120 a 150 tem a mesma probabilidade de μ ± 1σ.

Teste diagnóstico com sensibilidade 90%, especificidade 95% e prevalência 1%
em 1.000 pessoas: 10 doentes, 9 verdadeiros positivos, 1 falso negativo, 49
falsos positivos e 941 verdadeiros negativos. Os 58 positivos dão VPP =
9/58 = 15,5172%; o VPP negativo é 941/942 = 99,8938%; a acurácia é 95,0%. Com
prevalência de 10%, os mesmos parâmetros dão 90/135 = 66,67% de VPP. Com
sensibilidade 80%, especificidade 90% e prevalência 2%: 16/114 = 14,0351%.

Quiz da Aula 11: C, B, C, C, A, C.

## 10. Exercícios de R (Aula 13)

O vetor `tempos` é `[2, 3, 4, 5, 5, 6, 7, 8, 9, 10, 12, 30]`. As respostas
esperadas no console webR são calculadas com as mesmas funções de
`estatistica.js`; o R usa a variância e o desvio-padrão amostrais.

| Comando R | Valor |
|---|---|
| `mean(tempos)` | 8,416666666666666 |
| `median(tempos)` | 6,5 |
| `sd(tempos)` | 7,4034185387972 |
| `summary(tempos)` | Min. 2 · 1st Qu. 4,75 · Median 6,5 · Mean 8,417 · 3rd Qu. 9,25 · Max. 30 |
| `table(tempos > 7)` | FALSE 7 · TRUE 5 |

Quiz da Aula 13: A, B, C, B, A, D.

## 11. P-hacking (Aula 2)

Dados fictícios de `assets/js/core/phacking.js`, semente `2026`: 80 pacientes,
40 em cada grupo, sem efeito verdadeiro programado. São 60 análises possíveis
(6 desfechos × 5 subgrupos × 2 regras de extremos). O teste é o t de Welch; os
p-valores usam a distribuição t exata.

| Grandeza | Valor |
|---|---|
| Pacientes | 80 (40 tratamento, 40 controle) |
| Análises possíveis | 60 |
| Análises com p < 0,05 na amostra padrão | 2 |
| Glicemia, < 60 anos, sem extremos | n 22/24 · médias 88,47707502357876 e 99,34400358666197 · p 0,0070057047745617496 |
| Pressão sistólica, < 60 anos, sem extremos | n 24/23 · médias 115,53925240717268 e 107,47578265167273 · p 0,019811917350879282 |
| t(2,086; 20) bilateral | p 0,049996354457400694 |
| t(2; 10) bilateral | p 0,07338803477070655 |
| 1 − 0,95³ | 0,142625 |

## 12. Indicadores de saúde (Aula 12)

Fórmula `assets/js/core/indicadores.js`.

| Óbitos < 1 ano | Nascidos vivos | Taxa por 1.000 |
|---|---|---|
| 18 | 3.000 | 6,0 |
| 18 | 6.000 | 3,0 |
| 0 | 3.000 | 0,0 |
| 1 | 3 | 333,333333… |

Denominador zero ou negativo devolve `null`.

## 13. Quiz das Aulas 1, 2, 3, 5 e 12

| Aula | Respostas |
|---|---|
| 1 | C, B, A, D, C, B |
| 2 | B, C, A, D, B, C |
| 3 | B, C, A, D, C, B |
| 5 | B, D, A, C, B |
| 12 | A, B, C, D, A, B |

## 14. Banco, glossário e mapa (Aula 14)

| Grandeza | Valor |
|---|---|
| Quizzes carregados pelo banco | 13 (Aulas 1 a 13) |
| Questões no banco | 75, com 75 identificadores únicos (`aNN-` + FNV-1a do enunciado) |
| Termos no glossário | 88 |
| Ligações do mapa conceitual | 38 |
| Aulas na lista de aulas (`data/aulas.json`) | 14, a última de revisão |
| Questões dissertativas | 30 (duas por aula e quatro integradoras) |
| Pontos esperados por questão dissertativa | 3 a 5 |
| Sessões guardadas no histórico do banco | as 20 mais recentes |

O banco valida uma correta por questão e usa a mesma semente para repetir a
seleção: `sortearQuestoes` reproduz exatamente o sorteio da versão anterior
(`novoGerador('banco|<semente>').embaralhar(...)`). O glossário, o mapa e as
seções citadas no treino dissertativo têm links e âncoras conferidos por
`tools/conferir_valores_fase5.mjs`.

Correção do modo prova (exemplo do validador): com cinco questões, duas
corretas, uma errada e duas em branco, o resultado é 2 acertos, 1 erro e 2
brancos; questões em branco contam como não acertadas e entram no histórico
como “para revisar”.

Números citados nas respostas-modelo, recalculados pelo validador com os
módulos do site:

| Questão | Valor | Origem do cálculo |
|---|---|---|
| a02-p-hacking | 1 − 0,95¹⁰ ≈ 0,40 | conta direta |
| a04-tamanho-amostra | n₀ = 384,1 → 385; com 10% de perdas, 427 | `nProporcao` |
| a07-outlier | média 6,6 → 25,5; mediana 5 → 6,5; moda 5 | `media`, `mediana`, `moda` |
| a08-dp-ep | 15/√100 = 1,5 mmHg | conta direta |
| a08-variancia-cv | CV 15,6% (3,2 kg ± 0,5) e 14,3% (70 kg ± 10) | conta direta |
| a09-rr-or | RR = 2,0; OR ≈ 2,67 (a = 40, b = 60, c = 20, d = 80) | `medidas2x2` |
| a10-eixo | 42/35 = 1,2 (7 pontos percentuais) | conta direta |
| a11-vpp | 9 VP, 49 FP, 58 positivos, VPP ≈ 15,5% | `frequenciasTeste` |
| a12-tmi | 18/1.500 × 1.000 = 12 por 1.000 nascidos vivos | `taxaMortalidadeInfantil` |
| a13-resumos-r | média 8,42; mediana 6,5; Q1 4,75; Q3 9,25; 7 FALSE e 5 TRUE | `media`, `quartis` |
| int-erro-padrao | 16/√64 = 2; 16/√256 = 1 | conta direta |

## 15. Metodologia Científica II

Conferido por `node tools/conferir_valores_mc2.mjs`. As referências da linha
“R” vêm do R 4.x local (`qt`, `pt`, `pchisq`, `t.test`, `prop.test`,
`chisq.test`, `fisher.test`, `power.t.test`).

### Módulo de inferência (`assets/js/core/inferencia.js`) × R

| Cálculo | Site | R |
|---|---|---|
| `tQuantil(0.975, 10)` · `qt(0.975, 10)` | 2,228139 | 2,228139 |
| `tAcumulada(-1, 3.5)` · `pt(-1, 3.5)` | 0,1906686 | 0,1906686 |
| `qui2Acumulada(10, 4)` · `pchisq(10, 4)` | 0,9595723 | 0,9595723 |
| Welch, caminhada × usual (12 + 12) | t = −4,1646; gl = 21,494; p = 0,0004206; IC −15,486 a −5,181 | idem |
| Student (`var.equal = TRUE`) | gl = 22; p = 0,0004037; IC −15,479 a −5,188 | idem |
| 66/120 × 47/118 sem correção | χ² = 5,4903; p = 0,01912; IC 0,0263 a 0,2771 | `prop.test(..., correct = FALSE)` |
| 66/120 × 47/118 com Yates | χ² = 4,8988; p = 0,02688 | `prop.test(...)` |
| Fisher na mesma tabela | — | p = 0,0202 |
| Tamanho de amostra, δ = 5, σ = 15, 80% | 142 por grupo (normal) | 142,25 (`power.t.test`) |

Dados dos exercícios de R da aula 8 (pressão sistólica após 12 semanas):
caminhada = 128, 135, 122, 140, 131, 126, 138, 129, 133, 124, 136, 130 (média
131,0); usual = 142, 136, 149, 131, 145, 139, 152, 137, 144, 133, 148, 140
(média 141,3).

### Números citados nas aulas

| Aula | Número | Origem |
|---|---|---|
| 1 | 66/120 = 55,0%; 63/118 = 53,4%; 31/120 = 25,8%; 28/118 = 23,7% | Tabela 1 fictícia |
| 1 | EP = 12,5/√120 ≈ 1,1 mmHg; IC 95% 145,9 a 150,5 mmHg | `icMedia` |
| 1 | 4,2 − 2 × 5,1 = −6 dias (assimetria) | conta direta |
| 2 | 10% → 6%: RR 0,6, RAR 4 pontos, NNT 25; 0,5% → 0,3%: NNT 500 | conta direta |
| 2 | perdas 30/150 = 20% e 58/150 = 38,7% (resumo fictício) | conta direta |
| 4 | população-alvo (40–69 anos, PAS ≥ 140): 221 pessoas, PAS 149,1 mmHg, 23,5% com 60+ | `_populacao.js` |
| 4 | 120/(1 − 0,20) = 150 incluídos | conta direta |
| 5 | concordância 90%: κ = 0,80 com 50% de positivos; esperada 82% e κ = 0,44 com 10% | `kappa`, `montarTabela` |
| 6 | N = 40, randomização simples: P(diferença ≥ 4) = 0,636 (binomial) | conta exata |
| 6 | 1.000 ensaios (semente 2026): diferença média de idosos ≈ 11,2 (simples), 12,0 (blocos), 2,5 (estratificada) pontos | `simularEnsaios` |
| 6 | 30% de abandono ligado ao prognóstico: RR 0,75 (intenção de tratar), 0,54 (por protocolo), 0,60 (verdadeiro) | `modeloAdesao` |
| 7 | δ = 5, σ = 15: poder 38% com 50 por grupo; 18% com 20 por grupo; n = 142 (80%), 190 (90%), 566 (δ = 2,5) | `poderDuasMedias`, `nPorGrupo` |
| 7 | média 128, DP 15, n = 36: EP 2,5; IC 95% 122,9–133,1; IC 99% 121,2–134,8 | `icMedia` |
| 8 | diferença −10,3 mmHg (IC −15,5 a −5,2), t = −4,16, gl = 21,5 | `testeTAmostras` |
| 8 | 55,0% × 39,8%: diferença 15,2 pontos (2,6 a 27,7), RR 1,38 (1,05 a 1,82), NNT ≈ 6,6 | `duasProporcoes` |

### Revisão (Aula 10)

A revisão usa os mesmos widgets da Aula 14 de MC I, com a configuração da
disciplina em `assets/js/core/revisao.js`.

| Grandeza | Valor |
|---|---|
| Aulas na lista de aulas (`data/mc2/aulas.json`) | 10, a última de revisão |
| Quizzes carregados pelo banco | 9 (Aulas 1 a 9) |
| Questões no banco | 54, com 54 identificadores únicos |
| Ramos e ligações do mapa conceitual | 7 ramos, 45 ligações |
| Termos no glossário (`data/mc2/glossario.json`) | 90 |
| Questões dissertativas (`data/mc2/dissertativas.json`) | 22 (duas por aula e quatro integradoras) |
| Pontos esperados por questão dissertativa | 3 a 5 |
| Histórico do banco e rascunhos | `mci.banco.mc2.v1` e `mci.dissertativas.mc2.v1`, separados dos de MC I |

Números citados nas respostas-modelo, recalculados pelo validador com os
módulos do site:

| Questão | Valor | Origem do cálculo |
|---|---|---|
| m01-tabela1 | 4,2 − 2 × 5,1 = −6 dias | conta direta |
| m01-dp-ep | EP = 12,5/√120 ≈ 1,1 mmHg; IC 95% 145,9 a 150,5 mmHg; média ± 2 DP, 123 a 173 mmHg | `icMedia` |
| m02-nnt | RR 0,6; NNT 25 (10% → 6%) e 500 (0,5% → 0,3%) | conta direta |
| m04-recrutamento | 120/(1 − 0,20) = 150 | conta direta |
| m05-kappa | κ = 0,80 com 50% de positivos; esperada 82% e κ ≈ 0,44 com 10% | `kappa`, `montarTabela` |
| m06-itt | RR 0,75 (intenção de tratar), 0,54 (por protocolo), 0,60 (verdadeiro) | `modeloAdesao` |
| m07-valor-p | p = 0,29 (20 por grupo) e 0,018 (100 por grupo); poder ≈ 18% com 20 por grupo | `valor-p.js`, `poderDuasMedias` |
| m08-teste-t | 131,0 × 141,3 mmHg; diferença −10,3 (−15,5 a −5,2); t = −4,16; gl = 21,5 | `testeTAmostras` |
| m08-proporcoes | 55,0% × 39,8%; 15,2 pontos (2,6 a 27,7); RR 1,38 (1,05 a 1,82); χ² = 5,49, p = 0,019; Yates 4,90, p = 0,027; NNT ≈ 6,6 | `duasProporcoes` |
| int-projeto | 142 por grupo; cerca de 178 com 20% de perdas | `nPorGrupo` |
| m09-sistemas, int-dados-secundarios | I10, 38341003, 8480-6 e 1558-6 | códigos da aula 9 (abaixo) |

### Figuras 2.2 e 7.1

Figura 2.2 (`risco-absoluto.js`), 1.000 pessoas tratadas, risco relativo 0,6.
Pela convenção, o NNT é arredondado para cima.

| Risco no controle | Com evento | Evitados | Sem evento | Redução absoluta | NNT |
|---|---|---|---|---|---|
| 10% | 60 | 40 | 900 | 4 pontos | 25 |
| 15% | 90 | 60 | 850 | 6 pontos | 16,7 → 17 |
| 0,5% | 3 | 2 | 995 | 0,2 ponto | 500 |

Com risco relativo 1, não há evento evitado e o NNT não existe.

Figura 7.1 (`valor-p.js`): σ = 15 mmHg, diferença observada de 5 mmHg,
aproximação normal. Referência no R: `ep <- 15 * sqrt(2 / n)`,
`2 * pnorm(-5 / ep)` e `qnorm(0.975) * ep`.

| n por grupo | EP | z | p bilateral | p unilateral | Corte bilateral (α = 0,05) | Na tela |
|---|---|---|---|---|---|---|
| 20 | 4,7434 | 1,0541 | 0,29184 | 0,14592 | 9,2969 | p 0,29, não rejeita H₀ |
| 100 | 2,1213 | 2,3570 | 0,018422 | 0,0092111 | 4,1577 | p 0,018, rejeita H₀ |

Com diferença zero, p = 1 no teste bilateral e 0,5 no unilateral.

### Códigos da aula 9 (conferidos em 02/12/2026)

| Sistema | Códigos | Fonte |
|---|---|---|
| MeSH | D006973 Hypertension; D003924 Diabetes Mellitus, Type 2; D001786 Blood Glucose; D001794 Blood Pressure | id.nlm.nih.gov |
| CID-10 | I10 Hipertensão essencial (primária); E11 Diabetes mellitus não-insulino-dependente | DATASUS |
| CID-11 | BA00 Essential hypertension; 5A11 Type 2 diabetes mellitus | MMS 2026-01, via tx.fhir.org |
| SNOMED CT | 38341003 Hypertensive disorder (pai: 49601007); 44054006; 271062006; 271649006 | International, via tx.fhir.org; dígito de Verhoeff conferido |
| LOINC | 1558-6 Fasting glucose; 4548-4 Hemoglobin A1c; 8480-6 Systolic blood pressure | NLM Clinical Tables |

## 16. Pendências e decisões

- Aulas 2 e 12: normas conferidas em fontes oficiais em 01/12/2026; o registro
  detalhado está em `.claude/VERIFICACAO-AULAS-2-12.md`.
- Aulas publicadas no GitHub Pages; falta apenas a revisão final do professor.
- Aula 5: página editável, com nota da Profa. Dra. Raphaela Pires.
