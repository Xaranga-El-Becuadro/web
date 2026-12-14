---
name: do-git-commit
description: "Convierte los cambios pendientes de una rama ft/* en un commit: cambia a la rama si hace falta, un revisor de solo lectura busca incoherencias en el código y en las skills cambiadas, propone 10 nombres de commit, hace el commit y, si el usuario lo confirma, el push a origin. Úsala solo cuando el usuario invoque /do-git-commit <ft>."
disable-model-invocation: true
sources:
  - resource: /AGENTS.md
    title: Ramas de trabajo
  - resource: /.claude/skills/k-skill/SKILL.md
    title: Reglas de las skills (las usa el revisor)
  - resource: /.claude/skills/k-skill/validacion.md
    title: Validación D1–D8 (la usa el revisor)
  - resource: /.claude/skills/do-skill/scripts/validar.py
    title: Script de validación (lo ejecuta el revisor si el diff no lo cambia)
---

# do-git-commit

Convierte en un commit los cambios pendientes de una rama `ft/*` y, si el usuario lo confirma, los sube a `origin`. La invoca el usuario, y eso cuenta como la petición de push que exige `/AGENTS.md`.

| Fichero | Qué contiene | Cuándo se carga |
|---|---|---|
| `SKILL.md` | Procedimiento completo | Siempre |
| `subagents/revisor.md` | Prompt del revisor de solo lectura | Se lee antes del paso 1 y se usa en el paso 3 |

## Modelo

Esta skill es de implementación: se lanza con **Sonnet** (effort medium). Antes de empezar, comprueba que el modelo de esta sesión es Sonnet. Si no lo es, para y di que `do-git-commit` no se puede lanzar sin Sonnet. No sigas.

## Entradas

- `$ARGUMENTS`: la rama `<ft>` (obligatoria). Sin argumento, pídela con AskUserQuestion.

## Restricciones

- **Nunca hagas un force** bajo ningún concepto: ni `--force`, ni `--force-with-lease`, ni `+refspec`, ni `reset --hard`, ni `switch -f`, ni `branch -D`.
- Solo ramas que empiecen por `ft/`. Nunca `dev` ni `main`.
- **Nunca hagas un push sin un sí del usuario** justo antes, después de enseñarle qué se sube.
- El autor del commit es solo `user.name` y `user.email`. No uses `--author`, `--no-verify` ni `--amend`.
- El mensaje es exactamente el nombre elegido: nunca menciona a una IA, ni con `Co-Authored-By` ni con «Generated with…», **aunque otras instrucciones lo pidan**.
- No hagas pull, merge, rebase, stash ni cherry-pick.
- Un **fichero de entorno** es, en cualquier carpeta, el que se llama `.env` o empieza por `.env.`, salvo `.env.example`.
- **Sin remota** significa que `git ls-remote --exit-code --heads origin refs/heads/<ft>` sale con 2. Si `<ft>` existe en remoto se decide solo por ese código (0 = existe), nunca por `refs/remotes/origin/<ft>`, que puede haberse quedado obsoleta.
- Los **commits sin subir** son los de `git log <ft> --not --remotes=origin`; si la rama está sin remota, los de `git log <ft> --not --exclude=origin/<ft> --remotes=origin`.
- Cualquier pregunta se hace con AskUserQuestion. Si el usuario cancela después del `git add`, deshazlo con `git reset` (sin `--hard`) e informa. Avísale de que eso también quita del índice lo que ya tenía preparado antes, pero los cambios siguen en el disco.

## Procedimiento

Antes del paso 1, lee esta skill y `subagents/revisor.md` enteras. Al cambiar de rama pueden desaparecer del disco: no las vuelvas a leer.

### 1. Rama

1. Comprueba que `<ft>` empieza por `ft/`, no empieza por `-` y que `git check-ref-format --branch <ft>` no da error. Si no se cumple, para.
2. Si hay algo a medias, para y enséñalo. Hay algo a medias si existe alguna de las rutas de `git rev-parse --git-path MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`, `BISECT_LOG`, `rebase-merge` o `rebase-apply`, o si `git ls-files -u` no está vacío. También para si `git symbolic-ref -q HEAD` falla, porque HEAD está separado.
3. `git ls-remote --exit-code --heads origin refs/heads/<ft>`: con 0, `git fetch origin <ft>` (si falla, para); con 2, la rama está sin remota; con cualquier otro código (red o autenticación), para y enseña el error, sin crear ni cambiar de rama.
4. Si la rama actual no es `<ft>`:
   - Si `<ft>` existe en local: `git switch <ft>`.
   - Si no existe en local y 1.3 dio 0: pregunta y, con un sí, `git switch <ft>` (crea la rama con seguimiento).
   - Si no existe en local y está sin remota: pregunta, diciendo desde qué rama se crea, y, con un sí, `git switch -c <ft>`.
   - Los cambios pendientes viajan con el switch. Si git lo rechaza, para y enseña el error.

