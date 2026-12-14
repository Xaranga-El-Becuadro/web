---
name: k-wiki
description: "Conocimiento sobre cómo se organiza, se lee y se escribe la wiki del proyecto (la carpeta que indica la clave wiki de agents.config.json, por defecto agents_wiki): carpetas, ficheros y nombres reservados, formato de página, enlaces, index.md, glosario, temas, ADR y orden de escritura, con plantillas. Consúltala antes de leer o escribir en la wiki. Solo describe reglas; no ejecuta nada ni escribe ficheros."
sources:
  - resource: /agents_wiki/wiki.md
    title: Resumen para humanos de cómo funciona la wiki
  - resource: /agents.config.json
    title: Clave wiki con la carpeta de la wiki
---

# k-wiki

Única fuente de verdad sobre cómo se organiza, se lee y se escribe la wiki del proyecto. Solo describe reglas: quien escribe en la wiki (`/do-plan-aplicar`, `/do-wiki-update` o el agente) la consulta antes de actuar.

| Fichero | Qué contiene | Cuándo se carga |
|---|---|---|
| `SKILL.md` | Carpetas, ficheros, formato, enlaces, `index.md`, glosario, temas, ADR y orden de escritura | Siempre |
| `plantillas/pagina.md` | Esqueleto de una página de concepto y de un `TEMA.md` | Al crear una página |
| `plantillas/adr.md` | Esqueleto de un `ADR.md` con su primera entrada | Al crear un `ADR.md` o añadir una entrada |
| `plantillas/glosario.md` | Esqueleto de un `glosario.md` | Al crear un glosario |
| `plantillas/index.md` | Esqueleto de `index.md` | Al crear `index.md` |

## Responsabilidades

- Define dónde está la wiki, cómo se organiza y cómo se escribe cada tipo de fichero.
- **No ejecuta nada:** no lee ni escribe la wiki, no lanza subagentes, no toca el código ni hace operaciones de git. Actúa la skill `do-*` o el agente que la consulta.
- No decide cuándo hay que actualizar la wiki ni qué contar: eso lo decide la skill que la carga.
- No copia `/agents_wiki/wiki.md` (el resumen para humanos) ni `/AGENTS.md`: los cita.

## Dónde está la wiki

- La carpeta es el valor de la clave `wiki` de `/agents.config.json`, en la raíz del repositorio. Si el fichero o la clave no existen, `agents_wiki`. En lo que sigue, `<wiki>` es esa carpeta.
- La wiki guarda lo que no se deduce del código.
- Para leerla: primero `index.md` entero; después, según las `description`, las páginas que tocan el trabajo; y siempre el `ADR.md` de la carpeta afectada.

## Carpetas

| Carpeta | Qué contiene | Cuándo existe |
|---|---|---|
| `dominio/` | Qué hace el proyecto y para quién, sin código | Siempre |
| Una por parte (`front/`, `back/`) | Lo técnico de esa parte | Una por cada parte que tenga el proyecto; `back/` solo si hay backend |
| `comun/` | Lo técnico que comparten varias partes | Solo si el proyecto tiene más de una parte |

- Este repositorio es solo frontend: existen `dominio/` y `front/`; no se crean `comun/` ni `back/`.
- Una regla técnica va en la carpeta de la parte que la aplica; si afecta a todas, en `comun/`.
- No se crean carpetas vacías.

## Ficheros y nombres reservados

| Nombre | Dónde | Qué es |
|---|---|---|
| `index.md` | Raíz de `<wiki>`, uno | Entrada: resumen y todas las páginas |
| `wiki.md` | Raíz de `<wiki>`, uno | Resumen para humanos de cómo funciona la wiki |
| `glosario.md` | Una por carpeta, opcional | Palabras propias de esa carpeta |
| `ADR.md` | Uno por carpeta técnica, opcional | Decisiones no obvias de esa carpeta |
| `TEMA.md` | En la carpeta de un tema | Entrada de un asunto que no cabe en una página |
| Cualquier otro | Una carpeta | Una página sobre un concepto |

- Una página de concepto se nombra en minúsculas, con guiones, sin tildes y en castellano, por el concepto y no por el fichero de código (`contratacion.md`, `compilar-y-arrancar.md`).
- Solo `ADR.md` y `TEMA.md` van en mayúsculas. Los nombres reservados no se usan para otra cosa.
- Antes de crear una página, se mira en el índice si una existente ya cuenta el concepto: si es así, se cambia esa.

