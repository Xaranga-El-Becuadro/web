---
type: plan
description: Fase 1. Reglas de negocio centralizadas y lógica pura del Worker: candidatos de 10 minutos por tiempo real, bloques ampliados 90 minutos, horas válidas y estado del día derivado de ellas.
sources:
  - resource: diseno.md
  - resource: diseno/diseno-web.md
---

# Tareas · Fase 1: lógica pura del Worker

Implementa `reglas.ts`, `horarios.ts` y la reescritura de `calcularMes` de [diseno.md](diseno.md), sin tocar Google, la API ni Angular.

## Intención

Que el cálculo de horas válidas exista, esté probado en los casos delicados (límites exactos, medianoche, varios días, cambio de hora) y no dependa de nada externo, antes de construir nada alrededor. Es la pieza que mes y desplegable comparten.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md), [diseño](diseno.md) y [diseño web](diseno/diseno-web.md). Wiki: [calendario](/agents_wiki/front/calendario.md), [despliegue](/agents_wiki/front/despliegue.md), [arquitectura](/agents_wiki/front/arquitectura.md).
- Se aplica con `/do-plan-aplicar` en `ft/horarios-disponibles`, sin commit, push, merge ni despliegue. No tocar ficheros que la tarea no nombre.
- **Reglas comunes de las cinco fases:** nunca pedir ni escribir credenciales reales; antes de escribir código con Cloudflare Workers, Wrangler, Google Calendar API o Angular, consultar Context7 o la documentación oficial; los Workers no importan de `src/`; los tests de Google son siempre simulados; modelos de agentes según `/AGENTS.md`.
- Comandos: `npm run test:worker`, `npx tsc -p workers/tsconfig.json --noEmit`, `npx prettier --check` solo en los ficheros tocados.
- Fechas de prueba: cambio de hora de primavera 2027-03-28 (23 h) y de otoño 2027-10-31 (25 h); febrero bisiesto 2028; cambio de año 2027-12-31/2028-01-01.

## Tareas

- [✅] **1. Reglas de negocio centralizadas**
  - Archivos: `workers/calendar/reglas.ts`, `workers/calendar/reglas.spec.ts`.
  - Cambio: `REGLAS` con `duracionMinimaMin` 30, `pasoMin` 10, `duracionMaximaMin` 1440, `margenMin` 60, `transporteMin` 30, `separacionMin` (derivado de los dos anteriores), `antelacionMin` 360 y `mesesFuturos` 12, más `MS_*` derivados. Sin números sueltos en el resto del Worker.
  - Verificación: el test comprueba los valores y que `separacionMin` sea margen + transporte; cambiar a propósito un valor hace fallar un test de la tarea 3.

- [✅] **2. Zona horaria: transición del día**
  - Archivos: `workers/calendar/zona-horaria.ts`, `workers/calendar/zona-horaria.spec.ts`.
  - Cambio: función que, dada una fecha, devuelve el desfase al inicio y al final y, si cambian, el instante de la transición (búsqueda binaria sobre la rejilla de 10 minutos, una vez por día de cambio). Sin `Intl` por candidato.
  - Verificación: 2027-03-28 devuelve transición a las 02:00→03:00, 2027-10-31 a las 03:00→02:00 y un día normal, ninguna; `npm run test:worker` pasa.

- [✅] **3. Candidatos, bloques ampliados y horas válidas**
  - Archivos: `workers/calendar/horarios.ts`, `workers/calendar/horarios.spec.ts`.
  - Cambio: `candidatosDelDia`, `ampliarYFundir`, `horasValidas` y `estadoDelDia` del [diseño](diseno.md), con dos punteros y sin `Intl` por candidato. Tests obligatorios: actuación 12:00–14:00 → bloqueo 10:30–15:30; de 30 min, 10:00 y 15:30 válidos y 10:10 y 15:20 no; de 2 h, 08:30 y 15:30 válidos y 08:40 no; límites exactos; margen no duplicado; bloques solapados y consecutivos; día completo; varios días; cruce de medianoche, de mes y de año; actuaciones del día anterior y posterior; antelación con `ahora` inyectado (hoy y mañana); marzo sin horas inexistentes y octubre sin etiquetas repetidas; duración de 24 h.
  - Verificación: `npm run test:worker` pasa; con un margen de 60 en lugar de 90 fallan los tests del ejemplo.

- [✅] **4. `calcularMes` sobre el cálculo común**
  - Archivos: `workers/calendar/disponibilidad.ts`, `workers/calendar/disponibilidad.spec.ts`.
  - Cambio: `calcularMes` usa `estadoDelDia`; se eliminan `ACTUACION_MINIMA_MS`, `MARGEN_MS` y `CORTE_MADRUGADA_MIN`; se reescriben los tests con 90 min y sin corte de las 06:00 (todos los casos del plan anterior que sigan vigentes más: día `parcial` solo si hay una hora de 30 min, madrugada, medianoche, mes y año bisiesto).
  - Verificación: `npm run test:worker` pasa; el estado `parcial` coincide siempre con tener alguna hora de 30 min (test de coherencia sobre un mes completo). Medición puntual, no test: `calcularMes` de un mes con 200 bloques tarda bien por debajo de 5 ms en Node.

- [✅] **5. Comprobación de la fase**
  - Archivos: ninguno.
  - Cambio: ejecutar tipos, tests y formato.
  - Verificación: `npx tsc -p workers/tsconfig.json --noEmit`, `npm run test:worker` y `npx prettier --check` en los ficheros tocados terminan en 0.

## Decisiones

- **La wiki se redacta una vez, en la fase 5**: describe lo ya verificado.
- **Numeración global de tareas** en las cinco fases.
- **El estado diario se deriva de las horas válidas**, no de una función propia: es la única forma de que mes y desplegable no se contradigan.

## Documentación

- Nada en esta fase; todo en la fase 5.

## Dudas pendientes

- Nada.

## Discrepancias

- Las de la especificación y el diseño (60 → 90 min, sin corte de las 06:00).

## Descartado

- Mantener `calcularMes` por huecos: da días `parcial` sin horas.

## Fuera de alcance

- Google, la API, Angular y la wiki.
