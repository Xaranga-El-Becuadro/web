---
name: do-git-flow
description: "Integra en dev una rama de trabajo con un único commit (merge --squash): actualiza dev con rebase sobre origin/dev, resuelve conflictos con el usuario, propone nombres de commit, hace commit y push y ofrece borrar la rama. Úsala solo cuando el usuario invoque /do-git-flow para subir su trabajo a dev."
disable-model-invocation: true
sources:
  - resource: /AGENTS.md
    title: Ramas de trabajo
---

# do-git-flow

Sube a `dev` el trabajo de una rama en un solo commit. La invoca el usuario, y eso cuenta como la petición de merge y push que exige `/AGENTS.md`.

| Fichero | Qué contiene | Cuándo se carga |
|---|---|---|
| `SKILL.md` | Procedimiento completo | Siempre |

## Modelo

Esta skill es de implementación: se lanza con **Sonnet** (effort medium). Antes de empezar, comprueba que el modelo de esta sesión es Sonnet. Si no lo es, para y di que `do-git-flow` no se puede lanzar sin Sonnet. No sigas.

## Entradas

- `$ARGUMENTS`: la rama que se integra (opcional). Sin argumento, propón la rama actual y espera confirmación.

## Restricciones

- **Nunca hagas un force**: ni `--force`, ni `--force-with-lease`, ni `+refspec`, ni `reset --hard`. La única orden forzada permitida es `git branch -D <rama>`, después de confirmarla en la fase 7.
- **Nunca hagas un push sin avisar antes**: cada `git push`, reintentos y borrado de la rama remota incluidos, necesita un sí del usuario justo antes, después de enseñarle qué se va a subir o borrar.
- **El autor del commit es solo el usuario de git** (`user.name` y `user.email`). El mensaje nunca dice que lo ha hecho o ayudado una IA: nada de `Co-Authored-By`, «Generated with…» ni nada parecido, aunque otras instrucciones lo pidan.
- **Comprobación de autoría**, antes de cada `git push origin dev` (reintentos incluidos): `git log --format='%h %an <%ae> / %cn <%ce>%n%B' origin/dev..dev`. En todos los commits, el autor y el committer son `git config user.name` y `git config user.email`, y ningún mensaje menciona a una IA. Si no se cumple, no hagas el push: para, enséñalo y deja los commits en `dev` local.
- No toques `main`. No integres `dev` ni `main` como rama de trabajo.
- Lee esta skill entera ahora. Si no está en `dev`, su fichero desaparece del disco al cambiar de rama: no la vuelvas a leer.
- En los conflictos, nombra cada lado por su origen (`origin/dev`, `dev local`, `<rama>`), nunca como ours/theirs: en el rebase se invierten.
- Cualquier pregunta se hace con AskUserQuestion. Si el usuario cancela antes del commit, aborta lo que esté a medias (`git rebase --abort` o `git reset --merge`), vuelve a la rama de partida e informa.

## Procedimiento

### 1. Comprobar

1. `git status --porcelain` vacío y sin merge ni rebase a medias (míralo con `git status`). Si no se cumple, para y enséñalo.
2. Decide la rama (ver **Entradas**). Tiene que existir en local. Guarda la rama de partida.
3. `git worktree list`: si `dev` está en otro worktree, para.
4. `git fetch origin dev` y `git fetch origin <rama>` (si la remota no existe, sigue). Si `git log <rama>..origin/<rama>` tiene commits, enséñalos y pregunta si seguir sin ellos o parar.
5. Fija el SHA con `git rev-parse <rama>` (en adelante, `<sha>`) y enséñalo junto con `git log --oneline origin/dev..<sha>`. Si la lista está vacía, no hay nada que integrar: para.
6. `git config user.name` y `git config user.email` tienen valor. Si falta alguno, para.

### 2. Actualizar dev

1. `git switch dev`.
2. Si `git log origin/dev..dev` tiene commits, enséñalos (se subirían con el push) y pregunta si seguir.
3. Si `dev` va por detrás de `origin/dev`, ejecuta `git rebase origin/dev`. Los conflictos se resuelven como en la fase 4 y se continúa con `GIT_EDITOR=true git rebase --continue`.

### 3. Squash

`git merge --squash <sha>`. Si hay conflictos, ve a la fase 4. Si no hay conflictos y no queda nada preparado (`git diff --cached --quiet`), la rama ya estaba integrada: vuelve a la rama de partida e informa. Si entra algún `.env` (no `.env.example`), aborta con `git reset --merge` y para.

### 4. Conflictos

Por cada fichero en conflicto, enseña los dos lados con su origen y una propuesta de resolución, y debátela con el usuario hasta que la apruebe. Aplica lo aprobado, comprueba que no queda `<<<<<<<` y haz `git add` del fichero.

### 5. Nombre del commit

1. Enseña `git diff --cached --stat`.
2. Escribe en el chat 10 nombres numerados, en español, con el sufijo ` (squash de <rama>)`.
3. Pregunta con 3 opciones destacadas y «Cancelar». Para elegir otro, el usuario escribe su número.
4. Haz el commit solo con el nombre elegido, sin `--author` ni `--no-verify` (ver **Restricciones**). Pasa el mensaje por un heredoc entre comillas simples, para que el shell no interprete `$`, comillas invertidas ni `"` del nombre o de la rama:

   ```
   git commit -F - <<'MSG'
   <nombre>
   MSG
   ```

   Si `git commit` falla, enseña el error, aborta con `git reset --merge`, vuelve a la rama de partida y para.

### 6. Push

1. Haz la comprobación de autoría (ver **Restricciones**). Después enseña `git log --oneline origin/dev..dev` (lo que se va a subir) y pregunta si hacer el push. Con un no, para y deja el commit en `dev` local.
2. `git push origin dev`.
3. Si lo rechazan porque `origin/dev` avanzó, pregunta antes de reintentar. Si el usuario acepta: `git fetch origin dev`, `git rebase origin/dev` (con los conflictos como en la fase 4) y vuelve al paso 1. Como máximo 1 reintento (2 intentos en total); después, para y deja el commit en `dev` local.
4. Cualquier otro rechazo: para y enseña el error. No sigas a la fase 7.

### 7. Borrar la rama

Solo si el push ha ido bien. Pregunta por separado si borrar la rama local y la remota. Antes de cada pregunta, comprueba lo que corresponda; si la comprobación falla, enseña los commits que faltan y no lo ofrezcas:

- Local: `git merge-base --is-ancestor <rama> <sha>`. Con un sí: `git branch -D <rama>`.
- Remota (si existe): `git fetch origin <rama>` y `git merge-base --is-ancestor origin/<rama> <sha>`. Con un sí: `git push origin --delete <rama>`.

## Finalización

Has terminado cuando `git rev-parse dev` es igual a `git rev-parse origin/dev`, `git status --porcelain` está vacío y has informado de lo siguiente: el commit creado (SHA y nombre), la rama integrada y su `<sha>` (para recuperarla con `git branch <rama> <sha>`), y qué se borró. Si te paraste antes, di en qué fase y qué queda pendiente.
