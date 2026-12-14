---
type: plan
description: Tareas para crear el README de planes, renombrar la wiki a front/, adaptar las skills existentes al repo solo frontend y corregir el plan sistema-diseno.
sources:
  - resource: diseno.md
---

# Tareas: rellenar AGENTS.md, CLAUDE.md y skills

Aplica el diseño: README de planes, wiki con `dominio/` y `front/`, skills existentes adaptadas al repo y corrección del plan `sistema-diseno`.

## Intención

Las skills remiten a reglas y carpetas que este repo no tiene. Estas tareas dejan los ficheros coherentes entre sí para que `validar.py` dé `PASS` y `do-wiki-update`, `do-plan` y `do-git-commit` funcionen en un repo solo frontend. `AGENTS.md` y `k-wiki` quedan fuera de las tareas porque las skills que aplican este plan dependen de ellos: se hacen antes.

## Contexto

- Diseño: [diseno.md](diseno.md), con [analisis.md](analisis.md) y [especificacion.md](especificacion.md).
- Se aplica con `/do-plan-aplicar` en una rama `ft/*`, sin commit, push ni merge.
- Los comandos de `validar.py` se ejecutan desde la raíz: `python .claude/skills/do-skill/scripts/validar.py .claude/skills/<nombre>`.

## Antes de aplicar (manual, fuera de las tareas)

- [ ] **A. `/AGENTS.md` completo**, en otra sesión que no use `do-plan`, con las secciones de [diseno.md](diseno.md) §1: modelo y effort, antibucles, git, wiki y comandos con `python`. Menos de 60 líneas.
- [ ] **B. `k-wiki`**, creada por el usuario con `/do-skill create k-wiki`, según el apartado 5 de [diseno.md](diseno.md). Hay que hacerlo después de A.
- Sin A y B, `do-plan-aplicar` y `/do-skill` se detienen al empezar.

## Tareas

- [✅] **1. Crear `/agents_plans/README.md`**
  - Archivos: `agents_plans/README.md`.
  - Verificación: existe, describe carpetas, ficheros, cabecera con `sources`, cadena y esqueleto de nueve apartados, y `python .claude/skills/do-plan/planes.py` sigue funcionando.

- [✅] **2. Renombrar `agents_wiki/web/` a `agents_wiki/front/` y actualizar los enlaces**
  - Archivos: `agents_wiki/web/*` → `agents_wiki/front/*`, `agents_wiki/index.md` (sección `## Front`), `agents_wiki/wiki.md`, `agents_wiki/dominio/*`, `agents_wiki/front/*` y el índice de `AGENTS.md`. Con `mv`, sin `git mv`.
  - Verificación: `grep -rn "agents_wiki/web\|](web/" agents_wiki AGENTS.md` no devuelve nada; las `description` de `index.md` coinciden con las de cada página.

- [✅] **3. Adaptar `do-plan` al repo solo frontend**
  - Archivos: `.claude/skills/do-plan/SKILL.md`, `plantillas/diseno.md`, `plantillas/tareas.md`, `plantillas/especificacion.md`, `plantillas/analisis.md`, `plantillas/diseno/diseno-web.md` y borrar `plantillas/diseno/diseno-api.md`.
  - Verificación: `validar.py` da `PASS` en `do-plan`; `grep -rn "diseno-api\|comun\|back/\|python3" .claude/skills/do-plan` no devuelve nada; `python .claude/skills/do-plan/planes.py` funciona.

- [✅] **4. Adaptar `do-wiki-update`**
  - Archivos: `.claude/skills/do-wiki-update/SKILL.md`.
  - Verificación: `validar.py` da `PASS`; sus `sources` no citan `comun/`, `back/` ni el plan `wiki-real`; el paso 1.3 exige solo `agents_wiki/`, `index.md`, `dominio/` y `front/`; los destinos usan `front/`.

- [✅] **5. Adaptar el revisor de `do-git-commit`**
  - Archivos: `.claude/skills/do-git-commit/subagents/revisor.md`.
  - Verificación: `validar.py` da `PASS` en `do-git-commit`; no queda `backend/`, `frontend/` ni `python3`; la condición de la línea 16 usa `src/`, `public/` y la configuración de Angular.

- [✅] **6. Corregir el ejemplo de `k-skill`**
  - Archivos: `.claude/skills/k-skill/SKILL.md` (el ejemplo del bloque de código de `sources`).
  - Verificación: `validar.py` da `PASS` en `k-skill`.

- [✅] **7. Adaptar `do-plan-aplicar`** (la última de las skills, porque es la que se está ejecutando)
  - Archivos: `.claude/skills/do-plan-aplicar/SKILL.md` (`python3` → `python`; «el `ADR.md` (o los `ADR.md`)» → «el `ADR.md` de la carpeta afectada»).
  - Verificación: `validar.py` da `PASS`; no queda `python3`.

