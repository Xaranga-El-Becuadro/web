---
description: "Calendario de disponibilidad de Contacto: Worker de solo lectura sobre Google Calendar, API, reglas de huecos, privacidad, caché y errores, secretos, datos de prueba en desarrollo, componente Angular, sincronización con el formulario y pruebas"
---

# Calendario de disponibilidad

- Contacto muestra un calendario de solo lectura con los días en que puede actuar la xaranga. Es orientativo: la disponibilidad se confirma siempre por WhatsApp y no hay reservas. Decisiones en ADR-35 a ADR-38 de [ADR.md](ADR.md).
- Los responsables gestionan las actuaciones en Google Calendar; un tercer Worker de Cloudflare, `web-calendar`, lee ese calendario con la API `freeBusy` y la web consulta al Worker. Cómo configurarlo y operarlo: [configuración del calendario](calendario-configuracion.md); despliegue de los Workers: [despliegue](despliegue.md).
- Si algo falla, la web se degrada a «desconocido» y nunca a «disponible»; el formulario sigue operativo.

## El Worker `web-calendar`

- Vive en `/workers/calendar/`, con su propio `wrangler.jsonc` y sin importar nada de `src/`. `index.ts` es el manejador (rutas, CORS, validación, caché y errores), `google-calendar.ts` el cliente de Google, `disponibilidad.ts` el cálculo de estados y `zona-horaria.ts` las funciones de `Europe/Madrid`.
- `crearManejador` recibe por inyección el reloj, `fetch`, la caché y el almacén del token, porque `caches.default` no existe en Node y los tests nunca llaman a Google.
- Credenciales: la cuenta de servicio firma un JWT RS256 con `crypto.subtle` (ámbito `https://www.googleapis.com/auth/calendar.events.freebusy`, la URL del token fija en el código y no leída del JSON) y lo cambia por un token que se guarda en memoria hasta cinco minutos antes de caducar; las llamadas simultáneas comparten una sola petición.
- `freeBusy` se consulta un mes por petición: desde las 00:00 del día anterior al primero del mes (por las actuaciones que acaban de madrugada) hasta las 00:00 del mes siguiente, con `timeZone: 'Europe/Madrid'` y un único calendario. Si Google devuelve `errors` o el calendario no aparece, es un error, nunca «libre».

## API

- `GET /disponibilidad?mes=AAAA-MM` responde `200` con `{ "mes", "dias": [{ "fecha", "estado" }] }`, con `estado` ∈ `disponible`, `parcial`, `ocupado`. No hay más campos: ni nombres, ni ubicaciones, ni horarios, ni ids.
- `mes` debe tener la forma `AAAA-MM` y estar entre el mes actual y 12 meses después, en `Europe/Madrid`; si no, `400 { "error": "mes-invalido" }` antes de tocar la caché o Google. El cliente no puede indicar el calendario ni otro parámetro que cambie la consulta.
- `OPTIONS` → `204`; otro método → `405` con `Allow: GET, OPTIONS`; otra ruta → `404`.
- `200`: `Cache-Control: public, max-age=300`, `Content-Type: application/json; charset=utf-8`, `X-Content-Type-Options: nosniff` y `Vary: Origin`.
- CORS: `Access-Control-Allow-Origin` solo para `https://xarangaelbecuadro.com` y `https://dev.xarangaelbecuadro.com`; `http://localhost:4200` solo si la variable `PERMITIR_LOCALHOST` vale `true`, que solo existe en `.dev.vars`. Con otro origen la respuesta no lleva la cabecera. CORS no es autenticación: los datos son públicos y mínimos.
- Fallo de credenciales o de Google → `503 { "error": "no-disponible" }` con `Cache-Control: no-store` y `Retry-After: 30`, sin detalle del motivo.

## Reglas de negocio

