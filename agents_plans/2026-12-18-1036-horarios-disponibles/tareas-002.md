---
type: plan
description: Fase 2. API del Worker: consulta mensual ampliada, caché interna de intervalos compartida, endpoint GET /horarios con validación y privacidad, y paridad de reglas con el cliente.
sources:
  - resource: tareas-001.md
---

# Tareas · Fase 2: API del Worker

Implementa en `workers/calendar/` el endpoint `GET /horarios` y la caché de intervalos del [diseño](diseno.md) sobre la lógica de la fase 1.

## Intención

Que la API sirva horas y mes desde los mismos intervalos, con una sola consulta a Google por mes y 5 minutos, sin exponer ningún dato de las actuaciones y sin cambiar el contrato de `/disponibilidad`.

## Contexto

- Cadena: [fase 1](tareas-001.md), [diseño](diseno.md), [especificación](especificacion.md). Wiki: [calendario](/agents_wiki/front/calendario.md), [calendario-configuracion](/agents_wiki/front/calendario-configuracion.md).
- Reglas comunes: las de la fase 1. Google siempre simulado; no hace falta ninguna credencial.
- Los Workers `web` y `web-production` no se tocan.

## Tareas

- [✅] **6. Consulta mensual ampliada**
  - Archivos: `workers/calendar/google-calendar.ts`, `workers/calendar/google-calendar.spec.ts`.
  - Cambio: `consultarOcupacion` pide de `primero − 1 día` a `último + 3 días` y mantiene la forma de `Bloque[]` y los errores.
  - Verificación: los tests comprueban `timeMin` y `timeMax` en meses de 28, 29, 30 y 31 días y en los cambios de hora; `npm run test:worker` pasa.

- [✅] **7. Caché interna de intervalos y reutilización**
  - Archivos: `workers/calendar/index.ts`, `workers/calendar/index.spec.ts`.
  - Cambio: los bloques del mes se guardan 5 minutos en `caches.default` con la clave interna `/__bloques?mes=AAAA-MM`, que ninguna ruta sirve (404); `enVuelo` y `fallos` se comparten entre endpoints; `/disponibilidad` calcula desde esos bloques y mantiene su caché del cuerpo y su contrato.
  - Verificación: tests de una sola consulta a Google para mes y horas, de la ruta interna con 404, de la memoria de errores y de la concurrencia; el contrato de `/disponibilidad` no cambia (los tests existentes que no dependen de 60 min o de las 06:00 siguen verdes).

- [✅] **8. Endpoint `GET /horarios`**
  - Archivos: `workers/calendar/index.ts`, `workers/calendar/index.spec.ts`.
  - Cambio: validación de `fecha` y `duracion`, respuesta `{ fecha, duracion, horariosDisponibles }`, `Cache-Control: public, max-age=60`, CORS, `405`/`OPTIONS`/`404`, `503` con `Retry-After` y la memoria de errores. La respuesta se construye campo a campo. `ahora` se inyecta para la antelación.
  - Verificación: tests de: `400` `fecha-invalida` y `duracion-invalida` sin tocar caché ni Google (formato, fecha irreal, pasada, +12 meses, 29 o 1441 min, no múltiplo de 10, negativos, NaN, repetidos); el ejemplo obligatorio de 30 min y 2 h; antelación hoy y mañana; Google hostil con campos extra que nunca salen; errores de Google, de credenciales y de red; fecha sin horas devuelve lista vacía; CORS permitido y no permitido.

- [✅] **9. Reglas del cliente y paridad**
  - Archivos: `src/app/core/config/disponibilidad.reglas.ts`, `workers/calendar/reglas.spec.ts`.
  - Cambio: `REGLAS_CLIENTE` (`pasoMin`, `duracionMinimaMin`, `duracionMaximaMin`, `antelacionMin`), sin imports; el test del Worker lee ese fichero como texto y falla si difieren de `REGLAS`.
  - Verificación: cambiar un valor en un solo lado hace fallar el test.

- [✅] **10. Comprobación de la fase**
  - Archivos: ninguno.
  - Cambio: tipos, tests, formato y despliegue en seco.
  - Verificación: `npx tsc -p workers/tsconfig.json --noEmit`, `npm run test:worker`, `npm run test:seo` y `npx prettier --check` en los ficheros tocados terminan en 0; `npx wrangler deploy --dry-run` y los dos con `--config` de los otros Workers funcionan sin cambios.

## Decisiones

- **Clave interna que nadie sirve**: los intervalos privados no son accesibles por ninguna URL. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`/horarios` con `max-age=60`**: decidido en el diseño.

## Documentación

- Nada en esta fase.

## Dudas pendientes

- Si la caché de Workers solo actúa en el dominio propio, el comportamiento real de la clave interna se comprueba en la tarea manual de la fase 5.

## Discrepancias

- `index.ts` deja de definir `MESES_FUTUROS` (pasa a `reglas.ts`).

## Descartado

- Una caché por cada fecha y duración: multiplica entradas sin ahorrar consultas a Google.

## Fuera de alcance

- Angular y la wiki.
