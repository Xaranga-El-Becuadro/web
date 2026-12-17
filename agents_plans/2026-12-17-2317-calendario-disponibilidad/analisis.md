---
type: plan
description: Qué implica el calendario de disponibilidad: estado actual de Contacto, Angular y los Workers, modelo de datos, algoritmo de estados por día con las reglas confirmadas, flujos, restricciones y riesgos.
sources:
  - resource: especificacion.md
---

# Análisis: calendario de disponibilidad

Cómo encaja el calendario en Contacto, en los Workers y en Google Calendar, y qué hay que resolver antes del diseño.

## Intención

La especificación fija qué se quiere. Este análisis comprueba contra el código y la documentación cómo hacerlo con el menor cambio posible y dónde puede fallar: reglas de huecos, zonas horarias, privacidad de la API, caché y formulario.

## Contexto

- Formulario: `src/app/features/contacto/contacto.ts`, `.html`, `contacto.validadores.ts` (`fechaDesdeHoy`, `hoyLocal`, comparación de cadenas `AAAA-MM-DD`).
- Worker existente: `workers/auth-dev/index.ts`, con tests `node:test` en `index.spec.ts` y tipos mínimos locales; `workers/tsconfig.json` incluye `./**/*.ts` sin los specs.
- Wrangler: `wrangler.jsonc` (web) y `wrangler.production.jsonc` (web-production), ambos con `assets` de `dist/web/browser`.
- Wiki: [contratación](/agents_wiki/dominio/contratacion.md), [despliegue](/agents_wiki/front/despliegue.md), [arquitectura](/agents_wiki/front/arquitectura.md), [datos](/agents_wiki/front/datos.md).
- Google Calendar API v3 `freebusy.query`: `POST https://www.googleapis.com/calendar/v3/freeBusy`; cuerpo con `timeMin`, `timeMax` (RFC 3339), `timeZone` opcional (por defecto UTC) e `items[].id`; respuesta con `calendars[id].busy[]` (inicio inclusivo, fin exclusivo) y `calendars[id].errors[]`. Ámbitos admitidos: `calendar.events.freebusy`, `calendar.freebusy`, `calendar.readonly` y `calendar`.
- Cloudflare Workers: la caché de un Worker es única por Worker y no incluye el host en la clave.

## Situación actual

- **Contacto:** `contacto.html` tiene `contacto__layout` con un bloque de texto y el `<form>`. La fecha es un `<input type="date">` con `min` y los validadores `required` y `fechaDesdeHoy`. Los errores se traducen con claves `contacto.errores.*`, con prioridad en `PRIORIDAD_ERRORES`.
- **Angular:** `provideHttpClient()` ya está en `app.config.ts`. No hay servicios HTTP de negocio. La configuración de compilación por defecto es `production`: `npm run build` (usado por el Worker `web` de dev) también compila con ella, y solo `ng serve` usa `development`. Presupuestos: inicial 500 kB (aviso) y 1 MB (error), estilos por componente 4 kB (aviso) y 8 kB (error).
- **Workers:** dos configuraciones. `package.json` ya tiene `test:worker` con `workers/**/*.spec.ts`, así que los tests del nuevo Worker se ejecutan solos.
- **Git:** `.gitignore` está versionado y no contiene `.dev.vars`.
- **Reglas del repo:** las features no se importan entre sí; el calendario debe vivir dentro de `features/contacto/`.

## Datos y entidades implicados

- `EstadoDia`: `disponible` | `parcial` | `ocupado` (Worker), más `desconocido` y `pasado` solo en Angular.
- `DisponibilidadMes`: `{ mes: 'AAAA-MM', dias: { fecha: 'AAAA-MM-DD', estado }[] }`.
- Entrada de Google: lista de bloques `{ start, end }`, sin título ni estado.
- Secretos: `GOOGLE_CALENDAR_ID`, y `GOOGLE_SERVICE_ACCOUNT_JSON` (JSON de la cuenta de servicio, con el correo y la clave privada).
- Constantes de negocio: actuación mínima 30 min, margen 60 min, corte de madrugada 06:00, caché 5 min, ventana de 12 meses futuros, zona `Europe/Madrid`.

## Flujos y casos de uso

1. **Carga inicial:** Contacto se acerca al viewport y entra `@defer`; se pide el mes actual al Worker.
2. **Navegar de mes:** se pide el mes nuevo, cancelando la petición anterior si el usuario sigue cambiando; los meses ya cargados no se vuelven a pedir.
3. **Elegir día:** pulsar un día disponible, parcial o desconocido rellena el campo `fecha`; un día ocupado o pasado no se puede elegir.
4. **Escribir la fecha a mano:** el campo actualiza el día seleccionado y, si cae en otro mes, el calendario lo muestra y pide ese mes. Una fecha ocupada o pasada marca el campo como inválido.
5. **Google falla o faltan credenciales:** el Worker devuelve un error controlado; el calendario marca los días como `desconocido` con aviso y el formulario sigue operativo.
6. **Responsable edita su calendario:** la web lo refleja en cuanto caduca la caché (hasta 5 min).

## Algoritmo propuesto (reglas confirmadas)

Para cada día natural en `Europe/Madrid`:

