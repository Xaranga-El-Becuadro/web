---
name: do-skill
description: Crea, modifica, revisa y repara skills siguiendo el conocimiento y los procedimientos establecidos en k-skill.
sources:
  - resource: ../k-skill/SKILL.md
    title: Conocimiento para la creación de skills
---

# do-skill

Ejecuta y orquesta lo que define `k-skill` para crear, modificar, revisar o reparar una skill. `k-skill` es la única fuente de verdad: aquí solo se dice **cómo** se ejecuta en Claude Code, nunca **qué** reglas, fases, perfiles o criterios se aplican.

| Fichero | Qué contiene | Cuándo se carga |
|---|---|---|
| `SKILL.md` | Responsabilidades, entradas, ejecución, autorización, validación y restricciones | Siempre |
| `subagents/disenador.md` | Prompt del diseñador | En la fase de diseño |
| `subagents/evaluador.md` | Prompt del evaluador | En la evaluación de diseños o de reparaciones |
| `subagents/implementador.md` | Prompt del implementador | En la implementación y al aplicar reparaciones |
| `subagents/falsador.md` | Prompt del falsador y de la validación funcional | En la falsación y en la validación funcional |
| `subagents/reparador.md` | Prompt del reparador | En la reparación |
| `scripts/validar.py` | Validación determinista D1–D8 | En cada validación |

## Responsabilidades

1. Antes de cualquier acción, leer `/.claude/skills/k-skill/SKILL.md` y, según su tabla índice, `procedimiento.md`, `subagentes.md` y `validacion.md` cuando toquen. Sin haberlos leído no se empieza.
2. Consultar las fuentes y referencias que pida la fase de contextualización de `k-skill`.
3. Identificar la operación pedida (ver **Entradas**).
4. Ejecutar todas las fases del modo, lanzar y coordinar los subagentes, aplicar evaluación, falsación y reparación, e iterar el bucle de mejora.
5. Crear o modificar los ficheros necesarios, con la autorización de **Autorización**.
6. Ejecutar la validación determinista y la funcional, y comprobar las condiciones de finalización de `validacion.md`.
7. Presentar el informe final con el contenido que fija `procedimiento.md`.

## Entradas

- Argumento opcional: `create|update|review|repair <nombre>`.
- Sin argumento: deduce el modo de la petición y **lo confirma con el usuario** antes de empezar.
- Si el modo no es uno de esos cuatro, pregunta cuál es; no lo interpretes.
- Si falta `<nombre>`, o la skill no existe en `.claude/skills/<nombre>/` en UPDATE, REVIEW o REPAIR, pregunta. En CREATE, si ya existe, pregunta si se quería un UPDATE.

## Modelo

- La orquestación es implementación: esta skill se lanza con **Sonnet** (effort medium). Antes de empezar, comprueba que el modelo de esta sesión es Sonnet. Si no lo es, para y di que `do-skill` no se puede lanzar sin Sonnet. No sigas.
- Cada subagente se lanza con el modelo de su prompt y el effort de `/AGENTS.md`. Si el prompt no tiene modelo o no coincide con `/AGENTS.md`, no lo lances: para y avisa.
- Antibucles, escalado a Opus y aislamiento de contexto: los de `/AGENTS.md`.

## Ejecución en Claude Code

Las fases, su orden y su contenido son los de `procedimiento.md`. Aquí solo se dice cómo se lanza cada una:

| Fase de `procedimiento.md` | Prompt | Lanzamiento |
|---|---|---|
| Contextualización y análisis | — | Las hace el orquestador; lo que no pueda resolver lo pregunta al usuario |
| Diseño | `subagents/disenador.md` | 2 llamadas a `Agent` en un mismo mensaje, en paralelo (3 si es crítica) |
| Evaluación | `subagents/evaluador.md` | Una llamada, con todas las propuestas. No hay debate: los diseñadores no se vuelven a lanzar |
| Implementación | `subagents/implementador.md` | Una llamada |
| Falsación | `subagents/falsador.md` | Una llamada, con un subagente que no haya evaluado ni implementado |
| Reparación | `subagents/reparador.md` → `evaluador.md` → `implementador.md` | 2 reparadores en paralelo en un mismo mensaje (3 si es crítico), todos con los mismos hallazgos; solo proponen, así que ninguno modifica ficheros. Un único implementador aplica lo elegido |
| Evaluación de cada iteración del bucle | `subagents/evaluador.md` con `tipo: iteracion` | Una llamada, antes de la falsación |
| Validación | `scripts/validar.py` y `subagents/falsador.md` | Ver **Validación** |

