---
description: Comandos para arrancar, compilar por entorno, probar (unitarias, SEO, Workers y e2e), probar los Workers en local y formatear la web
---

# Compilar y arrancar

- `npm install`: instala las dependencias.
- `npm start`: servidor de desarrollo en `http://localhost:4200`. El calendario de disponibilidad y las horas de inicio usan datos de prueba: no necesitan credenciales ni la API ([calendario de disponibilidad](calendario.md)).
- `npm run build`: compilación optimizada en `dist/web/browser` con el SEO del entorno de desarrollo (`noindex, nofollow`, sin sitemap). Es el comando del Worker `web`.
- `npm run build:prod`: la misma compilación con el SEO de producción (`index, follow`, `robots.txt` con `Sitemap` y `sitemap.xml`). Es el comando de `web-production`. Sin ejecutar ninguno de los dos scripts, `ng build` solo deja el bloque base `noindex`. Decisión en ADR-32 de [ADR.md](ADR.md); detalle en [SEO y metadatos](seo.md).
- `npm run test:seo`: pruebas de `node:test` de `/scripts/seo/`.
- `npm run test:worker`: pruebas de `node:test` de los Workers de autenticación y de calendario (`/workers/**/*.spec.ts`), con `ASSETS` y Google simulados.
- Probar el Worker en local: tras `npm run build`, `npx wrangler dev --local-protocol https --var DEV_AUTH_USERNAME:<correo ficticio> --var DEV_AUTH_PASSWORD:<clave ficticia>` y `curl -k`; sin credenciales da `401`. Con `npx wrangler dev --config wrangler.production.jsonc` (tras `npm run build:prod`) se sirve sin autenticación. Nunca se usan credenciales reales. Ver [despliegue](despliegue.md).
- `npm run dev:calendar`: `wrangler dev` del Worker de calendario (`workers/calendar/wrangler.jsonc`), con `workers/calendar/.dev.vars` (ignorado por git, a partir de `.dev.vars.example`). Ver [configuración del calendario](calendario-configuracion.md).
- `npx tsc -p workers/tsconfig.json --noEmit`: comprueba los tipos de los Workers.
- `npm run seo:comprobar`: compila y verifica el HTML, `robots.txt`, `sitemap.xml` y `_headers` de los dos entornos en `dist/seo-check/`.
- `npm test -- --watch=false`: pruebas unitarias con Vitest a través de `ng test`.
- `npm run test:e2e`: pruebas de Playwright en Chromium, Firefox y WebKit (`/e2e/`), que arrancan `npm start` si no está en marcha. Antes, una vez, `npx playwright install`. Informes en `playwright-report/` y `test-results/`: no se añaden a git. El calendario y las horas de inicio usan los datos de prueba, y `?disponibilidad=error` en la URL simula el fallo de la API (calendario con error y hora escrita a mano). Si otro proyecto ocupa el puerto 4200, Playwright reutiliza ese servidor sin avisar y las pruebas fallan: hay que liberarlo antes. Decisión en ADR-15 de [ADR.md](ADR.md).
- `npm run format` y `npm run format:check`: Prettier sobre `src/` y `public/i18n/`.
- Angular CLI 22 con Node 24 y npm. La detección de cambios es zoneless, así que no hay `zone.js`.
- El servidor MCP de Angular CLI está configurado en `/.mcp.json`.
