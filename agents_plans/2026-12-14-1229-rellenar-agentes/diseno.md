---
type: plan
description: Diseño de los cambios en AGENTS.md, README de planes, wiki (web/ a front/), skills existentes y skills nuevas (k-wiki, do-componente, do-seccion, do-traducir) para un repo solo frontend.
sources:
  - resource: analisis.md
---

# Diseño: rellenar AGENTS.md, CLAUDE.md y skills

Define el contenido exacto de cada fichero que hay que crear o modificar, para que se pueda aplicar sin más decisiones.

## Intención

El análisis identifica por qué las skills no funcionan en este repo. Este diseño fija el texto de `AGENTS.md`, el contenido de `agents_plans/README.md`, los cambios concretos en cada skill y el diseño de las cuatro skills nuevas. Lo que se quiere es que, tras aplicarlo, `validar.py` dé `PASS` en todas las skills, `do-wiki-update` no aborte y `AGENTS.md` sea la única fuente de las reglas globales.

## Contexto

- [analisis.md](analisis.md) y [especificacion.md](especificacion.md).
- Reglas de skills: `/.claude/skills/k-skill/`. Las skills nuevas se crean con `/do-skill`; este plan solo describe su contenido.
- La wiki actual (`dominio/` y `web/`) se explica en `/agents_wiki/wiki.md`.

## Visión general

Seis bloques, en este orden de dependencia:

1. `/AGENTS.md` y `/agents_plans/README.md` (las skills los citan).
2. Renombrado de `agents_wiki/web/` a `agents_wiki/front/`.
3. Cambios en las skills existentes.
4. Skill `k-wiki` (la necesita `do-plan-aplicar`).
5. Skills `do-componente`, `do-seccion` y `do-traducir`.
6. Corrección del plan `sistema-diseno` y comprobación final.

`CLAUDE.md` no cambia (`@AGENTS.md`).

## Cambios en datos

No hay datos de la aplicación. Cambian solo ficheros de agentes y la wiki.

### 1. `/AGENTS.md` (menos de 60 líneas)

Estructura, sin duplicar la wiki:

- Una frase del proyecto y el idioma: castellano en textos, dominio y commits.
- **Convenciones clave**: las siete actuales (standalone y `OnPush`, nombres, seis capas SCSS, i18n, alias, dependencias, no inventar datos).
- **Modelo y effort**, en una tabla:

| Rol | Modelo | Effort |
|---|---|---|
| Skills de planificación y de implementación (`do-*`, `grill-me`, `grilling`) | Sonnet; `grill-me` y `grilling` también Opus | medium; Opus low |
| `Explore` de `do-plan` | Sonnet | medium |
| Búsqueda de datos de `grilling` | Haiku | high |
| Diseñador, evaluador y reparador de `do-skill` | Opus | low |
| Implementador y falsador de `do-skill`; revisor de `do-git-commit` | Sonnet | medium |

  Todo subagente se lanza con modelo explícito y nunca como fork.
- **Antibucles**: 2 intentos con Sonnet y 1 con Opus (low); después se para e informa. Excepciones más estrictas: `do-plan-aplicar` (sin reintentos) y `do-git-flow` (1 reintento de push). Al reintentar solo se pasa el objetivo, el fragmento actual y el error exacto. Máximo 2 subagentes a la vez, 3 si la tarea es crítica.
- **Git**: se trabaja y se hace commit en `ft/*`; `dev` y `dev-*` solo para integrar con `/do-git-flow` (`do-plan-aplicar` también trabaja en ellas); `main` no se toca. Push y merge solo si el usuario los pide (invocar `/do-git-commit` o `/do-git-flow` cuenta). Los commits los firma el usuario de git y no mencionan a una IA ni llevan `Co-Authored-By`.
- **Wiki**: el índice actual con cuándo leer cada página (rutas `front/`), la regla de actualizar página e `index.md`, y el formato de ADR: `## ADR-NN · decisión`, con Contexto, Decisión, Alternativas descartadas y Consecuencias; resto en [wiki.md](/agents_wiki/wiki.md) y la skill `k-wiki`.
- **Comandos**: los cuatro de npm y `python` (no `python3`) para los scripts de skills.

### 2. `/agents_plans/README.md`