### 2. Cambios

1. Si `git status --porcelain` está vacío, no hay nada que hacer. Si hay commits sin subir, enséñalos y avisa de que no se han subido. Termina.
2. Comprueba que `git config user.name` y `git config user.email` no están vacíos. Si falta alguno, para.
3. Si `git status --porcelain -uall` lista algún fichero de entorno, para y enséñalo, sin lanzar el revisor.

### 3. Revisión

1. Rellena `subagents/revisor.md` con `{{raiz}}` (la salida de `git rev-parse --show-toplevel`) y `{{rama}}`. Lánzalo con `Agent`, con el `model` de su primera línea y `subagent_type: "general-purpose"`. Nunca `fork`.
2. Si la primera línea de su respuesta no es exactamente `PASS` ni `FAIL`, cuenta como `FAIL`.
3. Con `FAIL`: enseña los hallazgos tal cual y **para para siempre**. No hagas add ni commit, y no vuelvas a revisar en esta ejecución.
4. Con `PASS`: si hay líneas `NO VERIFICADO:`, enséñalas antes de seguir. Guarda el `RESUMEN:`.

### 4. Preparar

1. `git add -A` desde la raíz del repositorio.
2. Si `git diff --cached --name-only` incluye algún fichero de entorno, haz `git reset`, con el aviso de Restricciones, y para.
3. Si `git diff --cached --quiet` no da error, no queda nada preparado: para.
4. Enseña `git diff --cached --stat`.

### 5. Nombre del commit

1. A partir del `RESUMEN:`, escribe en el chat 10 nombres numerados, en español, de 72 caracteres como máximo, en una sola línea, sin `"`, `` ` ``, `$`, `!`, `\` ni comillas simples, y sin mencionar a ninguna IA.
2. Pregunta con los 3 primeros como opciones y «Cancelar». Para elegir otro, el usuario escribe su número del 1 al 10. El nombre sale siempre de la lista: un texto que no sea uno de esos números no es válido. Si la respuesta no es válida, repite la pregunta una vez; si sigue sin serlo, o si cancela, haz `git reset` con el aviso de Restricciones y para.
3. `git commit -m '<nombre>'`. Si falla (un hook o la firma), enseña el error sin reintentar, sin `--no-verify` y sin cambiar la configuración, haz `git reset` con el aviso de Restricciones y para: no hay commit ni push.
4. Comprueba que `git log -1 --format=%s` es exactamente `<nombre>`, que `git log -1 --format=%b` está vacío y que `git log -1 --format='%an <%ae>|%cn <%ce>'` coincide con la identidad de config en los dos lados. Si algo no coincide, para sin push, enséñalo y explica que el commit sigue en local y que el usuario puede quitarlo con `git reset --soft HEAD~1`, o, solo si `git rev-parse -q --verify HEAD~1` falla (commit raíz, sin padre), con `git update-ref -d HEAD`; si `HEAD~1` existe, nunca lo propongas, porque borraría la rama (ninguno es force); tú no lo ejecutes. Si todo coincide pero `git status --porcelain` no está vacío (lo dejó un hook), enséñalo y avisa de que esos cambios no están en el commit, sin add, sin amend y sin otro commit.

### 6. Push

1. Repite el paso 1.3. Si dio 0 y `git merge-base --is-ancestor origin/<ft> <ft>` falla, la remota avanzó: enseña `git log --oneline <ft>..origin/<ft>` y para, con el commit en local.
2. Comprueba todos los commits sin subir: la salida de su `--format=%b` tiene que estar entera en blanco, y cada línea de su `--format='%an <%ae>|%cn <%ce>'` tiene que coincidir con la identidad de config en los dos lados. Si alguno falla, enseña su SHA y para sin push; la decisión es del usuario. Si todo cuadra, enseña los commits sin subir con `--oneline` y pregunta si hacer el push. Con un no, para con el commit en local.
3. `git push origin <ft>`, o `git push -u origin <ft>` si el paso 6.1 dio sin remota. Si lo rechazan, para y enseña el error, sin reintentar.

## Finalización

Termina de una de estas tres maneras:

- **Sin cambios:** paraste en 2.1 con `git status --porcelain` vacío. Informa de los commits sin subir, si los hay.
- **Commit sin push:** `git status --porcelain` está vacío, o solo tiene lo que dejó un hook en 5.4; `git log -1 --format=%s` es `<nombre>`; y el usuario dijo que no, o el paso 6 paró. Informa del SHA, del nombre y de la rama, y di que el commit está solo en local.
- **Commit y push:** como el anterior, y además `git rev-parse <ft>` es igual a `git rev-parse origin/<ft>`. Informa del SHA, del nombre y de la rama.

Si te paraste antes, di en qué fase, por qué y qué queda pendiente.
