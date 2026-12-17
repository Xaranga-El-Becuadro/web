---
description: Los dos Workers de Cloudflare, ramas, comandos, wrangler.jsonc, dominios, redirección de www, HTTPS y Access, con lo automático frente a lo manual
---

# Despliegue en Cloudflare

- Dos Workers de solo contenido estático se despliegan desde el mismo repositorio con `/wrangler.jsonc` (`name: "web"`, `assets.directory: "./dist/web/browser"`) y `wrangler` como dependencia de desarrollo. Decisión en ADR-33 de [ADR.md](ADR.md).
- El Worker de desarrollo se llama `web` y deja abiertas `workers_dev` y las URLs de previsualización. El de producción es `env.production` (`web-production`) y las cierra.
- `wrangler.jsonc` no declara `routes` ni dominios: los dominios se conectan en el panel, para que ningún despliegue toque DNS ni cuenta.

## Comandos de cada Worker

| | `web` (desarrollo) | `web-production` |
|---|---|---|
| Rama de producción | `dev` | `main` |
| Build | `npm run build` | `npm run build:prod` |
| Deploy | `npx wrangler deploy` | `npx wrangler deploy --env production` |
| Directorio | `dist/web/browser` | `dist/web/browser` |
| Builds de otras ramas | solo si se quieren previews (salen con `noindex`) | desactivados |
| Variables | ninguna | ninguna |

- Un `push` a `dev` solo dispara `web`; un `push` a `main`, solo `web-production`.
- Con varios entornos definidos, `wrangler deploy` sin `--env` avisa; el aviso no impide el despliegue. Para evitarlo en desarrollo se puede usar `--env=""`.
- Probar en local: `npx wrangler deploy --dry-run` y `npx wrangler deploy --dry-run --env production` comprueban la configuración sin desplegar. `npx wrangler dev --env=""` sirve `dist/web/browser` con su `_headers`.

## Lo automático y lo manual

- **Automático (repositorio):** bloque SEO por entorno, `robots.txt`, `sitemap.xml`, `_headers` y `wrangler.jsonc` ([SEO y metadatos](seo.md)).
- **Manual (panel de Cloudflare):**
  - Dominio personalizado `dev.xarangaelbecuadro.com` en `web` y `xarangaelbecuadro.com` en `web-production`.
  - Registro `www` con proxy y regla de redirección 301 de `www.xarangaelbecuadro.com` a `https://xarangaelbecuadro.com`, conservando ruta y consulta.
  - Always Use HTTPS y certificados activos.
  - Cloudflare Access en `dev.`: opcional, y bloquea también las previsualizaciones sociales de desarrollo y los rastreadores; su decisión está pendiente.
- Tras el primer despliegue de cada Worker se comprueba que `dev.` responde `noindex, nofollow` en el HTML y en `X-Robots-Tag`, que `/sitemap.xml` no existe allí, y que producción responde `index, follow` con su `canonical`.
- Search Console no se configura hasta que el dominio definitivo esté operativo y `web-production` desplegado.
