---
type: plan
description: Calendario de disponibilidad de solo lectura en Contacto, alimentado por Google Calendar (freeBusy) a través de un tercer Worker de Cloudflare, con reglas de negocio de huecos, márgenes y bloqueos.
sources:
  - resource: /agents_wiki/dominio/contratacion.md
  - resource: /agents_wiki/front/despliegue.md
  - resource: /agents_wiki/front/arquitectura.md
---

# Especificación: calendario de disponibilidad

Calendario personalizado en Angular dentro de Contacto que muestra qué días puede actuar la xaranga, leyendo Google Calendar mediante un Worker propio. Solo lectura: no hay reservas.

## Intención

Hoy el cliente elige una fecha a ciegas y la disponibilidad se aclara por WhatsApp. Los responsables ya gestionan las actuaciones en Google Calendar. Se quiere que la web consulte ese calendario y oriente al cliente antes de escribir, sin exponer datos de las actuaciones y sin servicios de pago.

## Contexto

- Contacto está terminada: formulario tipado con fecha `AAAA-MM-DD` como cadena (ADR-29) y envío por WhatsApp ([contratación](/agents_wiki/dominio/contratacion.md)).
- Hoy hay dos Workers (`web` en dev con Basic Auth, `web-production` estático), cada uno con su Wrangler ([despliegue](/agents_wiki/front/despliegue.md)). `/workers/` es independiente de `src/` ([arquitectura](/agents_wiki/front/arquitectura.md)).
- Ya preparado por el usuario: proyecto de Google Cloud, Calendar API, cuenta de servicio, calendario privado de pruebas con permiso de consulta, ID y JSON descargado. No se piden credenciales reales.
- `freeBusy` solo devuelve bloques ocupados (inicio y fin); no da título, estado ni localización. Admite el ámbito `calendar.events.freebusy`. Se espera que ignore los eventos marcados «Mostrar como: Disponible» (ver Dudas pendientes).
- La wiki dice «sin backend» (ADR-02, ADR-03, `datos.md`): este plan añade un Worker de API que lo cambia (ver Discrepancias).
- `.dev.vars` aún no está en `.gitignore`.

## Quién lo usa

- **Clientes** (ayuntamientos, comisiones, particulares, empresas): consultan la disponibilidad orientativa y eligen fecha.
- **Responsables de la xaranga:** gestionan las actuaciones en Google Calendar, también desde el móvil; la web se actualiza sola.

## Requisitos

**Arquitectura**
- Tres Workers independientes, cada uno con su Wrangler: `web` (rama `dev`, `dev.xarangaelbecuadro.com`, sin cambios), `web-production` (rama `main`, `xarangaelbecuadro.com`, sin cambios) y nuevo `web-calendar` (rama `main`, `api.xarangaelbecuadro.com`).
- Sin bases de datos ni servidores adicionales. Cloudflare Worker Secrets `GOOGLE_CALENDAR_ID` y `GOOGLE_SERVICE_ACCOUNT_JSON`; `.dev.vars` en local, ignorado en git, con `.dev.vars.example` ficticio.

**API** — `GET /disponibilidad?mes=AAAA-MM`
- Responde solo `{ mes, dias: [{ fecha, estado }] }` con `estado` ∈ `disponible`, `parcial`, `ocupado`. Nunca nombres, ubicaciones, horarios exactos, ids ni descripciones.
- Valida `mes`, admite desde el mes actual hasta 12 meses futuros, y el cliente no elige el calendario.
- Caché de 5 minutos por mes; CORS solo para `https://xarangaelbecuadro.com` y `https://dev.xarangaelbecuadro.com` (localhost solo en local).
- Si Google falla, responde error controlado, sin credenciales ni tokens en logs.

**Reglas de negocio (confirmadas)**
- Zona `Europe/Madrid`; el cálculo se hace por tramos horarios.
- Actuación mínima vendible: 30 min. Margen fijo de 60 min a cada lado de cada ocupación. Franja de cálculo: todo el día (00:00–24:00).
- Un día es `disponible` sin ocupaciones; `parcial` si hay ocupaciones pero queda un hueco libre continuo de al menos 30 min tras aplicar los márgenes; `ocupado` si no.
- Una actuación que termina pasadas las 06:00 del día siguiente bloquea también ese día; si acaba antes, cuenta solo en el día de inicio.
- Un evento de día completo deja el día `ocupado`.
- Pendientes de confirmar: los del cliente se marcan en Google Calendar como «Mostrar como: Disponible» (no bloquean) y los de la xaranga como «Ocupado» (bloquean).

