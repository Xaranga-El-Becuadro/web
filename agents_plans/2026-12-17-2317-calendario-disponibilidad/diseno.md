---
type: plan
description: Diseño del Worker web-calendar (módulos, API, JWT de Google, freeBusy, algoritmo de estados, CORS, caché, secretos y Wrangler) y de su integración en Angular, despliegue y tests.
sources:
  - resource: analisis.md
---

# Diseño: calendario de disponibilidad

Un tercer Worker `web-calendar` calcula el estado de cada día a partir de `freeBusy` y lo expone en `GET /disponibilidad?mes=AAAA-MM`; Angular lo pinta en un calendario propio dentro de Contacto.

## Intención

Dar al cliente una orientación fiable de qué días puede actuar la xaranga, sin que la web conozca ni exponga nada de las actuaciones, sin servicios de pago y sin tocar los otros dos Workers. Si algo falla, la web debe degradarse a «desconocido» y nunca a «disponible».

## Contexto

- Parte de la [especificación](especificacion.md) y del [análisis](analisis.md); aquí se concreta cómo.
- Patrón de referencia: `workers/auth-dev/` (tipos mínimos locales, `node:test`, dependencias inyectables). Despliegue actual: [despliegue](/agents_wiki/front/despliegue.md).
- Documentación de Cloudflare: `.dev.vars` debe estar en la misma carpeta que el fichero de Wrangler; los secretos se crean con `wrangler secret put`; no se guardan en `vars`.
- Google: `freeBusy` admite el ámbito `calendar.events.freebusy`; los errores por calendario llegan en `calendars[id].errors[]`.
- El flujo JWT (claims `iss`, `scope`, `aud`, `iat`, `exp`, y `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer`) es el estándar de Google para cuentas de servicio; no ha salido en la consulta a la documentación, así que la fase 2 lo contrasta con el calendario de pruebas.

## Visión general

```
Navegador ──GET──> api.xarangaelbecuadro.com/disponibilidad?mes=2027-03
                      │  (Worker web-calendar)
                      ├─ valida mes y rango, CORS
                      ├─ caché 5 min por mes (caches.default)
                      └─ miss: token JWT → freeBusy → calcularMes → JSON reducido
```

### Estructura del Worker (`/workers/calendar/`)

| Fichero | Contenido |
|---|---|
| `index.ts` | `export default { fetch }` y `crearManejador(deps)` (reloj, `fetch`, caché inyectables). Rutas, CORS, validación, caché, errores. `Entorno` mínimo. |
| `google-calendar.ts` | `ErrorGoogle`, firma del JWT RS256 con `crypto.subtle`, intercambio de token (cacheado en memoria hasta 5 min antes de caducar) y `consultarOcupacion(env, mes, deps): Promise<Bloque[]>`. |
| `disponibilidad.ts` | Funciones puras: `calcularMes(mes, bloques)`, constantes de negocio (30 min, 60 min, corte 06:00). |
| `zona-horaria.ts` | Funciones puras para `Europe/Madrid` con `Intl.DateTimeFormat`: `inicioDelDia`, `fechaLocal`, `minutosDelDia`, `diasDelMes`, `mesActual`, `sumarMeses`. |
| `wrangler.jsonc` | Worker `web-calendar`. |
| `*.spec.ts` | Un spec por módulo. |

Se añade `zona-horaria.ts` a la estructura propuesta para aislar la parte más delicada (cambios de hora) y probarla sola.

### Algoritmo (`calcularMes`)

Entrada: mes y bloques `{inicio, fin}` en milisegundos (`fin` exclusivo). Salida: un estado por cada día del mes.

1. Para cada bloque con `inicio < fin`: `diaInicio` y `diaFin` en `Europe/Madrid`; si `fin` cae exactamente a las 00:00, `diaFin` es el día anterior.
2. Días estrictamente entre ambos: `ocupado`.
3. Día de inicio: tramo `[inicio, min(fin, fin del día)]`.
4. Día de fin distinto del de inicio: si `fin` es posterior a las 06:00 de ese día, `ocupado` entero; si no, nada.
5. Por día: ampliar cada tramo 60 min por cada lado, recortar a `[00:00, 24:00)` (23 o 25 h en los cambios de hora), fundir solapes y buscar el mayor hueco libre. Sin tramos: `disponible`. Hueco ≥ 30 min: `parcial`. Si no: `ocupado`.
6. Un bloque recortado por el rango de la consulta se trata igual: las reglas solo usan el día de inicio y de fin.

