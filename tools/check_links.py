#!/usr/bin/env python3
"""Verifica se as remissões ao livro MCBS em data/livro.json existem.

Para cada entrada de aula, baixa a página do capítulo (uma vez por arquivo)
e confirma que existe um elemento com o id indicado. Usa apenas a biblioteca
padrão do Python.

Uso:
    python3 tools/check_links.py
    python3 tools/check_links.py --base https://drhrf.github.io/MCBS/
    python3 tools/check_links.py --aula aula-04
    python3 tools/check_links.py --arquivo data/livro.json --timeout 60
"""

from __future__ import annotations

import argparse
import json
import sys
import urllib.parse
import urllib.request
from html.parser import HTMLParser
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LIVRO_PADRAO = RAIZ / "data" / "livro.json"
BASE_PADRAO = "https://drhrf.github.io/MCBS/"


class ColetorIds(HTMLParser):
    """Coleta todos os atributos id= de uma página HTML."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.ids: set[str] = set()

    def handle_starttag(self, tag, attrs):
        for nome, valor in attrs:
            if nome == "id" and valor:
                self.ids.add(valor)


def baixar(url: str, timeout: int) -> tuple[int, str]:
    pedido = urllib.request.Request(
        url,
        headers={"User-Agent": "MCI-check-links/1.0 (verificação editorial)"},
    )
    with urllib.request.urlopen(pedido, timeout=timeout) as resposta:
        conjunto = resposta.headers.get_content_charset() or "utf-8"
        return resposta.status, resposta.read().decode(conjunto, "replace")


def carregar_livro(caminho: Path) -> dict:
    with caminho.open(encoding="utf-8") as arquivo:
        return json.load(arquivo)


def main() -> int:
    analisador = argparse.ArgumentParser(
        description="Verifica as remissões ao livro MCBS citadas em data/livro.json."
    )
    analisador.add_argument(
        "--arquivo",
        type=Path,
        default=LIVRO_PADRAO,
        help="caminho de livro.json (padrão: data/livro.json)",
    )
    analisador.add_argument(
        "--base",
        default=None,
        help="URL base do livro (padrão: campo _base do JSON)",
    )
    analisador.add_argument(
        "--aula",
        default=None,
        help="verifica apenas uma aula (ex.: aula-04)",
    )
    analisador.add_argument(
        "--timeout",
        type=int,
        default=40,
        help="tempo máximo de cada download em segundos (padrão: 40)",
    )
    argumentos = analisador.parse_args()

    if not argumentos.arquivo.exists():
        print(f"Arquivo não encontrado: {argumentos.arquivo}", file=sys.stderr)
        return 2

    dados = carregar_livro(argumentos.arquivo)
    base = argumentos.base or dados.get("_base") or BASE_PADRAO
    if not base.endswith("/"):
        base += "/"

    aulas = sorted(chave for chave in dados if not chave.startswith("_"))
    if argumentos.aula:
        if argumentos.aula not in aulas:
            print(f"Aula desconhecida: {argumentos.aula}", file=sys.stderr)
            return 2
        aulas = [argumentos.aula]

    paginas: dict[str, tuple[int, set[str]] | Exception] = {}
    total = 0
    falhas: list[str] = []
    avisos: list[str] = []
    paginas_baixadas = 0

    print(f"Livro: {base}")
    print(f"Arquivo: {argumentos.arquivo}")
    print()

    for aula in aulas:
        entradas = dados[aula]
        if not isinstance(entradas, list):
            falhas.append(f"{aula}: entrada não é uma lista")
            continue
        print(f"{aula} — {len(entradas)} remissões")

        for indice, item in enumerate(entradas, start=1):
            total += 1
            arquivo = item.get("arquivo", "")
            ancora = item.get("ancora")
            titulo = item.get("titulo", "(sem título)")
            capitulo = item.get("capitulo", "?")

            if not arquivo:
                falhas.append(f"{aula} [{indice}]: campo 'arquivo' ausente")
                continue
            if not item.get("porque"):
                avisos.append(f"{aula} [{indice}] cap. {capitulo}: campo 'porque' vazio")

            url_pagina = urllib.parse.urljoin(base, urllib.parse.quote(arquivo))
            if url_pagina not in paginas:
                try:
                    status, html = baixar(url_pagina, argumentos.timeout)
                    coletor = ColetorIds()
                    coletor.feed(html)
                    paginas[url_pagina] = (status, coletor.ids)
                    paginas_baixadas += 1
                except Exception as erro:  # noqa: BLE001 — relatar e seguir
                    paginas[url_pagina] = erro

            resultado = paginas[url_pagina]
            if isinstance(resultado, Exception):
                falhas.append(
                    f"{aula} [{indice}] cap. {capitulo}: falha ao baixar "
                    f"{url_pagina} ({resultado})"
                )
                print(f"  FALHA  cap. {capitulo} · {titulo} (download)")
                continue

            status, ids = resultado
            if status != 200:
                falhas.append(
                    f"{aula} [{indice}] cap. {capitulo}: HTTP {status} em {url_pagina}"
                )
                print(f"  FALHA  cap. {capitulo} · {titulo} (HTTP {status})")
                continue

            if ancora is None:
                print(f"  OK     cap. {capitulo} · página inteira: {titulo}")
                continue

            alvo = urllib.parse.unquote(str(ancora))
            if alvo in ids or str(ancora) in ids:
                print(f"  OK     cap. {capitulo} · {titulo}")
            else:
                falhas.append(
                    f"{aula} [{indice}] cap. {capitulo}: âncora não encontrada "
                    f"'{alvo}' em {url_pagina}"
                )
                print(f"  FALHA  cap. {capitulo} · {titulo} (#{alvo} não existe)")
        print()

    print(f"Páginas baixadas: {paginas_baixadas}")
    print(f"Remissões verificadas: {total}")
    for aviso in avisos:
        print(f"AVISO: {aviso}")

    if falhas:
        print(f"\n{len(falhas)} falha(s):")
        for falha in falhas:
            print(f"  - {falha}")
        return 1

    print("Todas as remissões existem.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
