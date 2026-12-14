---
name: do-plan-aplicar
description: "Aplica un plan guardado en la carpeta de planes (por defecto agents_plans/, carpetas AAAA-MM-DD-HHmm-nombre/), sea de la clase que sea. Sin argumento busca el último plan (la hoja más reciente de la cadena de sources) y pregunta con AskUserQuestion si es ese, resumido en dos líneas con su título y su description; si no lo es, pide la ruta. Lee el plan y toda su cadena y lo ejecuta respetando su intención, lo descartado y lo que queda fuera de alcance. Hace una a una las tareas con check pendientes (- [ ]), sin reintentos, y las marca ✅ o ❌; con alguna en ❌ (también si ya lo estaba) se para. Las fases (tareas-001.md, tareas-002.md...) las aplica seguidas y en orden, actualizando la wiki al acabar cada una. Úsala cuando se pida aplicar, ejecutar o llevar a cabo un plan."
sources:
  - resource: /AGENTS.md
    title: Ramas, modelos y protocolo antibucles
  - resource: /agents_plans/README.md
    title: Convención de los planes
  - resource: /.claude/skills/do-plan/planes.py
    title: Último plan y cadena de sources
  - resource: /.claude/skills/k-wiki/SKILL.md
    title: Cómo se lee y se escribe la wiki
---

# do-plan-aplicar

Aplica un plan escrito con `do-plan` y documenta en la wiki lo que se ha hecho. Busca el plan, lo aplica y actualiza la wiki, todo en esta misma sesión y sin subagentes.

| Fichero | Qué contiene | Cuándo se carga |
|---|---|---|
| `SKILL.md` | El procedimiento completo | Siempre |

## Modelo

Implementación, según `/AGENTS.md`: **Sonnet** (effort medium). Antes de empezar, comprueba el modelo de la sesión. Si no es Sonnet, para y di que hace falta Sonnet.

## Entradas y salidas

- **Entrada:** `$ARGUMENTS`, la ruta de un documento de plan (opcional).
- **Carpetas:** las entradas `planes` y `wiki` de `agents.config.json`, en la raíz del repositorio. Si el fichero o la entrada no existen, `agents_plans` y `agents_wiki`. En lo que sigue, `<wiki>` es la carpeta de la wiki.
- **Salidas:** los cambios que pide el plan, sus checks marcados, la wiki actualizada y un resumen en el chat.

## Los planes

Son los que escribe `do-plan`; sus reglas están en `/agents_plans/README.md`. Cada carpeta puede tener especificación, análisis, diseño con sus anexos y tareas, con secciones como Intención, Contexto, Decisiones, Documentación, Dudas pendientes, Discrepancias, Descartado y Fuera de alcance.

- **El plan es la carpeta de proyecto entera** (`agents_plans/AAAA-MM-DD-HHmm-nombre/`), sea cual sea el documento elegido: especificación, análisis, diseño, anexo o parte. La de un anexo de `diseno/` es la carpeta de arriba. Si tiene `tareas.md` o `tareas-NNN.md`, es un **plan con tareas**.
- Una tarea es **solo** un check `- [ ] **N. Tarea**` de `tareas.md` o `tareas-NNN.md`, con `Archivos` y `Verificación` sangrados debajo. Los demás checks (por ejemplo, los «Criterios de aceptación» de `especificacion.md`) no son tareas ni se marcan.
- Estados: `- [ ]` pendiente, `- [✅]` hecha (`- [x]` también cuenta como hecha), `- [❌]` fallida.
- **Partes:** los `tareas-NNN.md` de la carpeta del plan. Cada uno es una fase.

## Restricciones

- Solo se trabaja en `dev`, `dev-*` o `ft/*` (`/AGENTS.md`); en cualquier otra rama, o sin rama, para y dilo. No crees ni cambies de rama.
- Sin commit, push ni merge.
- De los planes solo se cambian los checks.
- Sin reintentos: una tarea que falla queda en ❌ y se para. Es más estricto que el máximo de 2 de `/AGENTS.md`.
- Guardar un plan no autoriza a aplicarlo. La autorización es lanzar esta skill y confirmar el plan: darlo como argumento o decir que sí a la pregunta de la fase 1.
- `do-plan` deja activo `guardia.py` en su sesión: si en esta se ha usado `do-plan`, para y di que el plan se aplica en otra sesión.
- No se supone nada: lo que no se puede comprobar se pregunta, con `AskUserQuestion` si las respuestas son cerradas.

