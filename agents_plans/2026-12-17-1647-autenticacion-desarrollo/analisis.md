---
type: plan
description: Qué implica proteger desarrollo con Basic Auth en un Worker: estado actual de wrangler.jsonc, herencia de configuración, tests fuera de ng test y riesgos.
sources:
  - resource: especificacion.md
---

# Análisis: autenticación del entorno de desarrollo

Analiza cómo añadir un Worker de autenticación a desarrollo sin afectar a producción, a Angular ni al SEO existente.

## Intención

Saber qué hay que cambiar y qué riesgos tiene antes de diseñar: sobre todo que producción no herede por error el Worker, que `ASSETS.fetch` conserve las cabeceras de `_headers` y que los tests del Worker se ejecuten, porque `ng test` no los recoge.

## Contexto

- `wrangler.jsonc` actual: `name: web`, assets de `./dist/web/browser`, `workers_dev` y `preview_urls` abiertos y `env.production`. Es solo de contenido estático (sin `main`).
- Wrangler `4.175.0` (dependencia de desarrollo). Los scripts `build` y `build:prod` generan `dist/web/browser` con `_headers`, `robots.txt` y, en producción, `sitemap.xml` ([despliegue](/agents_wiki/front/despliegue.md), [compilar y arrancar](/agents_wiki/front/compilar-y-arrancar.md)).
- Prueba en una copia temporal: con `main` y el binding `ASSETS` solo en el nivel superior, el `dry-run` de `--env production` no mostró binding ni Worker y el de desarrollo mostró `env.ASSETS`. No es concluyente; una tarea lo verifica.
- Los tests del proyecto: Vitest vía `ng test` (solo `src/`) y `node:test` en `scripts/seo`. Node 24 ejecuta TypeScript.
- Los tsconfig existentes incluyen solo `src/`; `workers/` queda fuera de las compilaciones de Angular.

## Situación actual

- Desarrollo es público, protegido solo por `noindex`/`X-Robots-Tag`.
- La tarea 15 del plan SEO (Cloudflare Access) está pendiente y se descarta.
- Las tareas 12 (desarrollo) y 17 del plan SEO están hechas; la 13 (producción) sigue pendiente.

## Datos y entidades implicados

- Secretos del Worker `web`: `DEV_AUTH_USERNAME` y `DEV_AUTH_PASSWORD`.
- Binding `ASSETS` que da acceso a los archivos estáticos.
- Cabecera `Authorization: Basic <base64(usuario:contraseña)>`.

## Flujos y casos de uso

1. Petición a `dev.` sin credenciales → 401 y diálogo nativo.
2. Credenciales correctas → se sirve el recurso con `Cache-Control: private, no-store`.
3. Credenciales incorrectas o malformadas → 401.
4. Secretos ausentes → 503.
5. Petición `http://` → 403.
6. Producción: petición pública servida por Cloudflare sin Worker.

## Restricciones

- Sin servicios de pago ni cambios en la cuenta desde el repositorio.
- Sin dependencias nuevas: tipos mínimos locales y `node:test`.
- `npm start` y Angular no cambian.

## Riesgos

- Herencia de `main`, binding o `run_worker_first` hacia producción: se separa en dos ficheros y se verifica con `dry-run`.
- `ASSETS.fetch` podría no aplicar `_headers`: se comprueba en local con `wrangler dev`.
- `wrangler dev` sirve por `http` en local y el Worker responde 403: se prueba con `--local-protocol https` o con los tests.
- Que `wrangler deploy` pise secretos o variables del panel: se confirma con la documentación de Cloudflare antes de apoyar el diseño en ello.
- Credenciales débiles al no limitar intentos: contraseña de al menos 20 caracteres.
- Comprometer el repositorio con `.dev.vars`: se usa un fichero temporal fuera del repositorio.

## Decisiones

- **Dos ficheros de Wrangler**: producción nunca puede heredar el Worker. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Tests con `node:test`**: igual que `scripts/seo`, sin dependencias.
- **Sin exclusiones, 503 sin secretos, 403 en `http`, sin límite de intentos**: ver la [especificación](especificacion.md).

## Dudas pendientes

- ¿Añadir `.dev.vars*` a `.gitignore`?

## Discrepancias

- Mismas que en la [especificación](especificacion.md): tareas 13 y 15 del plan SEO y ADR-33.

## Descartado

- Un solo `wrangler.jsonc` con `env.production`: depende de la herencia de Wrangler.
- `@cloudflare/vitest-pool-workers`: añade dependencias y una configuración aparte de `ng test`.

## Fuera de alcance

- Limitación de intentos, sesiones y cualquier cambio en producción.
