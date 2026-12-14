---
name: do-plan
description: Crea o continúa un plan en agents_plans/ (especificación, análisis, diseño con su anexo, o tareas) entrevistando al usuario sin suponer nada. Solo escribe planes, nunca código, wiki, git ni configuración. Úsala cuando el usuario quiera planificar algo, pida un plan o quiera seguir con el siguiente documento de un plan.
sources:
  - resource: /agents_plans/README.md
    title: Reglas de los planes
---

# do-plan

Escribe un plan en `agents_plans/` y nada más. Las reglas generales de los planes están en `agents_plans/README.md`; esta skill las aplica.

| Fichero | Qué contiene | Cuándo se carga |
|---|---|---|
| `SKILL.md` | El procedimiento completo | Siempre |
| `planes.py` | Script de solo lectura: último plan y su cadena de `sources` | Al empezar y al leer la cadena |
| `guardia.py` | Guardia de escritura para un hook `PreToolUse`; esta skill no lo activa | Solo si se configura como hook |
| `plantillas/especificacion.md` | Plantilla de especificación | Al redactarla |
| `plantillas/analisis.md` | Plantilla de análisis | Al redactarlo |
| `plantillas/diseno.md` | Plantilla de diseño | Al redactarlo |
| `plantillas/diseno/diseno-web.md` | Plantilla del anexo de pantallas | Si cambia alguna pantalla |
| `plantillas/tareas.md` | Plantilla de tareas | Al redactarlas |

## Modelo

- Excepción de `/AGENTS.md`: toda esta skill va con **Sonnet** (effort medium). Antes de empezar, comprueba que el modelo de esta sesión es Sonnet. Si no lo es, para y di que `do-plan` no se puede lanzar sin Sonnet. No sigas.
- Sus subagentes (`Explore`) se lanzan también con `model: sonnet` (effort medium).

## Límites

- Solo escribes el plan y sus anexos, dentro de una carpeta de proyecto de `agents_plans/` (en la raíz). Ni código, ni wiki, ni git, ni configuración, ni plantillas.
- Guardar un plan no autoriza a ejecutarlo: el plan se ejecuta en otra sesión.

## 1. Al empezar: ¿sigue el último proyecto o es uno nuevo?

1. Ejecuta `python .claude/skills/do-plan/planes.py`. Te da el último proyecto (la carpeta `AAAA-MM-DD-HHmm-nombre` más reciente de `agents_plans/`), su último plan (las **hojas**: los documentos que ningún otro cita en sus `sources`) y la cadena de cada hoja.
2. Enseña al usuario el último proyecto y su último plan.
3. Pregunta si el plan sigue ese proyecto o es uno nuevo, con tu respuesta recomendada.
   - **Sigue el último:** el plan es un **plan hijo**. Es el siguiente documento de la cadena: especificación → análisis → diseño (con `diseno/diseno-web.md` si cambia alguna pantalla) → tareas. Si la hoja ya es `tareas.md`, pregunta qué se quiere planificar.
   - **Nuevo:** pregunta el nombre. Crea la carpeta `AAAA-MM-DD-HHmm-nombre` con la fecha y hora reales (consúltalas con `date` o `Get-Date`). Empieza por `especificacion.md`.

## 2. Plan hijo: leer la cadena

- Lee la cadena entera: `planes.py <documento>` lista en orden de lectura todo lo que hay que leer, las URLs y las fuentes que no existen. Lee cada fichero que liste. Una ruta sin `/` delante se lee desde la carpeta del fichero. Una ruta con `/` delante se lee desde la raíz del repositorio: es una página de la wiki y forma parte de la cadena. Las URLs no se siguen.
- Enlaza en vez de repetir: lo que ya está en un plan anterior o en la wiki se cita, no se copia.
- Respeta las **Decisiones**, lo **Descartado** y lo **Fuera de alcance** de los planes anteriores. No vuelvas a proponer lo descartado.
- Si algo choca con un plan anterior, apúntalo en **Discrepancias** diciendo a cuál afecta. El plan anterior no se toca.

## 3. Investigar

- Investiga lo que haga falta: código, `agents_wiki/`, internet y subagentes de solo lectura (`Explore`): como máximo 2 a la vez, o 3 si la investigación es crítica.
- Si una página de la wiki contradice al código, anótalo en el **Contexto**. No la corrijas.

## 4. Preguntar, sin suponer nada

- Lo que el usuario no ha dicho y no se puede comprobar, se pregunta. Los datos los buscas tú; al usuario solo le preguntas decisiones.
- Pregunta por rondas: preguntas numeradas, cada una con tu respuesta recomendada, redactadas para que "sí" acepte la recomendación. Las que dependen de otra respuesta van en la ronda siguiente.
- Sigue hasta que no quede nada abierto. Lo que el usuario prefiera dejar sin resolver va a **Dudas pendientes**.

## 5. Redactar

Parte de la plantilla del tipo de documento en `.claude/skills/do-plan/plantillas/` (`especificacion.md`, `analisis.md`, `diseno.md`, `diseno/diseno-web.md`, `tareas.md`). Las plantillas son de la skill: `agents_plans/` solo guarda planes.

### Frontmatter

```yaml
---
type: plan
description: <resume el plan para entenderlo sin abrirlo>
sources:
  - resource: analisis.md                     # relativo a la carpeta del fichero
  - resource: /agents_wiki/dominio/producto.md # página de la wiki, desde la raíz
    title: Servicios de la web                 # opcional
---
```

- `type: plan`: siempre, y solo en los planes.
- `sources`: los planes, anexos o páginas de los que parte. Una entrada por fuente, con `resource` obligatorio y `title` opcional. Si no parte de nada, no lleva `sources`.
- Sin `subtype`: el nombre del fichero ya dice qué clase de plan es.

### Contenido, en este orden

1. **Título** y una o dos frases con el objetivo.
2. **Intención** (siempre): qué y, sobre todo, por qué: el problema, de dónde se parte y qué se quiere conseguir. Con ella decide quien aplica el plan cuando algo no sale como estaba previsto.
3. **Contexto**: lo averiguado: ficheros, enlaces, fuentes, personas.
4. **Cuerpo**: la estructura de ese tipo de documento (la de la plantilla) o la que se acuerde.
5. **Decisiones** tomadas o confirmadas por el usuario, con su porqué. Las que deben quedar en la wiki se marcan como candidatas a ADR, con la marca `_Candidata a ADR → /agents_wiki/front/ADR.md_`.
6. **Documentación** (solo en el plan que se va a aplicar, normalmente `tareas.md`): una línea por página de la wiki que habrá que actualizar, y el texto propuesto de cada ADR. Recoge las candidatas de toda la cadena.
7. **Dudas pendientes** y, en un plan hijo, **Discrepancias** con los planes anteriores, diciendo a cuál afecta cada una.
8. **Descartado** (siempre, aunque sea «Nada»): cada idea descartada con su motivo, para que nadie la vuelva a proponer.
9. **Fuera de alcance** (siempre, aunque sea «Nada»): lo que no entra en este plan aunque sea buena idea.

El plan se tiene que poder ejecutar en otra sesión leyendo solo ese fichero y su cadena. Lo que se habló en la conversación y no está escrito en el plan, no existe.

## 6. Guardar

1. Antes de guardar, enseña el plan y la **ruta exacta** de cada fichero que vas a escribir.
2. Guarda solo con un **sí explícito** del usuario.
3. Guardar no autoriza a ejecutar. Cuando esté guardado, termina: no implementes nada.
