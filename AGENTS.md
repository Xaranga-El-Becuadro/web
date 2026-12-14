# AGENTS.md

Web pública de Xaranga El Becuadro: Angular standalone de una sola página, sin router, sin backend.

## Convenciones clave

- Componentes standalone, `ChangeDetectionStrategy.OnPush`, signals, `inject()`, `input()`/`output()`, `@if`/`@for`/`@switch`.
- Archivos en kebab-case sin sufijo `.component`; nombres de dominio en castellano.
- SCSS en seis capas (`src/styles/s01…s06`) con `@use`/`@forward`, BEM (`c-`, `l-`, `g-`).
- Textos visibles siempre mediante ngx-translate (`public/i18n/es.json` y `ca.json`).
- Alias: `@core/*`, `@shared/*`, `@features/*`.
- Dependencias: `core` no depende de nada; `shared` solo de `core`; `features` de `shared` y `core`, nunca entre sí.
- No inventar datos reales (teléfonos, patrocinadores, dominios).

## Wiki (`agents_wiki/`)

Empieza por `agents_wiki/index.md`. Léelo antes de buscar en el código algo del proyecto.

- `agents_wiki/dominio/contratacion.md`: antes de tocar el formulario de contacto o WhatsApp.
- `agents_wiki/dominio/servicios.md`: antes de tocar la sección de servicios.
- `agents_wiki/front/arquitectura.md`: antes de crear cualquier componente, servicio o import entre carpetas.
- `agents_wiki/front/estilos.md`: antes de escribir SCSS.
- `agents_wiki/front/i18n.md`: antes de añadir textos o claves de traducción.
- `agents_wiki/front/ADR.md`: antes de cambiar una decisión de diseño (router, datos, WhatsApp, i18n).
- Al cambiar código que la wiki describe, actualiza la página y su `description` en `index.md`.

## Comandos

- `npm start`, `npm run build`, `npm test -- --watch=false`, `npm run format`

## Rama de trabajo

Trabaja en `dev` o en la rama derivada de ella que se indique (`dev-*`, o `ft/hitoN-nombre` para cada hito). Nunca hagas cambios en `main`. No hagas merge ni push si no se pide. Las ramas `ft/` se integran en `dev` por pull request, que revisa el otro compañero, o con `/do-git-flow` (squash y push directo, sin esa revisión), que solo lanza el usuario y cuenta como la petición.

## Qué no se sube a git

El `.gitignore` no se sube a git, ni tampoco ningún fichero o carpeta que ese `.gitignore` ignore. Nunca los añadas (`git add`, ni siquiera con `-f`) ni los incluyas en un commit.

## Qué contiene cada fichero

- `index.md`: la entrada: resumen del proyecto y todas las páginas, con su descripción.
- `dominio/`: qué hace la aplicación y para quién: objetivo, alcance, funcionalidades, modelo de datos y pantallas.
- `comun/`: lo técnico de las dos partes: contrato de la API, requisitos no funcionales, compilar y arrancar, despliegue y git.
- `back/` y `front/`: lo técnico de cada parte: tecnología (frameworks, herramientas, decisiones técnicas y restricciones) y arquitectura (capas, packages y reglas de dependencia entre módulos), entre otras páginas.
- `ADR.md`: el porqué de las decisiones (cada una dice qué se decidió y por qué). Sin el porqué, el agente propone otra vez una alternativa ya descartada, o deshace una decisión sin saber que lo era. Uno en `comun/`, otro en `back/` y otro en `front/`, entradas cortas, numeradas `ADR-01`, `ADR-02`…: una nueva va al final con el número siguiente. Todas están vigentes: si una decisión cambia, se reescribe, y si deja de valer, se quita. El detalle, en la skill `k-wiki`. Antes de proponer un cambio de enfoque, consúltalo. Estructura de cada entrada:

```markdown
## ADR-NN · Título que dice la decisión
**Contexto:** el problema que motivó la decisión.
**Decisión:** qué se decidió.
**Alternativas descartadas:** qué se descartó y por qué.
**Consecuencias:** qué implica y cómo se comprueba.
```

## Wiki

Memoria única en `agents_wiki/`, organizada por carpetas según la skill `k-wiki`: `dominio/`, `comun/`, `back/` y `front/`.

- `index.md`
- `comun/ADR.md`
- `back/ADR.md`
- `front/ADR.md`

## Planes (`agents_plans/`)

Los planes son globales, para backend y frontend, en `agents_plans/` en la raíz. Cada funcionalidad tiene su carpeta `AAAA-MM-DD-HHmm-nombre/`, con documentos encadenados por `sources`:
especificación → análisis → diseño (+ `diseno/diseno-api.md` si toca backend, `diseno/diseno-web.md` si toca frontend) → tareas. Las reglas completas están en `agents_plans/README.md`.

