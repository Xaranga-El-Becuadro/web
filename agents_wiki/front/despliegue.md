---
description: Los tres Workers de Cloudflare (web, web-production y web-calendar), sus ficheros de Wrangler, el Worker de autenticación de desarrollo y sus secretos, ramas, comandos, dominios, HTTPS, y guía manual de secretos, rotación y comprobaciones con curl
---

# Despliegue en Cloudflare

- Tres Workers se despliegan desde el mismo repositorio, cada uno con su fichero de Wrangler y con `wrangler` como dependencia de desarrollo. Decisiones en ADR-33 y ADR-35 de [ADR.md](ADR.md).
  - `/wrangler.jsonc`: Worker `web` (desarrollo). Tiene `main: ./workers/auth-dev/index.ts` y `assets` con `binding: ASSETS` y `run_worker_first: true`, para que el Worker autentique antes de servir nada.
  - `/wrangler.production.jsonc`: Worker `web-production`. Solo `assets`: sin `main`, sin binding y sin secretos, así que no puede heredar la autenticación.
  - `/workers/calendar/wrangler.jsonc`: Worker `web-calendar`, la API de disponibilidad. Solo `main: ./index.ts`: sin `assets`, sin `vars` y sin bindings; sus secretos son de Google ([calendario de disponibilidad](calendario.md)).
- `web` y `web-production` usan `dist/web/browser`. Los tres cierran `workers_dev` y `preview_urls`, y ninguno declara `routes` ni dominios: se conectan en el panel, para que ningún despliegue toque DNS ni cuenta.

## Comandos de cada Worker

| | `web` (desarrollo) | `web-production` | `web-calendar` |
|---|---|---|---|
| Rama de producción | `dev` | `main` | `main` |
| Build | `npm run build` | `npm run build:prod` | ninguno (Wrangler compila el TypeScript) |
| Deploy | `npx wrangler deploy` | `npx wrangler deploy --config wrangler.production.jsonc` | `npx wrangler deploy --config workers/calendar/wrangler.jsonc` |
| Directorio | `dist/web/browser` | `dist/web/browser` | ninguno |
| Dominio | `dev.xarangaelbecuadro.com` | `xarangaelbecuadro.com` | `api.xarangaelbecuadro.com` |
| Builds de otras ramas | solo si se quieren previews (siguen protegidas) | desactivados | sin definir |
| Secretos | `DEV_AUTH_USERNAME`, `DEV_AUTH_PASSWORD` | ninguno | `GOOGLE_CALENDAR_ID`, `GOOGLE_SERVICE_ACCOUNT_JSON` |

- Un `push` a `dev` solo dispara `web`; un `push` a `main` dispara `web-production` y `web-calendar`, cada uno con su comando de deploy.
- Probar la configuración sin desplegar: `npx wrangler deploy --dry-run` (muestra `env.ASSETS`) y, con `--config`, `wrangler.production.jsonc` y `workers/calendar/wrangler.jsonc` (los dos sin bindings).
- Probar la protección en local: ver [compilar y arrancar](compilar-y-arrancar.md).

## Autenticación de desarrollo

- `/workers/auth-dev/index.ts` exige HTTP Basic Authentication antes de servir cualquier recurso de `dev.xarangaelbecuadro.com`, y después delega en `env.ASSETS`. Decisión en ADR-34 de [ADR.md](ADR.md).
- Respuestas: `403` si la petición no es `https`; `503` si falta o está vacío algún secreto (denegar por defecto, sin `WWW-Authenticate`); `401` con `WWW-Authenticate: Basic realm="Desarrollo", charset="UTF-8"` si faltan credenciales, están mal formadas o no coinciden. Las denegaciones llevan `Cache-Control: no-store` y `X-Robots-Tag: noindex, nofollow`.
- Las credenciales se comparan por su SHA-256, acumulando las diferencias sin salir antes, y siempre las dos. La contraseña puede contener `:`.
- Con credenciales correctas la respuesta de `ASSETS` conserva sus cabeceras (`X-Robots-Tag` viene de `_headers`, que `ASSETS.fetch` sí aplica) y añade `Cache-Control: private, no-store` y `Vary: Authorization`.
- El Worker no registra credenciales ni cabeceras. Los secretos viven solo en Cloudflare, nunca en el repositorio ni en `wrangler.jsonc`.
- Los tipos son mínimos y locales (`Entorno`), sin `@cloudflare/workers-types`; `/workers/tsconfig.json` se comprueba con `npx tsc -p workers/tsconfig.json --noEmit`. La carpeta `workers/` es independiente de `src/`.

