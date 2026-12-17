---
type: plan
description: Tareas para implementar el SEO: configuración y servicio, script de compilación por entorno, pruebas, wrangler.jsonc, pasos manuales en Cloudflare y Search Console, y auditoría de rendimiento y accesibilidad.
sources:
  - resource: diseno.md
---

# Tareas: SEO y metadatos

Implementa el [diseño](diseno.md) en `core/`, `scripts/seo/`, `src/index.html`, `package.json`, `wrangler.jsonc`, los dos JSON y `e2e/`, y deja anotados los pasos manuales de Cloudflare y Search Console.

## Intención

Dejar la web con SEO técnico completo en el HTML inicial de cada entorno, con desarrollo sin indexar por defecto y producción lista para indexarse, probada sobre el HTML generado y con lo manual claramente separado de lo automático.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md) y [diseño](diseno.md). Wiki: [arquitectura](/agents_wiki/front/arquitectura.md), [i18n](/agents_wiki/front/i18n.md), [datos](/agents_wiki/front/datos.md), [compilar y arrancar](/agents_wiki/front/compilar-y-arrancar.md) y [ADR](/agents_wiki/front/ADR.md).
- Se aplica con `/do-plan-aplicar` en `ft/SEO` (derivada de `dev`), sin commit, push ni merge si no se piden. No tocar ficheros que la tarea no nombre.
- Comandos: `npm test -- --watch=false`, `npm run build`, `npm run build:prod`, `npm run test:seo`, `npm run seo:comprobar`, `npm run test:e2e` y `npx prettier --check` solo en los ficheros tocados.
- No existen skills `/do-test*`: tests con Vitest, `node:test` y Playwright, y el falsador `/.claude/skills/do-skill/subagents/falsador.md`.
- Antes de escribir código con Angular (`Title`, `Meta`, `effect`), ngx-translate, Wrangler, Schema.org y `_headers`, consultar Context7 o la documentación oficial.
- Modelos por rol (AGENTS.md): implementar con sonnet, búsqueda con haiku, planificación con opus. Máximo 2 intentos por fallo, con diagnóstico previo.
- Las tareas marcadas **(manual)** las hace la persona responsable en Cloudflare o Google: `do-plan-aplicar` pide confirmación y no marca nada sin ella. Las dos del dominio definitivo siguen pendientes hasta que el responsable confirme que el dominio está operativo.

## Tareas

### Parte 1 · Código Angular

- [✅] **1. Configuración SEO única**
  - Archivos: `src/app/core/config/seo.config.ts`, `seo.config.spec.ts`.
  - Cambio: `SEO_CONFIG` con `as const satisfies`, sin imports, según el [diseño](diseno.md) (entornos, `paginasIndexables`, idiomas, `imagenSocial`, `colorTema`).
  - Verificación: `npm run build` compila; spec: las dos URLs son absolutas y `https`, solo `produccion` tiene `indexar: true`, ninguna URL de desarrollo contiene `workers.dev`, `localhost` ni `.es`, y `paginasIndexables` empieza por `/`.

- [✅] **2. Textos SEO en los dos idiomas**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: claves `seo.titulo`, `seo.descripcion` y `seo.imagenAlt` con los textos del diseño.
  - Verificación: `i18n-paridad.spec.ts` pasa; Grep: la palabra «bodas» no aparece en las claves `seo.*`; el título tiene como máximo 70 caracteres y la descripción como máximo 170.

- [✅] **3. Servicio SEO por idioma**
  - Archivos: `src/app/core/seo/seo.ts`, `seo.spec.ts`, `src/app/app.ts`.
  - Cambio: servicio `providedIn: 'root'` con `effect` sobre `Idioma.actual()`; actualiza título y etiquetas con `Meta.updateTag`; inyectado en `App`.
  - Verificación: spec: con `es` y `ca` el `title` y las `meta` cambian, no hay más de una etiqueta por nombre tras varios cambios, y no se toca `robots` ni `canonical`; `npm test -- --watch=false` pasa.