- Antes de implementar algo, busca su carpeta y lee los documentos siguiendo la cadena de `sources`: las rutas sin `/` son relativas a la carpeta del fichero, las rutas con `/` son páginas de la wiki desde la raíz del repo, y las URLs no se siguen.
- No implementes nada que la persona no haya aprobado en el chat, ni te saltes fases.
- Al terminar una tarea, márcala `- [✅]` en `tareas.md`; si falla, `- [❌]`.
- Si el plan es ambiguo o contradice el código, pregunta en vez de suponer.

## Crear un plan nuevo

Los planes se crean con la skill `do-plan` (`.claude/skills/do-plan/SKILL.md`), que sigue `agents_plans/README.md`:

- Solo escribe el plan y sus anexos, en `agents_plans/AAAA-MM-DD-HHmm-nombre/`. El hook `.claude/skills/do-plan/guardia.py` bloquea cualquier otra escritura y las órdenes que modifican ficheros o git.
- No supone nada: lo que no se puede comprobar lo pregunta, con la respuesta recomendada.
- Solo guarda con un sí explícito, y guardar no autoriza a ejecutar. El plan se ejecuta en otra sesión.

## Wiki y planes

- `agents_wiki/` describe cómo es el sistema; un plan describe un cambio concreto.
- Las entrevistas parten de lo que ya dice la wiki: no vuelvas a preguntar lo que esté decidido allí.
- Cuando se aprueba un `diseno.md`, añade sus decisiones al `ADR.md` de la carpeta afectada (`comun/`, `back/` o `front/`) y actualiza su `tecnologia.md` o `arquitectura.md` si cambian.
- Cuando durante el trabajo te surja una pregunta y se decida, apunta la decisión en el `ADR.md` de `agents_wiki/comun/`, `back/` o `front/`.

## Arquitectura de Agentes y Reglas de Ejecución

Obligatorias para cualquier flujo, subagente o tarea del proyecto.

### 1. Asignación obligatoria de modelos por rol

| Rol | Modelo | Effort | Quién lo usa |
|---|---|---|---|
| Planificación y arquitectura | opus | low | diseñador, evaluador y reparador de `do-skill`; escalado por bloqueo |
| Implementación y revisión de código | sonnet | medium | `do-skill`, `do-git-commit`, `do-git-flow`; implementador, falsador y revisor; aplicar un plan |
| Búsqueda y contexto | haiku | high | Explore y cualquier subagente que explore ficheros o lea la wiki |

Excepciones:

- `do-plan` va entero con sonnet (effort medium), tanto la sesión como sus subagentes, también los de búsqueda.
- `grill-me` y `grilling` van con sonnet (effort medium) y también se pueden lanzar con opus (effort low). Solo paran si el modelo no es ninguno de los dos. Sus subagentes de búsqueda siguen con haiku.

Reglas por rol:

- Planificación (Opus): diseña soluciones, divide tareas complejas, decide la arquitectura y audita fallos críticos. No escribe código de producción final: genera el plan paso a paso y los criterios de aceptación.
- Implementación (Sonnet): escribe código, aplica los planes aprobados, ejecuta tests y revisa sintaxis y lógica. Se ciñe estrictamente al plan aprobado.
- Búsqueda (Haiku): explora ficheros, lee la wiki (`agents_wiki/`), extrae fragmentos y resume contexto. Prohibido modificar código o planificar: solo entrega información limpia a Sonnet u Opus.
- Los subagentes se lanzan siempre con el modelo explícito.
- Si la sesión o el subagente no puede usar el modelo de su rol, no se ejecuta: para y di qué modelo hace falta.

### 2. Protocolo antibucles y gestión de errores

- **Máximo 2 intentos.** Si un bucle de implementación o revisión falla 2 veces seguidas con el mismo error o uno similar, para. Prohibido un tercer intento automático.
- **Diagnóstico antes de corregir.** Antes de modificar código tras un fallo, escribe en 2 líneas la causa raíz exacta. Si el diagnóstico del intento 2 coincide con el del intento 1, aborta.
- **Escalado a Opus.** Si Sonnet se atasca tras 2 intentos, no vuelve a intentarlo: pausa y pasa el log de error limpio a Opus para replantear la estrategia, o pide intervención humana.
- **Aislamiento de contexto.** Al pasar un error de un revisor a un implementador, sin disculpas ni intentos previos. Solo: el objetivo original, el fragmento de código actual y el stack trace o error exacto.