## Worker de calendario

- `/workers/calendar/index.ts` sirve `GET /disponibilidad?mes=AAAA-MM` y `GET /horarios?fecha=AAAA-MM-DD&duracion=N` en `api.xarangaelbecuadro.com` (dos rutas en el mismo Worker, sin Worker nuevo, secretos ni bindings) y se despliega solo desde `main`. Qué hace y su API: [calendario de disponibilidad](calendario.md); cómo configurarlo y operarlo: [configuración del calendario](calendario-configuracion.md).
- Sus secretos de ejecución son `GOOGLE_CALENDAR_ID` y `GOOGLE_SERVICE_ACCOUNT_JSON`; en local, `workers/calendar/.dev.vars`, ignorado por git. Sin ellos la API responde `503`.
- En local, `npm run dev:calendar`. Los tests de los Workers se ejecutan con `npm run test:worker` y los tipos con `npx tsc -p workers/tsconfig.json --noEmit`.

## Lo automático y lo manual

- **Automático (repositorio):** bloque SEO por entorno, `robots.txt`, `sitemap.xml`, `_headers`, los tres ficheros de Wrangler y los dos Workers de código ([SEO y metadatos](seo.md)).
- **Manual (panel de Cloudflare):**
  - Dominio personalizado `dev.xarangaelbecuadro.com` en `web`, `xarangaelbecuadro.com` en `web-production` y `api.xarangaelbecuadro.com` en `web-calendar`.
  - Registro `www` con proxy y regla de redirección 301 de `www.xarangaelbecuadro.com` a `https://xarangaelbecuadro.com`, conservando ruta y consulta.
  - Always Use HTTPS y certificados activos; `http://dev.xarangaelbecuadro.com` debe redirigir a `https`.
  - Los secretos de los Workers `web` y `web-calendar` y los comandos de deploy de cada Worker.
  - Comprobar que `workers.dev` y las URLs de previsualización de los tres Workers siguen desactivadas.

## Secretos del Worker `web`

- `DEV_AUTH_USERNAME` (correo del equipo) y `DEV_AUTH_PASSWORD` (al menos 20 caracteres, generada con un gestor) son **secretos de ejecución** del Worker, no variables de compilación (estas no llegan al Worker).
- Crear: panel → Workers y Pages → `web` → Settings → Variables and Secrets → Add → tipo Secret; o `npx wrangler secret put DEV_AUTH_USERNAME` y `npx wrangler secret put DEV_AUTH_PASSWORD` (pide el valor por consola). `npx wrangler secret list` los muestra cifrados. No se pegan en el chat ni en el repositorio.
- Rotar: repetir `npx wrangler secret put DEV_AUTH_PASSWORD` con una contraseña nueva y comunicarla al equipo por un canal seguro; al salir una persona del equipo o ante cualquier sospecha. No hace falta redesplegar. La contraseña antigua da `401` y la nueva `200`.
- Sin secretos, desarrollo responde `503` y no sirve contenido.

## Comprobaciones tras desplegar

- `curl -I https://dev.xarangaelbecuadro.com` → `401` con `WWW-Authenticate`; con una contraseña incorrecta → `401`; con las correctas (`curl -I -u "$USUARIO:$CLAVE" ...`, variables locales, nunca en ficheros) → `200` con `X-Robots-Tag: noindex, nofollow`.
- `/robots.txt` y cualquier otro recurso de `dev.` → `401` sin credenciales.
- `https://xarangaelbecuadro.com` → `200` sin credenciales y sin `WWW-Authenticate`, con `index, follow` y su `canonical`; `/sitemap.xml` no existe en `dev.`.
- La URL `workers.dev` de los tres Workers no sirve nada.
- Search Console no se configura hasta que el dominio definitivo esté operativo y `web-production` desplegado.