- [✅] **8. Corregir las rutas del plan `sistema-diseno`** (`do-plan-aplicar` debe preguntar antes de empezarla: va contra su restricción de solo cambiar checks, y esta decisión del usuario la autoriza)
  - Archivos: `agents_plans/2026-12-14-1221-sistema-diseno/especificacion.md` (solo `/agents_wiki/web/estilos.md` y `/agents_wiki/web/ADR.md` → `front/`).
  - Verificación: `grep -n "agents_wiki/web" agents_plans/2026-12-14-1221-sistema-diseno/especificacion.md` no devuelve nada y no cambia nada más del fichero.

- [✅] **9. Comprobación final**
  - Archivos: ninguno (solo comprobaciones).
  - Verificación: `validar.py` da `PASS` en todas las skills de `.claude/skills/`; `grep -rn "agents_wiki/web\|python3" AGENTS.md agents_wiki .claude` no devuelve nada; `npm run build` y `npm test -- --watch=false` pasan.

## Después de aplicar (manual)

- Crear con `/do-skill create` las skills `do-componente`, `do-seccion` y `do-traducir`, según el apartado 6 de [diseno.md](diseno.md), una por sesión.
- Crear `origin/dev` una vez (`git push origin dev`) antes de usar `/do-git-flow`.

## Decisiones

- **`AGENTS.md` y `k-wiki` se hacen antes del plan**: las skills `do-plan-aplicar` y `/do-skill` dependen de ellos para arrancar.
- **`do-plan-aplicar` corrige el plan `sistema-diseno`**: decisión del usuario; la skill debe preguntar antes de la tarea 8.
- **Las skills nuevas se crean después, con `/do-skill`**: usan subagentes y piden aprobación, y `do-plan-aplicar` no lanza subagentes.
- **`do-plan-aplicar` se modifica la última**: así no cambia a mitad la skill que ejecuta el plan.
- _Candidata a ADR → /agents_wiki/front/ADR.md_: antibucles (ADR-07 propuesto).
- _Candidata a ADR → /agents_wiki/front/ADR.md_: wiki con `dominio/` y `front/` (ADR-08 propuesto).

## Documentación

- `/agents_wiki/front/ADR.md`: añadir ADR-07 y ADR-08 (texto abajo).
- `/agents_wiki/wiki.md`: carpetas `dominio/` y `front/` (sustituye a `web/`), y la regla de que `comun/` y `back/` solo existen si el repo tiene más de una parte.
- `/agents_wiki/index.md`: sección `## Front` con las páginas renombradas y sus `description`.

### ADR propuestos

```markdown
## ADR-07 · Los intentos fallidos se limitan a dos con Sonnet y uno con Opus
- **Contexto:** las skills de agentes pueden entrar en bucles al reintentar una tarea que falla.
- **Decisión:** como máximo 2 intentos con Sonnet y 1 con Opus (effort low); después se para e informa. Excepciones más estrictas: `do-plan-aplicar` no reintenta y `do-git-flow` reintenta una vez el push.
- **Alternativas descartadas:** sin límite, que puede repetir un error sin avanzar; escalar a Opus tras el primer fallo, que gasta más sin necesidad.
- **Consecuencias:** las skills remiten a `/AGENTS.md` para la regla general; ante un fallo el agente informa en lugar de seguir.

## ADR-08 · La wiki se organiza en dominio y front
- **Contexto:** el repositorio contiene solo la web; las carpetas `comun/` y `back/` de la guía serían carpetas sin contenido.
- **Decisión:** la wiki tiene `dominio/` y `front/`. `comun/` y `back/` no se crean mientras no haya más partes; las skills las aceptan si existen.
- **Alternativas descartadas:** crear `comun/` y `back/` vacías, y mantener `web/` como nombre de la parte, que no sigue la convención de la guía.
- **Consecuencias:** si se añade un backend, se crean `back/` y `comun/` y se actualizan `wiki.md` e `index.md`.
```

## Dudas pendientes

- Que `AGENTS.md` quede por debajo de 60 líneas con todo el contenido del diseño: se comprueba en el paso A.

## Discrepancias

- El diseño ([diseno.md](diseno.md)) y la especificación ([especificacion.md](especificacion.md)) incluyen `AGENTS.md` y `k-wiki` como parte del plan; aquí pasan a pasos previos manuales por las dependencias de `do-plan-aplicar` y `/do-skill`.
- El diseño crea `k-wiki` después de adaptar las skills existentes; aquí se crea antes de aplicar. Afecta a [diseno.md](diseno.md).
- El diseño (apartado 6) pone las skills nuevas dentro del plan; aquí son pasos manuales posteriores. Afecta a [diseno.md](diseno.md).
- La tarea 8 cambia otro plan, algo que la regla de `do-plan-aplicar` no permite salvo para los checks; se autoriza aquí de forma expresa.

## Descartado

- Que el plan cree `AGENTS.md` y `k-wiki`: lo impiden las dependencias de arranque de `do-plan-aplicar` y `/do-skill`.
- Escribir las skills nuevas dentro de las tareas: se saltaría la revisión por subagentes de `/do-skill`.

## Fuera de alcance

- `.claude/settings.local.json`, hooks y permisos.
- Operaciones de git, incluida la creación de `origin/dev`.
- Implementar el sistema de diseño o el formulario de contratación.
- Cambiar el contenido de la wiki salvo el renombrado a `front/` y los ADR propuestos.
