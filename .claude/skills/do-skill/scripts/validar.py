"""Validación determinista D1-D8 de una skill, según k-skill/validacion.md.

Uso: python validar.py <carpeta-de-la-skill> [--raiz <raíz-del-repositorio>]
--raiz: desde dónde se leen las fuentes con / delante (por defecto, la raíz
que contiene .claude/skills/<name>/). Sirve para validar una copia temporal.
Salida: PASS, o FAIL y una línea fichero:linea:tipo:descripcion por fallo.
Código de salida: 0 con PASS, 1 con FAIL y 2 si la orden está mal escrita
(sin PASS ni FAIL). Solo usa la biblioteca estándar.
"""

import os
import re
import sys
from pathlib import Path

NOMBRE_RE = re.compile(r"^[a-z0-9]+(-[a-z0-9]+)*$")
URL_RE = re.compile(r"^[A-Za-z][A-Za-z0-9+.-]*://")
CLAVE_RE = re.compile(r"^([A-Za-z_][A-Za-z0-9_-]*):(?:\s+(.*))?$")
ITEM_RE = re.compile(r"^(\s*)-\s+([A-Za-z_][A-Za-z0-9_-]*):(?:\s+(.*))?$")
SUBCLAVE_RE = re.compile(r"^(\s+)([A-Za-z_][A-Za-z0-9_-]*):(?:\s+(.*))?$")


class NoTexto:
    """Escalar sin comillas que YAML no lee como texto (número o booleano)."""

    def __init__(self, crudo):
        self.crudo = crudo


NULO_RE = re.compile(r"^(~|null|Null|NULL)$")
NO_TEXTO_RE = re.compile(
    r"^(true|True|TRUE|false|False|FALSE|[-+]?(\d[\d_]*)?\.?\d+([eE][-+]?\d+)?|0x[0-9a-fA-F]+|0o[0-7]+|[-+]?\.(inf|Inf|INF)|\.(nan|NaN|NAN))$"
)


class NoSeSabeLeer(Exception):
    def __init__(self, linea, motivo):
        super().__init__(motivo)
        self.linea = linea
        self.motivo = motivo


def escalar(texto, linea):
    """Lee un escalar de una línea: entre comillas dobles, simples o sin comillas."""
    texto = texto.strip()
    if texto.startswith('"'):
        valor, i = [], 1
        while i < len(texto):
            c = texto[i]
            if c == "\\" and i + 1 < len(texto):
                siguiente = texto[i + 1]
                if siguiente not in '"\\/':
                    raise NoSeSabeLeer(linea, f"escape \\{siguiente} no soportado")
                valor.append(siguiente)
                i += 2
                continue
            if c == '"':
                resto = texto[i + 1:].strip()
                if resto and not resto.startswith("#"):
                    raise NoSeSabeLeer(linea, "texto después de la comilla de cierre")
                return "".join(valor)
            valor.append(c)
            i += 1
        raise NoSeSabeLeer(linea, "falta la comilla doble de cierre")
    if texto.startswith("'"):
        valor, i = [], 1
        while i < len(texto):
            c = texto[i]
            if c == "'":
                if texto[i + 1:i + 2] == "'":
                    valor.append("'")
                    i += 2
                    continue
                resto = texto[i + 1:].strip()
                if resto and not resto.startswith("#"):
                    raise NoSeSabeLeer(linea, "texto después de la comilla de cierre")
                return "".join(valor)
            valor.append(c)
            i += 1
        raise NoSeSabeLeer(linea, "falta la comilla simple de cierre")
    # Sin comillas: se corta un comentario " #" y se rechaza lo que YAML no leería igual.
    corte = texto.find(" #")
    if corte != -1:
        texto = texto[:corte].rstrip()
    if texto[:1] in set("[]{}&*!|>%@`,?:-#") and texto != "":
        raise NoSeSabeLeer(linea, f"valor sin comillas que no se sabe leer: {texto}")
    if ": " in texto or texto.endswith(":"):
        raise NoSeSabeLeer(linea, "valor sin comillas con ': '; ponlo entre comillas")
    if NULO_RE.match(texto):
        return None
    if NO_TEXTO_RE.match(texto):
        return NoTexto(texto)
    return texto