Consulta a Google por mes: `timeMin` = 00:00 del día anterior al primero del mes, `timeMax` = 00:00 del mes siguiente, `timeZone: 'Europe/Madrid'`, un único `items: [{ id: GOOGLE_CALENDAR_ID }]`. Si `calendars[id].errors` no está vacío o falta, es un error (nunca «libre»).

### API

- `GET /disponibilidad?mes=AAAA-MM` → `200` `{ "mes", "dias": [{ "fecha", "estado" }] }`. Solo esos campos.
- Validación: `mes` con la forma `^\d{4}-(0[1-9]|1[0-2])$` y entre el mes actual y 12 meses después (en `Europe/Madrid`); si no, `400 { "error": "mes-invalido" }`. Se ignoran otros parámetros y el cliente no puede indicar el calendario.
- `OPTIONS` → `204` con CORS; otros métodos → `405` con `Allow: GET, OPTIONS`; otra ruta → `404`.
- Fallo de credenciales o de Google → `503 { "error": "no-disponible" }` con `Cache-Control: no-store` y `Retry-After: 30`. Sin detalle del motivo.
- Cabeceras de éxito: `Cache-Control: public, max-age=300`, `Content-Type: application/json; charset=utf-8`, `X-Content-Type-Options: nosniff`, `Vary: Origin`.
- CORS: `Access-Control-Allow-Origin` solo para `https://xarangaelbecuadro.com` y `https://dev.xarangaelbecuadro.com`; `http://localhost:4200` solo si la variable `PERMITIR_LOCALHOST` vale `true` (solo está en `.dev.vars`). Con un origen no permitido, la respuesta no lleva la cabecera. CORS no es autenticación: los datos son públicos y mínimos.

### Caché y abuso

- Clave de caché reconstruida con solo `mes` (`/disponibilidad?mes=…`): otros parámetros no la saltan. El cuerpo se guarda sin cabeceras CORS; estas se añaden por petición.
- Solo se cachean las `200`. Tras un error, el Worker recuerda en memoria durante 30 s que ese mes falló y responde `503` sin llamar a Google.
- Un mes en vuelo se comparte entre peticiones simultáneas (una sola promesa por mes).
- Todo lo inválido se rechaza antes de la caché y de Google; lo válido son como mucho 13 meses distintos, así que la caché por mes limita las consultas.
- No hay rate limiting propio (decidido); la medida gratuita adicional, una regla de WAF, queda como tarea opcional manual en la wiki.

### Credenciales y seguridad

- Secretos `GOOGLE_CALENDAR_ID` y `GOOGLE_SERVICE_ACCOUNT_JSON`; variable local `PERMITIR_LOCALHOST`. Nada de credenciales en `vars`.
- El JSON se valida (`client_email`, `private_key`); la URL del token está fija en el código (no se lee del JSON). Faltan secretos o el JSON no es válido: `503` controlado.
- Los logs solo escriben una etiqueta del tipo de error (`credenciales`, `autenticacion`, `cuota`, `calendario`, `red`), nunca valores, tokens ni respuestas de Google.
- Los tests generan un par de claves RSA en el momento; no hay claves reales.

### Wrangler y despliegue

`/workers/calendar/wrangler.jsonc`:

```jsonc
{
  "name": "web-calendar",
  "main": "./index.ts",
  "compatibility_date": "2026-12-17",
  "workers_dev": false,
  "preview_urls": false,
}
```

Sin `routes`, sin `assets`, sin `vars` y sin bindings; el dominio se conecta en el panel, como en los otros Workers.

| | `web-calendar` |
|---|---|
| Rama | `main` |
| Build | ninguno (Wrangler compila el TypeScript) |
| Deploy | `npx wrangler deploy --config workers/calendar/wrangler.jsonc` |
| Local | `npx wrangler dev --config workers/calendar/wrangler.jsonc` con `workers/calendar/.dev.vars` |
| Comprobación | `npx wrangler deploy --dry-run --config workers/calendar/wrangler.jsonc` |
| Secretos | `GOOGLE_CALENDAR_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON` |

