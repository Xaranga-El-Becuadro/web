---
type: plan
description: Proteger el entorno de desarrollo (dev.xarangaelbecuadro.com) con HTTP Basic Authentication en un Worker de Cloudflare, con secretos del Worker, sin Access ni servicios de pago, y con producción pública e independiente.
sources:
  - resource: /agents_plans/2026-12-17-1524-seo-metadatos/tareas.md
    title: Plan SEO (tarea 15, Cloudflare Access)
  - resource: /agents_wiki/front/despliegue.md
  - resource: /agents_wiki/front/ADR.md
---

# Especificación: autenticación del entorno de desarrollo

Proteger `dev.xarangaelbecuadro.com` con HTTP Basic Authentication ejecutada por un Worker de Cloudflare antes de servir cualquier archivo, sin tocar la aplicación Angular y manteniendo producción pública.

## Intención

El entorno de desarrollo (Worker `web`, rama `dev`) es hoy público y solo evita la indexación con `noindex`. Se quiere que solo el equipo pueda verlo. La tarea 15 del [plan SEO](/agents_plans/2026-12-17-1524-seo-metadatos/tareas.md) proponía Cloudflare Access, que exige cuenta Zero Trust y puede requerir datos de pago; se descarta y se sustituye por Basic Auth en el propio Worker, que es gratuito, no requiere tarjeta y no afecta a Angular. Producción (`web-production`, rama `main`) debe seguir completamente pública, sin ejecutar código de autenticación y sin necesitar secretos.

## Contexto

- `wrangler.jsonc` actual: `name: web`, `assets.directory: ./dist/web/browser`, `workers_dev` y `preview_urls` abiertos y `env.production` (`web-production`) cerrado. Ver [despliegue](/agents_wiki/front/despliegue.md) y ADR-33 de [ADR](/agents_wiki/front/ADR.md).
- El SEO de desarrollo (`noindex, nofollow` en el HTML y `X-Robots-Tag` en `_headers`) lo genera `scripts/seo/aplicar.ts` y debe mantenerse.
- Las tareas 12 y 13 del plan SEO (configuración de los Workers en el panel) fijan los comandos de despliegue; la 13 sigue pendiente.
- Responsable de los pasos manuales: la persona que administra la cuenta de Cloudflare. No se piden las credenciales reales.

## Quién lo usa

- El equipo (correo electrónico y contraseña compartidos) para ver el entorno de desarrollo.
- Visitantes y rastreadores de producción: sin autenticación.

## Requisitos

- La autenticación se ejecuta en un Worker de Cloudflare escrito en TypeScript, antes de servir ningún archivo estático.
- HTTP Basic Authentication con el diálogo nativo del navegador; el nombre de usuario es un correo electrónico.
- Sin credenciales, con credenciales incorrectas o malformadas: HTTP 401 con `WWW-Authenticate`.
- Protege HTML, JavaScript, CSS, imágenes y demás recursos, incluidos `robots.txt` y `_headers`; sin exclusiones.
- Comparación de credenciales en tiempo constante.
- Si faltan los secretos, se deniega el acceso (503) y nunca se sirve contenido.
- Las respuestas protegidas no se guardan en cachés compartidas.
- Se mantienen las directivas `noindex` de desarrollo.
- Solo HTTPS: una petición `http://` recibe 403.
- Credenciales solo en Cloudflare Worker Secrets `DEV_AUTH_USERNAME` y `DEV_AUTH_PASSWORD`; nunca en Angular, GitHub, `wrangler.jsonc` ni ficheros versionados.
- Producción sirve archivos estáticos sin autenticación, sin ejecutar el Worker y sin secretos.
- `npm start` sigue funcionando sin autenticación.
- Sin servicios de pago ni tarjeta, y sin modificar la cuenta de Cloudflare desde el repositorio.

## Criterios de aceptación

- [ ] Sin credenciales, credenciales incorrectas y credenciales malformadas devuelven 401 con `WWW-Authenticate`.
- [ ] Las credenciales correctas sirven la web y todos los recursos.
- [ ] Sin secretos, el Worker responde 503 y no sirve contenido.
- [ ] `http://` responde 403.
- [ ] Las respuestas llevan `Cache-Control: private, no-store`.
- [ ] El `noindex` y el `X-Robots-Tag` siguen presentes.
- [ ] La configuración de producción no tiene Worker, binding ni secretos.
- [ ] `npm test -- --watch=false`, `npm run test:seo`, `npm run test:worker`, `npm run build` y `npm run build:prod` pasan.
- [ ] No hay credenciales en el repositorio.
- [ ] Las comprobaciones manuales posteriores al despliegue están hechas y la tarea 15 del plan SEO se cierra solo después.

## Decisiones

- **HTTP Basic Authentication en el Worker en lugar de Cloudflare Access**: gratuito, sin tarjeta y sin tocar la cuenta. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Sin exclusiones de rutas**: todo recurso de desarrollo, incluido `robots.txt`, exige credenciales; el `noindex` queda cubierto porque nada se sirve sin ellas.
- **Sin secretos, 503**: se deniega el acceso sin revelar la causa ni ofrecer un diálogo de credenciales.
- **`http://` responde 403 y «Always Use HTTPS» se activa en el panel**: la redirección ya la hace Cloudflare en el borde.
- **Sin límite de intentos en el Worker**: no hay estado ni servicios de pago; se exige contraseña de al menos 20 caracteres.

## Dudas pendientes

- ¿Añadir `.dev.vars*` a `.gitignore`? Hoy no está; las tareas usan un `.dev.vars` temporal fuera del repositorio.

## Discrepancias

- Afecta a la tarea 15 del [plan SEO](/agents_plans/2026-12-17-1524-seo-metadatos/tareas.md) (Cloudflare Access): se descarta y se sustituye por este plan. El plan SEO no se toca; la tarea 15 se cierra al final, tras verificar la protección.
- Afecta a la tarea 13 del plan SEO: el comando de despliegue de producción cambia a `npx wrangler deploy --config wrangler.production.jsonc`.
- Afecta a ADR-33: se reescribe (dos ficheros de Wrangler).

## Descartado

- Cloudflare Access: exige cuenta Zero Trust y puede requerir datos de pago.
- KV o Durable Objects para limitar intentos: añaden estado y posible coste.
- `robots.txt` público en desarrollo: expone un fichero del entorno sin aportar nada.
- Redirigir `http` a `https` en el Worker: redundante con Cloudflare.
- Guardar credenciales en el código, en `wrangler.jsonc` o en el repositorio.

## Fuera de alcance

- Login propio en Angular, sesiones, cookies, roles o doble factor.
- Rotación automática de credenciales.
- Cambios en producción, en la cuenta de Cloudflare o en funcionalidades ajenas.