Una página corta con: qué es un plan; carpeta por proyecto `AAAA-MM-DD-HHmm-nombre`; un fichero por plan (`especificacion.md`, `analisis.md`, `diseno.md`, `tareas.md`) y anexos en la subcarpeta del mismo nombre; cabecera `type: plan`, `description` y `sources` (ruta relativa, ruta con `/` desde la raíz o URL); la cadena de lectura; el esqueleto de contenido de nueve apartados y que los planes no se mantienen tras implementarse. No duplica `do-plan`: lo cita.

### 3. Renombrado de la wiki

`agents_wiki/web/` pasa a `agents_wiki/front/`. En `index.md` la sección `## Web` pasa a `## Front`. Se actualizan los enlaces `/agents_wiki/web/…` y `web/…` en `index.md`, `wiki.md` (carpetas, y se añade `front/` en lugar de `web/`), `dominio/*`, las páginas de `front/` entre sí, y el índice de `AGENTS.md`. Las páginas no cambian de contenido.

### 4. Skills existentes

| Skill / fichero | Cambio |
|---|---|
| `k-skill/SKILL.md` | Sin cambios de reglas; su fuente `/agents_plans/README.md` pasa a existir. El ejemplo del bloque de código usa `front/` en lugar de `back/tecnologia.md`. |
| `do-plan-aplicar/SKILL.md` | Sin cambios de reglas; las fuentes `/agents_plans/README.md` y `k-wiki` pasan a existir. `python3` → `python`. «el `ADR.md` (o los `ADR.md`)» → «el `ADR.md` de la carpeta afectada». |
| `do-plan/SKILL.md` | Quitar la pregunta «backend, frontend o las dos», el anexo `diseno-api.md` y las marcas a `comun/` y `back/` (solo `front`). `python3` → `python`. |
| `do-plan/plantillas/` | Borrar `diseno/diseno-api.md`. En `diseno.md` quitar el anexo API; en `tareas.md` quitar la fuente `diseno/diseno-api.md`; en las plantillas, la marca de ADR apunta a `front/ADR.md`. |
| `do-wiki-update/SKILL.md` | Fuentes: quitar `comun/ADR.md`, `back/ADR.md` y el plan `wiki-real`; mantener `front/ADR.md`. Paso 1.3: exigir `agents_wiki/`, `index.md`, `dominio/` y `front/`; `comun/` y `back/` son opcionales. Destinos (paso 3): «Negocio» → `dominio/`; «Técnico» → `front/` (y `comun/` o `back/` solo si existen). El `ADR.md` que se lee y se escribe es el de `front/`. El formato de ADR se lee de `/AGENTS.md` y de `k-wiki`. Si `dominio/glosario.md` no existe, un término nuevo del negocio se propone como página nueva. |
| `do-git-commit/subagents/revisor.md` | La condición de la línea 16 pasa a «si el diff toca `src/`, `public/` o la configuración de Angular»: lee `/AGENTS.md` y `arquitectura.md` de `agents_wiki/front/`. `python3 -I` → `python -I`. |
| `do-git-flow` y `do-git-commit` | Sin cambios; las reglas que citan de `/AGENTS.md` pasan a existir. |
| `grill-me` y `grilling` | Sin cambios. |

### 5. Skill `k-wiki` (tipo conocimiento)

- Ficheros: `SKILL.md` y `plantillas/` con `pagina.md`, `adr.md`, `glosario.md` e `index.md`. Todos en la tabla índice.
- `SKILL.md` recoge las reglas de la guía de la wiki: dónde está (clave `wiki` de `agents.config.json`, por defecto `agents_wiki`), carpetas (`dominio/`, una por parte, `comun/` solo con más de una parte), ficheros y nombres reservados, formato de página (`description`, título, viñetas), rutas y enlaces, `index.md`, `wiki.md`, glosario, temas (`TEMA.md`) y ADR (formato, numeración, solo decisiones no obvias, todas vigentes), y el orden de escritura que usa `do-plan-aplicar` («Cómo se escribe»: qué páginas, nombres y carpetas, y después cada fichero).
- `wiki.md` es el resumen para humanos: `k-wiki` lo cita y no copia su texto.
- No ejecuta nada: solo describe reglas (tipo `k-*`).

### 6. Skills nuevas (`do-*`)

Las tres se crean con `/do-skill`, solo las lanza el usuario (`disable-model-invocation: true`), con Sonnet (effort medium) y paran si la sesión no usa Sonnet. Cada una consulta `front/arquitectura.md`, `front/i18n.md` y `front/estilos.md` como fuentes.

