#!/usr/bin/env python3
"""Confere os links externos do site: normas, sistemas do SUS, bases e CDNs.

Coleta os endereços http(s) citados nas páginas, nos widgets e nos dados,
exceto as remissões ao livro MCBS, que tools/check_links.py confere junto com
as âncoras. Para cada endereço, faz um pedido HEAD e, se o servidor recusar,
um GET curto. Quando a resposta é erro de servidor ou tempo esgotado, repete
com espera crescente: alguns portais oficiais, como o do Planalto, oscilam.

Classificação:
  ok        o endereço responde (2xx), no mesmo documento ou abaixo dele;
  desviado  responde, mas depois de redirecionar para outro documento ou
            para a página inicial do portal (o link não leva mais ao que cita);
  bloqueado o servidor recusa clientes automatizados (401, 403, 429);
  instável  sem resposta, tempo esgotado, certificado não verificado ou 5xx
            depois de todas as tentativas;
  falha     4xx persistente (404, 410...) ou endereço inválido.

"falha" e "desviado" fazem o script terminar com código 1; "bloqueado" e
"instável" ficam listados para conferência manual no navegador. Um link que
responde não prova que a norma citada continua vigente: a conferência do
conteúdo está no registro das Aulas 2 e 12. Usa apenas a biblioteca padrão.

Uso:
    python3 tools/check_links_externos.py
    python3 tools/check_links_externos.py --listar
    python3 tools/check_links_externos.py --timeout 30 --tentativas 4
"""

from __future__ import annotations

import argparse
import http.cookiejar
import re
import socket
import ssl
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlsplit

RAIZ = Path(__file__).resolve().parent.parent

PADRAO_URL = re.compile(r"https?://[^\s\"'<>()`\\\]]+")

IGNORAR = (
    "https://drhrf.github.io/MCBS/",  # remissões conferidas por check_links.py
    "http://www.w3.org/",  # espaço de nomes do SVG, não é link
    "http://localhost",
    "http://127.0.0.1",
)