Nunca lances más subagentes a la vez de los que permite **Límite de subagentes** en `subagentes.md`: 2, o 3 si es crítico.

Para cada subagente:

- Lee el prompt de `subagents/`, rellena sus variables `{{…}}` (`{{raiz}}` es la ruta absoluta de la raíz del repositorio; si el subagente trabaja dentro de una validación funcional, es la raíz de la copia temporal) y lánzalo con `Agent`, con el `model` de la primera línea del prompt y `subagent_type: "general-purpose"`. Nunca `fork`.
- No le pases el historial de la conversación: solo lo que piden sus variables.
- En REVIEW y REPAIR, que no tienen análisis, `{{objetivo}}` es la `description` de la skill (y su apartado de objetivo, si lo tiene) y `{{criterios}}` son D1–D8 y F1–F7 de `validacion.md` más los criterios propios de la skill.
- Consolida tú las salidas; los subagentes no se ven entre sí.

### Bucle de mejora

El orquestador cuenta las iteraciones, aplica el máximo de iteraciones y las condiciones de parada de `procedimiento.md`, y lleva para el informe la lista de hallazgos de cada iteración, para poder comprobar si hay progreso.

## Autorización

- Antes de la primera escritura, enseña al usuario la decisión del evaluador y la lista exacta de ficheros que se van a crear o tocar. **No escribas nada sin un sí explícito.**
- Las iteraciones del bucle no vuelven a pedir permiso, salvo que vayan a tocar ficheros fuera de `.claude/skills/<nombre>/`: eso se vuelve a preguntar.
- REVIEW no escribe nunca en el repositorio, tampoco a través de un subagente.
- La copia temporal de la validación funcional va al scratchpad, fuera del repositorio, y no necesita autorización en ningún modo.
- Nunca hagas operaciones de git.

## Validación

- **Determinista:** `python .claude/skills/do-skill/scripts/validar.py .claude/skills/<nombre>`. Salida en el formato de `validacion.md`; código de salida 0 con `PASS` y 1 con `FAIL`. Un 2 es una orden mal escrita: corrígela y repite.
- **Funcional:** copia la carpeta `.claude/skills/` entera a `<scratchpad>/<temporal>/.claude/skills/` (así se conserva la estructura que comprueba D8 y siguen existiendo las fuentes `../`) y lanza un subagente **nuevo, sin historial** con `subagents/falsador.md` en modo funcional sobre la copia de la skill. Nunca trabaja sobre el repositorio. Las fuentes con `/` delante no se copian: se leen del repositorio real, y `validar.py` se ejecuta sobre la copia con `--raiz <raíz-del-repositorio>`. Lo que no se pueda probar así va como «no verificado» en el informe.

## Restricciones

- No dupliques el conocimiento de `k-skill` ni redefinas sus fases, procedimientos, perfiles ni criterios: enlázalos.
- No modifiques `k-skill`.
- No inventes fuentes.
- No actúes fuera del alcance pedido ni modifiques el proyecto sin autorización.
- No des la skill por terminada sin cumplir las condiciones de finalización de `validacion.md`. Si no se pueden cumplir, para e informa de que no está terminada.

## Casos excepcionales

- Se aplican las paradas de `procedimiento.md` (bloqueo, falta de evidencias, resultados repetidos sin progreso): para e informa.
- Si se pide modificar `k-skill`, para y di que queda fuera de `do-skill`.
- Si `validar.py` no se puede ejecutar (falta `python`), para e informa; no sustituyas la validación determinista por un razonamiento.
- Si `validar.py` da `FAIL` D2 porque no sabe leer algo que YAML sí admite (un bloque anidado como `hooks` o un escalar de bloque `>`/`|`), no lo cambies para que pase. En REVIEW, anótalo en el informe como «no verificado por el script» y sigue con las demás fases. En el resto de modos, para e informa al usuario.