def leer_cabecera(lineas):
    """Devuelve (datos, num_linea_por_clave, fin, errores) o lanza NoSeSabeLeer.

    Admite claves de primer nivel con un escalar y la lista sources con
    entradas resource/title (o sources: []). Lo que no sabe leer va a errores
    (FAIL D2) y se salta hasta la siguiente clave de primer nivel, para seguir
    comprobando el resto. Las claves ilegibles cuentan como presentes.
    Solo lanza NoSeSabeLeer si no hay bloque de cabecera.
    """
    if not lineas or lineas[0].rstrip() != "---":
        raise NoSeSabeLeer(1, "SKILL.md no empieza con ---")
    fin = next((i for i in range(1, len(lineas)) if lineas[i].rstrip() == "---"), None)
    if fin is None:
        raise NoSeSabeLeer(1, "falta el --- de cierre de la cabecera")

    datos, lineas_clave, errores = {}, {}, []

    def es_clave_primer_nivel(crudo):
        return bool(CLAVE_RE.match(crudo)) and crudo[:1] not in (" ", "-", "#")

    i = 1
    while i < fin:
        num, crudo = i + 1, lineas[i].rstrip()
        if not crudo.strip() or crudo.lstrip().startswith("#"):
            i += 1
            continue
        clave = None
        try:
            if "\t" in crudo[: len(crudo) - len(crudo.lstrip())]:
                raise NoSeSabeLeer(num, "sangría con tabuladores")
            m = CLAVE_RE.match(crudo)
            if not m:
                raise NoSeSabeLeer(num, f"línea que no se sabe leer: {crudo.strip()}")
            clave, valor = m.group(1), m.group(2)
            if clave in lineas_clave:
                raise NoSeSabeLeer(num, f"clave repetida: {clave}")
            lineas_clave[clave] = num
            if valor is not None and valor.split(" #")[0].strip():
                if clave == "sources" and valor.split(" #")[0].strip() == "[]":
                    datos[clave] = []
                else:
                    datos[clave] = escalar(valor, num)
                i += 1
                continue
            if clave != "sources":
                raise NoSeSabeLeer(num, f"bloque anidado en '{clave}' que no se sabe leer")
            # Lista de sources.
            fuentes, i = [], i + 1
            sangria_item = None
            while i < fin:
                num, crudo = i + 1, lineas[i].rstrip()
                if not crudo.strip() or crudo.lstrip().startswith("#"):
                    i += 1
                    continue
                if "\t" in crudo[: len(crudo) - len(crudo.lstrip())]:
                    raise NoSeSabeLeer(num, "sangría con tabuladores")
                mi = ITEM_RE.match(crudo)
                if mi:
                    sangria = len(mi.group(1))
                    if sangria_item is None:
                        sangria_item = sangria
                    elif sangria != sangria_item:
                        raise NoSeSabeLeer(num, "sangría de la lista sources incoherente")
                    if mi.group(3) is None or not mi.group(3).split(" #")[0].strip():
                        raise NoSeSabeLeer(num, "entrada de sources sin valor")
                    fuentes.append({"_linea": num, mi.group(2): escalar(mi.group(3), num)})
                    i += 1
                    continue
                ms = SUBCLAVE_RE.match(crudo)
                if ms and fuentes and len(ms.group(1)) == sangria_item + 2:
                    sub = ms.group(2)
                    if sub in fuentes[-1]:
                        raise NoSeSabeLeer(num, f"clave repetida en la entrada: {sub}")
                    if ms.group(3) is None or not ms.group(3).split(" #")[0].strip():
                        raise NoSeSabeLeer(num, f"'{sub}' sin valor o con un bloque anidado")
                    fuentes[-1][sub] = escalar(ms.group(3), num)
                    i += 1
                    continue
                if es_clave_primer_nivel(crudo):
                    break
                raise NoSeSabeLeer(num, f"línea de sources que no se sabe leer: {crudo.strip()}")
            if not fuentes:
                raise NoSeSabeLeer(lineas_clave[clave], "sources vacío sin []")
            datos[clave] = fuentes
        except NoSeSabeLeer as e:
            errores.append(e)
            if clave is not None:
                datos.pop(clave, None)
                datos.setdefault("_ilegibles", set()).add(clave)
            # Se salta hasta la siguiente clave de primer nivel.
            i = max(i, e.linea)
            while i < fin and not es_clave_primer_nivel(lineas[i].rstrip()):
                i += 1
    return datos, lineas_clave, fin, errores


VALLA_RE = re.compile(r"^ {0,3}(`{3,}|~{3,})(.*)$")
TITULO_RE = re.compile(r"^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$")


