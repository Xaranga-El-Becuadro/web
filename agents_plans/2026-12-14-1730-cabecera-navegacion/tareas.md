---
type: plan
description: Tareas para ampliar la cabecera: i18n, token de altura, menú y sección activa, plantilla y estilos accesibles, tests de Vitest y de Playwright, y documentación.
sources:
  - resource: diseno/diseno-web.md
---

# Tareas: cabecera y navegación

Implementa el [diseño](diseno.md) sobre la cabecera existente en `src/app/shared/common/cabecera/`.

## Intención

Dejar una cabecera responsive y accesible con sección activa y menú móvil, comprobada en jsdom y en navegadores reales. Se parte de la cabecera básica actual y se reutiliza el selector de idioma, `c-button` y los tokens.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md), [diseño](diseno.md) y [diseño web](diseno/diseno-web.md). Wiki: [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [diseño](/agents_wiki/front/diseno.md), [i18n](/agents_wiki/front/i18n.md), [ADR](/agents_wiki/front/ADR.md) (último: ADR-14).
- Se aplica con `/do-plan-aplicar` en una rama `ft/*`, sin commit, push ni merge si no se piden.
- Comandos: `npm test -- --watch=false`, `npm run build`, `npm run format` (el `format:check` ya falla por CRLF en ficheros que no se tocan: comprobar solo los modificados con `npx prettier --check`).
- Tests con Vitest (`vitest/globals`, jsdom): `IntersectionObserver` y `matchMedia` se simulan con `vi.stubGlobal` y se restauran en `afterEach`.
- Mockups: `public/temporal/`.

## Tareas

- [✅] **1. Actualizar las claves de navegación en los dos JSON**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: bajo `nav`, añadir `contratanos`, `abrirMenu`, `cerrarMenu` y `logoAlt` con los textos del diseño; quitar `patrocinadores` y `contacto` tras comprobar con Grep que ninguna otra parte las usa.
  - Verificación: ambos JSON válidos, mismas claves (`i18n-paridad.spec.ts` pasa) y `npx prettier --check` en ellos.

- [✅] **2. Hacer responsive el token de altura de la cabecera**
  - Archivos: `src/styles/s01_utilities/_variables.scss`, `src/styles/s03_base/_tokens.scss`.
  - Cambio: `--header-height` vale 4rem y desde `u.breakpoint('lg')` vale 5rem; `_variables.scss` guarda los dos valores. No se tocan `_base.scss` ni `inicio.scss`, que ya lo leen.
  - Verificación: `npm run build` pasa; con el servidor, la altura es 64 px bajo 1024 px y 80 px desde 1024 px.

- [✅] **3. Estado del menú y enlaces tipados en `Cabecera`**
  - Archivos: `src/app/shared/common/cabecera/cabecera.ts`.
  - Cambio: tipo `EnlaceNavegacion`; `ENLACES_NAVEGACION` con `nosotros`, `servicios` y `galeria`; constantes para `inicio` y `contacto`; signal `menuAbierto`; `alternarMenu()`, `cerrarMenu()` y cierre con foco; cierre con Escape, clic fuera y paso a escritorio (`matchMedia('(min-width: 64rem)')`), con listeners retirados en `DestroyRef`.
  - Verificación: `npm run build` pasa y el componente no importa features.

- [✅] **4. Sección activa con `IntersectionObserver`**
  - Archivos: `src/app/shared/common/cabecera/cabecera.ts`.
  - Cambio: signal `seccionActiva`; observador creado tras el primer render (`afterNextRender`) sobre las seis anclas, con `rootMargin` que descuenta la altura de la cabecera y la mayor intersección como ganadora; `null` si gana una sección sin enlace; inicialización con `location.hash` y actualización con `hashchange`; `disconnect()` al destruir. Sin eventos de scroll.
  - Verificación: `npm run build` pasa; en pantalla, al hacer scroll y al cargar `/#servicios`, cambia la sección marcada.

- [✅] **5. Plantilla accesible de la cabecera**
  - Archivos: `src/app/shared/common/cabecera/cabecera.html`.
  - Cambio: `header` con marca (enlace a `#inicio`, logo gris provisional con `alt` de `nav.logoAlt` y nombre), `nav` con `aria-label`, enlaces con `@for` y `[attr.aria-current]="'location'"` solo en la activa, `<app-selector-idioma />`, botón «Contrátanos» (`c-button c-button--primary`, `href="#contacto"`) y botón de menú con `aria-expanded`, `aria-controls`, etiqueta `nav.abrirMenu`/`nav.cerrarMenu` y `@if` para el icono. Los enlaces del menú cerrado no reciben foco.
  - Verificación: `npm run build` pasa y todos los textos visibles salen de `translate`.

- [✅] **6. Estilos de la cabecera**
  - Archivos: `src/app/shared/common/cabecera/cabecera.scss`.
  - Cambio: Mobile First con BEM (`cabecera__marca`, `__logo`, `__nombre`, `__navegacion`, `__lista`, `__enlace`, `__enlace--activo`, `__acciones`, `__contratar`, `__menu-boton`, `--abierta`); panel móvil desplegable bajo la cabecera con `visibility: hidden` cuando está cerrado; desde `lg` menú en línea en tres zonas dentro de `l-container`; enlace activo con `--color-primary` y subrayado; foco con el estilo global; transiciones con `--transition-interactive`. Solo tokens, sin valores sueltos.
  - Verificación: sin scroll horizontal ni solapes a 320, 375, 768, 1024, 1440 y 1920 px; contraste del verde sobre negro comprobado contra la tabla de `front/diseno.md`; comprobación visual contra los mockups.

- [✅] **7. Tests unitarios de la cabecera**
  - Archivos: `src/app/shared/common/cabecera/cabecera.spec.ts`.
  - Casos: creación; tres enlaces con sus anclas y el logo y el botón con `#inicio` y `#contacto` (y que esos ids existen en `app.html`); abrir y cerrar el menú; cierre con Escape y foco de vuelta al botón; cierre al elegir una opción; cierre al pulsar fuera; cierre al pasar a escritorio; selector integrado; sección activa con `IntersectionObserver` simulado (incluida una sin enlace y el hash inicial); `aria-expanded`, `aria-controls`, `aria-current` y etiqueta del botón en es y ca; `disconnect()` al destruir. Se sustituye el test de las seis anclas.
  - Verificación: `npm test -- --watch=false` pasa y cada caso falla si se rompe la regla que comprueba.

- [✅] **8. Añadir Playwright y el test e2e responsive**
  - Archivos: `package.json`, `package-lock.json`, `playwright.config.ts`, `e2e/cabecera.spec.ts`, `.gitignore`.
  - Cambio: dependencia de desarrollo `@playwright/test`; proyectos Chromium, Firefox y WebKit; `webServer` con `npm start`; script `test:e2e`; `.gitignore` con `test-results/` y `playwright-report/`. El spec comprueba en 320, 375, 768, 1024, 1440 y 1920 px: sin scroll horizontal, altura 64 u 80 px, hamburguesa o menú completo según el ancho, el panel se abre y se cierra con Escape, un enlace lleva a su sección sin quedar tapada y el foco con Tab. Consultar la documentación actual de Playwright con Context7 antes de escribir la configuración. `npm test` sigue siendo solo Vitest.
  - Verificación: `npx playwright install` descarga los navegadores y `npm run test:e2e` pasa en los tres; `npm test -- --watch=false` no ejecuta los e2e.

- [✅] **9. Verificación final y wiki**
  - Archivos: ninguno de código.
  - Verificación: `npm test -- --watch=false`, `npm run build` y `npm run test:e2e` pasan; `npx prettier --check` pasa en los ficheros nuevos y modificados. Comprobación manual con `npm start`: Tab recorre logo, enlaces, selector, botón y menú; Enter y Espacio activan botones; Escape devuelve el foco; el foco se ve sobre cada elemento; al recargar con `/#galeria` queda marcada Galería; con lector de pantalla se oyen los nombres accesibles.

## Decisiones

- Las de [diseno.md](diseno.md) y [especificacion.md](especificacion.md) siguen vigentes.
- **Playwright en Chromium, Firefox y WebKit, con `npm run test:e2e` aparte de Vitest:** jsdom no calcula layout y el responsive es un requisito. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Sección activa con `IntersectionObserver` y menú móvil desplegable sin overlay:** sin eventos de scroll y sin trampa de foco. _Candidata a ADR → /agents_wiki/front/ADR.md_

## Documentación

- `/agents_wiki/front/arquitectura.md`: la cabecera contiene el selector de idioma, el menú móvil y la detección de sección activa.
- `/agents_wiki/front/estilos.md`: `--header-height` responsive y clases `cabecera__*`.
- `/agents_wiki/front/diseno.md`: altura de la cabecera por breakpoint y color del enlace activo.
- `/agents_wiki/front/i18n.md`: claves `nav.*` nuevas y las quitadas.
- `/agents_wiki/front/compilar-y-arrancar.md`: `npm run test:e2e` y `npx playwright install`.
- `/agents_wiki/front/ADR.md`: ADR-15 y ADR-16 (abajo).
- `/agents_wiki/index.md`: actualizar la `description` de cada página cuyo contenido cambie.

### ADR propuestos

```markdown
## ADR-15 · El responsive se prueba con Playwright en tres navegadores
**Contexto:** jsdom no calcula layout ni tiene `IntersectionObserver`, y la cabecera debe funcionar sin desbordes en anchos de 320 a 1920 px.
**Decisión:** pruebas e2e con `@playwright/test` en Chromium, Firefox y WebKit, en `e2e/`, con `npm run test:e2e` aparte de `npm test`.
**Alternativas descartadas:** solo tests de Vitest con jsdom, porque no comprueban layout; un solo navegador, porque no cubre diferencias de WebKit y Firefox.
**Consecuencias:** hay que ejecutar `npx playwright install` y la ejecución es más lenta; cada comprobación de ancho nueva va en `e2e/`.

## ADR-16 · La sección activa se detecta con IntersectionObserver y el menú móvil es un panel desplegable
**Contexto:** la cabecera fija debe marcar la sección visible sin penalizar el scroll y el menú móvil debe cerrarse de forma predecible.
**Decisión:** un `IntersectionObserver` sobre las secciones, descontando la altura de la cabecera, alimenta un signal; el menú móvil es un panel bajo la cabecera, sin overlay ni bloqueo de scroll.
**Alternativas descartadas:** eventos `scroll` con `getBoundingClientRect`, por el trabajo continuo en el hilo principal; overlay a pantalla completa, por la lógica extra de scroll y de foco.
**Consecuencias:** una sección nueva con enlace se añade a las anclas observadas; el panel cerrado se oculta con `visibility` para sacar sus enlaces del orden de tabulación.
```

## Dudas pendientes

- Logo definitivo y su `alt`.
- Si Patrocinadores tendrá hueco en la cabecera más adelante.

## Discrepancias

- El encargo cita `001-sistema-diseno` y `002-internacionalizacion`; las carpetas reales son `2026-12-14-1221-sistema-diseno` y `2026-12-14-1653-internacionalizacion`.
- `2026-12-14-1653-internacionalizacion/tareas.md` daba por pendiente la integración del selector en la cabecera, pero ya estaba hecha.

## Descartado

- Overlay a pantalla completa, seis enlaces en el menú, idioma activo en verde, Angular Router y eventos de scroll.

## Fuera de alcance

- Contenido del hero y de las secciones, formulario de contratación, pie de página y gestión privada.
- Pruebas e2e de otras partes de la web.