- Se parte de los bloques ocupados de `freeBusy`.
- **Días intermedios** de un bloque que dura varios días: `ocupado`.
- **Día de inicio:** el tramo del bloque dentro de ese día. Si el bloque acaba otro día, el tramo llega hasta las 24:00.
- **Día de fin** (distinto del de inicio): si el bloque acaba después de las 06:00, ese día queda `ocupado` entero; si acaba a las 06:00 o antes, no cuenta nada en ese día.
- En cada día se amplía cada tramo 60 min por ambos lados, se recorta a 00:00–24:00 y se funden los solapes. El día es `disponible` si no hay tramos; `parcial` si queda algún hueco libre continuo de al menos 30 min; `ocupado` en otro caso.
- Un evento de día completo llega como un tramo de 00:00 a 24:00, así que sale `ocupado` sin regla especial, siempre que el calendario esté en `Europe/Madrid`.
- Para calcular el primer día del mes hay que consultar desde el día anterior (por las actuaciones que acaban pasadas las 06:00), y un mes se consulta siempre entero y solo.
- Cambio de hora: los días de marzo y octubre duran 23 y 25 horas; los límites del día se calculan con la zona, no sumando 24 h.

## Restricciones

- Solo lectura; ámbito mínimo `calendar.events.freebusy`.
- Sin bases de datos, KV ni Durable Objects; sin servicios de pago ni facturación.
- La API es pública: CORS no es autenticación; la respuesta no debe contener nada más que fecha y estado.
- No se puede guardar nada de las actuaciones: la caché guarda solo la respuesta ya reducida.
- Los otros dos Workers y sus Wrangler no cambian.
- `workers/` no importa nada de `src/`; los tipos de Workers son locales y mínimos, como en `auth-dev`.
- Los tests de Worker se ejecutan con `node:test` y Google se simula; la caché de Workers (`caches.default`) no existe en Node, así que hay que inyectarla.
- Pruebas de año bisiesto con la ventana real (hasta diciembre de 2027) no cubren febrero de 2028: se prueban con el reloj inyectado.

## Riesgos

- **Zona horaria del calendario compartido:** si el calendario de Google no está en `Europe/Madrid`, los eventos de día completo y las horas pueden desplazarse. Mitigación: tarea manual y prueba con el calendario de pruebas.
- **«Mostrar como: Disponible»:** si `freeBusy` no los ignorara, los pendientes del cliente bloquearían días. Mitigación: verificarlo en la fase de Google.
- **Recurrentes:** `freeBusy` debería devolverlos expandidos; se comprueba en pruebas reales.
- **Cuotas de Google:** la caché por mes limita las consultas; sin rate limiting solo la caché protege, y la caché de Workers es por centro de datos, así que habrá más de una consulta por mes y ventana.
- **Caché de la API de Workers solo funciona en dominios propios**: `api.xarangaelbecuadro.com` debe estar conectado antes de medir el efecto; se confirma en la documentación al diseñar.
- **Privacidad:** una respuesta de error o de depuración podría filtrar datos; se prueba que ninguna respuesta contenga más campos de los permitidos.
- **Formulario:** un validador que dependa de una petición asíncrona puede dejar el formulario bloqueado; un día `desconocido` nunca debe invalidar.
- **Tamaño de estilos:** el presupuesto de 4 kB por componente exige repartir el SCSS en el componente del calendario.
- **Peticiones duplicadas** al navegar rápido: se resuelve con caché en el servicio y cancelación.
- **Ruido en `main`:** un push a `main` disparará dos builds (web-production y web-calendar); se acota con el comando de deploy de cada uno.

## Decisiones

- **El calendario vive en `features/contacto/`** como componente interno con su servicio y modelos: las features no se importan entre sí.
- **Un mes por petición y un mes por entrada de caché**: simplifica caché, validación y los límites de la API de Google.
- **Día completo sin regla especial**: ya es un tramo de 00:00 a 24:00 en la zona del calendario.
- **Madrugada:** un fin posterior a las 06:00 deja el día de fin `ocupado` entero; un fin a las 06:00 o antes no afecta a ese día. Confirmado por el usuario.
- **Un día `desconocido` se puede elegir con aviso; uno `ocupado` o pasado, no.** Confirmado por el usuario.
- **Fecha escrita a mano ocupada o pasada: error y no envía.** Confirmado por el usuario.

## Dudas pendientes

- Nombres de mes y día: con `Intl.DateTimeFormat` por idioma o con claves de traducción propias (la regla del proyecto es traducir todo con ngx-translate). Se decide en el diseño.
- Cómo sustituir el mock en `ng serve`: `fileReplacements` de Angular o un proveedor que decida por entorno. Se decide en el diseño.
- Validez del flujo JWT de servidor a servidor y del `aud` del token: se confirma con la documentación de Google al diseñar.
- Si la caché de Workers sirve en `api.xarangaelbecuadro.com` y qué hacer con las respuestas de error (caché corta o ninguna).
- Zona horaria del calendario de producción.

## Discrepancias

- Las de la especificación (ADR-02, ADR-03, `datos.md` y `.gitignore`); este análisis no añade más.

## Descartado

- Consultar por rango de 12 meses en una sola petición: complica la caché y los límites de Google.
- Guardar los eventos o su resumen en la caché: contradice la privacidad.
- Tratar el día completo con una regla aparte: ya sale de forma natural.

## Fuera de alcance

- Distinguir tipos de actuación, localización o desplazamientos.
- Cambios en las páginas de wiki existentes (van en el plan de tareas).
- Conexión de dominios y secretos reales en Cloudflare.