**Angular**
- Calendario propio, sin iframe ni librerías, dentro de Contacto (sin entrada de menú): en escritorio calendario a la izquierda y formulario a la derecha en dos columnas equilibradas; en móvil, calendario primero.
- Mes actual, navegación entre meses hasta 12 futuros, semana desde lunes, día actual diferenciado, pasados deshabilitados, leyenda.
- Estados visuales: disponible (verde), parcial (naranja), ocupado (rojo), seleccionado (amarillo corporativo), pasado (gris), desconocido (diferenciado). No depende solo del color (icono o patrón y texto accesible), con navegación por teclado.
- Sincronización bidireccional con el campo de fecha del formulario. Una fecha `ocupado` o pasada no es seleccionable en el calendario y, escrita a mano, invalida el formulario. Una `desconocida` sí se puede elegir, con aviso.
- Aviso permanente de disponibilidad orientativa sujeta a confirmación. Si Google falla, el formulario sigue operativo y ningún día se muestra como disponible.
- Carga con `@defer` al acercarse Contacto, reservando su altura; sin peticiones duplicadas y con cancelación al navegar rápido entre meses. `npm start` usa datos mock; el build no consulta Google.
- Textos en `es` y `ca` (meses, días, leyendas, estados, errores y accesibilidad).

**Pruebas y documentación**
- Pruebas de cálculo, mes y año bisiesto, cambio de hora, solapes, eventos multidía, errores de Google, ausencia de credenciales, caché, validación, privacidad, CORS, i18n, accesibilidad y sincronización con el formulario, con Google siempre simulado.
- Wiki actualizada con arquitectura, secretos, configuración de Google y Cloudflare, comandos, cambio de calendario, rotación y gestión desde el móvil, separando lo automático de lo manual.

## Criterios de aceptación

- [ ] `GET /disponibilidad?mes=…` devuelve solo `mes`, `fecha` y `estado`, y rechaza parámetros inválidos y fuera de rango.
- [ ] Los casos de borde dan el estado esperado: dos actuaciones el mismo día, hueco menor de 30 min tras márgenes, día completo, madrugada tras las 06:00, cambio de hora y evento multidía.
- [ ] Sin credenciales o con Google caído el Worker responde error controlado y la web deja el formulario operativo sin días «disponibles».
- [ ] Los otros dos Workers se comportan exactamente igual que antes.
- [ ] Calendario y campo de fecha se sincronizan en ambos sentidos; ocupado y pasado no se pueden enviar.
- [ ] Textos completos en `es` y `ca` y utilizable con teclado y lector de pantalla.
- [ ] Ninguna credencial en el repositorio; `.dev.vars` ignorado.
- [ ] `npm start`, `npm run build`, `npm run build:prod` y todos los tests existentes siguen pasando.

## Decisiones

- **Estado por tramos horarios con tres estados**: el hueco real evita anunciar libre un día lleno.
- **30 min, 60 min de margen y franja de todo el día**: valores dados por el usuario; el margen es fijo porque `freeBusy` no da la localización.
- **Corte de madrugada a las 06:00**: dado por el usuario.
- **Pendientes por «Mostrar como»**: `freeBusy` no ve el estado; así no hace falta segundo calendario. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Tercer Worker `web-calendar`, rama `main`, con su propio Wrangler**: aísla la API de la web estática y de la autenticación de dev. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Solo caché como medida anti-abuso**: coste cero y sin servicios extra; la validación de rango y la caché limitan las consultas a Google. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Mock en la configuración `development` de Angular**: `npm start` funciona sin credenciales.
- **Calendario hecho a mano con `@defer`**: sin dependencias y sin bloquear la carga inicial.

## Dudas pendientes

- Verificar con el calendario de pruebas que un evento «Mostrar como: Disponible» no aparece en `freeBusy` (la documentación lo da por ignorado).
- Confirmar el comportamiento de `freeBusy` con eventos recurrentes y de día completo en la cuenta de pruebas.
- Dominio `api.xarangaelbecuadro.com`: conexión manual en el panel de Cloudflare.

## Discrepancias

- ADR-02, ADR-03 y `datos.md` dicen «sin backend» y «sin servicios HTTP de negocio»: el Worker de API y el servicio HTTP de Angular los cambian. Afecta a esas páginas de la wiki.
- El `.gitignore` actual no incluye `.dev.vars`.

## Descartado

- Iframe de Google Calendar: no permite estados propios, accesibilidad ni privacidad de datos.
- Reservas automáticas: la web es solo de lectura.
- Segundo calendario de pendientes: sustituido por la convención «Mostrar como».
- Binding Rate Limiting y reglas de WAF: el usuario eligió solo caché.
- Librerías de calendario: dependencias innecesarias.

## Fuera de alcance

- Reservas, pagos o confirmación automática.
- Cambios en `web` y `web-production`.
- Contratar servicios, activar facturación o modificar cuentas externas.
- Commits, merges, push y despliegues.
