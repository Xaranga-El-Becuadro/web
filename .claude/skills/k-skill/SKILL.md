---
name: k-skill
description: "Conocimiento sobre cómo se crean, modifican, revisan y reparan las skills del proyecto: cabecera obligatoria con sources, tipos k-/do-, estructura, contenido, modos y fases de /do-skill, subagentes, validación y finalización. Consúltala antes de trabajar sobre una skill. Solo describe reglas; no crea, modifica ni ejecuta skills."
sources:
  - resource: procedimiento.md
  - resource: subagentes.md
  - resource: validacion.md
  - resource: /agents_plans/README.md
    title: Convención sources de los planes
  - resource: https://agentskills.io/specification
  - resource: https://logongas.es/doku.php?id=cursos:sdd:10-creando-skills
---

# k-skill

Única fuente de verdad sobre cómo se crean, modifican, revisan y reparan las skills de este repositorio. Solo describe reglas y procedimientos; quien los ejecuta es `/do-skill`, que carga esta skill antes de actuar.

| Fichero | Qué contiene | Cuándo se carga |
|---|---|---|
| `SKILL.md` | Cabecera, tipos, estructura, contenido, buenas prácticas y restricciones | Siempre |
| `procedimiento.md` | Modos (CREATE, UPDATE, REVIEW, REPAIR), fases, bucle de mejora e informe final | Al ejecutar cualquier modo |
| `subagentes.md` | Perfiles de los subagentes y reglas de independencia | Al lanzar subagentes |
| `validacion.md` | Validación determinista y funcional, condiciones de finalización y formato del resultado | Al validar o falsar una skill |

## 1. Cabecera obligatoria

Toda skill empieza con esta cabecera YAML:

```yaml
---
name: <igual que la carpeta>
description: <qué hace y cuándo usarla>
sources:
  - resource: referencia.md                       # relativa a la carpeta de la skill
  - resource: /agents_wiki/front/arquitectura.md  # desde la raíz del repositorio
    title: Arquitectura de la web                    # opcional
  - resource: https://agentskills.io/specification # URL
---
```

- **`name`** (obligatorio): igual que el nombre de la carpeta. De 1 a 64 caracteres, solo `a-z`, `0-9` y `-`. Sin guion al principio ni al final y sin `--`.
- **`description`** (obligatorio): clara y concisa; dice qué hace la skill y cuándo usarla, con 1024 caracteres como máximo. Si lleva `: `, va entre comillas para que el YAML sea válido.
- **`sources`** (obligatorio): las fuentes de las que parte la skill. Si no tiene ninguna, `sources: []`.
  - Cada entrada lleva `resource` (obligatorio) y `title` (opcional).
  - Ruta **sin** `/` delante: se lee desde la carpeta de la skill.
  - Ruta **con** `/` delante: se lee desde la raíz del repositorio.
  - Las URLs están permitidas.
  - No inventes fuentes. Comprueba que existe cada fuente local.
- `sources` es una convención de este proyecto (la misma que la de los planes en `/agents_plans/README.md`), no del estándar de agentskills.io.
- Puedes añadir otras claves que admita el agente de ejecución si hacen falta (en Claude Code: `hooks`, `disable-model-invocation`, `user-invocable`…).

## 2. Tipos

| Prefijo | Tipo | Qué hace |
|---|---|---|
| `k-*` | Conocimiento | Define reglas, convenciones, estándares, procedimientos, fases, subagentes y sus responsabilidades, criterios de evaluación y de validación, y condiciones de finalización. **No ejecuta** lo que describe. |
| `do-*` | Ejecución | **MUST** consultar las `k-*` aplicables antes de actuar. Ejecuta sus procedimientos, coordina los subagentes, hace las acciones necesarias y valida el resultado. No duplica el conocimiento de las `k-*`. |

- Para elegir el tipo, pregúntate: **¿son reglas o es una tarea?** Si son reglas, `k-*`. Si es una tarea, `do-*`.
- Nombres en kebab-case: `k-skill`, `do-plan`.

## 3. Estructura