- Los valores están en `/workers/calendar/disponibilidad.ts` (`ACTUACION_MINIMA_MS`, `MARGEN_MS`, `CORTE_MADRUGADA_MIN`): una actuación mínima vendible de 30 minutos, un margen de 60 minutos a cada lado de cada ocupación, franja de todo el día (00:00 a 24:00) y corte de madrugada a las 06:00. Decisión en ADR-36 de [ADR.md](ADR.md).
- Un día es `disponible` si no tiene ocupaciones; `parcial` si, tras ampliar cada ocupación con el margen y fundir los solapes, queda un hueco libre continuo de al menos 30 minutos; `ocupado` si no.
- Una ocupación que acaba otro día cuenta en su día de inicio hasta las 24:00, deja `ocupado` los días intermedios y deja `ocupado` el día de fin si acaba después de las 06:00 (a las 06:00 en punto o antes no cuenta). Un fin exacto a las 00:00 pertenece al día anterior, que queda ocupado entero si no es el de inicio.
- Un evento de día completo es un bloque de 00:00 a 24:00 en la zona del calendario y deja el día `ocupado` sin regla especial. Los días de cambio de hora duran 23 o 25 horas y los límites se calculan con la zona, no sumando 24 horas.
- `freeBusy` no da título ni estado. Los eventos que el cliente aún no ha confirmado se marcan en Google Calendar como «Mostrar como: Disponible» y no bloquean; los de la xaranga, como «Ocupado», y bloquean. La convención depende de que se marquen bien ([configuración del calendario](calendario-configuracion.md)).

## Privacidad, caché y errores

- La respuesta se construye campo a campo (`fecha` y `estado`): lo que Google envíe de más nunca llega al cuerpo, a la caché ni a los logs.
- Caché de 5 minutos por mes en `caches.default`: la clave se reconstruye solo con `mes`, así que otros parámetros no la saltan, y el cuerpo se guarda sin cabeceras CORS, que se añaden en cada respuesta según el origen. Solo se cachean las `200`. Decisión en ADR-37 de [ADR.md](ADR.md).
- Tras un error, el Worker recuerda en memoria 30 segundos que ese mes falló y responde `503` sin llamar a Google; los meses en vuelo comparten una sola consulta. No hay límite de peticiones propio: lo válido son como mucho 13 meses distintos, que la caché reduce a una consulta por mes y centro de datos.
- Los logs solo escriben una etiqueta del tipo de error (`credenciales`, `autenticacion`, `cuota`, `calendario` o `red`), nunca valores, tokens ni respuestas de Google.
- La caché de Workers solo actúa en un dominio propio: hay que comprobarlo tras conectar `api.xarangaelbecuadro.com` (pendiente, ver [configuración del calendario](calendario-configuracion.md)).

## Secretos y variables

- `GOOGLE_CALENDAR_ID` y `GOOGLE_SERVICE_ACCOUNT_JSON` son Worker Secrets; `PERMITIR_LOCALHOST` solo se define en local. Nada de credenciales va en `wrangler.jsonc` ni en el repositorio.
- En local, `workers/calendar/.dev.vars` (ignorado por `.dev.vars*` en `/.gitignore`) se crea a partir de `workers/calendar/.dev.vars.example`, que solo lleva valores ficticios.

## En Angular

