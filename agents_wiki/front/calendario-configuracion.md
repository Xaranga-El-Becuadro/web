---
description: "Guía del calendario: configurar Google Cloud y el calendario, convención «Mostrar como», secretos y despliegue del Worker web-calendar, dominio, cambio de calendario, rotación de credenciales, gestión desde el móvil, comprobaciones con curl (disponibilidad, horas de inicio y caché) y regla opcional de WAF"
---

# Configuración y operación del calendario

- Esta guía separa lo que ya está en el repositorio de lo que hace una persona a mano en Google y en Cloudflare. Cómo funciona el calendario: [calendario de disponibilidad](calendario.md); el resto de Workers y sus secretos: [despliegue](despliegue.md).
- Nunca se pegan credenciales, IDs de calendario reales ni claves en el chat, en el repositorio ni en la wiki: solo se describen por su nombre y su función.

## Lo automático y lo manual

- **Automático (repositorio):** el Worker `web-calendar` y su `workers/calendar/wrangler.jsonc`, `workers/calendar/.dev.vars.example`, el `.gitignore` de `.dev.vars*`, el script `npm run dev:calendar`, el calendario de Angular y sus pruebas.
- **Manual en Google:** proyecto de Google Cloud con la API de Calendar activada, cuenta de servicio con su clave JSON, calendario en zona `Europe/Madrid` compartido con esa cuenta y la convención «Mostrar como».
- **Manual en Cloudflare y git:** integrar la rama en `main`, crear el Worker `web-calendar`, crear sus dos secretos y conectar el dominio `api.xarangaelbecuadro.com`.

## Google

- Proyecto de Google Cloud con Google Calendar API activada y una cuenta de servicio; su clave se descarga como JSON. El Worker solo pide el ámbito `calendar.events.freebusy`, así que la cuenta solo necesita consultar.
- El calendario de la xaranga se comparte con el correo de la cuenta de servicio con permiso de consulta, y su zona horaria debe ser `Europe/Madrid`: si no, los eventos de día completo y las horas se desplazan.
- Convención de eventos, porque `freeBusy` no ve el estado ni el título:
  - Actuación de la xaranga o confirmada: «Mostrar como: Ocupado» (bloquea el día).
  - Petición del cliente pendiente de confirmar: «Mostrar como: Disponible» (no bloquea).
- Los eventos recurrentes y los de día completo se tratan como cualquier otro bloque ocupado. Comprobado con el calendario de pruebas: los eventos «Disponible» no aparecen, los normales sí con su hora, los recurrentes salen expandidos, los de día completo ocupan de 00:00 a 24:00 en `Europe/Madrid` y los que cruzan la medianoche se reparten entre los dos días.

## Gestión desde el móvil

- Los responsables crean y editan las actuaciones en Google Calendar, también desde el móvil, y la web se actualiza sola en cuanto caduca la caché (hasta 5 minutos). No hay que tocar nada en la web.
- Lo único que hay que cuidar es el «Mostrar como» de cada evento: un evento mal marcado bloquea un día o unas horas que no debe, o deja libres unas ocupadas.

## Probar en local

- Crear `workers/calendar/.dev.vars` copiando `.dev.vars.example` y rellenándolo con las credenciales del calendario de pruebas; el fichero está ignorado por git.
- `npm run dev:calendar` arranca `npx wrangler dev --config workers/calendar/wrangler.jsonc`. Con `PERMITIR_LOCALHOST=true`, `http://localhost:4200` puede llamar a la API. Para el desarrollo de la web no hace falta: `npm start` usa datos de prueba ([calendario de disponibilidad](calendario.md)).
- Comprobar el Worker sin desplegar: `npx wrangler deploy --dry-run --config workers/calendar/wrangler.jsonc` (sin bindings) y `npx tsc -p workers/tsconfig.json --noEmit`.

## Crear el Worker `web-calendar`

