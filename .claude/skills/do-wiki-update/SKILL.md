---
name: do-wiki-update
description: "Actualiza agents_wiki/ a partir de los cambios que el programador hizo en git sobre código escrito por un agente: analiza el motivo, documenta tal cual lo de negocio y sube lo técnico a la regla general, para que el agente no repita el error. Úsala solo cuando el usuario invoque /do-wiki-update [commit|rango|ruta] para actualizar la wiki con correcciones hechas a mano o aprender de ellas."
disable-model-invocation: true
sources:
  - resource: /AGENTS.md
    title: Ramas, wiki, formato del ADR y protocolo antibucles
  - resource: /agents_wiki/index.md
  - resource: /agents_wiki/front/ADR.md
  - resource: /.claude/skills/k-wiki/SKILL.md
    title: Formato de página y de ADR, y enlaces
---

# do-wiki-update

Convierte las correcciones que el programador hizo a mano sobre código de un agente en reglas de `agents_wiki/`, para que el agente no repita el error. La invoca el usuario y no hace commit.

| Fichero | Qué contiene | Cuándo se carga |
|---|---|---|
| `SKILL.md` | Procedimiento completo | Siempre |

## Modelo

Esta skill es de implementación: se lanza con **Sonnet** (effort medium). Antes de empezar, comprueba que el modelo de esta sesión es Sonnet. Si no lo es, para y di que `do-wiki-update` no se puede lanzar sin Sonnet. No sigas. No lanza subagentes.

## Entradas

`$ARGUMENTS` es opcional y indica qué cambios analizar:

| Argumento | Qué analiza | Comandos |
|---|---|---|
| Ninguno | Cambios sin commitear (indexados o no) y ficheros nuevos sin seguir | `git -c core.quotePath=false diff HEAD -M --name-status`, `git -c core.quotePath=false ls-files -o --exclude-standard`; `git diff HEAD -M --stat` solo para enseñar |
| Commit | Los cambios de ese commit | `git -c core.quotePath=false show -M --name-status --format= <commit>`; `--stat` para enseñar (en un merge, `git diff -M --stat <commit>^1 <commit>`) |
| Rango | Los cambios del rango | `git -c core.quotePath=false diff -M --name-status <rango>`; `--stat` para enseñar |
| Ruta | Lo de «ninguno», limitado a esa ruta. Si un renombrado entra o sale de la ruta, se ve como alta o baja | los mismos, con `-- <ruta>` |

Para decidir qué es el argumento:

- Solo se admite un argumento: con varios (`HEAD~1 HEAD`) es inválido; para un rango se escribe `HEAD~1..HEAD`.
- Si empieza por `-`, no vale: se trata como inválido y se aplica la última regla (pregunta una vez y, si sigue inválido, para).
- Si contiene `..` o `...`, se trocea por el primer `..` o `...` y es un rango cuando `git rev-parse --verify -q "<extremo>^{commit}"` funciona para cada extremo no vacío (un extremo vacío vale HEAD).
- Si `git rev-parse --verify -q "<arg>^{commit}"` funciona, es un commit. Un commit de merge se analiza contra su primer padre: la lista de ficheros sale de `git diff -M --name-status <commit>^1 <commit>` y el diff de cada fichero, de `git diff -M <commit>^1 <commit> -- <f>`, en lugar de las órdenes de `git show`.
- Si `git ls-files --error-unmatch -- <arg>` funciona o la ruta existe, es una ruta.
- Si encaja en dos o en ninguno, pregunta una vez. Si sigue inválido, para.

## Restricciones

- Solo git de solo lectura: `status`, `diff`, `show`, `log`, `rev-parse`, `symbolic-ref`, `ls-files`, `check-ignore`, con `-c core.quotePath=false` si hace falta. Nada más.
- Toda orden `diff` o `show` que ejecutes lleva `--no-ext-diff --no-textconv`, aunque este texto no lo repita en cada una.
- Nunca copia a la wiki ni al informe claves, tokens, contraseñas ni cadenas de conexión; si un cambio las contiene, descríbelo por su ruta y su función, sin el valor.
- Solo escribe en `agents_wiki/`. Puede crear una página nueva solo si ninguna existente encaja (antes mira si una ya lo cuenta y cámbiala), en `dominio/` o `front/` (y en `comun/` o `back/` solo si existen), con `description` en el frontmatter, un H1 igual a su título y la línea `- [Título](ruta) — description` en la sección de su carpeta en `index.md` (Dominio o Front; Común o Back solo si existen), y la muestra en la propuesta del paso 4 antes de escribir.
- No escribe sin un sí explícito en el paso 4.
- Un **fichero de entorno** es, en cualquier carpeta, el que se llama `.env` o empieza por `.env.`, salvo `.env.example`. Nunca se lee su contenido.
- Lo que no se pueda comprobar se pregunta y, sin respuesta, se descarta.
- Las preguntas se hacen con AskUserQuestion, con la opción recomendada primera. Reúne las dudas que no dependan unas de otras en una sola llamada (máximo 4 preguntas; prioriza las que más cambian la regla y descarta el resto como dudas del informe). Si una respuesta condiciona otras dudas, haz otra llamada después.
- El protocolo antibucles es el de `/AGENTS.md`; no se copia aquí.