- `.gitignore`: añadir `.dev.vars*` y la excepción `!.dev.vars.example`. Fichero versionado `workers/calendar/.dev.vars.example` con valores ficticios.
- `package.json`: scripts `dev:calendar` (`wrangler dev --config …`) y comprobación de tipos con `npx tsc -p workers/tsconfig.json --noEmit`. `test:worker` ya recoge los nuevos specs.
- Un push a `main` dispara dos builds (`web-production` y `web-calendar`); cada uno con su comando de deploy.
- La API solo existe cuando se integre en `main`; hasta entonces el calendario de `dev` mostrará «desconocido» (la web funciona).

## Cambios en datos

- No hay base de datos ni almacenamiento. Los datos son tipos en memoria: `Bloque`, `DiaDisponibilidad`, `EstadoDisponibilidad`.
- En Angular: `disponibilidad.model.ts` con `EstadoDisponibilidad`, `EstadoDia` (añade `desconocido` y `pasado`) y `DisponibilidadMes`. Las constantes de negocio se mantienen solo en el Worker; Angular solo conoce la ventana de 12 meses (`DISPONIBILIDAD_CONFIG`).
- `core/config/disponibilidad.config.ts`: `{ url: 'https://api.xarangaelbecuadro.com/disponibilidad', mesesFuturos: 12 }`. En `development` se sustituye mediante `fileReplacements` por `disponibilidad.config.desarrollo.ts` con `url: null`, y el servicio usa entonces un generador de datos de prueba (`disponibilidad.mock.ts`, cargado con `import()` dinámico).

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **Un mes por petición y por entrada de caché**: simplifica límites y privacidad.
- **`zona-horaria.ts` aparte**: los cambios de hora son el punto más delicado y se prueban aislados con fechas de 2027-03-28 y 2027-10-31.
- **Dependencias inyectables (`fetch`, reloj, caché)**: `caches.default` no existe en Node y los tests no deben llamar a Google.
- **Errores `503` sin detalle y no cacheados; memoria de 30 s por mes**: protege la cuota y no filtra información. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Sin rate limiting propio**: lo decidió el usuario; la caché y la validación acotan las consultas. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Caché sin cabeceras CORS**: la clave no incluye el origen; así una respuesta cacheada vale para ambos dominios.
- **`PERMITIR_LOCALHOST` solo en `.dev.vars`**: el Worker desplegado nunca acepta localhost.
- **Mock con `fileReplacements`**: no llega al bundle de producción. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Nombres de mes y día con claves de traducción**: cumple la regla de textos del proyecto.

## Dudas pendientes

- Confirmar con el calendario de pruebas que `freeBusy` ignora «Mostrar como: Disponible», expande recurrentes y entrega los eventos de día completo en la zona del calendario (fase 2).
- Confirmar con una petición real que la caché de Workers funciona en `api.xarangaelbecuadro.com` y no en `workers.dev`, que ya está desactivado (tarea manual, tras conectar el dominio).
- Confirmar la sintaxis de `@defer (on viewport)` con margen en la versión de Angular instalada (ver anexo).
- Zona horaria del calendario real: debe ser Europe/Madrid.

## Discrepancias

- Las de la especificación: ADR-02, ADR-03, `datos.md` (sin backend) y `arquitectura.md` («`/workers/` contiene el Worker `auth-dev`»).

## Descartado

- Colocar el Worker en `src/` o importar código de Angular: `workers/` es independiente.
- `@cloudflare/workers-types`: se mantienen los tipos mínimos locales como en `auth-dev`.
- Cachear los errores en la caché de 5 min: mantendría el fallo cinco minutos tras recuperarse Google.
- Leer la URL del token del JSON de la cuenta: evita que un JSON modificado redirija la petición.
- Exponer el estado de cada actuación o los horarios: no se permite.

## Fuera de alcance

- Segundo calendario, localización, tipos de evento o desplazamientos.
- Modificar `web` o `web-production`.
- Rate limiting con binding o WAF automatizado.
