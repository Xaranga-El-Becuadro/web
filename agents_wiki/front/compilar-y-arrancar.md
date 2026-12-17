---
description: Comandos para arrancar, compilar por entorno, probar (unitarias, SEO y e2e) y formatear la web
---

# Compilar y arrancar

- `npm install`: instala las dependencias.
- `npm start`: servidor de desarrollo en `http://localhost:4200`.
- `npm run build`: compilación optimizada en `dist/web/browser` con el SEO del entorno de desarrollo (`noindex, nofollow`, sin sitemap). Es el comando del Worker `web`.
- `npm run build:prod`: la misma compilación con el SEO de producción (`index, follow`, `robots.txt` con `Sitemap` y `sitemap.xml`). Es el comando de `web-production`. Sin ejecutar ninguno de los dos scripts, `ng build` solo deja el bloque base `noindex`. Decisión en ADR-32 de [ADR.md](ADR.md); detalle en [SEO y metadatos](seo.md).
- `npm run test:seo`: pruebas de `node:test` de `/scripts/seo/`.
- `npm run seo:comprobar`: compila y verifica el HTML, `robots.txt`, `sitemap.xml` y `_headers` de los dos entornos en `dist/seo-check/`.
- `npm test -- --watch=false`: pruebas unitarias con Vitest a través de `ng test`.
- `npm run test:e2e`: pruebas de Playwright en Chromium, Firefox y WebKit (`/e2e/`), que arrancan `npm start` si no está en marcha. Antes, una vez, `npx playwright install`. Informes en `playwright-report/` y `test-results/`: no se añaden a git. Decisión en ADR-15 de [ADR.md](ADR.md).
- `npm run format` y `npm run format:check`: Prettier sobre `src/` y `public/i18n/`.
- Angular CLI 22 con Node 24 y npm. La detección de cambios es zoneless, así que no hay `zone.js`.
- El servidor MCP de Angular CLI está configurado en `/.mcp.json`.