## Procedimiento de ejecución

### 0. Comprobaciones previas

Modelo Sonnet, sesión sin `do-plan` y rama `dev`, `dev-*` o `ft/*` (`git branch --show-current`; si no devuelve nada, no hay rama). Apunta el `git status` inicial, para no confundir cambios que ya estaban con los del plan. Si en cualquier fase `guardia.py` bloquea una escritura, para y di que el plan se aplica en otra sesión.

### 1. Elegir el plan

- **Con argumento:** comprueba que existe y está en la carpeta de planes.
- **Sin argumento:** ejecuta `python .claude/skills/do-plan/planes.py` desde la raíz. Da el último proyecto, sus hojas y la cadena de cada una. Propón la hoja más reciente, resumida en dos líneas (su título y su `description`), con `AskUserQuestion`. Si hay varias hojas, nómbralas: son del mismo plan, no opciones excluyentes. Si no es ese, pide la ruta.

### 2. Buscar ❌

Antes de leer la cadena, busca en el `tareas.md` y los `tareas-NNN.md` de la carpeta del plan (si no hay, en el documento elegido):

```bash
grep -n -E '^[[:space:]]*- \[❌\]' <ficheros>
```

Si hay alguna, di qué tareas son (fichero y texto) y que, para seguir, hay que arreglar lo que falla y volver a dejarlas como `- [ ]`. **Para:** no leas la cadena, no apliques nada y no documentes.

### 3. Leer y preparar

1. Carga la skill `k-wiki`. Antes de aplicar nada, lee las páginas de `<wiki>` relacionadas con el plan y siempre el `ADR.md` de la carpeta afectada, exista o no `index.md`.
2. Ejecuta `python .claude/skills/do-plan/planes.py <documento>` con el documento elegido y con cada fichero de tareas de la carpeta. Lee cada fichero de las cadenas, del primero al último, con los anexos que enlazan, y los de tareas enteros (Intención, Decisiones, Documentación, Descartado y Fuera de alcance incluidos). Las Decisiones, lo Descartado y lo Fuera de alcance de los anteriores siguen valiendo; si el plan tiene Discrepancias con ellos, manda el plan. Si falta alguna fuente, dilo y pregunta.
3. Lee entero el documento elegido. **Manda la Intención:** si un paso choca con la realidad, decide según el porqué del plan y no según la letra.
4. Lee los ficheros y enlaces del Contexto. Si han cambiado tanto que el plan ya no vale, dilo y pregunta antes de seguir.
5. Pregunta las Dudas pendientes que sigan sin resolver.
6. Mira los checks: las hechas no se repiten y se sigue por la primera pendiente. Si a la última fase con todo hecho le falta la documentación (sesión cortada), actualízala (fase 5) antes de seguir; lo mismo si está todo hecho y sin documentar. Si no se puede saber si falta, pregunta.

### 4. Ejecutar

**Plan sin tareas:** antes de aplicarlo, comprueba en el código y en la wiki si ya está hecho; no lo apliques dos veces. Si lo parece o no se puede saber, pregunta. Si está hecho pero sin documentar, documéntalo (fase 5). Si no está hecho, aplícalo directamente y comprueba lo hecho contra lo que pide el plan. Si no se puede terminar o la comprobación falla, **para** sin documentar y di qué falla; si va bien, pasa a la fase 5. Si el documento no pide ninguna acción aplicable, pregunta antes de seguir.

**Plan con tareas:** si el documento elegido no es de tareas, di antes de ejecutar que se van a ejecutar las tareas de la carpeta y pide un sí. Hazlas tú, una a una y en orden: primero las de `tareas.md`, si existe, y después las de cada parte por su número, de 001 en adelante, sea cual sea la parte elegida como plan.

