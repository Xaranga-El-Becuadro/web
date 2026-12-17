---
type: plan
description: Diseño del Worker workers/auth-dev (Basic Auth en tiempo constante delante de ASSETS) y de los dos ficheros de Wrangler, uno para desarrollo y otro solo de assets para producción.
sources:
  - resource: analisis.md
---

# Diseño: autenticación del entorno de desarrollo

Un Worker TypeScript separado de Angular que autentica y delega en `ASSETS`, con un `wrangler.jsonc` para desarrollo y un `wrangler.production.jsonc` sin Worker.

## Intención

Que solo el equipo vea desarrollo, con el menor mecanismo posible y sin que producción dependa de él. El diseño prioriza que un fallo de configuración deniegue el acceso (secretos ausentes → 503) y que producción no pueda heredar el Worker.

## Contexto

Ver la [especificación](especificacion.md) y el [análisis](analisis.md). Wiki: [despliegue](/agents_wiki/front/despliegue.md), [arquitectura](/agents_wiki/front/arquitectura.md), [compilar y arrancar](/agents_wiki/front/compilar-y-arrancar.md) y [ADR](/agents_wiki/front/ADR.md). Antes de escribir código se consulta la documentación actual de Cloudflare Workers, Wrangler y Workers Assets (Context7).

## Visión general

### Estructura

```
workers/
├── tsconfig.json          # types: [], lib ES2023 + DOM, strict
└── auth-dev/
    ├── index.ts
    └── index.spec.ts
```

- `package.json`: script `test:worker` = `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --test "workers/**/*.spec.ts"`.
- Tipos mínimos locales (`Entorno` con `ASSETS: { fetch(request: Request): Promise<Response> }`, `DEV_AUTH_USERNAME?` y `DEV_AUTH_PASSWORD?`); sin `@cloudflare/workers-types`. Las funciones de decisión son puras y exportadas para probarlas; el `default export` es `{ fetch }`.
- Nombres en kebab-case, sin imports desde `src/`.

### Flujo de `fetch(request, env)`

1. Si `new URL(request.url).protocol !== 'https:'` → 403.
2. Si falta `DEV_AUTH_USERNAME` o `DEV_AUTH_PASSWORD`, o están vacíos → 503, sin `WWW-Authenticate`.
3. Lee `Authorization`. Si no empieza por `Basic ` (sin distinguir mayúsculas), o el base64 no decodifica, o no contiene `:` → 401.
4. Separa en el primer `:` (la contraseña puede contener `:`). Decodifica en UTF-8.
5. Calcula SHA-256 de usuario y contraseña recibidos y esperados y compara los bytes acumulando con XOR, sin salir antes; evalúa siempre las dos comparaciones y las combina.
6. Si ambas coinciden → `env.ASSETS.fetch(request)`; la respuesta se devuelve con `Cache-Control: private, no-store` y `Vary: Authorization`, conservando el resto de cabeceras (`X-Robots-Tag` de `_headers`).
7. En otro caso → 401 con `WWW-Authenticate: Basic realm="Desarrollo", charset="UTF-8"`.

- Las respuestas 401, 403 y 503 llevan `Cache-Control: no-store` y `X-Robots-Tag: noindex, nofollow`, y un cuerpo de texto breve sin datos sensibles.
- El Worker no registra credenciales ni cabeceras.

### Wrangler

- `wrangler.jsonc` (desarrollo, Worker `web`): `main: ./workers/auth-dev/index.ts`, `assets: { directory: ./dist/web/browser, binding: ASSETS, run_worker_first: true }`, `workers_dev: false`, `preview_urls: false`. Sin `env` y sin secretos.
- `wrangler.production.jsonc` (Worker `web-production`): `assets.directory: ./dist/web/browser`, `workers_dev: false`, `preview_urls: false`. Sin `main`, sin binding y sin secretos. Sin `routes` en ninguno de los dos.
- Comandos: desarrollo `npx wrangler deploy` (build `npm run build`); producción `npx wrangler deploy --config wrangler.production.jsonc` (build `npm run build:prod`).
- Los dos usan `dist/web/browser`; los secretos viven en Cloudflare, no en los ficheros.

### Comprobaciones

- Tests unitarios con `ASSETS` simulado y `env` inyectado.
- `wrangler deploy --dry-run` con cada configuración.
- `wrangler dev --local-protocol https` con un `.dev.vars` temporal fuera del repositorio.

## Cambios en datos

Ninguno. Dos secretos nuevos en el Worker `web`.

## Anexos

Ninguno: no cambia ninguna pantalla.

## Decisiones

- **El Worker delega en `ASSETS` solo tras autenticar**: así `_headers`, `noindex` y el SPA siguen igual. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Comparación de hashes SHA-256 en tiempo constante**: evita filtrar longitud o prefijo.
- **503 sin secretos y 403 en `http`**: denegar por defecto.
- **Interfaces mínimas locales**: sin dependencias de tipos.

## Dudas pendientes

- Confirmar con la documentación que `ASSETS.fetch` aplica `_headers` y que `wrangler deploy` conserva los secretos.

## Discrepancias

- ADR-33 se reescribe: ya no es un único `wrangler.jsonc` con `env.production`.

## Descartado

- Un solo `wrangler.jsonc` con `env`.
- Comparar con `===`.
- Cookies o sesión tras el primer acceso.

## Fuera de alcance

- Límite de intentos, roles, doble factor y cambios en Angular.