- [✅] **4. `index.html` con bloque base seguro**
  - Archivos: `src/index.html`.
  - Cambio: un solo `title` y una sola descripción, `robots` `noindex, nofollow`, `theme-color` y el marcador `<meta name="seo-marcador">`; eliminar los `og:*` actuales y el `link rel="icon"` duplicable (el generador los escribe).
  - Verificación: `npm run build` conserva el marcador en `dist/web/browser/index.html` antes de ejecutar el script, y el HTML no tiene etiquetas duplicadas.

### Parte 2 · Configuración de compilación

- [✅] **5. Generador puro**
  - Archivos: `scripts/seo/generar.ts`, `scripts/seo/generar.test.ts`.
  - Cambio: funciones puras para el bloque `<head>`, el JSON-LD, `robots.txt`, `sitemap.xml` y `_headers`, sin tocar el disco; solo sintaxis borrable (Node 24 ejecuta TypeScript).
  - Verificación: `npm run test:seo`: desarrollo da `noindex, nofollow`, sin sitemap y con `X-Robots-Tag`; producción da `index, follow`, `canonical` `https://xarangaelbecuadro.com/`, sitemap con una URL y `robots.txt` con `Sitemap`; sin imagen no hay `og:image` y `twitter:card` es `summary`; con imagen salen las cinco etiquetas de imagen; todas las URLs son absolutas; el JSON-LD parsea, tiene `@graph` con `MusicGroup` y `WebSite`, y no contiene `telephone`, `genre` ni `VideoObject`.

- [✅] **6. Script que aplica el entorno sobre `dist`**
  - Archivos: `scripts/seo/aplicar.ts`, `scripts/seo/aplicar.test.ts`.
  - Cambio: lee `--entorno` y `--salida` (por defecto `dist/web/browser`), `es.json`, `SEO_CONFIG` y `redes-sociales.config.ts`; comprueba si existe `og-image.jpg`; reemplaza el marcador y borra las etiquetas SEO anteriores; escribe `robots.txt`, `sitemap.xml` (solo producción) y `_headers`. Falla si falta el marcador o si el entorno no existe.
  - Verificación: `npm run test:seo` con un `dist` de prueba: el HTML resultante tiene un solo `title`, una sola descripción y una sola `robots`; ejecutarlo sin `--entorno` falla; un entorno desconocido falla.

- [✅] **7. Scripts npm y retirada de los marcadores**
  - Archivos: `package.json`, `public/robots.txt` (se elimina), `public/sitemap.xml` (se elimina).
  - Cambio: scripts `build`, `build:prod`, `test:seo` y `seo:comprobar` del diseño; los dos entornos usan la misma compilación optimizada.
  - Verificación: `npm run build` deja en `dist/web/browser` el HTML con `noindex`, `robots.txt` sin `Sitemap` y sin `sitemap.xml`; `npm run build:prod` deja `index, follow`, `robots.txt` con `Sitemap` y `sitemap.xml`; sin ejecutar ningún script, `ng build` solo sale con el bloque base `noindex`.

- [✅] **8. Comprobación del HTML generado**
  - Archivos: `scripts/seo/comprobar.ts`.
  - Cambio: compila ambos entornos en `dist/seo-check/desarrollo` y `dist/seo-check/produccion` y comprueba lo siguiente por entorno. HTML: un solo `title`, descripción y `canonical`, `robots` coherente, `lang="es"`, `og:*` y `twitter:*` con URLs absolutas y sin duplicados, JSON-LD válido y que cada archivo referenciado (`favicon`, imagen social) existe en la salida. Producción: ninguna referencia a `dev.`, `workers.dev` ni `localhost`, y `sitemap.xml` válido sin anclas. Desarrollo: `X-Robots-Tag`, sin `sitemap.xml` y `robots.txt` sin `Disallow: /`.
  - Verificación: `npm run seo:comprobar` termina con código 0; romper a mano una condición (por ejemplo, quitar el `canonical`) hace fallar la comprobación.

### Parte 3 · Pruebas