- Integrar la rama en `dev` y `dev` en `main` por el flujo habitual, porque `web-calendar` se construye desde `main`.
- En Cloudflare, un Worker nuevo conectado al repositorio, rama `main`, sin comando de build y con el comando de deploy `npx wrangler deploy --config workers/calendar/wrangler.jsonc`. Los builds de `web` y `web-production` no cambian: un `push` a `main` dispara `web-production` y `web-calendar`; uno a `dev`, solo `web`.
- Secretos del Worker: `GOOGLE_CALENDAR_ID` y `GOOGLE_SERVICE_ACCOUNT_JSON`, desde el panel (Settings, Variables and Secrets, tipo Secret) o con `npx wrangler secret put GOOGLE_CALENDAR_ID --config workers/calendar/wrangler.jsonc` y la misma orden para el otro; `npx wrangler secret list --config workers/calendar/wrangler.jsonc` muestra los nombres. Sin ellos la API responde `503`.
- Dominio: conectar `api.xarangaelbecuadro.com` al Worker en el panel (ningún `wrangler.jsonc` declara `routes`) y comprobar que `workers.dev` y las previsualizaciones siguen desactivadas.

## Cambiar de calendario

- Basta cambiar el secreto `GOOGLE_CALENDAR_ID` por el ID del calendario nuevo (con `wrangler secret put` o en el panel), compartirlo con la cuenta de servicio y comprobar su zona horaria. No hace falta redesplegar; la caché tarda hasta 5 minutos en reflejarlo.

## Rotar las credenciales

- Crear una clave nueva para la cuenta de servicio en Google Cloud, guardar su JSON en `GOOGLE_SERVICE_ACCOUNT_JSON` con `wrangler secret put`, comprobar que la API responde `200` y borrar la clave antigua en Google Cloud. Hacerlo al salir alguien del equipo o ante cualquier sospecha.
- El token de Google vive en la memoria del Worker hasta 5 minutos antes de caducar (dura una hora), así que la clave nueva puede tardar hasta una hora en usarse y el token antiguo sigue valiendo hasta entonces.

## Comprobaciones con curl tras desplegar

- Con el origen de producción: `curl -i -H "Origin: https://xarangaelbecuadro.com" "https://api.xarangaelbecuadro.com/disponibilidad?mes=AAAA-MM"` (un mes entre el actual y 12 meses después) → `200`, `Access-Control-Allow-Origin` con ese origen, `Cache-Control: public, max-age=300` y un cuerpo con solo `mes`, `fecha` y `estado`. Lo mismo con `https://dev.xarangaelbecuadro.com`.
- Con otro origen no debe aparecer `Access-Control-Allow-Origin`; un mes fuera de rango o mal formado → `400`.
- Horas de inicio: `curl -i -H "Origin: https://xarangaelbecuadro.com" "https://api.xarangaelbecuadro.com/horarios?fecha=AAAA-MM-DD&duracion=120"` (una fecha entre hoy y 12 meses después) → `200`, `Cache-Control: public, max-age=60` y un cuerpo con solo `fecha`, `duracion` y `horariosDisponibles`. Una fecha fuera de rango o una duración que no sea múltiplo de 10 entre 30 y 1440 → `400` (`fecha-invalida` o `duracion-invalida`).
- Con una actuación de 12:00 a 14:00 en el calendario de pruebas, una duración de 30 minutos debe dar 10:00 y 15:30 (no 10:10 ni 15:20) y una de 120, 08:30 y 15:30 (no 08:40). Ningún día `parcial` del mes puede quedarse sin horas de 30 minutos. Conviene probarlo con una actuación recurrente, una de día completo y otra que cruce la medianoche y varios días, y comprobar que los eventos «Mostrar como: Disponible» no bloquean (**pendiente de comprobar** con el calendario real).
- `https://api.xarangaelbecuadro.com/__bloques?mes=AAAA-MM` debe responder `404`: la clave interna de la caché no se sirve nunca. Ninguna respuesta puede contener horas de actuaciones.
- La segunda petición del mismo mes, con la misma o con otra duración, debe servirse de la caché, sin otra consulta a Google (una por mes y 5 minutos para `/disponibilidad` y `/horarios`). Si no actúa, se replantea; la caché de Workers solo funciona en un dominio propio. **Pendiente de comprobar** tras conectar el dominio.
- Ver el calendario en `https://xarangaelbecuadro.com` y en `https://dev.xarangaelbecuadro.com`. Hasta que la API exista en `main`, el calendario de `dev` mostrará los días como «sin información» y la web funcionará igual.

## Regla opcional de WAF

- El Worker solo se protege con validación y caché ([calendario de disponibilidad](calendario.md)). Si hiciera falta limitar más las peticiones, una regla de límite de peticiones del WAF de Cloudflare sobre `api.xarangaelbecuadro.com` es una medida manual y opcional, sin coste de código; hoy no está activada.
