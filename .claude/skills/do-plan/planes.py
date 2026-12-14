#!/usr/bin/env python3
"""Encuentra el último plan de agents_plans/ y su cadena de sources.

Uso:
  planes.py              último plan y su cadena
  planes.py <documento>  cadena de ese documento

Solo lee: no escribe nada.
"""

import os
import re
import sys
from pathlib import Path

CARPETA_PROYECTO = re.compile(r"^\d{4}-\d{2}-\d{2}-\d{4}-.+")
URL = re.compile(r"^[a-z][a-z0-9+.-]*://", re.IGNORECASE)


def raiz_repo():
    if os.environ.get("CLAUDE_PROJECT_DIR"):
        return Path(os.environ["CLAUDE_PROJECT_DIR"]).resolve()
    # .claude/skills/do-plan/planes.py → raíz del repo
    return Path(__file__).resolve().parents[3]


def leer_sources(path):
    """Devuelve los resource del frontmatter, o [] si no tiene."""
    try:
        lineas = path.read_text(encoding="utf-8").splitlines()
    except (OSError, UnicodeDecodeError):
        return []
    if not lineas or lineas[0].strip() != "---":
        return []

    sources, en_sources = [], False
    for linea in lineas[1:]:
        if linea.strip() == "---":
            break
        # Los comentarios van tras un espacio; así no se corta el # de una URL.
        linea = re.split(r"\s#", linea, maxsplit=1)[0].rstrip()
        if not linea.strip():
            continue
        if not linea.startswith((" ", "\t", "-")):
            en_sources = linea.split(":", 1)[0].strip() == "sources"
            continue
        if en_sources:
            encontrado = re.match(r"\s*-?\s*resource:\s*(.+)", linea)
            if encontrado:
                sources.append(encontrado.group(1).strip().strip("\"'"))
    return sources


def resolver(resource, desde, raiz):
    """Una URL se devuelve tal cual; una ruta, como Path absoluto."""
    if URL.match(resource):
        return resource
    if resource.startswith("/"):
        return (raiz / resource.lstrip("/")).resolve()
    return (desde.parent / resource).resolve()


def mostrar(path, raiz):
    try:
        relativa = path.relative_to(raiz).as_posix()
    except ValueError:
        return str(path)
    if "agents_plans" in path.relative_to(raiz).parts:
        return relativa
    return f"/{relativa} (wiki)"


def cadena(documento, raiz):
    """Documentos en orden de lectura (primero las fuentes), URLs y fuentes que faltan."""
    orden, urls, faltan, vistos = [], [], [], set()

    def visitar(path):
        if path in vistos:
            return
        vistos.add(path)
        for resource in leer_sources(path):
            destino = resolver(resource, path, raiz)
            if isinstance(destino, str):
                if destino not in urls:
                    urls.append(destino)
            elif not destino.is_file():
                faltan.append(f"{resource} (citado en {mostrar(path, raiz)})")
            else:
                visitar(destino)
        orden.append(path)

    visitar(documento.resolve())
    return orden, urls, faltan


def ultimo_proyecto(raiz):
    proyectos = [
        carpeta
        for carpeta in (raiz / "agents_plans").glob("*")
        if carpeta.is_dir() and CARPETA_PROYECTO.match(carpeta.name)
    ]
    return max(proyectos, key=lambda carpeta: carpeta.name, default=None)


def hojas(proyecto, raiz):
    """Documentos del proyecto que ningún otro documento cita en sus sources."""
    documentos = sorted(path.resolve() for path in proyecto.rglob("*.md"))
    citados = set()
    for documento in documentos:
        for resource in leer_sources(documento):
            destino = resolver(resource, documento, raiz)
            if not isinstance(destino, str):
                citados.add(destino)
    return [documento for documento in documentos if documento not in citados]


def imprimir_cadena(documento, raiz):
    orden, urls, faltan = cadena(documento, raiz)
    print("Cadena (en orden de lectura):")
    for numero, path in enumerate(orden, start=1):
        print(f"  {numero}. {mostrar(path, raiz)}")
    if urls:
        print("URLs (no se siguen):")
        for url in urls:
            print(f"  - {url}")
    if faltan:
        print("Fuentes que no existen:")
        for falta in faltan:
            print(f"  - {falta}")


def main(argumentos):
    raiz = raiz_repo()

    if argumentos:
        documento = Path(argumentos[0])
        if not documento.is_absolute():
            documento = Path.cwd() / documento
        if not documento.is_file():
            print(f"No existe: {argumentos[0]}")
            return 1
        imprimir_cadena(documento, raiz)
        return 0

    proyecto = ultimo_proyecto(raiz)
    if proyecto is None:
        print("No hay planes todavía.")
        return 0

    print(f"Último proyecto: {mostrar(proyecto, raiz)}")
    ultimos = hojas(proyecto, raiz)
    if not ultimos:
        print("La carpeta del proyecto no tiene documentos.")
    for hoja in ultimos:
        print()
        print(f"Último plan: {mostrar(hoja, raiz)}")
        imprimir_cadena(hoja, raiz)
    return 0


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    sys.exit(main(sys.argv[1:]))