- [✅] **9. Playwright: comportamiento en el navegador**
  - Archivos: `e2e/seo.spec.ts`.
  - Cambio: con el servidor local, comprueba que el `title` y la descripción cambian al pulsar `VAL` y vuelven con `ES`, que `lang` sigue sincronizado, que no hay `title`, descripción ni `robots` duplicados tras varios cambios, que hay un único `h1`, que no hay saltos de nivel de encabezado y que el entorno local es `noindex`.
  - Verificación: `npx playwright test e2e/seo.spec.ts` pasa en Chromium, Firefox y WebKit. Hay que hacerlo fallar a propósito una vez (por ejemplo, no cambiar el título) para confirmar que detecta el fallo.

- [✅] **10. Falsador de los tests**
  - Archivos: ninguno (revisión).
  - Cambio: lanzar `/.claude/skills/do-skill/subagents/falsador.md` con `model: sonnet` sobre los tests de las tareas 1 a 9 y reforzar los que sean tautológicos o dependan de la zona horaria.
  - Verificación: el falsador devuelve `PASS` (máximo 2 intentos; si no, parar y pedir ayuda al responsable). `npm test -- --watch=false`, `npm run test:seo` y `npm run seo:comprobar` siguen pasando.

### Parte 4 · Cloudflare en el repositorio

- [✅] **11. `wrangler.jsonc` con dos Workers**
  - Archivos: `wrangler.jsonc`, `package.json` (dependencia de desarrollo `wrangler`, si se aprueba).
  - Cambio: configuración del diseño (`name: "web"`, `assets.directory`, `workers_dev`/`preview_urls` abiertos en el nivel superior y cerrados en `env.production`), sin `routes`.
  - Verificación: `npx wrangler deploy --dry-run` muestra el Worker `web` y `npx wrangler deploy --dry-run --env production` muestra `web-production`, ambos con `dist/web/browser`; `npx wrangler dev` sirve el `_headers` generado y la web carga. No se hace ningún despliegue.

### Parte 5 · Pasos manuales (los hace el responsable)

- [✅] **12. (manual) Configurar el Worker de desarrollo `web`**
  - Archivos: panel de Cloudflare.
  - Cambio: rama de producción `dev`; build `npm run build`; deploy `npx wrangler deploy`; directorio `dist/web/browser`; dominio personalizado `dev.xarangaelbecuadro.com`; sin variables; builds de ramas no producción solo si se quieren previews (salen con `noindex`).
  - Verificación: tras un `push` a `dev`, `https://dev.xarangaelbecuadro.com` carga, su HTML tiene `noindex, nofollow`, la respuesta lleva `X-Robots-Tag: noindex, nofollow` y `/sitemap.xml` no existe.

- [ ] **13. (manual) Configurar el Worker de producción `web-production`**
  - Archivos: panel de Cloudflare.
  - Cambio: rama de producción `main`; build `npm run build:prod`; deploy `npx wrangler deploy --env production`; directorio `dist/web/browser`; dominio personalizado `xarangaelbecuadro.com`; builds de ramas no producción desactivados.
  - Verificación: `https://xarangaelbecuadro.com` responde, su HTML tiene `index, follow` y `canonical` `https://xarangaelbecuadro.com/`, `workers.dev` no sirve la web de producción, y un `push` a `dev` no cambia la producción.

- [ ] **14. (manual) Redirección de `www`, HTTPS y dominios**
  - Archivos: panel de Cloudflare (DNS y Reglas).
  - Cambio: registro `www` con proxy y regla de redirección sencilla 301 de `www.xarangaelbecuadro.com` a `https://xarangaelbecuadro.com` conservando ruta y consulta; Always Use HTTPS activado; certificados activos.
  - Verificación: `curl -I http://www.xarangaelbecuadro.com` devuelve 301 con `Location: https://xarangaelbecuadro.com/`; `http://` redirige a `https://`.

- [ ] **15. (manual) Cloudflare Access en desarrollo**
  - Archivos: panel de Cloudflare (Zero Trust).
  - Cambio: política de acceso para `dev.xarangaelbecuadro.com` con los correos del equipo. Aviso: bloquea también las previsualizaciones sociales de desarrollo y los rastreadores.
  - Verificación: sin sesión, `dev.` pide autenticación; con sesión, carga la web. Si el responsable prefiere no restringir el acceso, se anota la decisión y se cierra sin hacerlo.

