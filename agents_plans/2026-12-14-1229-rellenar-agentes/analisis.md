---
type: plan
description: Qué hay que cambiar en AGENTS.md, la wiki y las skills para que el sistema de agentes funcione en este repo solo frontend, y qué contienen las skills nuevas.
sources:
  - resource: especificacion.md
---

# Análisis: rellenar AGENTS.md, CLAUDE.md y skills

Determina qué falla hoy en las skills por haberse copiado de un proyecto con backend, y concreta las reglas de `AGENTS.md` y las skills nuevas que pide la especificación.

## Intención

Las skills remiten a `/AGENTS.md` para reglas que no están escritas ahí, exigen una wiki con carpetas que este repo no tiene y citan fuentes inexistentes. El resultado es que `do-wiki-update` aborta, `validar.py` da `FAIL` en `k-skill`, `do-plan-aplicar` y `do-wiki-update`, y el revisor de commits no valida. Se quiere dejar una única fuente de reglas en `AGENTS.md`, la wiki y las skills coherentes con un repo solo frontend, y las tres skills nuevas del proyecto.

## Contexto

- Especificación: [especificacion.md](especificacion.md).
- Guía de la wiki y de `AGENTS.md`: https://logongas.es/doku.php?id=cursos:sdd:agents_wiki y la página `07-agents-md`.
- Reglas de skills: `/.claude/skills/k-skill/SKILL.md`, `procedimiento.md`, `subagentes.md` y `validacion.md`.
- Auditoría de las skills hecha para este análisis (solo lectura). `AGENTS.md` no contiene ramas, modelos por rol, effort, antibucles, formato de ADR ni reglas de push.
- En Windows `python3` es el stub de Microsoft Store y falla; `python` (3.12) funciona.
- `.claude/settings.local.json` tiene un permiso `Bash(rmdir frontend/agents_plans)` sobrante, que no entra en este plan.

## Situación actual

Qué rompe y dónde, agrupado por causa:

| Causa | Dónde | Efecto |
|---|---|---|
| Falta `/agents_plans/README.md` | `k-skill/SKILL.md:8`, `do-plan-aplicar/SKILL.md:7`, `do-plan/SKILL.md:14` | `validar.py` D5 falla; no se pueden leer las reglas de planes |
| Falta la skill `k-wiki` | `do-plan-aplicar/SKILL.md:11,75,98,102,104` | La fase de wiki no tiene reglas que cargar |
| Fuentes de `comun/` y `back/` | `do-wiki-update/SKILL.md:9,10` | D5 falla |
| Plan `wiki-real` inexistente | `do-wiki-update/SKILL.md:12` | D5 falla |
| `do-wiki-update` exige `dominio/`, `comun/`, `back/` y `front/` | `do-wiki-update/SKILL.md:66`, lógica de destinos en `:53,79,91` | Aborta siempre en el paso 1.3 |
| El revisor espera `backend/`, `frontend/` y `tecnologia.md` | `do-git-commit/subagents/revisor.md:16` | No lee `AGENTS.md` ni la wiki al cambiar `src/` |
| `python3` | `do-git-commit/subagents/revisor.md:17`, `do-plan/SKILL.md:29`, `do-plan-aplicar/SKILL.md:61,76` | El revisor no ejecuta `validar.py`; el primer intento de las demás falla |
| Anexos y marcas de backend | `do-plan/SKILL.md:32-33,55,80`, `plantillas/diseno/diseno-api.md`, `plantillas/diseno.md:28`, `plantillas/tareas.md:5` | El flujo ofrece un anexo imposible; `planes.py` listaría una fuente inexistente |
| `/AGENTS.md` sin modelos, effort, antibucles, ramas ni ADR | `do-skill`, `k-skill`, `do-wiki-update`, `do-plan-aplicar`, `do-git-*` | Las skills remiten a reglas que no existen; `do-skill` no puede comprobar el modelo de sus subagentes |
| `origin/dev` no existe | `do-git-flow/SKILL.md:44-52,79-82` | El flujo de integración falla hasta que exista |

`grill-me` y `grilling` no tienen referencias al repo: no requieren cambios.

## Datos y entidades implicados

- Ficheros de reglas: `/AGENTS.md` (hoy 29 líneas), `/CLAUDE.md` (`@AGENTS.md`) y `/agents_plans/README.md` (nuevo).
- Wiki: `agents_wiki/web/` pasa a `agents_wiki/front/`. Cambian `index.md`, `wiki.md`, `dominio/*`, las páginas de `front/` y el índice de `AGENTS.md`.
- Skills a modificar: `do-git-commit` (con `subagents/revisor.md`), `do-plan` (con `plantillas/`), `do-plan-aplicar`, `do-wiki-update` y `k-skill`.
- Skills nuevas: `k-wiki`, `do-componente`, `do-seccion` y `do-traducir`.
- Plan a corregir: [sistema-diseno](/agents_plans/2026-12-14-1221-sistema-diseno/especificacion.md) (dos rutas `web/` → `front/`).

## Flujos y casos de uso

- **Reglas globales**: cada skill las lee de `/AGENTS.md`, sin copiarlas.
- **Cambio de wiki**: `do-plan-aplicar` carga `k-wiki`, que define dónde y cómo se escribe; `agents_wiki/wiki.md` es el resumen para humanos y `k-wiki` lo cita.
- **Subagentes de `do-skill`**: el modelo de la primera línea de cada prompt se compara con la tabla de `AGENTS.md`.
- **Skills nuevas** (las lanza solo el usuario, con Sonnet medium, y paran si la sesión no usa Sonnet):
  - `do-componente <nombre> [carpeta]`: crea un componente standalone con `.ts`, `.html`, `.scss` y `.spec.ts`, `OnPush`, nombres en castellano y las reglas de dependencias de `front/arquitectura.md`.
  - `do-seccion <nombre>`: crea la feature con ancla en `app.html`, modelo, datos, claves en `es.json` y `ca.json` y spec; la añade a `app.ts`.
  - `do-traducir <clave> <es> <ca>`: añade la clave en los dos JSON en el mismo sitio y comprueba que ambos tienen las mismas claves.