## Formato de página

- Frontmatter con **solo** `description`: qué contiene la página, en una frase y sin punto final. Si lleva `: `, ` #`, `"` o `\`, o empieza por un carácter especial de YAML (`- ? : , [ ] { } # & * ! | > ' " % @` o comilla invertida), va entre comillas dobles y las `"` y `\` interiores se escriben `\"` y `\\`. No contiene ` — `, que separa título y `description` en `index.md`.
- Después, el título `#`, corto y con el nombre del concepto (es el texto del enlace en `index.md`), y viñetas. Sin otras claves de frontmatter.
- Subapartados con `##`; no se baja de ahí.
- Una regla es una frase en afirmativo con su porqué y, si ayuda, un contraejemplo. Vive en una sola página; las demás la enlazan.
- `dominio/` no habla de código. Las demás carpetas citan el código con su ruta, en código en línea.
- Solo se escribe lo que se puede comprobar. Un dato que falta se marca como pendiente; no se inventa (teléfonos, patrocinadores, dominios).
- Nunca se copian claves, tokens, contraseñas ni cadenas de conexión: se describen por su ruta y su función.
- Lo que cambia se reescribe en su sitio: sin «antes era…», sin historia y sin mención al commit, al programador o al error.
- La wiki no enlaza ni menciona la carpeta de planes (clave `planes` de `/agents.config.json`) ni sus ficheros.

## Rutas y enlaces

- Enlace: `[texto](ruta)`.
- Con `/` inicial, la ruta se lee desde la raíz del repositorio (`/agents_wiki/front/ADR.md`). Sin él, desde la carpeta del fichero que enlaza (`ADR.md`, `../dominio/servicios.md`).
- Solo se enlazan ficheros que existen. Al renombrar, mover o quitar una página, se buscan con Grep y se corrigen todos los enlaces que la citan.
- Una decisión se cita como `ADR-NN de [ADR.md](ruta)`: la numeración es por carpeta, y una cita sin su enlace al `ADR.md` correcto es ambigua.

## `index.md`

Plantilla: `plantillas/index.md`.

- Sin frontmatter. Lleva el H1 `# Wiki de <proyecto>`, un resumen del proyecto (qué es, para quién y con qué tecnología) y una frase que enlaza `wiki.md`, sin copiar su texto. `wiki.md` no se lista en las secciones.
- Una sección `##` por cada carpeta que exista, en este orden y con estos nombres: `## Dominio`, `## Común`, `## Back`, `## Front`.
- Cada página es una línea `- [Título](ruta) — description`, por orden alfabético del título (sin distinguir mayúsculas ni tildes), con la ruta desde `<wiki>` y sin `/` inicial (`dominio/servicios.md`).
- La `description` es la misma frase que en la página. Están todas las páginas, incluidos `glosario.md` y `ADR.md`, salvo `index.md` y `wiki.md`. De un tema solo se enlaza su `TEMA.md`.
- Si `index.md` no existe, se crea con todas las páginas que haya, leyendo la `description` de cada una. A una página sin frontmatter se le añade solo su `description` (la misma frase del índice), sin reorganizarla ni cambiar su contenido.
- Al crear, renombrar o quitar una página, o al cambiar su `description`, se actualiza `index.md` en el mismo cambio.

## `wiki.md`

- Es el resumen para humanos de estas reglas. No se copia aquí ni se duplica en otras páginas.
- Solo cambia cuando cambia la organización de la wiki (carpetas, tipos de fichero o formato).

## Glosario

Plantilla: `plantillas/glosario.md`.

- Un `glosario.md` por carpeta que lo necesite, con los términos propios de esa carpeta. `dominio/glosario.md` no habla de código.
- Un término por línea: `- **Término**: definición en una frase.`
- Orden alfabético del término, sin distinguir mayúsculas ni tildes. Un término que ya define otro glosario no se repite.
- No se crea un glosario vacío: se crea con su primer término.

## Temas

- Un tema es un asunto que no cabe en una página. Tiene su subcarpeta dentro de la carpeta que lo trata (`front/<tema>/`) y su entrada `TEMA.md`.
- `TEMA.md` sigue `plantillas/pagina.md`: explica el asunto y enlaza el resto de páginas del tema.
- Cada página del tema sigue el formato de página, con su propia `description`. En `index.md` solo está `TEMA.md`.

## ADR

Plantilla: `plantillas/adr.md`.

