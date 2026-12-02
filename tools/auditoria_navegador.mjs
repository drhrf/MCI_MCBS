#!/usr/bin/env node
/* auditoria_navegador.mjs — auditoria do site em um Chrome real, sem dependências.
 *
 * Abre cada página do material (a capa comum e as aulas de Metodologia
 * Científica I e II) em quatro configurações (1440 px e 360 px,
 * claro e escuro; a de celular claro também pede movimento reduzido), carrega
 * todas as figuras interativas e confere:
 *   - console sem erros e nenhum recurso com falha;
 *   - sem rolagem horizontal;
 *   - um h1, lang pt-BR, IDs únicos, tema aplicado e fonte carregada;
 *   - controles, botões, links e imagens com nome acessível;
 *   - referências ARIA (aria-labelledby, -describedby, -controls) resolvidas;
 *   - todas as figuras iniciadas, nenhuma com erro ou presa em "carregando";
 *   - com movimento reduzido, nenhuma animação CSS rodando;
 *   - no celular (toque emulado): alvos de toque com 44 px e campos com fonte
 *     de 16 px, para o iOS não ampliar a página ao focar;
 *   - nas aulas: índice "Nesta aula" na margem a 1440 px e dentro do Sumário
 *     no celular;
 *   - capa sem bibliotecas externas.
 * Imprime o tempo de cada página e, na primeira configuração (sem cache), o
 * número de pedidos e o peso transferido. Depois, roda cenários de interação:
 * teclado, banco de questões e treino dissertativo da Aula 14, capa comum (e o
 * redirecionamento de mc2/), construtor de gráfico da Aula 10, figuras de MC II
 * e a revisão de MC II, na Aula 10 (e, com --webr, os consoles R da Aula 13 de
 * MC I e da Aula 8 de MC II).
 * Ctrl+C fecha o Chrome e apaga o perfil temporário.
 *
 * Precisa do Node 22+ e do Google Chrome (ou Chromium). As páginas de aula
 * carregam D3 e KaTeX por CDN, então é preciso internet.
 *
 * Uso:
 *   node tools/auditoria_navegador.mjs
 *   node tools/auditoria_navegador.mjs --rapido
 *   node tools/auditoria_navegador.mjs --paginas aula-14,capa --capturas /tmp/mci
 *   node tools/auditoria_navegador.mjs --so-cenarios
 *   node tools/auditoria_navegador.mjs --webr
 *   CHROME=/caminho/do/chrome node tools/auditoria_navegador.mjs
 */

import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { Navegador, iniciarServidor, esperar } from './_navegador.mjs';

/* ---------- Opções ---------- */

const argv = process.argv.slice(2);
const opcao = (nome) => {
  const i = argv.indexOf(nome);
  return i >= 0 ? argv[i + 1] : undefined;
};
const marcado = (nome) => argv.includes(nome);

if (marcado('--ajuda') || marcado('-h')) {
  console.log(`Uso: node tools/auditoria_navegador.mjs [opções]

  --paginas lista   capa, aula-01 … aula-14, mc2-aula-01 … mc2-aula-10
                    (separadas por vírgula)
  --configs lista   desktop-claro, desktop-escuro, celular-claro, celular-escuro
  --rapido          só desktop-claro e celular-escuro
  --sem-cenarios    pula os testes de interação
  --so-cenarios     roda só os testes de interação
  --webr            inclui os consoles R (Aula 13 de MC I e Aula 8 de MC II;
                    baixa dezenas de MB)
  --capturas pasta  salva uma captura do topo de cada página e configuração
  --chrome caminho  executável do Chrome (ou variável CHROME)
  --visivel         abre o Chrome com janela, para depurar`);
  process.exit(0);
}

const PAGINAS = [
  { id: 'capa', caminho: '/index.html', semBibliotecas: true },
  ...Array.from({ length: 14 }, (_, i) => {
    const n = String(i + 1).padStart(2, '0');
    return { id: `aula-${n}`, caminho: `/aulas/aula-${n}.html` };
  }),
  ...Array.from({ length: 10 }, (_, i) => {
    const n = String(i + 1).padStart(2, '0');
    return { id: `mc2-aula-${n}`, caminho: `/mc2/aulas/aula-${n}.html` };
  }),
];

const CONFIGS = [
  { id: 'desktop-claro', largura: 1440, altura: 1000, tema: 'light', movimento: 'no-preference' },
  { id: 'desktop-escuro', largura: 1440, altura: 1000, tema: 'dark', movimento: 'no-preference' },
  { id: 'celular-claro', largura: 360, altura: 800, tema: 'light', movimento: 'reduce' },
  { id: 'celular-escuro', largura: 360, altura: 800, tema: 'dark', movimento: 'no-preference' },
];

const filtroPaginas = opcao('--paginas')?.split(',').map((s) => s.trim()).filter(Boolean);
let filtroConfigs = opcao('--configs')?.split(',').map((s) => s.trim()).filter(Boolean);
if (marcado('--rapido')) filtroConfigs = ['desktop-claro', 'celular-escuro'];

const paginas = filtroPaginas ? PAGINAS.filter((p) => filtroPaginas.includes(p.id)) : PAGINAS;
const configs = filtroConfigs ? CONFIGS.filter((c) => filtroConfigs.includes(c.id)) : CONFIGS;
const pastaCapturas = opcao('--capturas');
if (pastaCapturas) mkdirSync(pastaCapturas, { recursive: true });

if (filtroPaginas && paginas.length === 0) {
  console.error(`Nenhuma página reconhecida em --paginas ${opcao('--paginas')}.`);
  process.exit(2);
}

/* ---------- Registro de resultados ---------- */

let verificacoes = 0;
const falhas = [];

function conferir(contexto, descricao, condicao, detalhe = '') {
  verificacoes += 1;
  if (condicao) return true;
  falhas.push(`${contexto}: ${descricao}${detalhe ? ` — ${detalhe}` : ''}`);
  console.log(`  FALHA  ${descricao}${detalhe ? ` — ${detalhe}` : ''}`);
  return false;
}

/*
 * Mensagens de terceiros que não indicam defeito do site. Cada entrada diz de
 * onde vem e por que é aceitável; qualquer outra mensagem de erro reprova.
 */
const ERROS_CONHECIDOS = [
  {
    padrao: /Refused to get unsafe header "Content-Encoding".*webr\.r-wasm\.org/,
    motivo: 'o webR tenta ler um cabeçalho que o servidor dele não expõe; o R funciona normalmente',
  },
];

function conferirErros(contexto, pagina) {
  const erros = pagina.erros.filter((erro) => {
    const conhecido = ERROS_CONHECIDOS.find((c) => c.padrao.test(erro));
    if (conhecido) console.log(`  aviso  ${erro.slice(0, 90)}… (${conhecido.motivo})`);
    return !conhecido;
  });
  conferir(contexto, 'console sem erros', erros.length === 0, erros.slice(0, 3).join(' | '));
  conferir(contexto, 'recursos sem falha de rede', pagina.falhasRede.length === 0, pagina.falhasRede.slice(0, 3).join(' | '));
}

/* ---------- Funções que rodam dentro da página ---------- */

/**
 * Rola até cada figura para disparar o carregamento preguiçoso. Uma figura
 * acima pode crescer ao carregar e empurrar a seguinte para fora da tela;
 * por isso cada figura é revisitada até iniciar.
 */
async function carregarFiguras(pagina) {
  const total = await pagina.avaliar(() => document.querySelectorAll('[data-widget]').length);
  for (let i = 0; i < total; i += 1) {
    for (let tentativa = 0; tentativa < 25; tentativa += 1) {
      const iniciada = await pagina.avaliar((indice) => {
        const el = document.querySelectorAll('[data-widget]')[indice];
        if (!el || el.dataset.carregando === 'sim') return true;
        el.scrollIntoView({ block: 'center' });
        return false;
      }, i);
      if (iniciada) break;
      await esperar(100);
    }
  }
  await pagina.esperarQue(
    () => [...document.querySelectorAll('[data-widget]')].every(
      (el) => el.dataset.carregando === 'sim' && !el.querySelector('.widget-carregando'),
    ),
    { limite: 30000 },
  );
  await pagina.redeOciosa();
  await pagina.avaliar(() => window.scrollTo(0, 0));
  await esperar(200);
  return total;
}

