---
type: plan
description: Fase 1. Preparar ignorados y ejemplo de secretos e implementar con tests la lógica pura del Worker de calendario: zona Europe/Madrid y cálculo de estados por día.
sources:
  - resource: diseno.md
  - resource: diseno/diseno-web.md
---

# Tareas · Fase 1: lógica pura del Worker

Implementa `zona-horaria.ts` y `disponibilidad.ts` de [diseno.md](diseno.md) sin tocar Google ni Angular.

## Intención

Que el cálculo de «disponible / parcial / ocupado» exista, esté probado en los casos delicados (cambio de hora, madrugada, solapes) y no dependa de nada externo, antes de construir nada alrededor.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md), [diseño](diseno.md) y [diseño web](diseno/diseno-web.md). Wiki: [despliegue](/agents_wiki/front/despliegue.md), [arquitectura](/agents_wiki/front/arquitectura.md), [compilar y arrancar](/agents_wiki/front/compilar-y-arrancar.md), [ADR](/agents_wiki/front/ADR.md).
- Se aplica con `/do-plan-aplicar` en `ft/calendario`, sin commit, push, merge ni despliegue. No tocar ficheros que la tarea no nombre.
- **Reglas comunes de las siete fases:** nunca pedir ni escribir credenciales reales (solo valores ficticios); antes de escribir código con Cloudflare Workers, Wrangler, Google Calendar API o Angular, consultar Context7 o la documentación oficial; modelos de AGENTS.md (implementar con sonnet, buscar con haiku, planificar con opus); máximo 2 intentos por fallo con diagnóstico previo; las tareas **(manual)** las hace el responsable y `do-plan-aplicar` pide confirmación antes de marcarlas.
- Comandos: `npm run test:worker`, `npx tsc -p workers/tsconfig.json --noEmit`, `npx prettier --check` solo en los ficheros tocados.
- Fechas de prueba: cambio de hora de primavera 2027-03-28 (día de 23 h) y de otoño 2027-10-31 (día de 25 h); febrero bisiesto 2028.

## Tareas

- [✅] **1. Ignorar `.dev.vars` y ejemplo de secretos**
  - Archivos: `.gitignore`, `workers/calendar/.dev.vars.example`.
  - Cambio: añadir `.dev.vars*` y `!.dev.vars.example` a `.gitignore`. El ejemplo contiene `GOOGLE_CALENDAR_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON` y `PERMITIR_LOCALHOST=true` con valores ficticios y comentarios (nunca valores reales).
  - Verificación: `git check-ignore -v workers/calendar/.dev.vars` lo muestra ignorado y `git check-ignore workers/calendar/.dev.vars.example` no. Grep: el ejemplo no contiene claves con formato real.

- [✅] **2. Zona horaria `Europe/Madrid`**
  - Archivos: `workers/calendar/zona-horaria.ts`, `workers/calendar/zona-horaria.spec.ts`.
  - Cambio: `inicioDelDia`, `fechaLocal`, `minutosDelDia`, `diasDelMes`, `mesActual`, `sumarMeses` con `Intl.DateTimeFormat` (sin sumar 24 h). Tests: días de 23, 24 y 25 h; límites del día en las dos fechas de cambio de hora; meses de 28, 29 (2028-02), 30 y 31 días; paso de diciembre a enero; instantes a 23:59 y 00:00.
  - Verificación: `npm run test:worker` pasa; `npx tsc -p workers/tsconfig.json --noEmit` sin errores.

- [✅] **3. Cálculo de estados**
  - Archivos: `workers/calendar/disponibilidad.ts`, `workers/calendar/disponibilidad.spec.ts`.
  - Cambio: `calcularMes(mes, bloques)` con el algoritmo del [diseño](diseno.md) y constantes exportadas (30 min, 60 min, 06:00). Tests: mes sin bloques; una actuación; dos actuaciones el mismo día con hueco mayor y menor de 30 min tras márgenes; hueco exactamente de 30 min; bloques solapados y contiguos; evento de día completo; evento de varios días (días intermedios y día de fin antes y después de las 06:00, y justo a las 06:00); fin exactamente a medianoche; bloque que cruza el cambio de hora; bloque recortado por el rango de la consulta; bloque con `inicio >= fin` ignorado.
  - Verificación: `npm run test:worker` pasa; cambiar a propósito 30→60 min, el margen o el corte hace fallar al menos un test.

- [✅] **4. Comprobación de la fase**
  - Archivos: ninguno.
  - Cambio: ejecutar tipos, tests y formato.
  - Verificación: `npx tsc -p workers/tsconfig.json --noEmit`, `npm run test:worker` y `npx prettier --check` en los ficheros tocados terminan en 0; `git status` no muestra `.dev.vars`.

## Decisiones

- **La wiki se redacta una vez, en la fase 7**: así describe lo ya verificado y no cambia con cada fase.
- **Numeración global de tareas** en las siete fases: se pueden citar sin ambigüedad.

## Documentación

Nada en esta fase; se recoge en la [fase 7](tareas-007.md).

## Dudas pendientes

- AGENTS.md dice que `.gitignore` no se sube a git, pero está versionado: el cambio de la tarea 1 queda en el árbol de trabajo y el usuario decide si lo incluye en un commit.

## Discrepancias

- Ninguna nueva respecto a la especificación.

## Descartado

- Nada.

## Fuera de alcance

- Cliente de Google, endpoint y todo lo de Angular (fases 2 a 6).