## Procedimiento

### 1. Comprobaciones

1. La rama (`git symbolic-ref -q --short HEAD`) empieza por `ft/`: es la única que acepta `/do-git-commit`, con el que se cierra el flujo, aunque `/AGENTS.md` permita también `dev-*`. Con HEAD separado, `main`, `dev` o `dev-*`, para y avisa, sin cambiar de rama.
2. Para si existe alguna de las rutas de `git rev-parse --git-path` para `MERGE_HEAD`, `CHERRY_PICK_HEAD`, `REVERT_HEAD`, `rebase-merge` o `rebase-apply`, o si `git ls-files -u` no está vacío.
3. Existen `agents_wiki/`, `agents_wiki/index.md` y las carpetas `dominio/` y `front/`. `comun/` y `back/` son opcionales: se usan solo si existen. Si falta alguna de las obligatorias, para e informa; no las crea.

### 2. Obtener los cambios

1. Resuelve el argumento (ver Entradas) y enseña el `--stat` con `-M` para detectar renombrados. Sin argumento, enseña también los ficheros nuevos sin seguir (`git ls-files -o --exclude-standard`), que el `--stat` no incluye.
2. Excluye del análisis y anota el motivo: binarios, ficheros generados (`dist/`, `build/`, ficheros de bloqueo de dependencias, mapas), ficheros de entorno, ficheros ignorados (`git check-ignore -q`) y lo que esté dentro de `agents_wiki/` (no se clasifica, pero se tiene en cuenta para no duplicar). La lista de ficheros sale de `--name-status` (más `ls-files -o` sin argumento); en las líneas `R` se usan las dos rutas. Un renombrado sin indexar sale como un borrado (`D`) más un fichero nuevo sin seguir: si tienen el mismo contenido o casi, trátalos como un renombrado. Un fichero nuevo sin seguir es binario si `git diff --no-index --numstat --no-ext-diff --no-textconv -- /dev/null <f>` da `-` en las dos columnas. Las exclusiones y el tamaño se aplican sobre esa lista.
3. Si no queda nada, informa y termina.
4. Si la lista es demasiado grande para analizarla con rigor, enseña el `--stat` y pregunta si sigues con todo, con una ruta o paras.
5. Lee el diff fichero a fichero: `git diff HEAD -M -- <f>`, `git show -M <commit> -- <f>` o `git diff -M <rango> -- <f>`; en un renombrado pasa las dos rutas (`-- <vieja> <nueva>`). Los ficheros nuevos sin seguir se leen enteros. Con diffs grandes, ve fichero a fichero. Si un mensaje de commit o un plan de `agents_plans/` explica el cambio, léelo: es la mejor fuente de su motivo.
6. Guarda la salida de `git status --porcelain -z -uall` y de `git diff HEAD --no-ext-diff --no-textconv --numstat -z` como referencia para el paso 6.

### 3. Leer la wiki y clasificar

**Fase A: leer.** Lee **entero** `index.md` y, según las descripciones del índice, las páginas que tocan los cambios, más el `ADR.md` de `front/` (y los de `comun/` y `back/` si existen y el cambio les afecta). Cualquier ruta que no sea de la web (raíz, `.claude/`, `agents_plans/`) usa `comun/` si existe; si no, no tiene destino en la wiki y es Ruido. Antes de concluir que una regla no estaba, que está en otro sitio o contradicha, o que ninguna página encaja, lee también las páginas que según su `description` en `index.md` puedan contarla, y `dominio/glosario.md` si existe y el grupo es de Negocio. Marca cada página leída ✅ o ❌ (❌ si la lectura falla, sale truncada o no llega al final). **Si hay algún ❌, no escribas nada**: enseña la lista y para. Las páginas que se leen después por una duda del análisis también llevan casilla.

**Fase B: clasificar.** Solo con todo ✅:

1. Git no dice quién escribió el código: si el usuario no lo ha dicho, pregunta una sola vez, para todo el conjunto, qué partes escribió el agente.
2. Agrupa los cambios por motivo.
3. Decide si cada grupo es una **corrección** (el programador cambió algo que había escrito el agente) o una **función nueva** (el programador añadió algo que el agente no había hecho: no hay ningún error que evitar, aunque pueda haber algo que documentar). Una función nueva se clasifica igual que una corrección si contiene una regla de negocio o técnica que la wiki no tiene; si no, es Ruido. Si no está claro, pregunta.
4. Clasifica cada grupo y decide su destino:

