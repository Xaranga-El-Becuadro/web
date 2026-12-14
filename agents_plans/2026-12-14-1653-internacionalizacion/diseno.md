---
type: plan
description: Diseño de los cambios en el selector de idioma (VAL, aria-label, foco), los JSON y los tests (paridad de claves, fallback, almacenamiento) sin tocar la arquitectura existente.
sources:
  - resource: analisis.md
  - resource: /agents_wiki/front/i18n.md
    title: Internacionalización
---

# Diseño: internacionalización

Cómo se cierran las carencias del análisis: etiqueta `VAL`, nombre accesible, foco visible y tests, reutilizando `Idioma` y `SelectorIdioma`.

## Intención

Cambios mínimos y localizados para que el sistema de idioma cumpla la [especificación](especificacion.md) sin reescribirlo. Lo que ya funciona (servicio, configuración de ngx-translate, persistencia) solo se cubre con tests.

## Contexto

- Situación y riesgos: [analisis.md](analisis.md). Wiki: [i18n](/agents_wiki/front/i18n.md), ADR-04.
- El repo no tiene `resolveJsonModule` ni `@types/node`; `tsconfig.spec.json` solo declara `vitest/globals`.
- El foco global está en `src/styles/s03_base/_base.scss` (`:focus-visible`, `--color-focus`).
- La wiki no contradice al código.

## Visión general

Ficheros que cambian:

| Fichero | Cambio |
|---|---|
| `public/i18n/es.json` y `ca.json` | `idioma.ca` pasa de `CA` a `VAL`; se añaden `idioma.nombre.es` = "Castellano" e `idioma.nombre.ca` = "Valencià", idénticos en ambos |
| `selector-idioma.html` | Cada botón lleva `[attr.aria-label]` = etiqueta visible + `, ` + nombre (`('idioma.' + codigo \| translate) + ', ' + ('idioma.nombre.' + codigo \| translate)`), manteniendo `aria-pressed` y `[attr.lang]="codigo"` |
| `selector-idioma.scss` | `&__opcion:focus-visible` con `outline-offset: 2px` (reutiliza el outline global y `--color-focus`, sin tokens nuevos) |
| `tsconfig.spec.json` | `resolveJsonModule: true` (única configuración que se toca) |
| `idioma.spec.ts` | Casos nuevos (ver Tests) |
| `selector-idioma.spec.ts` | Casos nuevos (ver Tests) |
| `src/app/core/idioma/i18n-paridad.spec.ts` | Test nuevo de paridad |

Sin cambios: `idioma.ts` (ya valida, captura errores de `localStorage`, sincroniza `lang`), `app.config.ts`, `app.ts`.

### Tests

- **`idioma.spec.ts`:** valor guardado vacío → `es`; `getItem` que lanza → `es`; `setItem` que lanza → `cambiar()` no falla y el idioma cambia; `lang` correcto tras `cambiar('ca')` y volver a `es`. Se simulan los fallos con `vi.spyOn(Storage.prototype, …)` y se restauran en `afterEach`.
- **Fallback:** con el traductor real y dos diccionarios (`es` con una clave extra, `ca` sin ella) mediante `setTranslation`, usar `ca` devuelve el texto en castellano.
- **`selector-idioma.spec.ts`:** el texto visible es `ES` y `VAL`; el `aria-label` es `ES, Castellano` y `VAL, Valencià`; cada botón tiene `lang` `es`/`ca`; los botones son `<button>` nativos (alcanzables con Tab) y se activan con `click()`; `aria-pressed` refleja el idioma activo.
- **Paridad (`i18n-paridad.spec.ts`):** importa `es.json` y `ca.json` desde `public/i18n/`, aplana las claves (`a.b.c`), las ordena y compara. Si difieren, falla con un mensaje que lista las claves que faltan o sobran en cada fichero.

## Cambios en datos

Claves de traducción (iguales en ambos JSON): `idioma.ca` = `VAL` (antes `CA`) y las nuevas `idioma.nombre.es` e `idioma.nombre.ca`. No hay modelos ni datos estáticos nuevos.

## Anexos

Ninguno: no cambia ninguna pantalla ni la navegación. El selector queda sin integrar en la cabecera, que es otro plan.

## Decisiones

- **Nombre accesible `ES, Castellano` / `VAL, Valencià`** con `aria-label` fijo y `lang` en el botón: contiene el texto visible (WCAG 2.5.3) y el lector pronuncia cada lengua bien. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`resolveJsonModule` solo en `tsconfig.spec.json`**: permite leer los JSON reales en el test sin dependencias nuevas ni tocar la compilación de la app.
- **Paridad por claves aplanadas con diff**: detecta claves anidadas y dice qué falta.
- **Foco con `outline-offset` y tokens existentes**: separa el anillo del fondo del botón activo sin tokens nuevos.
- **Selector sin cambios de estructura ni reglas de capa**: sigue en `shared/common` y solo importa `@core/idioma` y ngx-translate.

## Dudas pendientes

- Nada.

## Discrepancias

- Nada.

## Descartado

- Reescribir `Idioma` o `SelectorIdioma`: ya cumplen y tienen tests.
- Radiogroup con flechas: botones nativos bastan.
- Cargar los JSON con `HttpTestingController` en el test de paridad: más complejo y no lee los ficheros reales.
- Nuevo token de foco: `--color-focus` con `outline-offset` es suficiente.
- Nombre accesible traducido al idioma activo o sin el texto visible: cambia al conmutar o incumple WCAG 2.5.3.

## Fuera de alcance

- Integrar el selector en la cabecera.
- Detección del idioma del navegador, más idiomas y textos definitivos.
