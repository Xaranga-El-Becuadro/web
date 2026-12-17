---
type: plan
description: Fase 2. Cliente de Google Calendar del Worker: JWT RS256, token de cuenta de servicio y consulta freeBusy, con mocks y comprobación manual contra el calendario de pruebas.
sources:
  - resource: tareas-001.md
---

# Tareas · Fase 2: cliente de Google Calendar

Implementa `google-calendar.ts` del [diseño](diseno.md): token OAuth de servidor a servidor y `freeBusy`.

## Intención

Que el Worker pueda pedir la ocupación de un mes a Google con el ámbito mínimo, con errores controlados y sin dejar rastro de credenciales, y que el comportamiento real de `freeBusy` se compruebe antes de apoyar nada en él.

## Contexto

- Reglas comunes y comandos en [tareas-001](tareas-001.md). Requiere la fase 1 terminada.
- Google: `POST https://www.googleapis.com/calendar/v3/freeBusy`; ámbito `https://www.googleapis.com/auth/calendar.events.freebusy`; errores por calendario en `calendars[id].errors[]`. El flujo JWT se contrasta con la documentación oficial antes de programarlo (consultar Context7 o la guía de Google para cuentas de servicio).
- La URL del token va fija en el código; nunca se lee del JSON de la cuenta.

## Tareas

- [✅] **5. Cliente de Google**
  - Archivos: `workers/calendar/google-calendar.ts`.
  - Cambio: `ErrorGoogle` (con `tipo`: `credenciales`, `autenticacion`, `cuota`, `calendario`, `red`); validación del JSON (`client_email`, `private_key`); JWT RS256 con `crypto.subtle` (`iss`, `scope`, `aud`, `iat`, `exp`); intercambio de token con caché en memoria hasta 5 min antes de caducar (una sola promesa en vuelo); `consultarOcupacion(env, mes, deps)` con `timeMin`, `timeMax`, `timeZone: 'Europe/Madrid'` y un único `items`. Cualquier fallo o `errors` no vacío lanza `ErrorGoogle`. Sin logs de valores.
  - Verificación: `npx tsc -p workers/tsconfig.json --noEmit` sin errores; Grep: sin `console.log`, sin cadenas de claves, sin lectura de la URL del token desde el JSON.

- [✅] **6. Tests con Google simulado**
  - Archivos: `workers/calendar/google-calendar.spec.ts`.
  - Cambio: par RSA generado en el test; verificar cabecera, claims, ámbito exacto, firma y `grant_type`; reutilización del token y renovación al caducar; una sola petición de token con llamadas simultáneas; cuerpo de `freeBusy`; respuestas `401`, `403`, `429`, `5xx`, error de red, JSON mal formado, `calendars[id].errors`, calendario ausente; secreto ausente, vacío o JSON inválido; espía de `console` que comprueba que ningún valor sensible se escribe.
  - Verificación: `npm run test:worker` pasa; romper a propósito la firma o el ámbito hace fallar al menos un test.

- [✅] **7. (manual) Comprobar `freeBusy` con el calendario de pruebas**
  - Archivos: ninguno (`workers/calendar/.dev.vars` local, ignorado).
  - Cambio: el responsable crea `.dev.vars` con sus credenciales de pruebas (nunca se pegan en el chat), arranca un script puntual o `wrangler dev` con el cliente real, y comprueba sobre el calendario de pruebas: (a) un evento «Mostrar como: Disponible» **no** aparece; (b) un evento normal sí, con la hora correcta; (c) un evento recurrente aparece expandido; (d) un evento de día completo ocupa de 00:00 a 24:00 en Europe/Madrid; (e) un evento que cruza medianoche. Anota el resultado en el chat.
  - Verificación: las cinco comprobaciones coinciden; si alguna falla, se para y se replantea el diseño en una sesión de plan (no se parchea).

- [✅] **8. Comprobación de la fase**
  - Archivos: ninguno.
  - Verificación: tipos, `npm run test:worker` y `npx prettier --check` en los ficheros tocados terminan en 0; `git status` sin `.dev.vars`.

## Decisiones

- **La comprobación contra Google real es manual y previa al endpoint**: la documentación no confirma tres de los comportamientos de los que depende el diseño.

## Documentación

Nada en esta fase; se recoge en la [fase 7](tareas-007.md).

## Dudas pendientes

- Resultado de las comprobaciones (a)–(e) de la tarea 7.

## Discrepancias

- Ninguna nueva.

## Descartado

- Librerías de Google (`googleapis`): demasiado pesadas para un Worker; se usa `fetch` y `crypto.subtle`.

## Fuera de alcance

- Endpoint, caché y CORS (fase 3).