## Restricciones

- Las skills `do-*` no duplican el conocimiento de las `k-*` y no copian las reglas de `AGENTS.md`.
- `k-skill` no se modifica de forma que cambien sus reglas: solo se corrige su fuente inexistente (`/agents_plans/README.md`) al crear ese fichero.
- `AGENTS.md` debe ser corto: menos de 60 líneas, sin `@ruta` y con la wiki como índice con cuándo leer cada página.
- `do-plan` y `guardia.py` solo permiten escribir en `agents_plans/`: este análisis solo propone los cambios.
- Cada skill nueva debe pasar `validar.py` (D1–D8) y la validación funcional de `/do-skill`.
- `python`, no `python3`, en las instrucciones.

## Riesgos

- Renombrar `web/` a `front/` rompe enlaces en la wiki, `AGENTS.md`, las skills y los dos planes. Se resuelve con una tarea de búsqueda de `agents_wiki/web` al final.
- `AGENTS.md` con todas las reglas puede superar 60 líneas. Se mitiga resumiendo y enlazando a la wiki.
- `do-git-flow` no funcionará hasta que exista `origin/dev`, acción de git que no entra en los planes.
- Adaptar `do-wiki-update` a una wiki sin `comun/` ni `back/` toca una skill que decide destinos; la validación funcional debe probar un caso solo con `dominio/` y `front/`.
- Eliminar `diseno-api.md` cambia una plantilla de `do-plan`; los proyectos futuros con backend tendrían que volver a añadirla.

## Decisiones

- **`AGENTS.md` fija modelo y effort por rol**: Sonnet medium para planificación e implementación (con Opus low también para `grill-me`/`grilling`); subagentes de `do-skill`: diseñador, evaluador y reparador con Opus low, implementador y falsador con Sonnet medium, revisor de commits con Sonnet medium; búsqueda de datos de `grilling` con Haiku high; `Explore` de `do-plan` con Sonnet medium. Es la tabla que `do-skill` compara con los prompts.
- **Antibucles**: regla general de 2 intentos con Sonnet y 1 con Opus (low), luego se para. Excepciones más estrictas documentadas en `AGENTS.md`: `do-plan-aplicar` (sin reintentos) y `do-git-flow` (1 reintento de push). _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Ramas**: se trabaja y se hace commit en `ft/*`; `dev` y `dev-*` solo para integrar con `do-git-flow`; `main` intocable. Push y merge solo si el usuario los pide; los commits no mencionan a una IA.
- **Crear `/agents_plans/README.md`** con la convención de la guía: carpetas, cabecera con `sources`, cadena y esqueleto del contenido, sin duplicar `do-plan`.
- **Repo solo frontend**: se quita `diseno-api.md`, la pregunta "backend, frontend o las dos" y las marcas a `comun/` y `back/`; las marcas de ADR apuntan a `front/ADR.md`.
- **`do-wiki-update` y el revisor** aceptan una wiki con `dominio/` y `front/`; sin `comun/` ni `back/` no se aborta.
- **`python` en lugar de `python3`** en las instrucciones.
- **`grill-me` y `grilling` se mantienen**: `grill-me` es la entrada del usuario y delega en `grilling`.
- **`wiki.md` es el resumen humano y `k-wiki` las reglas del agente**, citándolo en lugar de duplicarlo.
- **Corrección de `sistema-diseno`**: solo las dos rutas a `front/`, como tarea explícita.

## Dudas pendientes

- Contenido exacto de las tres skills nuevas: argumentos, ficheros que generan y comprobaciones. Se define en el diseño.
- Si se quiere que `do-git-flow` cree `origin/dev` o lo haga el usuario.
- Estructura final de `k-wiki` (qué va en `SKILL.md` y qué en ficheros auxiliares).

## Discrepancias

- La especificación dice "búsqueda con Haiku (effort high)". En las skills solo `grilling` lanza subagentes con Haiku; los de `do-plan` son Sonnet medium. Se corrige en `AGENTS.md`, afecta a [especificacion.md](especificacion.md).
- La especificación no incluye crear `/agents_plans/README.md`, quitar el backend de `do-plan` ni cambiar `python3`. Este análisis lo añade, afecta a [especificacion.md](especificacion.md).
- La especificación pide "hacer `comun/` y `back/` opcionales en `do-wiki-update` y `do-git-commit`". El análisis encuentra que `do-git-commit` no los exige; el cambio es en el revisor (`revisor.md:16`).

## Descartado

- Dejar `diseno-api.md` en `do-plan` por si hay backend: sobra en un repo solo frontend.
- Una sola cifra de intentos para todas las skills: pierde las excepciones más estrictas que tienen sentido.
- Fusionar `grill-me` y `grilling`: la entrada del usuario y el contenido se mantienen separados.
- Eliminar `wiki.md`: es la explicación para quien abre la carpeta sin la skill.

## Fuera de alcance

- Tocar `.claude/settings.local.json` (por ejemplo, el permiso sobrante `rmdir frontend/agents_plans`).
- Crear `origin/dev` o cualquier operación de git.
- Implementar el sistema de diseño o el formulario de contratación.
- Cambiar el contenido de la wiki salvo el renombrado a `front/`.
