#!/usr/bin/env python3
"""Guardia de la skill do-plan: solo deja escribir planes en agents_plans/.

Hook PreToolUse. Lee la llamada a la herramienta por stdin y, si no está
permitida, responde con permissionDecision "deny". Ante cualquier duda o
error, deniega: nunca deja pasar algo por fallar.
"""

import json
import os
import re
import sys
from pathlib import Path

EDIT_TOOLS = {"Edit", "Write", "NotebookEdit"}
SHELL_TOOLS = {"Bash", "PowerShell"}

BASH_READ = {
    "ls", "cat", "head", "tail", "grep", "rg", "find", "wc", "pwd", "date",
    "diff", "sort", "uniq", "cut", "stat", "file", "tree", "echo", "sed",
    "cd", "which", "basename", "dirname", "realpath",
}
PS_READ = {
    "get-childitem", "gci", "dir", "ls", "get-content", "gc", "cat",
    "select-string", "sls", "get-item", "test-path", "get-location", "pwd",
    "get-date", "measure-object", "select-object", "where-object",
    "sort-object", "write-output", "echo", "set-location", "cd",
}
GIT_READ = {"status", "log", "diff", "show", "ls-files", "blame", "rev-parse", "grep", "branch"}
GIT_BRANCH_FLAGS = {"--show-current", "-a", "--all", "-r", "--remotes", "--list", "-v", "-vv"}
FIND_WRITE = {"-delete", "-exec", "-execdir", "-ok", "-okdir", "-fprint", "-fprint0", "-fprintf", "-fls"}

# Redirecciones a "ninguna parte", que no escriben ficheros.
NULL_REDIRECT = re.compile(r"\d?>\s*(/dev/null|\$null|&\d)", re.IGNORECASE)


def deny(reason):
    print(json.dumps({
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": f"guardia (do-plan): {reason}",
        }
    }))  # JSON en ASCII: en Windows la consola no siempre escribe UTF-8.
    sys.exit(0)


def check_edit(data):
    tool_input = data.get("tool_input") or {}
    raw = tool_input.get("file_path") or tool_input.get("notebook_path")
    if not raw:
        deny("la llamada no indica ningún fichero.")

    cwd = data.get("cwd") or os.getcwd()
    project = Path(os.environ.get("CLAUDE_PROJECT_DIR") or cwd).resolve()
    path = Path(raw)
    if not path.is_absolute():
        path = Path(cwd) / path
    path = path.resolve()

    try:
        parts = [p.lower() for p in path.relative_to(project).parts]
    except ValueError:
        deny(f"{raw} está fuera del proyecto. Solo se escriben planes en agents_plans/.")

    if "agents_plans" not in parts:
        deny(f"{raw} no está en agents_plans/. do-plan solo escribe planes: ni código, ni wiki, ni configuración.")
    # Tiene que estar dentro de una carpeta de proyecto, no en la raíz de agents_plans/.
    if len(parts) - parts.index("agents_plans") < 3:
        deny(f"{raw} no está dentro de una carpeta de proyecto (agents_plans/AAAA-MM-DD-HHmm-nombre/).")


def check_git(tokens):
    args = tokens[1:]
    # Opciones globales antes del subcomando: git -C ruta, git --no-pager…
    while args and args[0].startswith("-"):
        args = args[2:] if args[0] == "-C" else args[1:]
    if not args or args[0] not in GIT_READ:
        return False
    if any(a.startswith("--output") for a in args):
        return False
    if args[0] == "branch":
        return all(a in GIT_BRANCH_FLAGS for a in args[1:])
    return True


def is_planes(tokens):
    """python3/python .claude/skills/do-plan/planes.py: el script de solo lectura de do-plan."""
    return (
        len(tokens) >= 2
        and tokens[0].lower() in {"python3", "python"}
        and tokens[1].strip("\"'").replace("\\", "/").endswith(".claude/skills/do-plan/planes.py")
    )


def check_segment(segment, powershell):
    tokens = segment.split()
    name = tokens[0].lower() if powershell else tokens[0]

    if is_planes(tokens):
        return True
    if name == "git":
        return check_git(tokens)
    if powershell:
        return name in PS_READ or name.startswith("format-")
    if name not in BASH_READ:
        return False
    if name == "find" and any(t in FIND_WRITE for t in tokens):
        return False
    if name == "sed" and any(t.startswith("-i") or t == "--in-place" for t in tokens):
        return False
    return True


def check_shell(data):
    command = (data.get("tool_input") or {}).get("command") or ""
    powershell = data.get("tool_name") == "PowerShell"

    # En PowerShell la comilla invertida es el carácter de escape, no una sustitución.
    if "$(" in command or ("`" in command and not powershell):
        deny("no se permiten sustituciones de órdenes. do-plan solo usa órdenes de lectura.")
    if ">" in NULL_REDIRECT.sub("", command):
        deny("no se permiten redirecciones a ficheros. do-plan no escribe fuera de agents_plans/.")

    for segment in re.split(r"\|\||&&|[;|\n]", command):
        segment = segment.strip()
        if segment and not check_segment(segment, powershell):
            deny(f"«{segment}» no es una orden de solo lectura. do-plan no modifica ficheros ni git.")


def main():
    try:
        # Se lee en bytes y se decodifica como UTF-8: en Windows stdin usa otra codificación por defecto.
        data = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    except Exception:
        deny("no se ha podido leer la llamada; se bloquea por seguridad.")

    tool = data.get("tool_name")
    if tool in EDIT_TOOLS:
        check_edit(data)
    elif tool in SHELL_TOOLS:
        check_shell(data)


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as error:
        deny(f"error interno ({error}); se bloquea por seguridad.")