| Skill | Argumentos | Qué hace | Comprobaciones |
|---|---|---|---|
| `do-componente` | `<nombre> [capa]`; sin capa, pregunta: `shared/ui`, `shared/common` o `features/<feature>/componentes` | Crea la carpeta con `.ts`, `.html`, `.scss` y `.spec.ts`: standalone, `OnPush`, selector `app-<nombre>`, `input()`/`output()`, BEM y spec básico | Respeta las reglas de dependencias de la capa; nombre en kebab-case y en castellano; no sobrescribe; textos con `translate` y claves nuevas en los dos JSON |
| `do-seccion` | `<nombre> [ancla]` | Crea `features/<nombre>/` con componente (cuatro ficheros), `<nombre>.model.ts` y `<nombre>.data.ts`; lo añade a `app.ts` y a `app.html` dentro de `<main>` con su `id`; añade la entrada en `ENLACES_NAVEGACION` de la cabecera y las claves de traducción | El `id` no existe ya; claves iguales en `es.json` y `ca.json`; no importa otras features |
| `do-traducir` | `<clave> <es> <ca>` | Añade la clave en `public/i18n/es.json` y `ca.json` en el mismo sitio y con el formato de Prettier | Ambos JSON tienen las mismas claves; la clave no existe ya; sin claves huérfanas que el comando haya creado |

Las tres terminan con `npm run build` y `npm test -- --watch=false` si han creado código. Ninguna hace operaciones de git.

### 7. Corrección del plan `sistema-diseno`

En `agents_plans/2026-12-14-1221-sistema-diseno/especificacion.md`, solo dos enlaces: `/agents_wiki/web/estilos.md` y `/agents_wiki/web/ADR.md` pasan a `front/`.

## Anexos

Sin anexo de diseño web: no cambia ninguna pantalla, y no hay backend.

## Decisiones

- **Sin `diseno-web.md`**: los cambios son de herramientas de agentes.
- **`origin/dev` lo crea el usuario una vez, a mano** (`git push origin dev`); es un paso previo de `tareas.md` y las skills no crean ramas remotas.
- **`k-wiki` con `SKILL.md` y `plantillas/`**: las plantillas evitan que el `SKILL.md` crezca y que se copien formatos.
- **`do-componente` pregunta la capa** si no se pasa, para respetar las reglas de dependencias.
- **`do-seccion` modifica `app.ts`, `app.html` y `ENLACES_NAVEGACION`**: son los tres sitios donde una sección debe registrarse.
- **Los planes de `rellenar-agentes` no se actualizan tras el renombrado**: se borran al implementarse; solo se corrige `sistema-diseno`, que sigue vivo.
- **`do-wiki-update` acepta `comun/` y `back/` si existen** en lugar de eliminarlos: la skill sigue siendo reutilizable.
- _Candidata a ADR → /agents_wiki/front/ADR.md_: antibucles con escalado a Opus (ya recogida en el análisis).
- _Candidata a ADR → /agents_wiki/front/ADR.md_: la wiki se organiza en `dominio/` y `front/`, sin `comun/` ni `back/`.

## Dudas pendientes

- Redacción exacta de los prompts de las skills nuevas: la fija `/do-skill` al crearlas, siguiendo este diseño.
- Textos de las plantillas de `k-wiki`.
- Que `AGENTS.md` quede por debajo de 60 líneas con todo lo anterior: se comprueba al aplicar.

## Discrepancias

- El análisis dejaba abierto si crear `origin/dev` lo hacía una skill; el diseño lo resuelve como paso manual del usuario. Afecta a [analisis.md](analisis.md).
- La especificación no pedía `do-seccion` que modifique `ENLACES_NAVEGACION`; el diseño lo añade porque sin ello la sección no aparece en el menú. Afecta a [especificacion.md](especificacion.md).

## Descartado

- Crear `comun/` y `back/` vacíos: carpetas sin contenido.
- Que `do-git-flow` cree `origin/dev`: las skills no crean ramas remotas.
- Un anexo `diseno-web.md`: no hay pantallas que describir.
- Mantener `k-wiki` en un solo `SKILL.md`: crecería demasiado con las plantillas.

## Fuera de alcance

- `.claude/settings.local.json`, hooks y permisos.
- Operaciones de git, incluida la creación de `origin/dev`.
- Implementar el sistema de diseño o el formulario de contratación.
- Cambiar el contenido de la wiki salvo el renombrado a `front/`.
