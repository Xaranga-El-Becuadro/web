# Procedimiento de /do-skill

Modos, fases, bucle de mejora e informe final que ejecuta `/do-skill` al trabajar sobre una skill. Aquí solo se describen; `k-skill` no los ejecuta.

## Modos

| Modo | Qué hace | Fases |
|---|---|---|
| CREATE | Crea una skill nueva | Contextualización → Análisis → Diseño (2 diseñadores; 3 si es crítica) → Evaluación → Implementación → Bucle de mejora (máx. 2 iteraciones) → Informe |
| UPDATE | Modifica o amplía una skill existente | Como CREATE. El diseño se puede reducir si el cambio es pequeño y se justifica. El bucle tiene el mismo máximo de iteraciones. |
| REVIEW | Evalúa una skill sin modificarla | Contextualización → Validación determinista → Validación funcional → Falsación → Informe. **Solo lectura**: sin implementación ni reparación. |
| REPAIR | Corrige los errores de una skill existente | Contextualización → Validación y falsación (localizar errores) → Reparación (2 reparadores; 3 si es crítica → evaluador → implementador) → Validación → Informe |

## Fases

### Contextualización

1. Leer los `AGENTS.md` correspondientes.
2. Consultar `agents_wiki/`.
3. Revisar las skills existentes.
4. Identificar las `k-*` aplicables.
5. Detectar duplicidades.
6. Identificar los scripts, plantillas y subagentes reutilizables.
7. Determinar las fuentes.

No se duplica conocimiento que ya exista en otro documento.

### Análisis

Se determina:

- nombre, tipo, objetivo y responsabilidades;
- entradas, salidas y fuentes;
- restricciones y dependencias;
- si hacen falta subagentes, scripts, referencias o plantillas;
- casos excepcionales, criterios de aceptación y condiciones de finalización.

Lo que no se pueda resolver con evidencias o con conocimiento ya existente se pregunta al usuario.

### Diseño

- En CREATE, 2 diseñadores independientes trabajan en paralelo (3 si la skill es crítica; ver **Límite de subagentes** en `subagentes.md`).
- Cada uno entrega una propuesta completa: estructura de ficheros, cabecera, instrucciones, flujo, fuentes, restricciones, criterios de validación y recursos auxiliares.
- Los diseñadores no tocan los ficheros definitivos.
- En un UPDATE pequeño el diseño se puede reducir, y hay que justificarlo.

### Evaluación

- Un evaluador compara las propuestas según:
  - el cumplimiento de `k-skill`;
  - la adecuación al objetivo;
  - la claridad, la especialización y la simplicidad;
  - la eficiencia de tokens;
  - la robustez y la mantenibilidad;
  - la reutilización;
  - la capacidad de validación.
- El evaluador elige una propuesta o combina partes de varias, justificando cada decisión. **Nunca se elige por mayoría de votos.**

### Implementación

La hace un implementador, que:

- crea o modifica la carpeta, `SKILL.md`, la cabecera y los auxiliares;
- declara las fuentes y reutiliza el conocimiento existente;
- respeta las convenciones y no toca nada fuera de alcance;
- no cambia por su cuenta las decisiones aprobadas.

No se ejecuta en REVIEW.

### Falsación

- Un falsador independiente intenta demostrar que la skill no cumple su objetivo. Si existe un `falsador.md` aplicable, se reutilizan sus instrucciones.
- Busca:
  - errores de funcionamiento;
  - contradicciones y ambigüedades;
  - fuentes que no existen y dependencias incorrectas;
  - casos límite y entradas incorrectas o incompletas;
  - bucles sin condición de finalización;
  - acciones fuera de alcance e incumplimientos de convenciones;
  - problemas de seguridad;
  - resultados incorrectos y falsos positivos en las validaciones.
- No se limita a confirmar que la skill parece correcta. Cada hallazgo lleva una evidencia o un caso reproducible.

### Reparación

- 2 reparadores independientes trabajan en paralelo (3 si el problema es crítico; ver **Límite de subagentes** en `subagentes.md`). Cada uno identifica la causa, propone una solución, la justifica, evalúa sus consecuencias y evita introducir errores nuevos.
- El evaluador elige las mejores soluciones y el implementador aplica solo esas.
- Dos reparadores no modifican a la vez el mismo fichero.

## Bucle de mejora

- Cada iteración: evaluación → falsación → errores y mejoras → propuestas de reparación (si hacen falta) → evaluación de las reparaciones → aplicación → validación.
- Como máximo 2 iteraciones, también si la skill es crítica; el protocolo antibucles es el de `/AGENTS.md`. Si el falsador da `PASS`, el bucle termina: no se inventan errores ni se hacen cambios innecesarios.
- Si al llegar al máximo sigue habiendo errores, se para y se informa al usuario de los que quedan.
- Si hay un bloqueo, falta de evidencias o resultados repetidos sin progreso, se para y se informa al usuario.

## Informe final

Al terminar cualquier modo, `/do-skill` entrega un informe con:

- qué se ha hecho (skill creada, modificada, revisada o reparada);
- objetivo, ruta y estructura de ficheros;
- fuentes y decisiones;
- subagentes ejecutados;
- problemas detectados y correcciones;
- iteraciones completadas;
- resultado de las validaciones;
- limitaciones pendientes.
