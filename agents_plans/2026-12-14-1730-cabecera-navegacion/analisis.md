---
type: plan
description: Qué implica ampliar la cabecera existente: situación actual, flujos, restricciones y riesgos de la sección activa, el menú móvil y la cabecera fija.
sources:
  - resource: especificacion.md
---

# Análisis: cabecera y navegación

Parte de la cabecera básica actual y señala lo que cambia para cumplir la [especificación](especificacion.md).

## Intención

Saber qué hay hecho y qué choca antes de diseñar, para reutilizar y no duplicar.

## Contexto

- Código: `src/app/shared/common/cabecera/`, `src/app/shared/common/selector-idioma/`, `src/styles/s03_base/_tokens.scss`, `_base.scss`, `src/app/features/inicio/inicio.scss`, `src/app/app.html`.
- Wiki: [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [diseño](/agents_wiki/front/diseno.md), [i18n](/agents_wiki/front/i18n.md). La wiki no contradice al código.
- Los tests corren con Vitest y jsdom (`vitest/globals`); jsdom no tiene `IntersectionObserver` ni layout.

## Situación actual

- `Cabecera` tiene `ENLACES_NAVEGACION` (6 anclas), sin estado. La plantilla muestra el nombre como texto enlazado a `#inicio`, un `nav` oculto bajo `lg` y el selector.
- El SCSS fija la cabecera con `--header-height` (4rem) y no tiene menú móvil, botón de contratación ni estados.
- `cabecera.spec.ts` comprueba las 6 anclas y el selector.
- Las claves `nav.*` (`etiqueta`, `inicio`, `nosotros`, `servicios`, `galeria`, `patrocinadores`, `contacto`) solo las usa la cabecera.
- El scroll suave y `scroll-padding-top: var(--header-height)` ya existen en `_base.scss`; `inicio.scss` suma la altura de la cabecera a su `padding-top`.
- No existe el logotipo.

## Datos y entidades implicados

- Enlace de navegación: ancla y clave de traducción.
- Estado de la cabecera: menú abierto (signal) y sección activa (signal, ancla o vacío).
- Claves i18n nuevas: contratación, abrir y cerrar menú, texto accesible del logo.

## Flujos y casos de uso

- Visitante pulsa un enlace: el navegador salta al ancla con scroll suave; el menú móvil se cierra y la sección pasa a activa.
- Visitante hace scroll: el observador marca la sección dominante.
- Carga con `#servicios`: la sección activa es Servicios desde el inicio.
- Menú móvil abierto: Escape, clic fuera, nuevo clic en el botón o ensanchar a ≥1024 px lo cierran.
- Cambio de idioma: nombres y etiquetas se traducen sin recargar.

## Restricciones

- Sin router (ADR-01); las anclas son `#id` con scroll CSS.
- `shared/common` solo importa `shared/ui` y `core`; la cabecera no importa features.
- Componentes `OnPush`, signals, `@if`/`@for`, BEM y tokens; sin valores sueltos de color ni espaciado.
- Un par texto/fondo nuevo se comprueba contra las cifras de contraste de [diseño](/agents_wiki/front/diseno.md).
- Sin dependencias nuevas salvo justificarlas en un ADR.

## Riesgos

- **Varias secciones visibles a la vez:** hay que elegir una; se usa la de mayor ratio dentro del área bajo la cabecera.
- **Cabecera fija tapando anclas:** la altura cambia entre móvil y escritorio, así que debe salir de un único token.
- **`IntersectionObserver` y `matchMedia` en jsdom:** los tests los simulan.
- **Foco con el menú cerrado:** ocultarlo con CSS de forma que `display` o `visibility` lo saquen del orden de tabulación, no solo visualmente.
- **Clic fuera y Escape:** los listeners de `document` deben liberarse al destruir el componente.
- **Playwright en tres navegadores:** descarga pesada y más tiempo de ejecución.

## Decisiones

- Las de la [especificación](especificacion.md) siguen vigentes; este análisis no añade otras.

## Dudas pendientes

- Las de la especificación.

## Discrepancias

- Nada nuevo respecto a la especificación.

## Descartado

- Nada.

## Fuera de alcance

- Lo que la especificación deja fuera.