- Un `ADR.md` por carpeta técnica, en la carpeta que afecta la decisión. Se crea al escribir la primera.
- Solo decisiones no obvias: el código no explica el porqué y había al menos una alternativa real que se descartó. No van reglas sin alternativa (van a su página) ni lo que se deduce del código.
- Cada entrada es `## ADR-NN · Título que dice la decisión`, seguida de una lista con **Contexto**, **Decisión**, **Alternativas descartadas** y **Consecuencias**, en ese orden. Si falta saber una alternativa o una consecuencia, el campo dice `Ninguna documentada`. Si faltan Contexto o Decisión, no se escribe la entrada: se pregunta. `Ninguna documentada` significa «no consta», no «no hubo»: la entrada sigue exigiendo que hubiera una alternativa real.
- Título sin parte entre paréntesis (`(front)`), sin fecha y sin estado.
- Numeración por carpeta, con dos cifras. Una entrada nueva va al final, con el mayor número de las cabeceras `## ADR-NN` del fichero más uno; las citas del cuerpo no cuentan. Nunca se renumera ni se reutiliza un número: si se quita una entrada, queda el hueco.
- Todas están vigentes: si una decisión cambia, se reescribe en su sitio; si deja de valer, se quita, y antes se buscan con Grep las citas de su `ADR-NN` que enlazan a ese `ADR.md` para corregirlas.
- La regla que sale de una decisión se escribe en su página y cita el ADR; el ADR cuenta el porqué y lo descartado.
- En un `ADR.md` que ya existe, la entrada nueva parte de la entrada `##` de la plantilla (con el formato y la numeración de arriba). No se reordenan ni se reformatean las entradas que tiene.

## Cómo se escribe

Se decide primero y se escribe después.

1. **Qué cambia en la wiki.** La fuente es el código tal como ha quedado y lo que pide quien actúa, no una descripción previa.
2. **Qué páginas.** Las existentes que ya lo cuentan se reescriben. Una página nueva solo si ninguna encaja. Un ADR si hay una decisión no obvia. Una línea de glosario si hay un término nuevo.
3. **Nombres y carpetas** de cada página nueva, según las reglas de arriba, y su `description`.
4. **Escribir cada fichero**, en este orden: páginas, `ADR.md`, glosario y, al final, `index.md` (y `wiki.md` solo si cambia la organización). Cada fichero nuevo parte de su plantilla.
5. **No reorganizar.** No se renombran, mueven, dividen ni fusionan páginas que el cambio no toca, salvo que lo pida el usuario.

## Criterios de validación

La wiki está bien escrita cuando se cumple todo esto:

- Cada página tiene frontmatter con solo `description`, el título `#` y viñetas; `index.md` no tiene frontmatter.
- La `description` de cada página es la misma frase que en `index.md`, y toda página está en el índice, salvo `index.md`, `wiki.md` y los ficheros de un tema distintos de su `TEMA.md`.
- Todos los enlaces apuntan a ficheros que existen y no hay ninguno a la carpeta de planes ni mención a ella.
- Ninguna regla está repetida en dos páginas y no hay contradicciones entre páginas ni con el código.
- Cada ADR sigue el formato, está numerado sin repetir ni renumerar, y toda cita `ADR-NN` apunta a un ADR que existe.
- No hay cambios en páginas que el trabajo no toca, salvo una `description` añadida o `index.md` creado.

## Restricciones

- No ejecuta ni escribe: solo define reglas.
- No duplica `wiki.md` ni `/AGENTS.md`.
- No crea `comun/` ni `back/` en un proyecto de una sola parte.
- No inventa datos del proyecto ni de su dominio.

## Casos excepcionales

| Caso | Qué se hace |
|---|---|
| No existe `<wiki>`, o falta `dominio/` o la carpeta de la parte | No se crea sola: se para y se pregunta |
| Ninguna página encaja y no está claro dónde crear una | Se pregunta la carpeta y el nombre |
| Un concepto encaja en dos carpetas | Se pregunta; si es técnico, se aplica la regla de «Carpetas» (`comun/` solo existe con más de una parte) |
| Falta Contexto o Decisión para un ADR | No se escribe esa entrada; se pregunta |
| Una página que el trabajo no toca incumple estas reglas | Se deja como está y se menciona en el informe |
| Una regla de aquí choca con `wiki.md` o con `/AGENTS.md` | Manda esta skill; se avisa al usuario para corregir el otro documento |