function inspecionar() {
  const texto = (el) => (el.textContent || '').replace(/\s+/g, ' ').trim();
  const visivel = (el) => {
    if (el.closest('[hidden]')) return false;
    const estilo = getComputedStyle(el);
    return estilo.display !== 'none' && estilo.visibility !== 'hidden';
  };
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
  const duplicados = [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];

  const semNomeControle = [...document.querySelectorAll('input, select, textarea')]
    .filter((el) => el.type !== 'hidden')
    .filter((el) => !(el.labels && el.labels.length) && !el.getAttribute('aria-label')
      && !el.getAttribute('aria-labelledby') && !el.title)
    .map((el) => el.outerHTML.slice(0, 80));

  const semNomeBotao = [...document.querySelectorAll('button, [role="button"]')]
    .filter((el) => !texto(el) && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby') && !el.title)
    .map((el) => el.outerHTML.slice(0, 80));

  const semNomeLink = [...document.querySelectorAll('a[href]')]
    .filter((el) => !texto(el) && !el.getAttribute('aria-label') && !el.querySelector('img[alt]:not([alt=""])'))
    .map((el) => el.outerHTML.slice(0, 80));

  const semAlt = [...document.querySelectorAll('img')].filter((img) => !img.hasAttribute('alt')).length;

  const referenciasQuebradas = [];
  ['aria-labelledby', 'aria-describedby', 'aria-controls'].forEach((atributo) => {
    document.querySelectorAll(`[${atributo}]`).forEach((el) => {
      el.getAttribute(atributo).split(/\s+/).filter(Boolean).forEach((id) => {
        if (!document.getElementById(id)) referenciasQuebradas.push(`${atributo}=${id}`);
      });
    });
  });

  const errosFigura = [...document.querySelectorAll('.widget-erro, .katex-error')]
    .filter(visivel)
    .map((el) => texto(el).slice(0, 100));
  const carregando = document.querySelectorAll('.widget-carregando').length;
  const naoIniciadas = [...document.querySelectorAll('[data-widget]')]
    .filter((el) => el.dataset.carregando !== 'sim')
    .map((el) => el.dataset.widget);

  /* Em tela de toque: alvos com menos de 44 px e campos com fonte abaixo de
   * 16 px (o iOS amplia a página ao focar um campo assim). */
  const toque = matchMedia('(pointer: coarse)').matches;
  const descrever = (el) => `${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join('.')}`
    + `${el.closest('[data-widget]') ? `@${el.closest('[data-widget]').dataset.widget}` : ''}`;
  const tiposDeTexto = 'input:not([type="hidden"]):not([type="radio"]):not([type="checkbox"]):not([type="range"])';
  const alvosPequenos = toque
    ? [...new Set([...document.querySelectorAll(`button, summary, select, a.botao, .marca, .nav-site a, [role="tab"], ${tiposDeTexto}`)]
      .filter((el) => visivel(el) && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height < 43.5)
      .map((el) => `${descrever(el)} (${Math.round(el.getBoundingClientRect().height)} px)`))]
    : [];
  const camposPequenos = toque
    ? [...new Set([...document.querySelectorAll(`${tiposDeTexto}, select, textarea`)]
      .filter((el) => visivel(el) && parseFloat(getComputedStyle(el).fontSize) < 16)
      .map((el) => `${descrever(el)} (${getComputedStyle(el).fontSize})`))]
    : [];

  /* Índice "Nesta aula": na margem em telas largas, dentro do Sumário nas outras. */
  const indice = document.querySelector('.indice-aula');
  const linksIndice = indice ? [...indice.querySelectorAll('a')] : [];
  const infoIndice = indice && {
    visivel: getComputedStyle(indice).display !== 'none',
    links: linksIndice.length,
    alvosOk: linksIndice.every((a) => document.getElementById(a.getAttribute('href').slice(1))),
    noMenu: document.querySelectorAll('[data-menu-secoes] a').length,
  };

  const raiz = document.documentElement;
  return {
    toque,
    alvosPequenos,
    camposPequenos,
    indice: infoIndice,
    h1: document.querySelectorAll('h1').length,
    lang: raiz.lang,
    tema: raiz.dataset.tema,
    duplicados,
    semNomeControle,
    semNomeBotao,
    semNomeLink,
    semAlt,
    referenciasQuebradas,
    errosFigura,
    carregando,
    naoIniciadas,
    transbordo: Math.max(raiz.scrollWidth, document.body.scrollWidth) - window.innerWidth,
    fonte: document.fonts.check('16px "Source Serif 4"'),
    main: Boolean(document.querySelector('main#conteudo')),
    animacoes: document.getAnimations().filter((a) => a.playState === 'running').length,
  };
}

/* ---------- Auditoria estrutural ---------- */

async function auditarPaginas(navegador, base) {
  const resumoPeso = [];
  for (const config of configs) {
    console.log(`\n== ${config.id} (${config.largura} px, ${config.tema === 'dark' ? 'escuro' : 'claro'}${config.movimento === 'reduce' ? ', movimento reduzido' : ''}) ==`);
    /* A primeira configuração mede o peso sem cache; as outras reaproveitam
     * D3, KaTeX e fontes para a auditoria andar mais rápido. */
    const medirPeso = config.id === configs[0].id;
    const pagina = await navegador.novaPagina({ ...config, cache: !medirPeso });
    for (const alvo of paginas) {
      const contexto = `${alvo.id} @ ${config.id}`;
      const antes = falhas.length;
      const inicioPagina = Date.now();
      try {
        await pagina.navegar(`${base}${alvo.caminho}`);
        await pagina.avaliar(() => document.fonts.ready.then(() => true));
        const figuras = await carregarFiguras(pagina);
        if (config.movimento === 'reduce') await esperar(300);
        const info = await pagina.avaliar(inspecionar);
        const temaEsperado = config.tema === 'dark' ? 'escuro' : 'claro';

        conferirErros(contexto, pagina);
        conferir(contexto, 'sem rolagem horizontal', info.transbordo <= 1, `${info.transbordo} px a mais`);
        conferir(contexto, 'um único h1', info.h1 === 1, String(info.h1));
        conferir(contexto, 'lang pt-BR', info.lang === 'pt-BR', info.lang);
        conferir(contexto, 'main#conteudo presente (link "pular")', info.main);
        conferir(contexto, `tema ${temaEsperado}`, info.tema === temaEsperado, info.tema);
        conferir(contexto, 'Source Serif 4 carregada', info.fonte);
        conferir(contexto, 'IDs únicos', info.duplicados.length === 0, info.duplicados.join(', '));
        conferir(contexto, 'controles com nome acessível', info.semNomeControle.length === 0, info.semNomeControle.join(' | '));
        conferir(contexto, 'botões com nome', info.semNomeBotao.length === 0, info.semNomeBotao.join(' | '));
        conferir(contexto, 'links com texto', info.semNomeLink.length === 0, info.semNomeLink.join(' | '));
        conferir(contexto, 'imagens com alt', info.semAlt === 0, String(info.semAlt));
        conferir(contexto, 'referências ARIA resolvidas', info.referenciasQuebradas.length === 0, info.referenciasQuebradas.join(', '));
        conferir(contexto, 'figuras sem erro', info.errosFigura.length === 0, info.errosFigura.join(' | '));
        conferir(contexto, 'todas as figuras iniciaram', info.naoIniciadas.length === 0, info.naoIniciadas.join(', '));
        conferir(contexto, 'nenhuma figura presa em "carregando"', info.carregando === 0, String(info.carregando));
        if (config.movimento === 'reduce') {
          conferir(contexto, 'sem animação rodando com movimento reduzido', info.animacoes === 0, String(info.animacoes));
        }
        if (config.largura < 768) {
          conferir(contexto, 'a tela se comporta como de toque', info.toque);
          conferir(contexto, 'alvos de toque com pelo menos 44 px', info.alvosPequenos.length === 0, info.alvosPequenos.slice(0, 6).join(' | '));
          conferir(contexto, 'campos com fonte de 16 px (sem zoom no iOS)', info.camposPequenos.length === 0, info.camposPequenos.join(' | '));
        }
        if (/aula-\d{2}$/.test(alvo.id)) {
          const ind = info.indice;
          if (config.largura >= 1440) {
            conferir(contexto, 'índice "Nesta aula" na margem', Boolean(ind?.visivel && ind.links >= 2 && ind.alvosOk), JSON.stringify(ind));
          } else {
            conferir(contexto, 'índice da aula dentro do Sumário', Boolean(ind && !ind.visivel && ind.links >= 2 && ind.noMenu === ind.links && ind.alvosOk), JSON.stringify(ind));
          }
        }
        const rede = pagina.resumoRede();
        if (alvo.semBibliotecas) {
          conferir(contexto, 'sem bibliotecas externas', rede.externos.length === 0, rede.externos.join(', '));
        }
        if (medirPeso) {
          resumoPeso.push({ pagina: alvo.id, figuras, pedidos: rede.total, kb: rede.bytes / 1024, externos: rede.externos.length });
        }
        if (pastaCapturas) {
          await pagina.capturar(join(pastaCapturas, `${alvo.id}-${config.id}.png`));
        }
      } catch (erro) {
        conferir(contexto, 'página abriu e foi inspecionada', false, erro.message);
      }
      const novas = falhas.length - antes;
      const segundos = ((Date.now() - inicioPagina) / 1000).toFixed(1);
      console.log(`  ${novas === 0 ? 'ok   ' : 'FALHA'} ${alvo.id.padEnd(14)} ${segundos.padStart(5)} s${novas ? ` (${novas} falha${novas > 1 ? 's' : ''})` : ''}`);
    }
    await pagina.fechar();
  }

  if (resumoPeso.length) {
    console.log(`\n== Peso das páginas (${configs[0].id}, cache desligado) ==`);
    console.log('página        figuras  pedidos      KB  externos');
    resumoPeso.forEach((r) => {
      console.log(
        `${r.pagina.padEnd(13)} ${String(r.figuras).padStart(7)} ${String(r.pedidos).padStart(8)} ${r.kb.toFixed(0).padStart(7)} ${String(r.externos).padStart(9)}`,
      );
    });
  }
}

/* ---------- Cenários de interação ---------- */

/**
 * Rola até a figura e repete até ela carregar: figuras acima dela também
 * carregam no caminho, crescem e a empurram para baixo.
 */
async function rolarAteFigura(pagina, nome, pronto) {
  for (let tentativa = 0; tentativa < 30; tentativa += 1) {
    await pagina.avaliar((n) => document.querySelector(`[data-widget="${n}"]`)?.scrollIntoView({ block: 'start' }), nome);
    await esperar(250);
    if (await pagina.avaliar(pronto)) return true;
  }
  return false;
}

async function cenarioTeclado(navegador, base) {
  const contexto = 'teclado (aula-04)';
  console.log(`\n== Cenário: ${contexto} ==`);
  const pagina = await navegador.novaPagina(CONFIGS[0]);
  await pagina.navegar(`${base}/aulas/aula-04.html`);
  await pagina.tecla('Tab');
  const primeiro = await pagina.avaliar(() => document.activeElement?.className || '');
  conferir(contexto, 'o primeiro Tab foca o link "Pular para o conteúdo"', primeiro.includes('pular'), primeiro);
  await pagina.tecla('Enter');
  await esperar(200);
  const destino = await pagina.avaliar(() => document.activeElement?.id || document.activeElement?.tagName);
  conferir(contexto, 'Enter no link leva o foco ao conteúdo', destino === 'conteudo', destino);

  await pagina.avaliar(() => document.querySelector('.menu-sumario summary').focus());
  await pagina.tecla('Enter');
  await esperar(150);
  const aberto = await pagina.avaliar(() => document.querySelector('.menu-sumario').open);
  conferir(contexto, 'Enter abre o Sumário', aberto === true);
  const itens = await pagina.avaliar(() => document.querySelectorAll('[data-menu-aulas] a').length);
  conferir(contexto, 'o Sumário lista as 14 aulas', itens === 14, String(itens));
  await pagina.tecla('Escape');
  await esperar(150);
  const fechado = await pagina.avaliar(() => ({
    aberto: document.querySelector('.menu-sumario').open,
    foco: document.activeElement?.tagName,
  }));
  conferir(contexto, 'Escape fecha o Sumário e devolve o foco', !fechado.aberto && fechado.foco === 'SUMMARY', JSON.stringify(fechado));

  const nav = await pagina.avaliar(() => [...document.querySelectorAll('.nav-aula a')].map((a) => a.getAttribute('href')));
  conferir(contexto, 'navegação anterior/próxima aponta para as Aulas 3 e 5',
    nav.length === 2 && nav[0].endsWith('aula-03.html') && nav[1].endsWith('aula-05.html'), nav.join(', '));

  await pagina.avaliar(() => document.getElementById('sec-4-3').scrollIntoView({ block: 'start', behavior: 'instant' }));
  await esperar(300);
  const marcada = await pagina.avaliar(() => document.querySelector('.indice-aula a[aria-current="location"]')?.getAttribute('href'));
  conferir(contexto, 'o índice "Nesta aula" marca a seção em leitura', marcada === '#sec-4-3', String(marcada));
  conferirErros(contexto, pagina);
  await pagina.fechar();
}

/* Funções do banco executadas na página. */
function bancoClicar(rotulo) {
  const botao = [...document.querySelectorAll('[data-widget="banco-questoes"] button')]
    .find((b) => !b.disabled && b.offsetParent !== null && (rotulo instanceof Array ? rotulo : [rotulo]).some((r) => b.textContent.trim().startsWith(r)));
  if (!botao) return false;
  botao.click();
  return true;
}

function bancoDefinir(id, valor) {
  const select = document.getElementById(id);
  select.value = valor;
  select.dispatchEvent(new Event('change', { bubbles: true }));
  return select.value;
}

async function cenarioBanco(navegador, base) {
  const contexto = 'banco de questões (aula-14)';
  console.log(`\n== Cenário: ${contexto} ==`);
  const pagina = await navegador.novaPagina(CONFIGS[0]);
  await pagina.navegar(`${base}/aulas/aula-14.html`);
  await pagina.avaliar(() => {
    localStorage.removeItem('mci.banco.v1');
    return true;
  });
  await pagina.recarregar();
  const abrirBanco = () => rolarAteFigura(
    pagina,
    'banco-questoes',
    () => document.querySelector('.banco-status')?.textContent.startsWith('Neste filtro'),
  );
  conferir(contexto, 'o banco carrega as 75 questões', Boolean(await abrirBanco())
    && (await pagina.avaliar(() => document.querySelector('.banco-status').textContent)).includes('75 questões'));

  const criterios = await pagina.avaliar(() => [...document.querySelectorAll('#banco-criterio option')].map((o) => ({ t: o.textContent, d: o.disabled })));
  conferir(contexto, 'sem histórico, "só as que errei" fica desativado', criterios[1]?.d === true && criterios[1].t.includes('(0)'), JSON.stringify(criterios[1]));

  /* Simulado: 5 questões, sempre a alternativa A. */
  await pagina.avaliar(bancoDefinir, 'banco-quantidade', '5');
  await pagina.avaliar(bancoClicar, 'Iniciar');
  let incorretas = 0;
  for (let i = 0; i < 5; i += 1) {
    await pagina.esperarQue(() => document.querySelector('.banco-sessao input[type="radio"]:not(:disabled)'));
    const rotulo = await pagina.avaliar(() => {
      document.querySelector('.banco-sessao input[type="radio"]').checked = true;
      [...document.querySelectorAll('.banco-sessao button')].find((b) => b.textContent === 'Conferir').click();
      return document.querySelector('.banco-sessao .feedback .rotulo')?.textContent;
    });
    if (rotulo === 'Incorreto') incorretas += 1;
    await pagina.avaliar(bancoClicar, ['Próxima questão', 'Ver resultado']);
  }
  const resultado = await pagina.esperarQue(() => document.querySelector('.banco-resultado')?.innerText);
  conferir(contexto, 'o simulado mostra o placar', /de 5 corretas/.test(resultado || ''), resultado?.slice(0, 80));
  conferir(contexto, 'a lista "Para revisar" mostra enunciado e resposta',
    incorretas === 0 || (await pagina.avaliar(() => document.querySelectorAll('.banco-erros .banco-erros-resposta').length)) === incorretas);
  if (incorretas > 0) {
    conferir(contexto, 'há botão para refazer as não acertadas', await pagina.avaliar(bancoClicar, 'Refazer'));
    const topo = await pagina.esperarQue(() => document.querySelector('.banco-sessao-topo .rotulo')?.textContent);
    conferir(contexto, 'a nova rodada tem só as não acertadas', topo === `Questão 1 de ${incorretas}`, topo);
    await pagina.avaliar(bancoClicar, 'Encerrar sessão');
  } else {
    await pagina.avaliar(bancoClicar, 'Novo sorteio');
  }
  const historico = await pagina.avaliar(() => document.querySelector('.banco-historico-texto').textContent);
  conferir(contexto, 'o histórico registra as 5 respostas', historico.includes('5 de 75'), historico);

  /* O histórico sobrevive à recarga. */
  await pagina.recarregar();
  await abrirBanco();
  const depois = await pagina.avaliar(() => ({
    texto: document.querySelector('.banco-historico-texto').textContent,
    erradas: document.querySelector('#banco-criterio option[value="erradas"]').textContent,
    novas: document.querySelector('#banco-criterio option[value="novas"]').textContent,
  }));
  conferir(contexto, 'o histórico persiste após recarregar', depois.texto.includes('5 de 75'), depois.texto);
  conferir(contexto, 'o filtro "só as que errei" conta as erradas', depois.erradas.includes(`(${incorretas})`), depois.erradas);
  conferir(contexto, 'o filtro "nunca respondi" desconta as respondidas', depois.novas.includes('(70)'), depois.novas);

  /* Prova: 5 questões, só 3 respondidas. */
  await pagina.avaliar(() => document.querySelector('.banco-modos [data-modo="prova"]').click());
  await pagina.avaliar(bancoDefinir, 'banco-quantidade', '5');
  await pagina.avaliar(bancoClicar, 'Iniciar');
  await pagina.esperarQue(() => document.querySelectorAll('.banco-prova-lista fieldset').length === 5);
  await pagina.avaliar(() => {
    [...document.querySelectorAll('.banco-prova-lista fieldset')].slice(0, 3).forEach((f) => {
      const input = f.querySelector('input[type="radio"]');
      input.checked = true;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });
  const contagemProva = await pagina.avaliar(() => document.querySelector('.banco-prova-rodape .banco-status').textContent);
  conferir(contexto, 'a prova conta as respondidas', contagemProva === 'Respondidas: 3 de 5.', contagemProva);
  const semFeedback = await pagina.avaliar(() => document.querySelectorAll('.banco-prova-lista .feedback').length);
  conferir(contexto, 'a prova não corrige antes da entrega', semFeedback === 0, String(semFeedback));
  await pagina.avaliar(bancoClicar, 'Entregar a prova');
  const aviso = await pagina.avaliar(() => ({
    visivel: !document.querySelector('.banco-prova-aviso').hidden,
    atalhos: document.querySelectorAll('.banco-prova-atalhos button').length,
    botao: [...document.querySelectorAll('.banco-prova-rodape button')].map((b) => b.textContent),
  }));
  conferir(contexto, 'entregar com questões em branco pede confirmação', aviso.visivel && aviso.atalhos === 2
    && aviso.botao.includes('Entregar com questões em branco'), JSON.stringify(aviso));
  await pagina.avaliar(bancoClicar, 'Entregar com questões em branco');
  const prova = await pagina.esperarQue(() => {
    const bloco = document.querySelector('.banco-prova-resultado .banco-resultado');
    if (!bloco) return null;
    return {
      texto: bloco.innerText,
      feedbacks: document.querySelectorAll('.banco-prova-lista .feedback').length,
      brancos: document.querySelectorAll('.banco-prova-lista .feedback--branco').length,
      ativos: document.querySelectorAll('.banco-prova-lista input:not(:disabled)').length,
    };
  });
  conferir(contexto, 'a prova entregue mostra o resultado', /de 5 corretas/.test(prova?.texto || ''), prova?.texto?.slice(0, 80));
  conferir(contexto, 'a prova corrige as 5 questões e marca 2 em branco', prova?.feedbacks === 5 && prova?.brancos === 2, JSON.stringify(prova && { f: prova.feedbacks, b: prova.brancos }));
  conferir(contexto, 'depois da entrega as alternativas ficam travadas', prova?.ativos === 0, String(prova?.ativos));
  await pagina.avaliar(bancoClicar, 'Novo sorteio');

  /* Flashcards: 3 acertos e 2 para revisar. */
  await pagina.avaliar(() => document.querySelector('.banco-modos [data-modo="flashcards"]').click());
  await pagina.avaliar(bancoDefinir, 'banco-quantidade', '5');
  await pagina.avaliar(bancoClicar, 'Iniciar');
  for (let i = 0; i < 5; i += 1) {
    await pagina.esperarQue(() => [...document.querySelectorAll('.banco-cartao button')].some((b) => b.textContent === 'Mostrar resposta'));
    await pagina.avaliar(bancoClicar, 'Mostrar resposta');
    await pagina.avaliar(bancoClicar, i < 3 ? 'Acertei' : 'Errei');
  }
  const cartoes = await pagina.esperarQue(() => document.querySelector('.banco-resultado')?.innerText);
  conferir(contexto, 'os flashcards registram a autoavaliação', /3 como acertados e 2 para revisar/.test(cartoes || ''), cartoes?.slice(0, 120));
  await pagina.avaliar(bancoClicar, 'Novo sorteio');

  /* Apagar o histórico exige dois cliques. */
  await pagina.avaliar(bancoClicar, 'Apagar histórico');
  const meio = await pagina.avaliar(() => document.querySelector('.banco-historico-texto').textContent);
  conferir(contexto, 'o primeiro clique não apaga o histórico', !meio.includes('nenhuma questão'), meio);
  await pagina.avaliar(bancoClicar, 'Confirmar');
  const fim = await pagina.avaliar(() => document.querySelector('.banco-historico-texto').textContent);
  conferir(contexto, 'o segundo clique apaga o histórico', fim.includes('nenhuma questão respondida'), fim);

  conferirErros(contexto, pagina);
  await pagina.fechar();
}

async function cenarioDissertativas(navegador, base) {
  const contexto = 'treino dissertativo (aula-14)';
  console.log(`\n== Cenário: ${contexto} ==`);
  const pagina = await navegador.novaPagina(CONFIGS[3]);
  await pagina.navegar(`${base}/aulas/aula-14.html`);
  await pagina.avaliar(() => {
    localStorage.removeItem('mci.dissertativas.v1');
    return true;
  });
  await pagina.recarregar();
  const abrir = () => rolarAteFigura(
    pagina,
    'treino-dissertativo',
    () => document.querySelectorAll('#diss-questao option').length > 0,
  );
  conferir(contexto, 'o treino carrega', Boolean(await abrir()));
  const inicio = await pagina.avaliar(() => ({
    questoes: document.querySelectorAll('#diss-questao option').length,
    filtros: document.querySelectorAll('#diss-filtro option').length,
    cabecalho: document.querySelector('.dissertativas-cabecalho').textContent,
  }));
  conferir(contexto, 'há 30 questões e 15 filtros', inicio.questoes === 30 && inicio.filtros === 15, JSON.stringify(inicio));

  await pagina.avaliar(() => [...document.querySelectorAll('.dissertativas button')].find((b) => b.textContent.startsWith('Comparar')).click());
  const aviso = await pagina.avaliar(() => ({
    visivel: !document.querySelector('.dissertativas-aviso').hidden,
    correcao: !document.querySelector('.dissertativas-correcao').hidden,
  }));
  conferir(contexto, 'comparar sem escrever mostra um aviso antes', aviso.visivel && !aviso.correcao, JSON.stringify(aviso));

  await pagina.avaliar(() => document.getElementById('diss-resposta').focus());
  await pagina.digitar('Confirmações mostram compatibilidade, não provam. O teste que pode refutar a hipótese é o mais informativo.');
  await esperar(600);
  const contagem = await pagina.avaliar(() => document.querySelector('.dissertativas-contagem').textContent);
  conferir(contexto, 'a contagem de palavras acompanha o texto', /^16 palavras/.test(contagem), contagem);

  await pagina.avaliar(() => [...document.querySelectorAll('.dissertativas button')].find((b) => b.textContent.startsWith('Comparar')).click());
  const correcao = await pagina.avaliar(() => ({
    visivel: !document.querySelector('.dissertativas-correcao').hidden,
    pontos: document.querySelectorAll('.dissertativas-ponto input').length,
    links: document.querySelectorAll('.dissertativas-secoes a').length,
  }));
  conferir(contexto, 'a comparação mostra os pontos e as seções', correcao.visivel && correcao.pontos >= 3 && correcao.links >= 1, JSON.stringify(correcao));
  await pagina.avaliar(() => {
    const caixas = document.querySelectorAll('.dissertativas-ponto input');
    [0, 2].forEach((i) => caixas[i].click());
  });
  const placar = await pagina.avaliar(() => document.querySelector('.dissertativas-placar').textContent);
  conferir(contexto, 'o placar conta os pontos marcados', placar.startsWith('2 de '), placar);
  const linkSecao = await pagina.avaliar(() => document.querySelector('.dissertativas-secoes a').getAttribute('href'));
  conferir(contexto, 'os links de revisão apontam para seções das aulas', /\/aulas\/aula-\d{2}\.html#sec-\d+-\d+$/.test(linkSecao), linkSecao);

  /* Rascunho e marcações persistem. */
  await pagina.recarregar();
  await abrir();
  const persistido = await pagina.avaliar(() => ({
    texto: document.getElementById('diss-resposta').value,
    opcao: document.querySelector('#diss-questao option').textContent,
    progresso: document.querySelector('.dissertativas-progresso').textContent,
  }));
  conferir(contexto, 'o rascunho persiste após recarregar', persistido.texto.startsWith('Confirmações mostram'), persistido.texto.slice(0, 40));
  conferir(contexto, 'a marcação aparece na lista de questões', / · 2\/\d$/.test(persistido.opcao), persistido.opcao);
  const cabecalhoSalvo = await pagina.avaliar(() => document.querySelector('.dissertativas-cabecalho').textContent);
  conferir(contexto, 'o cabeçalho lembra a última comparação', /última comparação: 2 de \d pontos$/.test(cabecalhoSalvo), cabecalhoSalvo);
  conferir(contexto, 'o progresso conta a questão comparada', persistido.progresso.includes('1 de 30'), persistido.progresso);

  /* Filtro por aula inclui as integradoras. */
  await pagina.avaliar(bancoDefinir, 'diss-filtro', '4');
  const filtradas = await pagina.avaliar(() => [...document.querySelectorAll('#diss-questao option')].map((o) => o.value));
  conferir(contexto, 'o filtro da Aula 4 traz 3 questões (uma integradora)', filtradas.length === 3 && filtradas.includes('int-erro-padrao'), filtradas.join(', '));
  await pagina.avaliar(() => [...document.querySelectorAll('.dissertativas button')].find((b) => b.textContent === 'Próxima').click());
  await pagina.avaliar(() => [...document.querySelectorAll('.dissertativas button')].find((b) => b.textContent === 'Próxima').click());
  const fimLista = await pagina.avaliar(() => ({
    cabecalho: document.querySelector('.dissertativas-cabecalho').textContent,
    proximaDesativada: [...document.querySelectorAll('.dissertativas button')].find((b) => b.textContent === 'Próxima').disabled,
  }));
  conferir(contexto, '"Próxima" percorre a lista e desativa no fim', fimLista.cabecalho.startsWith('Questão 3 de 3') && fimLista.proximaDesativada, JSON.stringify(fimLista));

  const transbordo = await pagina.avaliar(() => document.documentElement.scrollWidth - window.innerWidth);
  conferir(contexto, 'sem rolagem horizontal em 360 px', transbordo <= 1, `${transbordo} px`);
  conferirErros(contexto, pagina);
  await pagina.fechar();
}

async function cenarioWebR(navegador, base, { caminho = '/aulas/aula-13.html', rotulo = 'aula-13', exercicios = 5 } = {}) {
  const contexto = `console R (${rotulo})`;
  console.log(`\n== Cenário: ${contexto} (pode levar alguns minutos) ==`);
  const pagina = await navegador.novaPagina(CONFIGS[0]);
  await pagina.navegar(`${base}${caminho}`);
  await pagina.avaliar(() => document.querySelector('[data-widget="console-r"]').scrollIntoView());
  await pagina.esperarQue(() => [...document.querySelectorAll('[data-widget="console-r"] .botao')].some((b) => b.textContent.includes('iniciar R')));
  await pagina.avaliar(() => [...document.querySelectorAll('[data-widget="console-r"] .botao')].find((b) => b.textContent.includes('iniciar R')).click());
  const pronto = await pagina.esperarQue(
    () => document.querySelector('.console-status')?.textContent.includes('R pronto'),
    { limite: 360000, intervalo: 1000 },
  );
  if (!conferir(contexto, 'o webR inicia', Boolean(pronto))) {
    await pagina.fechar();
    return;
  }
  for (let i = 0; i < exercicios; i += 1) {
    await pagina.avaliar((n) => {
      const entradas = [...document.querySelectorAll('[data-widget="console-r"] .opcao input')];
      entradas[n].checked = true;
      entradas[n].dispatchEvent(new Event('change', { bubbles: true }));
      document.querySelector('.r-feedback')?.setAttribute('hidden', '');
    }, i);
    await esperar(300);
    await pagina.avaliar(() => [...document.querySelectorAll('[data-widget="console-r"] .botao')].find((b) => b.textContent.includes('executar e conferir')).click());
    const retorno = await pagina.esperarQue(() => {
      const f = document.querySelector('.r-feedback');
      return f && !f.hidden && f.textContent.trim();
    }, { limite: 120000, intervalo: 500 });
    conferir(contexto, `exercício ${i + 1} dá "Correto"`, /^Correto/.test(retorno || ''), (retorno || 'sem retorno').slice(0, 80));
  }
  conferirErros(contexto, pagina);
  await pagina.fechar();
}

/* Figuras de Metodologia Científica II: uma interação em cada figura nova. */
async function abrirFigura(pagina, base, caminho, nome) {
  await pagina.navegar(`${base}${caminho}`);
  return rolarAteFigura(pagina, nome, (n) => {
    const el = document.querySelector(`[data-widget="${n}"]`);
    return el && el.dataset.carregando === 'sim' && !el.querySelector('.widget-carregando') && el.children.length > 0;
  });
}

function mudarSlider(id, valor) {
  const input = document.getElementById(id);
  input.value = String(valor);
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
  return true;
}

function leituraDe(figura, rotulo) {
  const itens = [...document.querySelectorAll(`[data-widget="${figura}"] .leitura-item`)];
  const item = itens.find((i) => i.querySelector('.leitura-rotulo')?.textContent.trim() === rotulo);
  return item ? item.querySelector('.leitura-valor').textContent.trim() : null;
}

async function cenarioMc2(navegador, base) {
  const contexto = 'figuras de MC II';
  console.log(`\n== Cenário: ${contexto} ==`);
  const pagina = await navegador.novaPagina(CONFIGS[0]);

  await abrirFigura(pagina, base, '/mc2/aulas/aula-02.html', 'risco-absoluto');
  const nnt = await pagina.avaliar(() => {
    const raiz = document.querySelector('[data-widget="risco-absoluto"]');
    const botao = (texto) => [...raiz.querySelectorAll('.nnt-atalhos button')].find((b) => b.textContent.trim() === texto);
    const ler = () =>
      [...raiz.querySelectorAll('.leitura-item')]
        .find((i) => i.querySelector('.leitura-rotulo')?.textContent.trim() === 'NNT')
        ?.querySelector('.leitura-valor').textContent.trim();
    botao('0,5% → 0,3%').click();
    const baixo = ler();
    botao('10% → 6%').click();
    return { alto: ler(), baixo, evitados: raiz.querySelectorAll('.nnt-grafico circle.nnt-evitado').length };
  });
  conferir(contexto, 'NNT: 25 partindo de 10% e 500 partindo de 0,5%', nnt?.alto === '25' && nnt?.baixo === '500', JSON.stringify(nnt));
  conferir(contexto, 'NNT: 40 eventos evitados marcados em 1.000 pessoas', nnt?.evitados === 40, JSON.stringify(nnt));

  await abrirFigura(pagina, base, '/mc2/aulas/aula-02.html', 'leitura-critica');
  const placar = await pagina.avaliar(() => {
    document.querySelectorAll('[data-widget="leitura-critica"] input[value="problema"]').forEach((i) => { i.checked = true; });
    [...document.querySelectorAll('[data-widget="leitura-critica"] .botao')].find((b) => b.textContent.includes('Conferir')).click();
    return document.querySelector('.leitura-placar')?.textContent;
  });
  conferir(contexto, 'leitura crítica: “problema” em tudo acerta 8 de 11', /8 de 11 itens/.test(placar || ''), placar);

  await abrirFigura(pagina, base, '/mc2/aulas/aula-03.html', 'criterios-finer');
  const finer = await pagina.avaliar(() => {
    const primeira = document.querySelector('[data-widget="criterios-finer"] .questao');
    [...primeira.querySelectorAll('.alternativa')].find((a) => a.textContent.includes('Factível')).querySelector('input').checked = true;
    [...primeira.querySelectorAll('.botao')].find((b) => b.textContent.includes('Conferir')).click();
    return primeira.querySelector('.feedback .rotulo')?.textContent;
  });
  conferir(contexto, 'FINER: a primeira pergunta falha em “Factível”', finer === 'Correto', finer);

  await abrirFigura(pagina, base, '/mc2/aulas/aula-05.html', 'concordancia-kappa');
  await pagina.avaliar(mudarSlider, 'kappa-prevalencia', 10);
  const kappa = await pagina.avaliar(leituraDe, 'concordancia-kappa', 'Kappa');
  conferir(contexto, 'kappa cai para 0,44 com 10% de positivos', kappa === '0,44', kappa);

  await abrirFigura(pagina, base, '/mc2/aulas/aula-07.html', 'valor-p');
  const p20 = await pagina.avaliar(leituraDe, 'valor-p', 'Valor p');
  await pagina.avaliar(mudarSlider, 'valor-p-n', 100);
  const p100 = await pagina.avaliar(leituraDe, 'valor-p', 'Valor p');
  const decisao = await pagina.avaliar(leituraDe, 'valor-p', 'Decisão com alfa de 0,05');
  conferir(contexto, 'valor p: 0,29 com 20 por grupo e 0,018 com 100', p20 === '0,29' && p100 === '0,018', `${p20} | ${p100}`);
  conferir(contexto, 'valor p: com 100 por grupo, H₀ é rejeitada', decisao === 'rejeita H₀', decisao);

  await abrirFigura(pagina, base, '/mc2/aulas/aula-07.html', 'poder-estatistico');
  await pagina.avaliar(mudarSlider, 'poder-n', 140);
  const poder = await pagina.avaliar(leituraDe, 'poder-estatistico', 'Poder');
  conferir(contexto, 'poder perto de 80% com 140 por grupo', /^79,|^80,/.test(poder || ''), poder);

  await abrirFigura(pagina, base, '/mc2/aulas/aula-07.html', 'cobertura-ic');
  await pagina.avaliar(() => [...document.querySelectorAll('[data-widget="cobertura-ic"] .botao')].find((b) => b.textContent.includes('Sortear mais')).click());
  const acumulado = await pagina.avaliar(leituraDe, 'cobertura-ic', 'Acumulado');
  conferir(contexto, 'cobertura acumula dois lotes (200 intervalos)', / de 200$/.test(acumulado || ''), acumulado);

  await abrirFigura(pagina, base, '/mc2/aulas/aula-08.html', 'comparar-proporcoes');
  const aviso = await pagina.avaliar(() => {
    const campos = [...document.querySelectorAll('[data-widget="comparar-proporcoes"] input[type="number"]')];
    [6, 12, 2, 12].forEach((v, i) => {
      campos[i].value = String(v);
      campos[i].dispatchEvent(new Event('change', { bubbles: true }));
    });
    return document.querySelector('[data-widget="comparar-proporcoes"] .controles .nota-controlo')?.textContent;
  });
  conferir(contexto, 'proporções: 6/12 × 2/12 pede o teste de Fisher', /Fisher/.test(aviso || ''), aviso);

  await abrirFigura(pagina, base, '/mc2/aulas/aula-09.html', 'terminologias');
  const loinc = await pagina.avaliar(() => {
    const entrada = [...document.querySelectorAll('[data-widget="terminologias"] .opcao input')].find((i) => i.value === 'glicemia');
    entrada.checked = true;
    entrada.dispatchEvent(new Event('change', { bubbles: true }));
    return document.querySelector('.terminologias-tabela tbody').textContent;
  });
  conferir(contexto, 'terminologias: glicemia de jejum mostra o LOINC 1558-6', /1558-6/.test(loinc || ''), (loinc || '').slice(0, 80));

  conferirErros(contexto, pagina);
  await pagina.fechar();
}

/* Revisão de MC II (Aula 10): mapa, banco, glossário e treino lidos da configuração
 * da disciplina, com histórico e rascunhos separados dos de MC I. */
async function cenarioRevisaoMc2(navegador, base) {
  const contexto = 'revisão de MC II (mc2-aula-10)';
  console.log(`\n== Cenário: ${contexto} ==`);
  const pagina = await navegador.novaPagina(CONFIGS[0]);
  await pagina.navegar(`${base}/mc2/aulas/aula-10.html`);
  await pagina.avaliar(() => {
    ['mci.banco.v1', 'mci.dissertativas.v1', 'mci.banco.mc2.v1', 'mci.dissertativas.mc2.v1'].forEach((k) => localStorage.removeItem(k));
    return true;
  });
  await pagina.recarregar();

  const daMc2 = (href) => /^\/mc2\/aulas\/aula-0[1-9]\.html$/.test(new URL(href).pathname) && /^#sec-\d+-\d+$/.test(new URL(href).hash);

  await rolarAteFigura(pagina, 'mapa-conceitual', () => document.querySelectorAll('.mapa-ramo').length > 0);
  const mapa = await pagina.avaliar(() => ({
    rotulo: document.querySelector('.mapa-centro .rotulo')?.textContent.trim(),
    ramos: document.querySelectorAll('.mapa-ramo').length,
    links: [...document.querySelectorAll('.mapa-lista a')].map((a) => a.href),
  }));
  conferir(contexto, 'mapa de MC II com 7 ramos e 45 ligações para as aulas da disciplina',
    mapa.rotulo === 'Metodologia Científica II' && mapa.ramos === 7 && mapa.links.length === 45 && mapa.links.every(daMc2),
    JSON.stringify({ rotulo: mapa.rotulo, ramos: mapa.ramos, links: mapa.links.length, fora: mapa.links.filter((h) => !daMc2(h)).slice(0, 3) }));

  const bancoPronto = await rolarAteFigura(
    pagina,
    'banco-questoes',
    () => document.querySelector('.banco-status')?.textContent.startsWith('Neste filtro'),
  );
  const banco = await pagina.avaliar(() => ({
    status: document.querySelector('.banco-status').textContent,
    aulas: [...document.querySelectorAll('#banco-filtro option')].map((o) => o.textContent),
  }));
  conferir(contexto, 'o banco reúne as 54 questões das nove aulas',
    Boolean(bancoPronto) && banco.status.includes('54 questões') && banco.aulas.length === 10
      && banco.aulas[1] === 'Aula 1 — Gráficos e tabelas (6)' && banco.aulas[9].startsWith('Aula 9 — Terminologias'),
    JSON.stringify(banco).slice(0, 240));

  /* Simulado curto: 5 questões, sempre a primeira alternativa. */
  await pagina.avaliar(bancoDefinir, 'banco-quantidade', '5');
  await pagina.avaliar(bancoClicar, 'Iniciar');
  for (let i = 0; i < 5; i += 1) {
    await pagina.esperarQue(() => document.querySelector('.banco-sessao input[type="radio"]:not(:disabled)'));
    await pagina.avaliar(() => {
      document.querySelector('.banco-sessao input[type="radio"]').checked = true;
      [...document.querySelectorAll('.banco-sessao button')].find((b) => b.textContent === 'Conferir').click();
      return true;
    });
    await pagina.avaliar(bancoClicar, ['Próxima questão', 'Ver resultado']);
  }
  await pagina.esperarQue(() => document.querySelector('.banco-resultado')?.innerText);
  await pagina.avaliar(bancoClicar, ['Novo sorteio', 'Encerrar sessão']);
  const historico = await pagina.avaliar(() => document.querySelector('.banco-historico-texto').textContent);
  conferir(contexto, 'o histórico de MC II conta 5 de 54', historico.includes('5 de 54'), historico);

  await rolarAteFigura(pagina, 'glossario', () => document.querySelectorAll('.glossario-item').length > 0);
  const glossario = await pagina.avaliar(() => ({
    termos: document.querySelectorAll('.glossario-item').length,
    exemplo: document.getElementById('glossario-busca').placeholder,
    links: [...document.querySelectorAll('.glossario-fonte a')].map((a) => a.href),
  }));
  conferir(contexto, 'glossário de MC II com 90 termos e links para as aulas da disciplina',
    glossario.termos === 90 && glossario.exemplo === 'Ex.: kappa, poder, LOINC' && glossario.links.length === 90 && glossario.links.every(daMc2),
    JSON.stringify({ termos: glossario.termos, exemplo: glossario.exemplo, links: glossario.links.length, fora: glossario.links.filter((h) => !daMc2(h)).slice(0, 3) }));
  await pagina.avaliar(() => document.getElementById('glossario-busca').focus());
  await pagina.digitar('kappa');
  await esperar(400);
  const busca = await pagina.avaliar(() => [...document.querySelectorAll('.glossario-termo')].map((t) => t.textContent));
  conferir(contexto, 'a busca por "kappa" filtra o glossário', busca.length > 0 && busca.length < 90, busca.join(', ').slice(0, 120));

  await rolarAteFigura(pagina, 'treino-dissertativo', () => document.querySelectorAll('#diss-questao option').length > 0);
  const treino = await pagina.avaliar(() => ({
    questoes: document.querySelectorAll('#diss-questao option').length,
    filtros: [...document.querySelectorAll('#diss-filtro option')].map((o) => o.textContent),
  }));
  conferir(contexto, 'o treino tem 22 questões e 11 filtros (todas, nove aulas e integração)',
    treino.questoes === 22 && treino.filtros.length === 11 && treino.filtros[10] === 'Integração entre aulas (4)',
    JSON.stringify({ questoes: treino.questoes, filtros: treino.filtros.length, ultimo: treino.filtros.at(-1) }));
  await pagina.avaliar(() => document.getElementById('diss-resposta').focus());
  await pagina.digitar('A Tabela 1 descreve os grupos no início do estudo.');
  await esperar(600);
  await pagina.avaliar(() => [...document.querySelectorAll('.dissertativas button')].find((b) => b.textContent.startsWith('Comparar')).click());
  const secoes = await pagina.avaliar(() => [...document.querySelectorAll('.dissertativas-secoes a')].map((a) => a.href));
  conferir(contexto, 'as seções indicadas no treino são de aulas de MC II', secoes.length > 0 && secoes.every(daMc2), secoes.slice(0, 3).join(' '));

  const chaves = await pagina.avaliar(() => ({
    bancoMc1: localStorage.getItem('mci.banco.v1'),
    dissertativasMc1: localStorage.getItem('mci.dissertativas.v1'),
    bancoMc2: Boolean(localStorage.getItem('mci.banco.mc2.v1')),
    dissertativasMc2: Boolean(localStorage.getItem('mci.dissertativas.mc2.v1')),
  }));
  conferir(contexto, 'histórico e rascunhos de MC II ficam separados dos de MC I',
    chaves.bancoMc1 === null && chaves.dissertativasMc1 === null && chaves.bancoMc2 && chaves.dissertativasMc2,
    JSON.stringify(chaves));

  conferirErros(contexto, pagina);
  await pagina.fechar();
}

/* Capa comum: as duas disciplinas preenchidas e o endereço antigo de MC II levando a ela. */
async function cenarioCapa(navegador, base) {
  const contexto = 'capa comum';
  console.log(`\n== Cenário: ${contexto} ==`);
  const pagina = await navegador.novaPagina(CONFIGS[0]);

  await pagina.navegar(`${base}/index.html`);
  const capa = await pagina.esperarQue(() => {
    const parte = (id) => {
      const secao = document.getElementById(id);
      return {
        aulas: secao.querySelectorAll('[data-sumario-aulas] a.sumario-link').length,
        status: secao.querySelectorAll('[data-sumario-aulas] .sumario-status').length,
        rotulo: secao.querySelector('.rotulo')?.textContent.trim(),
        ultima: [...secao.querySelectorAll('[data-sumario-aulas] .sumario-titulo')].pop()?.textContent.trim(),
      };
    };
    const mc1 = parte('mc1');
    const mc2 = parte('mc2');
    if (!mc1.aulas || !mc2.aulas) return null;
    return {
      mc1,
      mc2,
      marca: document.querySelector('.marca-titulo')?.textContent.trim(),
      linksCronograma: document.querySelectorAll('a[href*="cronograma"]').length,
      termos: (document.body.innerText.match(/cronograma|semestre|feriado|avaliaç(ão|ões)/gi) || []).join(', '),
    };
  });
  conferir(contexto, 'MC I com 14 aulas na capa, a última de revisão',
    capa?.mc1.aulas === 14 && capa?.mc1.status === 14 && capa?.mc1.rotulo === '14 aulas' && capa?.mc1.ultima === 'Revisão',
    JSON.stringify(capa?.mc1));
  conferir(contexto, 'MC II com 10 aulas na capa, a última de revisão',
    capa?.mc2.aulas === 10 && capa?.mc2.status === 10 && capa?.mc2.rotulo === '10 aulas' && capa?.mc2.ultima === 'Revisão',
    JSON.stringify(capa?.mc2));
  conferir(contexto, 'a capa não traz cronograma, semestre nem avaliações',
    capa?.linksCronograma === 0 && capa?.termos === '', `${capa?.linksCronograma} link(s); ${capa?.termos}`);
  conferir(contexto, 'nome do material no cabeçalho', capa?.marca === 'Metodologia Científica', capa?.marca);
  conferirErros(contexto, pagina);

  /* O endereço antigo da capa de MC II leva à seção dela na capa comum. */
  await pagina.navegar(`${base}/mc2/index.html`);
  let destino = null;
  for (let tentativa = 0; tentativa < 40 && !destino; tentativa += 1) {
    try {
      destino = await pagina.avaliar(() =>
        document.querySelectorAll('#mc2 a.sumario-link').length === 10 ? location.pathname + location.hash : null,
      );
    } catch {
      /* a página está trocando de endereço */
    }
    if (!destino) await esperar(250);
  }
  conferir(contexto, 'mc2/ leva à seção de MC II na capa comum', destino === '/index.html#mc2', destino || 'sem redirecionamento');

  /* Nas aulas, o cabeçalho traz o nome do material; o menu e o rótulo, a disciplina. */
  await pagina.navegar(`${base}/mc2/aulas/aula-01.html`);
  const nomes = await pagina.esperarQue(() => {
    const marca = document.querySelector('.marca-titulo')?.textContent.trim();
    const menu = document.querySelector('.menu-painel-titulo:not(.menu-secoes-titulo)')?.textContent.trim();
    const rotulo = document.querySelector('.cabecalho-aula .rotulo')?.textContent.trim();
    return marca && menu ? { marca, menu, rotulo } : null;
  });
  conferir(
    contexto,
    'aula de MC II: material no cabeçalho, disciplina no menu e no rótulo',
    nomes?.marca === 'Metodologia Científica' && nomes?.menu === 'Metodologia Científica II' && nomes?.rotulo === 'Metodologia Científica II · Aula 1',
    JSON.stringify(nomes),
  );
  conferirErros(contexto, pagina);
  await pagina.fechar();
}

/* Construtor de gráfico (Aula 10): a revisão acompanha os dados, o tipo e os ajustes. */
function construtorClicar(texto) {
  const raiz = document.querySelector('[data-widget="construtor-grafico"]');
  const rotulo = [...raiz.querySelectorAll('label')].find((l) => l.textContent.trim() === texto);
  rotulo.querySelector('input').click();
  return true;
}

function construtorRevisao() {
  const raiz = document.querySelector('[data-widget="construtor-grafico"]');
  const estados = {};
  raiz.querySelectorAll('.cg-item').forEach((li) => {
    estados[li.querySelector('.cg-texto strong').textContent.trim().replace(/\.$/, '')] = li.dataset.estado;
  });
  return {
    resumo: raiz.querySelector('.cg-resumo').textContent.replace(/^Revisão\.\s*/, '').trim(),
    titulo: raiz.querySelector('.cg-titulo').textContent.trim(),
    estados,
  };
}

async function cenarioConstrutor(navegador, base) {
  const contexto = 'construtor de gráfico';
  console.log(`\n== Cenário: ${contexto} ==`);
  const pagina = await navegador.novaPagina(CONFIGS[0]);
  await abrirFigura(pagina, base, '/aulas/aula-10.html', 'construtor-grafico');

  let revisao = await pagina.avaliar(construtorRevisao);
  conferir(contexto, 'começa com quatro itens a melhorar', revisao.resumo === '4 itens podem melhorar.', revisao.resumo);

  for (const ajuste of ['Ordenar por valor', 'Rótulos nos dados', 'Título que responde à pergunta', 'Cor de destaque']) {
    await pagina.avaliar(construtorClicar, ajuste);
  }
  revisao = await pagina.avaliar(construtorRevisao);
  conferir(
    contexto,
    'vacinação com todos os ajustes: tudo adequado e título que responde',
    revisao.resumo === 'Tudo adequado para esta pergunta.' && revisao.titulo === 'Três bairros estão abaixo da meta de 95%',
    `${revisao.resumo} | ${revisao.titulo}`,
  );

  await pagina.avaliar(construtorClicar, 'Dengue por mês');
  revisao = await pagina.avaliar(construtorRevisao);
  conferir(contexto, 'dengue ordenada por valor: a ordem pede revisão', revisao.estados.Ordem === 'revisar', JSON.stringify(revisao.estados));

  await pagina.avaliar(construtorClicar, 'Ordenar por valor');
  revisao = await pagina.avaliar(construtorRevisao);
  conferir(contexto, 'dengue na ordem do calendário: tudo adequado', revisao.resumo === 'Tudo adequado para esta pergunta.', revisao.resumo);

  await pagina.avaliar(construtorClicar, 'Pizza');
  revisao = await pagina.avaliar(construtorRevisao);
  conferir(contexto, 'dengue em pizza: a forma pede revisão', revisao.estados.Forma === 'revisar', JSON.stringify(revisao.estados));

  conferirErros(contexto, pagina);
  await pagina.fechar();
}

/* ---------- Execução ---------- */

const inicio = Date.now();
const servidor = await iniciarServidor();
let navegador;
try {
  navegador = await Navegador.abrir({ executavel: opcao('--chrome'), cabecaVisivel: marcado('--visivel') });
} catch (erro) {
  console.error(erro.message);
  await servidor.fechar();
  process.exit(2);
}

/* Ctrl+C fecha o Chrome e apaga o perfil temporário antes de sair. */
let encerrando = false;
['SIGINT', 'SIGTERM'].forEach((sinal) => {
  process.on(sinal, async () => {
    if (encerrando) return;
    encerrando = true;
    console.log('\nInterrompido; fechando o Chrome.');
    await navegador.fechar();
    await servidor.fechar();
    process.exit(130);
  });
});

console.log(`Auditoria de navegador — servidor em ${servidor.url}`);
try {
  if (!marcado('--so-cenarios')) await auditarPaginas(navegador, servidor.url);
  if (!marcado('--sem-cenarios')) {
    const incluir = (id) => !filtroPaginas || filtroPaginas.includes(id);
    if (incluir('aula-04')) await cenarioTeclado(navegador, servidor.url);
    if (incluir('capa')) await cenarioCapa(navegador, servidor.url);
    if (incluir('aula-10')) await cenarioConstrutor(navegador, servidor.url);
    if (incluir('aula-14')) {
      await cenarioBanco(navegador, servidor.url);
      await cenarioDissertativas(navegador, servidor.url);
    }
    if (incluir('mc2-aula-07')) await cenarioMc2(navegador, servidor.url);
    if (incluir('mc2-aula-10')) await cenarioRevisaoMc2(navegador, servidor.url);
    if (marcado('--webr') && incluir('aula-13')) await cenarioWebR(navegador, servidor.url);
    if (marcado('--webr') && incluir('mc2-aula-08')) {
      await cenarioWebR(navegador, servidor.url, { caminho: '/mc2/aulas/aula-08.html', rotulo: 'mc2-aula-08', exercicios: 6 });
    }
  }
} catch (erro) {
  conferir('execução', 'auditoria terminou sem exceção', false, erro.stack || erro.message);
} finally {
  await navegador.fechar();
  await servidor.fechar();
}

const segundos = Math.round((Date.now() - inicio) / 1000);
console.log(`\n${verificacoes} verificações em ${segundos} s.`);
if (falhas.length) {
  console.log(`${falhas.length} falha(s):`);
  falhas.forEach((f) => console.log(`  - ${f}`));
  process.exit(1);
}
console.log('Nenhuma falha encontrada.');
process.exit(0);