| Clase | Qué es | Destino |
|---|---|---|
| Negocio | El código hacía algo distinto de lo que quiere el negocio (una regla, un cálculo, un flujo, un caso límite o un término) | La página de `dominio/` del concepto según `index.md` (por ejemplo, `calculo` o `pedido`), tal cual, sin generalizar y **sin hablar de código**; un término nuevo del negocio, en `dominio/glosario.md`; si no existe, se propone como página nueva de `dominio/` |
| Técnico | Dónde va el código, la estructura, un patrón, una librería o API, los nombres, los errores, la seguridad, el rendimiento, el estilo o los tests | Regla general en la página de `front/` (o de `comun/` o `back/`, si existen) que la aplica (tecnologia, arquitectura, convenciones, seguridad, testing, api, despliegue, git…); o el `ADR.md` de esa carpeta si es una decisión con porqué |
| Ruido | Formato, una errata, un bug puntual sin lección general, una función nueva sin regla que documentar, o un cambio a medias | Nada; el motivo va al informe |

- Un grupo puede ser Negocio y Técnico a la vez. Un renombrado o movimiento sin más es Técnico.
- Un cambio puede afectar a varias páginas de la wiki e `index.md` (por ejemplo, una decisión va en `front/ADR.md` y su regla en `front/arquitectura.md`): revisa las que toca y actualiza cada una que lo necesite, sin dejar contradicciones entre ellas.
- Cada regla se escribe en una sola página y las demás la enlazan con ruta relativa; la regla que sale de una decisión cita su ADR.
- Si ninguna página existente encaja, se propone una página nueva (ver Restricciones); antes se comprueba si una existente ya lo cuenta.
- Si la regla ya está y bien situada, es «ya documentado». Si está mal o en otro sitio, se reescribe.

5. Analiza cada grupo **Técnico** (el Negocio se documenta tal cual, sin este análisis):
   1. **Qué había y qué hay ahora**, en concreto.
   2. **Por qué**: el motivo real, no la descripción del cambio. Si hay más de un motivo plausible que cambie la regla, o no se ve ninguno, pregunta con los motivos como opciones. No lo inventes; sin respuesta, el grupo se descarta y va a Dudas.
   3. **La regla general**, con el mínimo de generalización que explica el motivo: ni tan concreta que solo valga para ese fichero, ni tan amplia que no diga nada. Prueba: dado un encargo nuevo del mismo tipo en otro sitio, ¿habría evitado el error? Los grupos con el mismo motivo dan una sola regla, y una regla que otra ya cubre se fusiona con ella.
   4. **Por qué no la evitó la wiki**: no estaba → se añade; ambigua o incompleta → se reescribe; contradicha por otra página, un ADR o un ejemplo → se corrigen las dos (un ejemplo con el error es la causa más grave: el agente copia el ejemplo antes que la prosa); bien dicha pero mal situada → se mueve; bien dicha y bien situada → no se repite: si se olvida, hazla más visible, y si no, no cambies nada y dilo en el informe.
   5. **Profundidad**: basta una frase en la página que la aplica. Si hay una decisión de fondo (se eligió un enfoque entre varios y se descartó el del agente), cuenta el porqué y lo descartado en el `ADR.md` de la carpeta afectada (`front/`, o `comun/` o `back/` si existen).

### 4. Proponer

1. Enseña las casillas ✅/❌ de las páginas leídas y una tabla `cambio | corrección o función nueva | clase | motivo | destino (página › sección)`, con las páginas nuevas y los cambios en `index.md` incluidos.
2. Si a una entrada de ADR le faltan campos que el diff no da (Contexto, Decisión, Alternativas descartadas o Consecuencias), pídelos antes de enseñar el texto. Sin respuesta, Alternativas y Consecuencias llevan «Ninguna documentada»; si faltan Contexto o Decisión, esa entrada se descarta y va a Dudas.
3. Enseña los descartes con su motivo y el **texto exacto** que se añadiría, reescribiría o quitaría en cada página (el ADR ya con sus campos), incluidas las páginas nuevas (con su `description`) y los cambios en `index.md`. Si se reescribe o se quita un ADR, busca antes con Grep su `ADR-NN` en `agents_wiki/` e incluye en la propuesta las páginas que lo citan. La numeración es por carpeta: solo cuentan las citas cuyo enlace apunta al `ADR.md` de ese ADR, no las de otro `ADR.md` con el mismo número.
4. Si hay algo que escribir, pregunta si aplicas ese texto; solo con un sí explícito sigue. Si no hay nada que escribir (todo es Ruido, «ya documentado» o descartado por una duda sin respuesta), enseña la tabla y termina como **Sin cambios**.
5. Con un no o con cambios, ajusta y pregunta una sola vez más. Si tampoco hay sí, o tras el ajuste no queda nada que escribir, termina como **Sin aplicar**, sin escribir.