- [ ] **16. (manual) Validar datos estructurados y previsualizaciones**
  - Archivos: ninguno.
  - Cambio: con la URL de producción, pasar la prueba de resultados enriquecidos de Google y el validador de Schema.org, y compartir el enlace en WhatsApp para ver la tarjeta.
  - Verificación: sin errores en los dos validadores; la tarjeta muestra título y descripción (y la imagen cuando exista `og-image.jpg`).

- [✅] **17. (manual, depende del dominio operativo) Activación del SEO definitivo y Search Console**
  - Archivos: panel de Cloudflare y de Google Search Console.
  - Cambio: no empezar hasta que el responsable confirme que `xarangaelbecuadro.com` está operativo y `web-production` desplegado. Registrar la propiedad de dominio, verificarla con un registro TXT en Cloudflare, enviar `https://xarangaelbecuadro.com/sitemap.xml`, inspeccionar la URL principal, solicitar la indexación, y revisar cobertura, consultas y rendimiento. No se instala Analytics ni Tag Manager.
  - Verificación: la propiedad aparece verificada, el sitemap con estado «correcto» y la URL principal «indexada» o «en cola».

### Parte 6 · Rendimiento y accesibilidad (después de medir)

- [✅] **18. Medición de partida con Lighthouse**
  - Archivos: ninguno (informe en el chat).
  - Cambio: servir `dist/seo-check/produccion` con `npx wrangler dev --env production` y medir con `npx lighthouse` (sin añadirlo como dependencia) en móvil y escritorio; anotar SEO, Rendimiento, Accesibilidad, Buenas prácticas, LCP, CLS e INP.
  - Verificación: informe con los números. Son métricas de laboratorio: no valen como medición de usuarios reales, y las de campo dependen de los datos de Search Console y CrUX cuando haya tráfico.

- [✅] **19. Auditoría semántica y de accesibilidad**
  - Archivos: ninguno (informe).
  - Cambio: revisar un único `h1`, jerarquía `h2`/`h3`, `header`/`nav`/`main`/`section`/`footer`, textos alternativos (con `alt` vacío en decorativas), `label` de los formularios, títulos de los `iframe` de YouTube, navegación por teclado y enlaces descriptivos, y listar los defectos.
  - Verificación: informe con cada defecto, su fichero y si cambia el diseño visual.

- [✅] **20. Decisión sobre las mejoras y sobre SSG**
  - Archivos: ninguno.
  - Cambio: con los resultados de las tareas 18 y 19, presentar al responsable las mejoras propuestas (LCP, CLS, imágenes, fuentes, caché de `_headers`, marcado) y la recomendación sobre SSG; solo se aplican las aprobadas. Cada mejora o la implementación de SSG se planifica en un plan hijo.
  - Verificación: el responsable decide por escrito qué se aplica y qué se pospone; los objetivos de Lighthouse (SEO ≥ 95, Rendimiento ≥ 90, Accesibilidad ≥ 95, Buenas prácticas ≥ 95, LCP ≤ 2,5 s, CLS ≤ 0,1, INP ≤ 200 ms) no se consideran cumplidos sin una medición posterior.

## Decisiones

- **Un solo `tareas.md` con partes**: lo pide el responsable. Las partes 1 a 4 son automáticas, la 5 es manual y la 6 depende de mediciones.
- **Los pasos manuales son tareas con verificación**: no se marcan hechos sin que la persona lo confirme.
- **Las mejoras de la parte 6 no se concretan antes de medir**: no se puede dar por bueno ningún objetivo sin medición.

## Documentación

