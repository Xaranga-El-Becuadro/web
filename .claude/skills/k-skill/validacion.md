# Validación de skills

Cómo valida `/do-skill` una skill y cuándo la da por terminada. Aquí solo se describe; `k-skill` no valida nada.

## Validación determinista

| # | Comprobación | Cómo se comprueba |
|---|---|---|
| D1 | Existe `SKILL.md` | El fichero `.claude/skills/<name>/SKILL.md` existe. |
| D2 | Cabecera válida y completa | `SKILL.md` empieza con un bloque entre `---` que se parsea como YAML sin errores y tiene `name`, `description` y `sources` (`sources: []` vale). |
| D3 | `name` correcto | Cumple `^[a-z0-9]+(-[a-z0-9]+)*$`, tiene 64 caracteres como máximo y es igual al nombre de la carpeta y al H1. |
| D4 | `description` dentro del límite | No está vacía y tiene 1024 caracteres como máximo. |
| D5 | `sources` correcto | Es una lista; cada entrada tiene `resource` y, como mucho, `title`. Cada `resource` local existe (sin `/` delante, desde la carpeta de la skill; con `/`, desde la raíz del repositorio). Las URLs no se siguen. No hay `resource` repetidos. |
| D6 | Recursos auxiliares completos | Todo fichero de la carpeta aparece en la tabla índice y toda ruta de la tabla existe. No hay carpetas ni ficheros vacíos. |
| D7 | Tamaño y títulos | `SKILL.md` tiene menos de 500 líneas y ningún título por debajo de `####`. |
| D8 | Compatible con el agente | La skill está en `.claude/skills/<name>/SKILL.md`. |

Si una comprobación es determinista, se prefiere un script a que razone un agente. Los scripts son de `/do-skill`.

## Validación funcional

| # | Comprobación | Cómo se comprueba |
|---|---|---|
| F1 | Cumple el objetivo | Aplicada a un caso real, produce lo que dice su `description` y su objetivo. |
| F2 | Independiente de la conversación | Se ejecuta en una sesión nueva sin el historial original y funciona igual. |
| F3 | Gestiona los casos excepcionales | Ante entradas incorrectas o incompletas para o pregunta, como dicen sus instrucciones. |
| F4 | Separa conocimiento y ejecución | Una `k-*` no escribe ficheros ni ejecuta órdenes. Una `do-*` consulta sus `k-*` y no copia sus reglas. |
| F5 | Consulta las fuentes | Lee las fuentes que necesita y no depende de fuentes que no declara. |
| F6 | Finalización verificable | Sus condiciones de finalización se pueden comprobar. |
| F7 | Sin efectos ajenos | No hace operaciones ajenas a su objetivo ni modificaciones inesperadas. |

Cuando se pueda, en un entorno aislado: un subagente sin el historial de la conversación, sobre un worktree o una copia temporal.

## Condiciones de finalización

La skill está terminada cuando:

- cumple las convenciones de `k-skill`;
- supera la validación determinista y la funcional disponible;
- no tiene errores críticos ni importantes pendientes;
- cumple su objetivo;
- ha completado las iteraciones de su modo;
- ha superado la falsación;
- respeta su alcance.

Lo que no se pueda verificar se comunica expresamente en el informe final.

## Formato del resultado

```
PASS
```

o bien:

```
FAIL
fichero:linea:tipo:descripcion
```

Una línea por cada fallo. `tipo` es el identificador de la comprobación que falla (`D1`…`D8`, `F1`…`F7`).
