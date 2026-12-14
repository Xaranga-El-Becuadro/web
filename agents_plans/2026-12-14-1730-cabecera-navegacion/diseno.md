---
type: plan
description: Diseño técnico de la cabecera: enlaces tipados, signals de menú y sección activa, IntersectionObserver, token de altura, claves i18n, SCSS BEM y pruebas con Vitest y Playwright.
sources:
  - resource: analisis.md
---

# Diseño: cabecera y navegación

Cómo se amplía `Cabecera` para cumplir la [especificación](especificacion.md), reutilizando el selector de idioma, los tokens y los componentes CSS existentes.

## Intención

Cambiar solo lo necesario en la cabecera, sin lógica de idioma duplicada ni dependencias nuevas salvo Playwright, y con comportamiento comprobable.

## Contexto

Ver [análisis](analisis.md). Pantallas en [diseno-web](diseno/diseno-web.md).

## Visión general

- **Enlaces tipados:** `ENLACES_NAVEGACION` pasa a tres elementos (`nosotros`, `servicios`, `galeria`) con tipo `EnlaceNavegacion { ancla; clave }`. Constantes aparte para el ancla del logo (`inicio`) y del botón (`contacto`).
- **Estado:** signals `menuAbierto` y `seccionActiva` (`string | null`). Métodos `alternarMenu()`, `cerrarMenu()` y `cerrarMenuYDevolverFoco()` (Escape). El id del panel se comparte entre el botón (`aria-controls`) y el panel.
- **Cierres:** clic en enlace; clic en el botón; Escape (también devuelve el foco al botón); clic fuera (listener de `document`, comprobando que el destino no está dentro de la cabecera); `matchMedia('(min-width: 64rem)')` con listener `change`. Los listeners se registran en el constructor y se retiran con `DestroyRef`.
- **Sección activa:** en `afterNextRender` se crea un `IntersectionObserver` con `rootMargin` que descuenta la altura de la cabecera por arriba y deja solo la franja superior del viewport, y umbrales `[0, .25, .5, .75, 1]`. Observa `inicio`, `nosotros`, `servicios`, `galeria`, `patrocinadores` y `contacto`. Entre las secciones con intersección gana la de mayor ratio; si es una sin enlace, `seccionActiva` queda `null`. Se inicializa con `location.hash` y se actualiza con `hashchange`. `disconnect()` en `onDestroy`. Sin eventos de scroll.
- **Plantilla:** `header` > `l-container` con marca (enlace a `#inicio` con logo gris y nombre), `nav` (lista con `@for`, `[attr.aria-current]` y clase activa), selector, botón «Contrátanos» (`c-button c-button--primary`, `href="#contacto"`) y botón de menú (`@if` para el icono). El mismo `nav` sirve a escritorio y móvil; el CSS decide la disposición, sin duplicar marcado.
- **Altura:** `--header-height` pasa a 4rem (móvil) y 5rem desde `lg`, definido en `_tokens.scss` con `@media (min-width: u.breakpoint('lg'))`; `_variables.scss` guarda ambos valores. `scroll-padding-top` e `inicio.scss` ya lo leen.
- **SCSS** (`cabecera.scss`, Mobile First, BEM): `cabecera__marca`, `__logo`, `__nombre`, `__navegacion`, `__lista`, `__enlace`, `__enlace--activo`, `__acciones`, `__contratar`, `__menu-boton`, `--abierta`. Panel móvil `position: absolute` bajo la cabecera, fondo `--color-bg-primary`, borde inferior `--color-border`; cerrado con `visibility: hidden` para que no reciba foco. Sección activa con `--color-primary` y subrayado. Foco con el estilo global `--color-focus`. Transiciones con `--transition-interactive`; con `prefers-reduced-motion` quedan casi nulas por la regla global.
- **Reutilización:** `SelectorIdioma`, `c-button`, `l-container`, tokens y `g-visually-hidden` si hace falta para el texto del botón de menú.

## Cambios en datos

- `public/i18n/es.json` y `ca.json`, bajo `nav`: añadir `contratanos`, `abrirMenu`, `cerrarMenu` y `logoAlt`; mantener `inicio`, `nosotros`, `servicios`, `galeria` y `etiqueta`; quitar `patrocinadores` y `contacto` (solo los usaba la cabecera).
- Textos: es «Inicio», «Nosotros», «Servicios», «Galería», «Contrátanos», «Abrir menú», «Cerrar menú»; ca «Inici», «Nosaltres», «Servicis», «Galeria», «Contracta'ns», «Obrir menú», «Tancar menú». `logoAlt` provisional: «Logotipo de Xaranga El Becuadro» / «Logotip de Xaranga El Becuadro» (texto definitivo pendiente).
- La paridad es/ca la sigue comprobando `src/app/core/idioma/i18n-paridad.spec.ts`.

## Pruebas

- **Vitest** (`cabecera.spec.ts`): creación; renderizado y destino de las anclas; abrir y cerrar; Escape y foco; selección de opción; clic fuera; selector integrado; sección activa con `IntersectionObserver` simulado; `aria-expanded`, `aria-controls`, `aria-current` y etiqueta del botón; `disconnect()` al destruir; cierre al pasar a escritorio con `matchMedia` simulado.
- **Playwright** (`e2e/cabecera.spec.ts`, `playwright.config.ts`, script `test:e2e`): Chromium, Firefox y WebKit, `webServer` con `npm start`, anchos 320, 375, 768, 1024, 1440 y 1920 px; sin scroll horizontal, altura 64 u 80 px, menú visible u oculto según el ancho, ancla sin quedar tapada, foco con teclado. Informes y artefactos fuera de git.

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **`IntersectionObserver` en lugar de eventos de scroll:** evita trabajo continuo en el hilo principal. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Mismo `nav` para escritorio y móvil:** una sola lista de enlaces, sin duplicar marcado.
- **Menú móvil desplegable sin overlay ni bloqueo de scroll:** menos lógica y sin trampa de foco. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Playwright en tres navegadores:** comprobar layout real, que jsdom no da. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Altura de la cabecera como token responsive único:** la leen `scroll-padding-top`, `inicio.scss` y el observador.

## Dudas pendientes

- Las de la especificación.

## Discrepancias

- Nada nuevo.

## Descartado

- Eventos `scroll` con `getBoundingClientRect`: más trabajo en el hilo principal.
- Duplicar el menú (uno para escritorio y otro para móvil): doble marcado y doble mantenimiento.

## Fuera de alcance

- Lo que la especificación deja fuera.