- `/agents_wiki/front/seo.md` (nueva): configuración SEO, metadatos por idioma, Open Graph y Twitter, JSON-LD, `robots.txt`, `sitemap.xml`, `_headers`, imagen social pendiente, limitaciones del doble idioma y cómo se prueba.
- `/agents_wiki/front/despliegue.md` (nueva): los dos Workers, ramas, comandos, `wrangler.jsonc`, dominios, `www`, HTTPS, Access, y la lista de lo automático frente a lo manual.
- `/agents_wiki/front/search-console.md` (nueva): guía de registro, verificación TXT, sitemap, inspección e indexación.
- `/agents_wiki/front/arquitectura.md`: `core/config/seo.config.ts`, `core/seo/` y `scripts/seo/`, y que `core/config/seo.config.ts` no importa nada.
- `/agents_wiki/front/i18n.md`: claves `seo.*` y la actualización de título y descripción al cambiar el idioma.
- `/agents_wiki/front/compilar-y-arrancar.md`: `build`, `build:prod`, `test:seo` y `seo:comprobar`.
- `/agents_wiki/front/glosario.md`: términos nuevos si hacen falta («entorno SEO», «X-Robots-Tag»).
- `/agents_wiki/front/ADR.md`: los ADR siguientes.
- `/agents_wiki/index.md`: las tres páginas nuevas y las `description` cambiadas.

### ADR propuestos

```markdown
## ADR-31 · El HTML inicial con el SEO se genera en la compilación
**Contexto:** los rastreadores de WhatsApp y redes no ejecutan JavaScript, y la web es una sola página con dos idiomas y sin servidor.
**Decisión:** `scripts/seo/aplicar.ts` escribe en `dist/web/browser` el bloque SEO, `robots.txt`, `sitemap.xml` y `_headers` según el entorno, a partir de `core/config/seo.config.ts` y de `es.json`. `core/seo/seo.ts` solo mantiene título y descripción al cambiar de idioma.
**Alternativas descartadas:** metadatos solo desde TypeScript (los rastreadores sociales no los ven), `fileReplacements` por entorno (obliga a mantener el entorno en dos sitios) y SSG (añade `@angular/ssr` y adapta ngx-translate sin necesidad inmediata).
**Consecuencias:** el HTML solo está en castellano; sin `hreflang`; `npm run seo:comprobar` verifica cada entorno.

## ADR-32 · El entorno por defecto no se indexa
**Contexto:** hay dos Workers desde un repositorio y olvidar la configuración de uno no debe indexar el entorno de pruebas.
**Decisión:** `npm run build` genera el entorno de desarrollo (`noindex, nofollow`); solo `npm run build:prod` genera producción (`index, follow`). `src/index.html` conserva un bloque base con `noindex`.
**Alternativas descartadas:** variable `SEO_ENTORNO` en el panel (depende de recordarla), `window.location.hostname` (no sirve en el HTML inicial) e `index` por defecto (indexaría pruebas por error).
**Consecuencias:** el Worker de producción debe usar `build:prod`; `seo:comprobar` y una verificación tras el primer despliegue lo comprueban.

## ADR-33 · Dos Workers se despliegan desde un `wrangler.jsonc` con entornos
**Contexto:** desarrollo (`dev`) y producción (`main`) comparten repositorio y deben desplegarse de forma independiente y sin contenido duplicado.
**Decisión:** `wrangler.jsonc` con `name: "web"` y `env.production` (Worker `web-production`); producción cierra `workers.dev` y previews; sin `routes` (dominios en el panel); cabecera `X-Robots-Tag` por `_headers`.
**Alternativas descartadas:** dos proyectos o carpetas (duplica código), rutas y dominios declarados en el repositorio (un despliegue podría modificar la cuenta) y `Disallow: /` en desarrollo (impediría leer `noindex`).
**Consecuencias:** cada Worker usa sus comandos; la redirección de `www`, el HTTPS y Access son manuales.
```

## Dudas pendientes

- ¿`wrangler` como dependencia de desarrollo o `npx`? La tarea 11 asume dependencia de desarrollo; si no se aprueba, se usa `npx`.
- Confirmar si en bodas se toca, para ampliar Servicios y los textos meta (fuera de este plan).
- `theme-color`, imagen social, favicon, logo, `alternateName` y `genre`: pendientes de recursos o datos.

## Descartado

- Aplicar las mejoras de rendimiento antes de medir.
- Que una tarea manual se marque hecha sin confirmación.
- Instalar Lighthouse como dependencia.

## Fuera de alcance

- Implementar SSG, varias URLs por idioma y `hreflang`.
- Analítica, publicidad y seguimiento.
- Cambios de diseño o de textos visibles, y añadir «bodas» a Servicios.
