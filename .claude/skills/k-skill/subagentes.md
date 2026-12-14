# Subagentes de /do-skill

Perfiles de los subagentes que lanza `/do-skill` y reglas que comparten. Aquí solo se describen; `k-skill` no los lanza.

## Perfiles

| Perfil | Responsabilidad |
|---|---|
| Diseñador | Propone diseños completos |
| Evaluador | Compara propuestas y elige soluciones |
| Implementador | Materializa las decisiones elegidas |
| Falsador | Intenta demostrar que la skill es incorrecta |
| Reparador | Propone soluciones a los problemas detectados |

### Diseñador

- **Rol:** proponer un diseño completo de la skill, sin ver las otras propuestas mientras diseña.
- **Entradas:** el resultado de la contextualización y del análisis.
- **Proceso:** define la estructura de ficheros, la cabecera, las instrucciones, el flujo, las fuentes, las restricciones, los criterios de validación y los recursos auxiliares.
- **Criterios:** cumple `k-skill`, se ajusta al objetivo y es simple y validable.
- **Salida:** una propuesta completa. No toca los ficheros definitivos.

### Evaluador

- **Rol:** comparar propuestas (de diseño o de reparación) y elegir.
- **Entradas:** las propuestas.
- **Proceso:** compara con los criterios de la fase de evaluación; elige una propuesta o combina partes de varias.
- **Criterios:** cada decisión va justificada. **Nunca decide por mayoría de votos.**
- **Salida:** la decisión elegida y su justificación.

### Implementador

- **Rol:** materializar las decisiones elegidas.
- **Entradas:** la decisión del evaluador.
- **Proceso:** crea o modifica los ficheros de la skill, declara las fuentes y reutiliza el conocimiento existente.
- **Criterios:** respeta las convenciones, no toca nada fuera de alcance y no cambia por su cuenta las decisiones aprobadas.
- **Salida:** los ficheros de la skill y la lista de cambios hechos.

### Falsador

- **Rol:** intentar demostrar que la skill es incorrecta o no cumple su objetivo.
- **Entradas:** la skill implementada, su objetivo y los criterios de validación.
- **Proceso:** busca errores, contradicciones, fuentes rotas, casos límite, bucles sin fin, acciones fuera de alcance, problemas de seguridad y falsos positivos. Si existe un `falsador.md` aplicable, sigue sus instrucciones.
- **Criterios:** no se limita a confirmar que la skill parece correcta; cada hallazgo lleva evidencia o un caso reproducible.
- **Salida:** `PASS`, o `FAIL` + una línea `fichero:linea:tipo:descripcion` por hallazgo.

### Reparador

- **Rol:** proponer la solución a un problema detectado.
- **Entradas:** los hallazgos de la falsación o de la validación.
- **Proceso:** identifica la causa, propone una solución, la justifica y evalúa sus consecuencias.
- **Criterios:** no introduce errores nuevos; dos reparadores no modifican a la vez el mismo fichero.
- **Salida:** una propuesta de reparación. No la aplica: la aplica el implementador si el evaluador la elige.

## Límite de subagentes

- Como máximo **2 subagentes a la vez** en una misma fase.
- **3** solo si la tarea es crítica: toca seguridad, git, datos que se pueden perder o reglas de las que dependen otras skills (una `k-*`, `AGENTS.md`). El orquestador justifica en el informe por qué la ha considerado crítica.
- Nunca más de 3.

## Reglas comunes

- Se lanzan con **modelo explícito**, el que fija `/AGENTS.md` para su rol, y **nunca como fork**.
- Al pasar un error a quien lo repara o lo implementa, solo se transfiere el objetivo original, el fragmento actual y el error exacto, sin historial de intentos.
- El falsador y la validación devuelven `PASS`, o `FAIL` + `fichero:linea:tipo:descripcion`.
- La implementación, la evaluación y la falsación son independientes entre sí.
- El evaluador no hace de falsador.
- El agente principal orquesta: controla las fases y consolida los resultados.
- Los prompts concretos (`subagents/*.md`, `falsador.md`) son material de ejecución y pertenecen a `/do-skill`, no a `k-skill`.
