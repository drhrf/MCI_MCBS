/* _navegador.mjs — peças internas da auditoria de navegador.
 *
 * Um servidor estático para a raiz do site e um cliente mínimo do protocolo
 * de depuração do Chrome (CDP), sem dependências: usa só a biblioteca padrão
 * do Node 22+ (fetch, WebSocket, http). Não é um script: é importado por
 * tools/auditoria_navegador.mjs. O prefixo _ segue a convenção dos helpers
 * internos dos widgets.
 */

import { spawn } from 'node:child_process';
import http from 'node:http';
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

/** Espera a promessa ou o limite, o que vier antes, sem deixar timer pendente. */
function comLimite(promessa, ms) {
  let timer;
  const limite = new Promise((r) => {
    timer = setTimeout(r, ms);
  });
  return Promise.race([promessa, limite]).finally(() => clearTimeout(timer));
}

/* ---------- Servidor estático ---------- */

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/plain; charset=utf-8',
  '': 'text/plain; charset=utf-8',
};

/**
 * Serve a raiz do site em 127.0.0.1, como o GitHub Pages faria (pastas
 * resolvem para index.html). Devolve { url, fechar() }.
 */
export function iniciarServidor({ raiz = RAIZ, porta = 0 } = {}) {
  const servidor = http.createServer((pedido, resposta) => {
    try {
      const caminho = decodeURIComponent(new URL(pedido.url, 'http://x').pathname);
      let arquivo = resolve(raiz, `.${caminho}`);
      if (arquivo !== raiz && !arquivo.startsWith(raiz + sep)) {
        resposta.writeHead(403).end('Proibido');
        return;
      }
      if (existsSync(arquivo) && statSync(arquivo).isDirectory()) {
        if (!caminho.endsWith('/')) {
          resposta.writeHead(301, { Location: `${caminho}/` }).end();
          return;
        }
        arquivo = join(arquivo, 'index.html');
      }
      if (!existsSync(arquivo) || !statSync(arquivo).isFile()) {
        resposta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Não encontrado');
        return;
      }
      resposta.writeHead(200, {
        'Content-Type': TIPOS[extname(arquivo).toLowerCase()] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      createReadStream(arquivo).pipe(resposta);
    } catch (erro) {
      resposta.writeHead(400).end('Pedido inválido');
    }
  });
  return new Promise((ok, falha) => {
    servidor.once('error', falha);
    servidor.listen(porta, '127.0.0.1', () => {
      const { port } = servidor.address();
      ok({
        url: `http://127.0.0.1:${port}`,
        fechar: () => new Promise((fim) => servidor.close(() => fim())),
      });
    });
  });
}

/* ---------- Chrome ---------- */

/** Caminho do Chrome: variável CHROME ou locais comuns em macOS, Linux e Windows. */
export function caminhoChrome() {
  const candidatos = [
    process.env.CHROME,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].filter(Boolean);
  return candidatos.find((c) => existsSync(c)) || null;
}

class ClienteCDP {
  constructor(socket) {
    this.socket = socket;
    this.proximoId = 1;
    this.pendentes = new Map();
    this.ouvintes = new Set();
    socket.addEventListener('message', (evento) => {
      const mensagem = JSON.parse(typeof evento.data === 'string' ? evento.data : evento.data.toString());
      if (mensagem.id && this.pendentes.has(mensagem.id)) {
        const { ok, falha, metodo } = this.pendentes.get(mensagem.id);
        this.pendentes.delete(mensagem.id);
        if (mensagem.error) falha(new Error(`${metodo}: ${mensagem.error.message}`));
        else ok(mensagem.result);
        return;
      }
      if (mensagem.method) this.ouvintes.forEach((fn) => fn(mensagem));
    });
  }

  static conectar(url) {
    return new Promise((ok, falha) => {
      const socket = new WebSocket(url);
      socket.addEventListener('open', () => ok(new ClienteCDP(socket)), { once: true });
      socket.addEventListener('error', () => falha(new Error(`Não foi possível conectar ao Chrome em ${url}`)), { once: true });
    });
  }

  enviar(metodo, params = {}, sessionId) {
    const id = this.proximoId;
    this.proximoId += 1;
    const mensagem = { id, method: metodo, params };
    if (sessionId) mensagem.sessionId = sessionId;
    return new Promise((ok, falha) => {
      this.pendentes.set(id, { ok, falha, metodo });
      this.socket.send(JSON.stringify(mensagem));
    });
  }

  ouvir(fn) {
    this.ouvintes.add(fn);
    return () => this.ouvintes.delete(fn);
  }

  fechar() {
    try {
      this.socket.close();
    } catch (e) {
      /* já fechado */
    }
  }
}

export class Navegador {
  static async abrir({ executavel = caminhoChrome(), cabecaVisivel = false } = {}) {
    if (typeof WebSocket !== 'function') {
      throw new Error('Este script precisa do Node 22 ou mais recente (WebSocket nativo).');
    }
    if (!executavel) {
      throw new Error('Chrome não encontrado. Indique o caminho com CHROME=/caminho/do/chrome ou --chrome.');
    }
    const perfil = mkdtempSync(join(tmpdir(), 'mci-chrome-'));
    const argumentos = [
      '--remote-debugging-port=0',
      `--user-data-dir=${perfil}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-sync',
      '--disable-component-update',
      '--hide-scrollbars',
      '--mute-audio',
      '--lang=pt-BR',
      'about:blank',
    ];
    if (!cabecaVisivel) argumentos.unshift('--headless=new');
    const processo = spawn(executavel, argumentos, { stdio: ['ignore', 'ignore', 'pipe'] });
    const ws = await new Promise((ok, falha) => {
      let acumulado = '';
      const limite = setTimeout(() => falha(new Error('O Chrome não respondeu em 30 s.')), 30000);
      processo.stderr.on('data', (pedaco) => {
        /* Depois do endereço, a saída só é consumida (para o pipe não encher). */
        if (acumulado === null) return;
        acumulado += pedaco.toString();
        const achado = acumulado.match(/DevTools listening on (ws:\/\/\S+)/);
        if (achado) {
          acumulado = null;
          clearTimeout(limite);
          ok(achado[1]);
        }
      });
      processo.once('exit', (codigo) => {
        clearTimeout(limite);
        falha(new Error(`O Chrome encerrou ao iniciar (código ${codigo}).`));
      });
    });
    const cdp = await ClienteCDP.conectar(ws);
    return new Navegador(cdp, processo, perfil);
  }

  constructor(cdp, processo, perfil) {
    this.cdp = cdp;
    this.processo = processo;
    this.perfil = perfil;
  }

  async novaPagina(opcoes = {}) {
    const { targetId } = await this.cdp.enviar('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await this.cdp.enviar('Target.attachToTarget', { targetId, flatten: true });
    const pagina = new Pagina(this.cdp, targetId, sessionId);
    await pagina.iniciar(opcoes);
    return pagina;
  }

  async fechar() {
    try {
      await this.cdp.enviar('Browser.close');
    } catch (e) {
      /* o processo pode já ter saído */
    }
    this.cdp.fechar();
    await new Promise((ok) => {
      if (this.processo.exitCode !== null) {
        ok();
        return;
      }
      const forcar = setTimeout(() => {
        this.processo.kill('SIGKILL');
        ok();
      }, 5000);
      this.processo.once('exit', () => {
        clearTimeout(forcar);
        ok();
      });
    });
    try {
      rmSync(this.perfil, { recursive: true, force: true });
    } catch (e) {
      /* pasta temporária; o sistema limpa depois */
    }
  }
}

export class Pagina {
  constructor(cdp, targetId, sessionId) {
    this.cdp = cdp;
    this.targetId = targetId;
    this.sessionId = sessionId;
    this.erros = [];
    this.falhasRede = [];
    this.pedidos = new Map();
    this.emVoo = new Set();
    this.ultimoMovimentoRede = Date.now();
    this.esperasCarga = [];
    this.desligar = cdp.ouvir((m) => {
      if (m.sessionId === this.sessionId) this.tratar(m);
    });
  }

  enviar(metodo, params = {}) {
    return this.cdp.enviar(metodo, params, this.sessionId);
  }

  tratar({ method, params }) {
    switch (method) {
      case 'Runtime.exceptionThrown': {
        const detalhe = params.exceptionDetails;
        this.erros.push(`exceção: ${detalhe.exception?.description || detalhe.text}`);
        break;
      }
      case 'Runtime.consoleAPICalled':
        if (params.type === 'error' || params.type === 'assert') {
          const texto = params.args.map((a) => a.value ?? a.description ?? '').join(' ');
          this.erros.push(`console: ${texto}`);
        }
        break;
      case 'Log.entryAdded':
        if (params.entry.level === 'error') {
          this.erros.push(`log: ${params.entry.text}${params.entry.url ? ` (${params.entry.url})` : ''}`);
        }
        break;
      case 'Network.requestWillBeSent':
        this.emVoo.add(params.requestId);
        this.ultimoMovimentoRede = Date.now();
        this.pedidos.set(params.requestId, { url: params.request.url, bytes: 0, status: null });
        break;
      case 'Network.responseReceived': {
        const pedido = this.pedidos.get(params.requestId);
        if (pedido) pedido.status = params.response.status;
        if (params.response.status >= 400) {
          this.falhasRede.push(`${params.response.status} ${params.response.url}`);
        }
        break;
      }
      case 'Network.loadingFinished': {
        const pedido = this.pedidos.get(params.requestId);
        if (pedido) pedido.bytes = params.encodedDataLength;
        this.emVoo.delete(params.requestId);
        this.ultimoMovimentoRede = Date.now();
        break;
      }
      case 'Network.loadingFailed': {
        this.emVoo.delete(params.requestId);
        this.ultimoMovimentoRede = Date.now();
        if (params.errorText !== 'net::ERR_ABORTED' && !params.canceled) {
          const pedido = this.pedidos.get(params.requestId);
          this.falhasRede.push(`${params.errorText} ${pedido?.url || ''}`);
        }
        break;
      }
      case 'Page.loadEventFired':
        this.esperasCarga.splice(0).forEach((ok) => ok());
        break;
      default:
        break;
    }
  }

  async iniciar({ largura = 1440, altura = 1000, tema = 'light', movimento = 'no-preference', cache = false } = {}) {
    await Promise.all([
      this.enviar('Page.enable'),
      this.enviar('Runtime.enable'),
      this.enviar('Log.enable'),
      this.enviar('Network.enable'),
    ]);
    /* Sem cache, o resumo de rede mede o peso real da página. O servidor local
     * responde com no-store, então os arquivos do site são sempre os do disco. */
    await this.enviar('Network.setCacheDisabled', { cacheDisabled: !cache });
    await this.emular({ largura, altura, tema, movimento });
  }

  async emular({ largura = 1440, altura = 1000, tema = 'light', movimento = 'no-preference' }) {
    this.largura = largura;
    await this.enviar('Emulation.setDeviceMetricsOverride', {
      width: largura,
      height: altura,
      deviceScaleFactor: 1,
      mobile: largura < 768,
    });
    await this.enviar('Emulation.setEmulatedMedia', {
      features: [
        { name: 'prefers-color-scheme', value: tema },
        { name: 'prefers-reduced-motion', value: movimento },
      ],
    });
    /* Abaixo de 768 px a página se comporta como num celular: toque ligado,
     * (pointer: coarse) e (hover: none) verdadeiros. */
    await this.enviar(
      'Emulation.setTouchEmulationEnabled',
      largura < 768 ? { enabled: true, maxTouchPoints: 5 } : { enabled: false },
    );
  }

  /** Zera os registros de erro e de rede (antes de uma navegação). */
  limparRegistros() {
    this.erros = [];
    this.falhasRede = [];
    this.pedidos = new Map();
  }

  async navegar(url, { limite = 60000 } = {}) {
    this.limparRegistros();
    const carga = new Promise((ok) => this.esperasCarga.push(ok));
    const resultado = await this.enviar('Page.navigate', { url });
    if (resultado.errorText) throw new Error(`Falha ao abrir ${url}: ${resultado.errorText}`);
    await comLimite(carga, limite);
    await this.redeOciosa();
  }

  async recarregar() {
    this.limparRegistros();
    const carga = new Promise((ok) => this.esperasCarga.push(ok));
    await this.enviar('Page.reload', { ignoreCache: true });
    await comLimite(carga, 60000);
    await this.redeOciosa();
  }

  /** Espera a rede ficar parada por `silencio` ms (ou o limite). */
  async redeOciosa({ silencio = 500, limite = 20000 } = {}) {
    const inicio = Date.now();
    while (Date.now() - inicio < limite) {
      if (this.emVoo.size === 0 && Date.now() - this.ultimoMovimentoRede >= silencio) return true;
      await esperar(100);
    }
    return false;
  }

  /**
   * Avalia uma função na página. Os argumentos viajam como JSON; o retorno
   * volta por valor. Promessas são aguardadas.
   */
  async avaliar(funcao, ...args) {
    const expressao = `(${funcao.toString()})(...${JSON.stringify(args)})`;
    const { result, exceptionDetails } = await this.enviar('Runtime.evaluate', {
      expression: expressao,
      awaitPromise: true,
      returnByValue: true,
      userGesture: true,
    });
    if (exceptionDetails) {
      throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    }
    return result.value;
  }

  /** Repete a função até ela devolver algo verdadeiro. */
  async esperarQue(funcao, { limite = 15000, intervalo = 150, args = [] } = {}) {
    const inicio = Date.now();
    let ultimo;
    while (Date.now() - inicio < limite) {
      ultimo = await this.avaliar(funcao, ...args);
      if (ultimo) return ultimo;
      await esperar(intervalo);
    }
    return ultimo;
  }

  /** Pressiona uma tecla (Tab, Enter, Escape…). */
  async tecla(nome, { shift = false } = {}) {
    const codigos = {
      Tab: { code: 'Tab', keyCode: 9 },
      Enter: { code: 'Enter', keyCode: 13, text: '\r' },
      Escape: { code: 'Escape', keyCode: 27 },
      ArrowRight: { code: 'ArrowRight', keyCode: 39 },
      ArrowLeft: { code: 'ArrowLeft', keyCode: 37 },
      Space: { code: 'Space', keyCode: 32, text: ' ', key: ' ' },
    };
    const info = codigos[nome] || { code: nome, keyCode: 0 };
    const base = {
      key: info.key || nome,
      code: info.code,
      windowsVirtualKeyCode: info.keyCode,
      nativeVirtualKeyCode: info.keyCode,
      modifiers: shift ? 8 : 0,
    };
    await this.enviar('Input.dispatchKeyEvent', { type: 'keyDown', ...base, text: info.text });
    await this.enviar('Input.dispatchKeyEvent', { type: 'keyUp', ...base });
  }

  /** Digita texto no elemento focado. */
  async digitar(texto) {
    await this.enviar('Input.insertText', { text: texto });
  }

  async capturar(arquivo, { paginaInteira = false } = {}) {
    const params = { format: 'png' };
    if (paginaInteira) {
      const { cssContentSize } = await this.enviar('Page.getLayoutMetrics');
      params.captureBeyondViewport = true;
      params.clip = { x: 0, y: 0, width: this.largura, height: Math.ceil(cssContentSize.height), scale: 1 };
    }
    const { data } = await this.enviar('Page.captureScreenshot', params);
    writeFileSync(arquivo, Buffer.from(data, 'base64'));
  }

  /** Pedidos feitos desde a última navegação: { total, bytes, externos[] }. */
  resumoRede() {
    const lista = [...this.pedidos.values()];
    return {
      total: lista.length,
      bytes: lista.reduce((soma, p) => soma + (p.bytes || 0), 0),
      externos: lista.map((p) => p.url).filter((u) => /^https?:/.test(u) && !/^https?:\/\/(127\.0\.0\.1|localhost)/.test(u)),
    };
  }

  async fechar() {
    this.desligar();
    try {
      await this.cdp.enviar('Target.closeTarget', { targetId: this.targetId });
    } catch (e) {
      /* a aba pode já ter sido fechada */
    }
  }
}