1. Si la tarea choca con la realidad o la intención, necesita una decisión del usuario o pide algo prohibido en Restricciones, pregunta antes de empezarla.
2. Haz solo esa tarea.
3. Comprueba su `Verificación`. Si no tiene, comprueba que está hecho lo que pide. Si la verificación no la puedes ejecutar en la sesión (visual o manual), pide al usuario que la compruebe y no marques ❌ ni ✅ hasta que responda.
4. Si va bien, marca `- [✅]` en su fichero antes de pasar a la siguiente.
5. Si no se puede terminar o la comprobación no pasa, marca `- [❌]` y **para:** ni más tareas ni documentación. Di qué tarea ha fallado y qué falla. Las ✅ se quedan.

**Fases:** se aplican todas en la misma ejecución, sin preguntar entre una y otra. Con todas las tareas de una fase en ✅, documéntala (fase 5) antes de empezar la siguiente.

### 5. Documentar la wiki

Al acabar cada fase, o al final si no hay fases. Sigue `k-wiki`.

1. Parte de la sección Documentación del plan, de las decisiones y lo Descartado de la cadena y de lo que se haya hecho distinto.
2. La fuente de lo que escribes es el código tal como ha quedado, con `git diff HEAD` (incluye lo preparado) y `git status` (para los ficheros nuevos). Se escribe lo hecho, no lo que decía el plan; los planes dan el porqué.
3. Antes de escribir nada, decide en el orden de «Cómo se escribe» de `k-wiki`: qué páginas, sus nombres y sus carpetas. Después escribe cada fichero.
4. Sin enlaces ni menciones a la carpeta de planes. No reorganices páginas que el plan no toque. En `ADR.md`, respeta el formato y el orden de entradas que ya tenga el fichero.
5. Si `<wiki>/index.md` no existe, créalo como dice `k-wiki`, con todas las páginas que haya y su `description` (de un tema solo se enlaza su `TEMA.md`), aunque no haya nada más que cambiar. A las páginas sin frontmatter añádeles solo su `description` (la misma frase del índice), sin reorganizarlas ni cambiar su contenido.
6. Con fases, documenta solo lo ya aplicado.

Si no hay nada que cambiar (aparte de crear `index.md` cuando falta), no toques nada más de la wiki y dilo en el resumen.

**Repaso:** lee el `git diff HEAD` de la wiki y sus ficheros nuevos. No puede haber contradicciones entre páginas ni con el código, el índice tiene que estar completo, no puede haber enlaces rotos ni menciones a planes, y cada ADR sigue el formato de su fichero. Haz como máximo una corrección; si el fallo persiste, para e informa.

### 6. Resumen final

Breve:

- Qué se ha hecho, paso por paso, y qué ha cambiado.
- Páginas de la wiki actualizadas y ADR nuevos o reescritos, o que la wiki no ha cambiado.
- Lo no hecho o distinto del plan, y por qué.
- Con tareas, cuántas están en ✅ y cuáles pendientes; con fases, cuáles están terminadas.
- Lo visto fuera de alcance que convendría hacer.
- Si ha cambiado mucho, sugiere hacer commit, sin hacerlo.

## Casos excepcionales

| Caso | Qué se hace |
|---|---|
| No hay planes | Dilo y para |
| La carpeta de proyecto más reciente no tiene documentos | Pide la ruta |
| La ruta no existe o no es un documento de la carpeta de planes | Pide otra |
| La carpeta de planes no es `agents_plans` | `planes.py` sin argumento no la mira: pide la ruta |
| `planes.py` falla | Enseña el error y para |
| Todo en ✅ y ya documentado | Dilo y no cambies nada |

## Condiciones de finalización

La tarea termina en uno de estos casos, siempre diciendo el resultado:

- Se ha parado: por una ❌, por una restricción, por un plan que ya no vale o por una pregunta sin respuesta, con el motivo dicho.
- El plan está aplicado (con tareas, ninguna en `- [ ]` ni en `- [❌]`), la wiki está revisada y el resumen entregado.