def fuera_de_codigo(lineas, desde):
    """Índices de las líneas fuera de bloques de código con valla.

    Como en CommonMark, un bloque solo se cierra con una valla del mismo
    carácter, de igual o mayor longitud y sin texto detrás.
    """
    valla = None
    for i in range(desde, len(lineas)):
        m = VALLA_RE.match(lineas[i])
        if valla is None:
            if m and not (m.group(1)[0] == "`" and "`" in m.group(2)):
                valla = m.group(1)
                continue
            yield i
        elif m and m.group(1)[0] == valla[0] and len(m.group(1)) >= len(valla) and not m.group(2).strip():
            valla = None


def tabla_indice(lineas, desde):
    """Rutas de la primera tabla después del H1: [(ruta, num_linea)]."""
    i = None
    for j in fuera_de_codigo(lineas, desde):
        if lineas[j].lstrip().startswith("|") and len(lineas[j]) - len(lineas[j].lstrip()) < 4:
            i = j
            break
        if TITULO_RE.match(lineas[j]):
            return None
    if i is None:
        return None
    filas = []
    while i < len(lineas) and lineas[i].lstrip().startswith("|"):
        filas.append((lineas[i].strip(), i + 1))
        i += 1
    rutas = []
    for texto, num in filas[2:]:  # se saltan cabecera y separador
        celda = texto.strip("|").split("|")[0].strip()
        enlace = re.fullmatch(r"\[[^\]]*\]\(([^)\s]+)\)", celda)
        if enlace:
            celda = enlace.group(1)
        rutas.append((celda.strip("`").strip(), num))
    return rutas