# Navegador genérico: alguns portais recusam clientes que se identificam
# como scripts. Nenhum dado do usuário ou do projeto vai no pedido.
CABECALHOS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/pdf;q=0.9,*/*;q=0.8",
    "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.5",
}


def arquivos_do_site() -> list[Path]:
    lista = [RAIZ / "index.html", RAIZ / "cronograma.html"]
    lista += sorted((RAIZ / "aulas").glob("*.html"))
    lista += sorted((RAIZ / "mc2").rglob("*.html"))
    lista += sorted((RAIZ / "assets" / "js").rglob("*.js"))
    lista += sorted((RAIZ / "data").rglob("*.json"))
    return [p for p in lista if p.is_file()]


def limpar(url: str) -> str | None:
    """Corta interpolações de template e pontuação final."""
    if "${" in url:
        url = url.split("${", 1)[0]
        # um endereço montado dinamicamente (p. ex. busca no PubMed) é
        # conferido só até a parte fixa, sem a consulta
        url = url.split("?", 1)[0]
    url = url.rstrip(".,;:")
    if url.endswith("&"):
        url = url[:-1]
    if not re.match(r"https?://[^/]+\.[^/]+", url):
        return None
    return url


def coletar() -> dict[str, set[str]]:
    encontrados: dict[str, set[str]] = {}
    for caminho in arquivos_do_site():
        texto = caminho.read_text(encoding="utf-8", errors="replace")
        for bruto in PADRAO_URL.findall(texto):
            url = limpar(bruto.replace("&amp;", "&"))
            if not url or url.startswith(IGNORAR):
                continue
            encontrados.setdefault(url, set()).add(str(caminho.relative_to(RAIZ)))
    return encontrados


def pedir(url: str, metodo: str, timeout: int) -> tuple[int, str]:
    # Cada endereço tem seus cookies: alguns portais redirecionam em laço
    # até receber o cookie que eles mesmos definem.
    abridor = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
    )
    pedido = urllib.request.Request(url, method=metodo, headers=CABECALHOS)
    with abridor.open(pedido, timeout=timeout) as resposta:
        if metodo == "GET":
            resposta.read(4096)
        return resposta.status, resposta.geturl()


def _host(parte) -> str:
    host = parte.netloc.lower()
    return host[4:] if host.startswith("www.") else host


def desviou(original: str, final: str) -> bool:
    """O redirecionamento levou a outro documento (e não ao mesmo ou abaixo)?

    Trocar http por https, acrescentar www ou uma barra final, ou descer para
    uma subpasta é normal. Um PDF que passa a abrir a página inicial do
    portal, não.
    """
    a, b = urlsplit(original), urlsplit(final)
    caminho_a, caminho_b = a.path.rstrip("/"), b.path.rstrip("/")
    if not caminho_a:
        return False  # o link citava a raiz do site; qualquer entrada serve
    if _host(a) != _host(b):
        return caminho_a != caminho_b
    return not (caminho_b == caminho_a or caminho_b.startswith(caminho_a + "/"))


def conferir(url: str, timeout: int, tentativas: int) -> dict:
    ultimo = ""
    bloqueio = None
    for tentativa in range(tentativas):
        if tentativa:
            time.sleep(2 * tentativa + 1)
        for metodo in ("HEAD", "GET"):
            try:
                status, final = pedir(url, metodo, timeout)
                situacao = "desviado" if desviou(url, final) else "ok"
                return {"situacao": situacao, "codigo": status, "final": final, "detalhe": metodo}
            except urllib.error.HTTPError as erro:
                ultimo = f"HTTP {erro.code}"
                if metodo == "HEAD" and erro.code in (400, 401, 403, 404, 405, 406, 429, 501):
                    continue  # alguns servidores só respondem a GET
                if erro.code in (401, 403, 429):
                    bloqueio = erro.code
                    break  # tenta de novo depois da espera
                if erro.code >= 500:
                    break
                return {"situacao": "falha", "codigo": erro.code, "final": url, "detalhe": metodo}
            except ValueError as erro:
                return {"situacao": "falha", "codigo": None, "final": url, "detalhe": str(erro)}
            except urllib.error.URLError as erro:
                razao = erro.reason
                if isinstance(razao, ssl.SSLCertVerificationError):
                    ultimo = f"certificado não verificado ({razao.verify_message})"
                elif isinstance(razao, socket.gaierror):
                    ultimo = "nome não resolvido (DNS)"
                else:
                    ultimo = str(razao)
                break
            except (TimeoutError, socket.timeout):
                ultimo = "tempo esgotado"
                break
            except Exception as erro:  # noqa: BLE001 - registrar e seguir
                ultimo = f"{type(erro).__name__}: {erro}"
                break
    if bloqueio:
        return {
            "situacao": "bloqueado",
            "codigo": bloqueio,
            "final": url,
            "detalhe": "o servidor recusa clientes automatizados; confira no navegador",
        }
    return {"situacao": "instável", "codigo": None, "final": url, "detalhe": ultimo}


def main() -> int:
    analisador = argparse.ArgumentParser(
        description="Confere os links externos citados no site (exceto o livro MCBS)."
    )
    analisador.add_argument("--timeout", type=int, default=25, help="segundos por pedido (padrão: 25)")
    analisador.add_argument("--tentativas", type=int, default=3, help="tentativas por endereço (padrão: 3)")
    analisador.add_argument("--listar", action="store_true", help="só lista os endereços, sem acessar a rede")
    args = analisador.parse_args()

    encontrados = coletar()
    urls = sorted(encontrados)
    print(f"Links externos encontrados: {len(urls)}\n")

    if args.listar:
        for url in urls:
            print(url)
            for arquivo in sorted(encontrados[url]):
                print(f"    {arquivo}")
        return 0

    with ThreadPoolExecutor(max_workers=6) as executor:
        resultados = dict(
            zip(urls, executor.map(lambda u: conferir(u, args.timeout, args.tentativas), urls))
        )

    ordem = {"falha": 0, "desviado": 1, "bloqueado": 2, "instável": 3, "ok": 4}
    for url in sorted(urls, key=lambda u: (ordem[resultados[u]["situacao"]], u)):
        r = resultados[url]
        codigo = r["codigo"] if r["codigo"] is not None else "—"
        redirecionado = f"  → {r['final']}" if r["final"] and r["final"].rstrip("/") != url.rstrip("/") else ""
        detalhe = f"  ({r['detalhe']})" if r["situacao"] not in ("ok", "desviado") else ""
        print(f"{r['situacao']:<9} {codigo!s:>4}  {url}{redirecionado}{detalhe}")
        if r["situacao"] != "ok":
            print(f"               citado em: {', '.join(sorted(encontrados[url]))}")

    contagem = {s: sum(1 for u in urls if resultados[u]["situacao"] == s) for s in ordem}
    print(
        f"\n{contagem['ok']} ok, {contagem['desviado']} desviados, {contagem['bloqueado']} bloqueados, "
        f"{contagem['instável']} instáveis, {contagem['falha']} com falha."
    )
    if contagem["desviado"]:
        print("Desviado: o endereço agora abre outra página. Procure o novo endereço oficial do documento.")
    if contagem["bloqueado"] or contagem["instável"]:
        print("Abra os bloqueados e instáveis no navegador antes de concluir que estão fora do ar.")
    return 1 if contagem["falha"] or contagem["desviado"] else 0


if __name__ == "__main__":
    sys.exit(main())
