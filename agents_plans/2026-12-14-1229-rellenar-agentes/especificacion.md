---
type: plan
description: Completar AGENTS.md con las reglas globales que usan las skills, mantener CLAUDE.md como puntero, adaptar las skills existentes al repo y crear k-wiki, do-componente, do-seccion y do-traducir.
---

# Especificación: rellenar AGENTS.md, CLAUDE.md y skills

Dejar el sistema de agentes del repo coherente: un `AGENTS.md` completo y corto, `CLAUDE.md` como puntero, skills existentes adaptadas al proyecto y las skills nuevas que faltan.

## Intención

Las skills de `.claude/skills/` se copiaron de otro proyecto con backend y frontend. Dependen de `/AGENTS.md` para el modelo y el effort por rol, el protocolo antibucles, las ramas, el push y el formato de wiki, y ese fichero no lo recoge. También esperan una wiki con `dominio/`, `comun/`, `back/` y `front/`, y una skill `k-wiki` que no existe. Sin esto, `do-wiki-update`, `do-plan-aplicar` y `do-git-commit` se paran o fallan. Se quiere un agente que siga las mismas reglas en todas las skills y trabaje con la arquitectura real de la web.

## Contexto

- `/AGENTS.md` (29 líneas): solo convenciones de código, índice de wiki y comandos. Guía: [Wiki de agentes](https://logongas.es/doku.php?id=cursos:sdd:agents_wiki) y la página `07-agents-md` (corto, menos de 60 líneas, sin `@ruta`, no usar `CLAUDE.md`).
- `/CLAUDE.md`: solo `@AGENTS.md`.
- Skills existentes: `do-git-commit` (con `subagents/revisor.md`), `do-git-flow`, `do-plan`, `do-plan-aplicar`, `do-skill`, `do-wiki-update`, `grilling`, `grill-me` y `k-skill`.
- Referencias a `/AGENTS.md`: modelo y effort por rol, protocolo antibucles, escalado a Opus, aislamiento de contexto, ramas `dev`, `dev-*` y `ft/*`, push y merge solo si se piden y formato de wiki y ADR.
- `do-wiki-update` exige `agents_wiki/index.md` y las carpetas `dominio/`, `comun/`, `back/` y `front/`; la wiki actual tiene `dominio/` y `web/`.
- `do-wiki-update` cita `/agents_plans/2026-12-10-1139-wiki-real/diseno.md`, que no existe aquí.
- `do-plan-aplicar` cita `/.claude/skills/k-wiki/SKILL.md`, que no existe.
- `do-git-commit/subagents/revisor.md` espera `backend/` y `frontend/` y páginas `arquitectura.md` y `tecnologia.md` en `agents_wiki/back|front/`.
- `do-git-flow` prohíbe `Co-Authored-By` y cualquier mención a una IA en los commits.
- El plan [sistema-diseno](/agents_plans/2026-12-14-1221-sistema-diseno/especificacion.md) cita `/agents_wiki/web/estilos.md` y `/agents_wiki/web/ADR.md`.

## Quién lo usa

- El desarrollador de la web, que lanza las skills.
- Los agentes, que leen `AGENTS.md` y las skills.

## Requisitos

- **`/AGENTS.md`**, corto y sin duplicar la wiki, con estas secciones nuevas:
  - Modelo y effort por rol: planificación e implementación con Sonnet (effort medium) y búsqueda con Haiku (effort high), como indican las skills. La cifra exacta de cada rol se toma de las skills.
  - Protocolo antibucles: máximo 2 intentos con Sonnet y 1 con Opus (effort low); después se para e informa. Aislamiento de contexto: se pasa solo el objetivo, el fragmento y el error exacto.
  - Git: ramas `dev`, `dev-*` y `ft/*`, `main` intocable, push y merge solo si el usuario lo pide, y commits sin mención a una IA.
  - Formato de wiki y ADR: resumen y enlace a `/agents_wiki/wiki.md`.
- **`/CLAUDE.md`**: se mantiene solo con `@AGENTS.md`.
- **Wiki**: renombrar `agents_wiki/web/` a `agents_wiki/front/`, actualizando `index.md`, `wiki.md`, los enlaces internos y el índice de `AGENTS.md`. `comun/` y `back/` no existen en este repo.
- **Skills existentes**:
  - Quitar la fuente inexistente de `do-wiki-update`.
  - Hacer `comun/` y `back/` opcionales en `do-wiki-update` y `do-git-commit`, que deben aceptar una wiki solo con `dominio/` y `front/`.
  - Adaptar `revisor.md` a este repo (`src/` y `agents_wiki/front/`).
  - Auditar el resto contra las convenciones de `k-skill`.
- **Skills nuevas**, creadas con `/do-skill` y que cumplan `k-skill`:
  - `k-wiki`: reglas de lectura y escritura de `agents_wiki` según la guía.
  - `do-componente`: crear un componente standalone con sus cuatro archivos.
  - `do-seccion`: añadir una feature con ancla, modelo, datos, i18n y spec.
  - `do-traducir`: añadir una clave en `es.json` y `ca.json` y comprobar que no falta ninguna.
  - Las skills `do-*` nuevas solo las lanza el usuario (`disable-model-invocation: true`), con Sonnet (effort medium) y parada si la sesión no usa Sonnet.
- Corregir en el plan `sistema-diseno` las dos rutas de `web/` a `front/`, como tarea explícita y sin cambiar nada más.

## Criterios de aceptación

- [ ] `AGENTS.md` tiene menos de 60 líneas y contiene modelo y effort, antibucles, git y formato de wiki.
- [ ] `CLAUDE.md` contiene solo `@AGENTS.md`.
- [ ] No quedan referencias a `agents_wiki/web/` ni enlaces rotos en la wiki, `AGENTS.md` ni las skills.
- [ ] `do-wiki-update` y `do-git-commit` no paran por falta de `comun/` ni `back/`.
- [ ] Existen `k-wiki`, `do-componente`, `do-seccion` y `do-traducir` y pasan la validación de `/do-skill`.
- [ ] Ninguna skill cita una fuente inexistente.
- [ ] `npm run build` y `npm test -- --watch=false` siguen pasando.

## Decisiones

- **Wiki con `dominio/` y `front/`**: el repo es una sola parte y `back/` y `comun/` no tienen contenido. _Candidata a ADR → /agents_wiki/web/ADR.md_
- **Se adaptan las skills al repo y no al revés**: evita carpetas vacías solo para satisfacer una comprobación.
- **Escalado a Opus tras 2 intentos con Sonnet**: da una última oportunidad más capaz sin bucles. _Candidata a ADR → /agents_wiki/web/ADR.md_
- **`CLAUDE.md` se mantiene con `@AGENTS.md`**: la guía desaconseja contenido propio porque anula a `AGENTS.md`. Ya recoge [ADR-06](/agents_wiki/web/ADR.md).
- **Skills nuevas solo invocadas por el usuario**: coherente con las skills `do-*` actuales.
- **El plan `sistema-diseno` se toca solo en las rutas de la wiki**: corrección mínima de dos enlaces.

## Dudas pendientes

- Cifras exactas de modelo y effort de cada rol: se toman de las skills y se confirman al redactar `AGENTS.md`.
- Contenido detallado de `do-componente`, `do-seccion` y `do-traducir`, que se definirá en el análisis y el diseño.
- Las rutas de este plan a `/agents_wiki/web/` se actualizan a `front/` cuando se aplique el renombrado.

## Discrepancias

No hay planes anteriores en este proyecto. Afecta a [sistema-diseno](/agents_plans/2026-12-14-1221-sistema-diseno/especificacion.md): sus rutas a `/agents_wiki/web/` dejarán de existir al renombrar a `front/`.

## Descartado

- Crear `comun/` y `back/` vacíos: carpetas sin contenido en un repo solo frontend.
- Mantener `web/` y hacer las skills independientes de nombres: pierde coherencia con la guía.
- Dar contenido propio a `CLAUDE.md`: anula `AGENTS.md`.
- Escalar a Opus tras el primer fallo: gasta recursos sin necesidad.

## Fuera de alcance

- Cambiar el contenido de la wiki, salvo el renombrado a `front/`.
- Implementar el sistema de diseño o el formulario de contratación.
- Hooks y permisos de `.claude/settings.json`.
- Workflows de GitHub Actions.