def validar(carpeta, raiz_fuentes=None):
    fallos = []
    carpeta = Path(carpeta).resolve()
    partes = carpeta.parts
    en_sitio = len(partes) >= 3 and partes[-2] == "skills" and partes[-3] == ".claude"
    raiz = carpeta.parents[2] if en_sitio else Path.cwd()
    raiz_fuentes = Path(raiz_fuentes).resolve() if raiz_fuentes else raiz
    skill_md = carpeta / "SKILL.md"

    def ref(ruta):
        try:
            return ruta.relative_to(raiz).as_posix()
        except ValueError:
            # Fuera de la raíz: relativa a la carpeta padre, para no sacar "C:" en la salida.
            return ruta.relative_to(carpeta.parent).as_posix()

    def fallo(ruta, linea, tipo, texto):
        fallos.append(f"{ref(ruta)}:{linea}:{tipo}:{texto}")

    # D8: ubicación compatible con Claude Code.
    if not en_sitio:
        fallo(carpeta, 0, "D8", "la skill no está en .claude/skills/<name>/")

    # D1: existe SKILL.md (con ese nombre exacto).
    if not carpeta.is_dir() or "SKILL.md" not in os.listdir(carpeta) or not skill_md.is_file():
        fallo(skill_md, 0, "D1", "no existe SKILL.md como fichero")
        return fallos

    try:
        lineas = skill_md.read_text(encoding="utf-8-sig").splitlines()
    except UnicodeDecodeError as e:
        fallo(skill_md, 0, "D2", f"SKILL.md no está en UTF-8 (byte {e.start})")
        return fallos
    except OSError as e:
        fallo(skill_md, 0, "D1", f"SKILL.md no se puede leer ({e.strerror})")
        return fallos

    # D2: cabecera.
    datos, lineas_clave, fin = {}, {}, 0
    try:
        datos, lineas_clave, fin, errores = leer_cabecera(lineas)
    except NoSeSabeLeer as e:
        fallo(skill_md, e.linea, "D2", e.motivo)
        fin = None
    else:
        for e in errores:
            fallo(skill_md, e.linea, "D2", e.motivo)
        ilegibles = datos.pop("_ilegibles", set())
        for clave in ("name", "description", "sources"):
            if clave not in datos and clave not in ilegibles:
                fallo(skill_md, 1, "D2", f"falta la clave {clave}")

    # H1 y títulos (fuera de bloques de código).
    h1, h1_linea = None, 0
    inicio = (fin + 1) if fin else 0
    for i in fuera_de_codigo(lineas, inicio):
        m = TITULO_RE.match(lineas[i])
        if not m:
            continue
        if h1 is None and len(m.group(1)) == 1:
            h1, h1_linea = (m.group(2) or "").strip(), i + 1
        if len(m.group(1)) > 4:
            fallo(skill_md, i + 1, "D7", "título por debajo de ####")

    # D3: name.
    nombre = datos.get("name")
    if isinstance(nombre, str):
        num = lineas_clave.get("name", 1)
        if not NOMBRE_RE.match(nombre) or len(nombre) > 64:
            fallo(skill_md, num, "D3", f"name '{nombre}' no cumple el formato o pasa de 64 caracteres")
        if nombre != carpeta.name:
            fallo(skill_md, num, "D3", f"name '{nombre}' distinto de la carpeta '{carpeta.name}'")
        if h1 is None:
            fallo(skill_md, num, "D3", "no hay H1")
        elif h1 != nombre:
            fallo(skill_md, h1_linea or num, "D3", f"el H1 '{h1}' no es igual a name '{nombre}'")
    elif "name" in datos:
        fallo(skill_md, lineas_clave["name"], "D3", "name no es un texto")

    # D4: description.
    descripcion = datos.get("description")
    if "description" in datos:
        num = lineas_clave["description"]
        if not isinstance(descripcion, str) or not descripcion.strip():
            fallo(skill_md, num, "D4", "description vacía o que no es un texto")
        elif len(descripcion) > 1024:
            fallo(skill_md, num, "D4", f"description de {len(descripcion)} caracteres (máximo 1024)")

    # D5: sources.
    if "sources" in datos:
        fuentes = datos["sources"]
        if not isinstance(fuentes, list):
            fallo(skill_md, lineas_clave["sources"], "D5", "sources no es una lista")
        else:
            vistos = set()
            for f in fuentes:
                num = f["_linea"]
                claves = set(f) - {"_linea"}
                if "resource" not in claves:
                    fallo(skill_md, num, "D5", "entrada de sources sin resource")
                    continue
                if claves - {"resource", "title"}:
                    fallo(skill_md, num, "D5", f"claves no permitidas: {', '.join(sorted(claves - {'resource', 'title'}))}")
                recurso = f["resource"]
                if not isinstance(recurso, str) or not recurso:
                    fallo(skill_md, num, "D5", "resource vacío o que no es un texto")
                    continue
                es_url = bool(URL_RE.match(recurso))
                destino = None
                if not es_url:
                    destino = raiz_fuentes / recurso.lstrip("/") if recurso.startswith("/") else carpeta / recurso
                # Se compara el fichero al que apunta, no cómo está escrito.
                clave = recurso if es_url else os.path.normcase(os.path.abspath(destino))
                if clave in vistos:
                    fallo(skill_md, num, "D5", f"resource repetido: {recurso}")
                vistos.add(clave)
                if destino is not None and not destino.exists():
                    fallo(skill_md, num, "D5", f"la fuente local no existe: {recurso}")

    # D6: tabla índice, huérfanos y vacíos.
    rutas = tabla_indice(lineas, h1_linea) if h1_linea else None
    if rutas is None:
        fallo(skill_md, h1_linea or 1, "D6", "no hay tabla índice después de la introducción")
        rutas = []
    en_tabla = {}
    for ruta, num in rutas:
        en_tabla[ruta] = num
        if not ruta or not (carpeta / ruta).is_file():
            fallo(skill_md, num, "D6", f"la ruta de la tabla no existe: {ruta}")
    for actual, dirs, ficheros in os.walk(carpeta):
        actual = Path(actual)
        if not dirs and not ficheros:
            fallo(actual, 0, "D6", "carpeta vacía")
        for nombre_f in ficheros:
            ruta = actual / nombre_f
            relativa = ruta.relative_to(carpeta).as_posix()
            if relativa not in en_tabla:
                fallo(ruta, 0, "D6", "fichero huérfano: no aparece en la tabla índice")
            if ruta.stat().st_size == 0:
                fallo(ruta, 0, "D6", "fichero vacío")

    # D7: tamaño.
    if len(lineas) >= 500:
        fallo(skill_md, len(lineas), "D7", f"SKILL.md tiene {len(lineas)} líneas (máximo 499)")

    return fallos


def main():
    for flujo in (sys.stdout, sys.stderr):
        try:
            flujo.reconfigure(encoding="utf-8")
        except (AttributeError, ValueError):
            pass
    args = sys.argv[1:]
    raiz_fuentes = None
    if "--raiz" in args:
        pos = args.index("--raiz")
        if pos + 1 >= len(args):
            print("--raiz necesita una carpeta", file=sys.stderr)
            return 2
        raiz_fuentes = args[pos + 1]
        del args[pos:pos + 2]
        if not Path(raiz_fuentes).is_dir():
            print(f"--raiz no es una carpeta: {raiz_fuentes}", file=sys.stderr)
            return 2
    if len(args) != 1:
        print("Uso: python validar.py <carpeta-de-la-skill> [--raiz <raíz-del-repositorio>]", file=sys.stderr)
        return 2
    fallos = validar(args[0], raiz_fuentes)
    if fallos:
        print("FAIL")
        print("\n".join(fallos))
        return 1
    print("PASS")
    return 0


if __name__ == "__main__":
    sys.exit(main())