### 5. Escribir

- Actualiza todas las páginas de `agents_wiki/` afectadas, no solo una.
- Si una página se crea o su `description` ya no la describe, actualiza la `description` e `index.md`; la `description` es la misma frase en la página y en `index.md`.
- Reescribe lo existente sin «antes era…»: sin historia ni mención al commit, al programador o al error. Escribe la regla, no el cambio.
- Redacta en afirmativo, con el porqué en una frase y, si ayuda, un contraejemplo. Ejemplo: «El cálculo va en una clase propia, no en el servicio, para poder probarlo sin base de datos».
- Cita el código con su ruta, salvo en `dominio/`, que no habla de código. No afirmes lo que no se pueda comprobar.
- Lo de negocio se escribe tal cual.
- ADR: en el `ADR.md` de la carpeta afectada, con el formato `## ADR-NN · Título que dice la decisión` y los campos Contexto, Decisión, Alternativas descartadas y Consecuencias (el formato exacto está en `/AGENTS.md` y en `k-wiki`), como entrada al final; su número es el mayor de las cabeceras `## ADR-NN` de ese fichero más uno, con dos cifras (las citas del cuerpo no cuentan), y nunca se renumera. Todas están vigentes: si una decisión cambia se reescribe, y si deja de valer se quita. Sin `(backend)`/`(frontend)` en el título ni fecha. Se cita como `ADR-NN de [ADR.md](ruta relativa)`. Escribe el texto aprobado en el paso 4.

### 6. Verificar

1. Repite las dos órdenes de 2.6. Quitando las entradas de `agents_wiki/`, la salida tiene que ser idéntica. Si no lo es, enseña la diferencia y pregunta si es suya; si no lo es o no contesta, termina como **Incompleta**; la skill no lo revierte. Esta comprobación no detecta la edición de un fichero sin seguir ni un cambio que deje igual el `--numstat`.
2. Relee lo editado y comprueba que cada regla aprobada aparece, que las rutas citadas existen, que `index.md` y las `description` de las páginas tocadas coinciden y que los enlaces relativos que hayas escrito existen, que cada `ADR-NN` citado en las páginas tocadas existe en el `ADR.md` enlazado y que ninguna página cita un ADR quitado (Grep de su `ADR-NN` en `agents_wiki/`, contando solo las citas que enlazan a ese `ADR.md`). Si falta alguna regla, una ruta o un enlace no existe, una `description` no coincide, un ADR citado no existe o se cita uno quitado, corrígelo una vez; si sigue mal, termina como **Incompleta**.

### 7. Revisar el código restante

Solo si el paso 6 terminó sin errores. Una regla nueva puede estar incumplida en otras partes del código que nadie ha tocado. Búscalas con Grep en modo `files_with_matches` (así no se imprime ninguna línea), con `glob` `!**/.env*` para excluir los ficheros de entorno (Grep ya omite los ignorados), y **no las corrijas**: lístalas en el informe solo con su ruta y su función, para que el usuario decida. No cambia el final: si Grep falla o no hay nada, dilo en el informe y sigue.

## Finalización

Termina de una de estas cinco maneras:

- **Parada:** el modelo no es Sonnet, falló el paso 1, el argumento era inválido, hubo algún ❌ o el usuario eligió parar en 2.4. Di el paso y el motivo.
- **Sin cambios:** el paso 2 no dejó nada que analizar, o no queda nada que escribir (todo es ruido, «ya documentado» o descartado por una duda sin respuesta).
- **Sin aplicar:** no hubo un sí en el paso 4 (también si, tras el no y el ajuste, no queda nada que escribir).
- **Wiki actualizada:** el paso 6 terminó sin errores.
- **Incompleta:** falló una escritura del paso 5 o el paso 6.2, o en 6.1 hay un cambio que el usuario dice que no es suyo o sobre el que no contesta. Di qué falta o qué está de más y no lo corrijas solo; no indiques /do-git-commit.

En todos los casos, entrega un informe con lo que exista de:

1. las casillas ✅/❌ de las páginas leídas;
2. la tabla de cambios con su clase y destino;
3. **Aprendido**: por cada regla, el cambio que la originó (fichero y una frase), la regla general y dónde se escribió (página › sección o título del ADR);
4. **Descartado**: los cambios y los ficheros excluidos, con su motivo (ruido, generado, función nueva, ya documentado);
5. **Dudas**: lo que no se pudo saber y se dejó sin escribir;
6. el código que incumple la regla y no se ha tocado (paso 7);
7. las páginas de `agents_wiki/` tocadas o creadas (incluido `index.md`).

No hagas commit. Solo en **Wiki actualizada**, di al usuario que ejecute `/do-git-commit <ft>` con su rama.