```
.claude/skills/<name>/
├── SKILL.md        <- siempre, punto de entrada
├── scripts/        <- tareas deterministas
├── references/     <- detalle que se carga cuando hace falta
├── assets/         <- plantillas y ficheros de datos
└── subagents/      <- prompts de los subagentes de una do-*
```

- **`SKILL.md`**: siempre, como punto de entrada. Menos de 500 líneas.
- **`scripts/`**: tareas deterministas que no necesitan razonar.
- **`references/`** o `.md` auxiliares junto a `SKILL.md`: detalle que solo se carga cuando su tamaño o su complejidad lo justifica. Están a un nivel de profundidad desde `SKILL.md`: un fichero auxiliar no remite a otro.
- **`assets/`**: plantillas y ficheros de datos.
- **`subagents/`**: un `.md` por cada subagente que lanza una `do-*`.
- No crees carpetas ni ficheros vacíos o que no hagan falta.
- Todo fichero de la skill aparece en la **tabla índice** de `SKILL.md`, justo después de la introducción. Un fichero que no aparece en ella es huérfano.

## 4. Contenido

- El H1 es el `name`. Ningún título por debajo de `####`.
- Después del H1, una introducción de una o dos frases y la tabla índice.
- Toda skill que ejecute o planifique lleva un apartado **Modelo**: el que fija `/AGENTS.md` para su rol y la parada si la sesión no lo usa.

Apartados que se pueden documentar:

- **Objetivo**: qué consigue la skill, en una o dos frases.
- **Responsabilidades**: qué hace y qué no hace. Una `k-*` dice expresamente que no ejecuta.
- **Contexto**: qué tiene que saber el agente del proyecto para aplicarla.
- **Fuentes de conocimiento**: las de `sources` que hay que leer y cuándo.
- **Entradas**: qué recibe (argumentos, ficheros, respuestas del usuario).
- **Salidas**: qué produce y dónde lo deja.
- **Procedimiento de ejecución**: en `do-*`, fases numeradas. Cada fase dice qué se hace y cuándo se pasa a la siguiente.
- **Restricciones**: lo que no se puede hacer.
- **Casos excepcionales**: qué hacer cuando algo no encaja y cuándo hay que parar y preguntar.
- **Subagentes**: solo cuando hagan falta. Se documentan con los perfiles y reglas de `subagentes.md`.
- **Criterios de evaluación y de validación**: cómo se comprueba que el resultado es correcto.
- **Condiciones de finalización**: cuándo se da la tarea por terminada, de forma verificable.

**No incluyas apartados que no aporten valor.** Lo único obligatorio es la cabecera. Como orientación:

| Apartado | `k-*` | `do-*` |
|---|---|---|
| Objetivo y responsabilidades | Habitual | Habitual |
| Contexto y fuentes | Si hace falta | Si hace falta |
| Entradas y salidas | Rara vez | Habitual |
| Procedimiento de ejecución | No aplica | Habitual, por fases |
| Restricciones y casos excepcionales | Si hay | Habitual |
| Subagentes | Si los define | Si lanza alguno |
| Criterios de evaluación y validación | Si hay | Habitual |
| Condiciones de finalización | Si las define | Habitual |

## 5. Buenas prácticas

- No dupliques conocimiento: si ya está en otra skill o en la wiki, enlázalo. Reutiliza skills y documentos que ya existan.
- Haz skills concisas y especializadas, que separen conocimiento (`k-*`) y ejecución (`do-*`).
- Usa scripts deterministas cuando la tarea no necesite razonar. Usa subagentes solo cuando aporten valor.
- No escribas instrucciones ambiguas ni información inventada: lo que no se puede comprobar, se pregunta.
- Escribe criterios de éxito verificables.
- Carga documentación adicional solo cuando haga falta.
- Evita bucles infinitos y operaciones innecesarias.
- Mantén una única fuente de verdad para cada conocimiento.

## 6. Restricciones de `k-skill`

- No crea ni modifica otras skills.
- No lanza subagentes.
- No toca el código.
- No hace operaciones de git.
- Es la única fuente de verdad del procedimiento de creación, modificación, revisión y reparación de skills. Lo ejecuta `/do-skill`, que no copia estas reglas.