- `core/config/disponibilidad.config.ts` guarda la URL de la API (`https://api.xarangaelbecuadro.com/disponibilidad`) y `mesesFuturos: 12`. Tipos y modelos en `features/contacto/disponibilidad.model.ts`: `EstadoDisponibilidad` (los tres de la API), `EstadoDia` (añade `desconocido` y `pasado`, que la API no envía), `DisponibilidadMes` y `EstadoMes`.
- `features/contacto/servicios/disponibilidad.ts` (`Disponibilidad`) guarda en un signal la situación de cada mes (`cargando`, `error` o `listo` con el estado de cada fecha). Una petición por mes: un mes cargando o cargado no se repite, uno fallido se puede reintentar, y solo se piden los meses de la ventana (mes actual a +12). Espera como máximo 8 s (`ESPERA_MAXIMA_MS`) y acepta solo la forma exacta de la respuesta (mes pedido, fechas de ese mes sin repetir y uno de los tres estados); cualquier otra cosa es un error. No pide nada hasta que alguien llama a `cargar`. `estadoDeFecha` devuelve `desconocido` si el mes no está cargado.
- Los tokens `CONFIG_DISPONIBILIDAD` y `CARGADOR_MOCK_DISPONIBILIDAD` permiten a los tests sustituir la configuración y el origen de datos.
- `app-calendario` (`features/contacto/calendario/`) es un componente controlado: recibe `seleccionada` (`AAAA-MM-DD` o vacía) y emite `elegida`. Muestra el mes de la fecha elegida y, si no hay, el actual; se puede navegar del mes actual a 12 meses después. Las utilidades puras de cuadrícula (6 semanas desde el lunes, longitud de mes, límites y movimiento del foco) están en `calendario.utilidades.ts`.
- Un día `ocupado` o `pasado` no se puede elegir; uno `desconocido` (cargando, con error o sin datos) sí, con aviso. La interfaz y la accesibilidad están en [sistema de diseño](diseno.md).
- Se carga con `@defer (on viewport({ rootMargin: '200px' }); prefetch on idle)` en `contacto.html`, con un hueco `contacto__calendario-reserva` que reserva su altura. Nada se consulta durante la compilación ni al cargar la página: la petición ocurre cuando el calendario entra en pantalla.

## Sincronización con el formulario

- `Contacto` es el dueño de la fecha: al elegir un día, `elegirFecha` escribe el campo `fecha` y lo marca como tocado; al cambiar el campo (a mano o con el selector nativo), el calendario marca el día y muestra su mes, y `Contacto` pide ese mes si no está cargado.
- El validador `fechaDisponible` (`contacto.validadores.ts`) devuelve `{ fechaOcupada: true }` solo si el estado es `ocupado`; `desconocido` nunca invalida. Se reevalúa cuando llegan datos de un mes, y `fechaOcupada` va en `PRIORIDAD_ERRORES` tras `fechaPasada`. Una fecha ocupada escrita a mano invalida el formulario y no abre WhatsApp.
- Cancelar y enviar vacían el formulario, y con él la selección del calendario. El mensaje de WhatsApp no cambia ([contratación](/agents_wiki/dominio/contratacion.md)).

## Datos de prueba en desarrollo

- `npm start` no necesita credenciales ni la API: en la configuración `development`, `angular.json` sustituye `disponibilidad.config.ts` por `disponibilidad.config.desarrollo.ts` (sin URL) y `servicios/disponibilidad.origen.ts` por `disponibilidad.origen.desarrollo.ts`, que carga bajo demanda `disponibilidad.mock.ts`.
- El mock es determinista: los días múltiplos de 7 salen `ocupado`, los múltiplos de 3 `parcial` y el resto `disponible`. No representa actuaciones reales.
- `?disponibilidad=error` en la URL hace que el mock falle, para probar el estado de error; solo existe en desarrollo.
- En producción `disponibilidad.origen.ts` exporta `null`, así que el mock y ese conmutador no entran en el bundle; `npm run build` y `npm run build:prod` no consultan Google (la configuración de compilación por defecto es `production`, también para `npm run build`).

## Cómo se prueba

- Worker: `npm run test:worker` (`node:test`, Google siempre simulado) cubre el cálculo (huecos de 29 y 30 minutos, solapes, día completo, madrugada, cambio de hora, eventos de varios días), el cliente de Google (firma, ámbito, token compartido, errores y ausencia de credenciales), el endpoint (validación, CORS, caché, `503`, memoria de errores) y la privacidad con un Google hostil. Los tipos se comprueban con `npx tsc -p workers/tsconfig.json --noEmit`.
- Angular: `npm test -- --watch=false` cubre el servicio, las utilidades de cuadrícula, el componente (estados, teclado, idiomas y límites) y la integración con el formulario.
- Interfaz: `/e2e/calendario.spec.ts` comprueba, con los datos de prueba, que no hay scroll horizontal, que el calendario va sobre el formulario en pantallas estrechas y a su izquierda desde `lg`, y que el hueco reservado se acerca a la altura real; las alturas del hueco están medidas en `contacto.scss` y hay que revisarlas si cambia el calendario.
