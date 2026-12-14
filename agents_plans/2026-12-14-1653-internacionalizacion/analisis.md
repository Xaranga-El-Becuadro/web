---
type: plan
description: Análisis de las carencias del sistema de idioma existente (etiqueta VAL, nombre accesible, foco, paridad de claves y tests) y cómo se cierran sin reescribirlo.
sources:
  - resource: especificacion.md
  - resource: /agents_wiki/front/i18n.md
    title: Internacionalización
---

# Análisis: internacionalización

Qué hay hecho, qué falta y qué riesgos tiene cerrar las carencias de la especificación.

## Intención

Cerrar las carencias del sistema de idioma sin reescribirlo. Antes de diseñar hay que saber con precisión qué cumple ya cada requisito y qué se toca.

## Contexto

- Especificación: [especificacion.md](especificacion.md). Wiki: [i18n](/agents_wiki/front/i18n.md), [arquitectura](/agents_wiki/front/arquitectura.md), ADR-04.
- Código: `src/app/core/idioma/idioma.ts` y `.spec.ts`, `src/app/app.config.ts`, `src/app/app.ts`, `src/app/shared/common/selector-idioma/` (ts, html, scss, spec), `public/i18n/es.json` y `ca.json`, `src/styles/s03_base/_base.scss` (`:focus-visible` global).
- La wiki no contradice al código.

## Situación actual

| Requisito | Estado |
|---|---|
| `es`/`ca`, `es` predeterminado y de respaldo | Cumple (`IDIOMA_PREDETERMINADO`, `fallbackLang` en `app.config.ts`) |
| Persistencia en `localStorage` con valor inválido o sin acceso | Cumple en código (valida y usa try/catch); falta test de la excepción y del valor vacío |
| Cambio sin recargar y `lang` del documento | Cumple; testeado en `idioma.spec.ts` |
| Etiqueta `VAL` | No cumple: `idioma.ca` = `CA` en ambos JSON |
| Nombre accesible del botón | No cumple: solo texto corto `ES`/`CA` |
| Foco visible sobre la opción activa | Parcial: outline global = `--color-secondary` = fondo del botón activo |
| Mismas claves en ambos JSON | Se cumple hoy a ojo; sin test |
| Fallback a castellano | Configurado; sin test |
| Selector accesible por teclado | Botones nativos: Tab/Enter/Espacio ya funcionan; sin test |

## Datos y entidades implicados

- `CodigoIdioma` (`'es' | 'ca'`) y `IDIOMAS_DISPONIBLES`: no cambian.
- Claves existentes `idioma.etiqueta`, `idioma.es`, `idioma.ca` (el valor de `ca` pasa a `VAL`).
- Claves nuevas, iguales en ambos JSON: `idioma.nombre.es` = "Castellano" e `idioma.nombre.ca` = "Valencià" (el mismo texto en los dos ficheros, porque va en su propia lengua).

## Flujos y casos de uso

1. Primera visita: sin preferencia → `es`, `lang="es"`.
2. Elegir `VAL` → textos en valenciano, `lang="ca"`, preferencia guardada.
3. Recarga con preferencia válida → arranca en esa lengua.
4. Preferencia inválida, vacía o ilegible → `es`, sin error.
5. `localStorage` no disponible → el cambio funciona en sesión y no falla al guardar.
6. Teclado: Tab llega a cada botón, Enter/Espacio lo activa, el foco se ve en ambos estados.
7. Clave que falta en `ca` → se muestra el texto en castellano.

## Restricciones

- Alias y capas: el selector importa solo `@core/idioma` y ngx-translate; `core` no importa `shared`.
- Textos visibles solo por ngx-translate; SCSS BEM con tokens existentes, sin tokens nuevos.
- Componente con cuatro archivos y `OnPush`.
- Los tests no deben depender de `localStorage` real: limpiar en `beforeEach` y simular fallos con `vi.spyOn(Storage.prototype, …)`.

## Riesgos

- El test de paridad lee los JSON desde el spec; si el builder de tests no resuelve la ruta (`public/i18n/`), habrá que importarlos con otra vía (fs o import JSON). Se resuelve en el diseño.
- Añadir `aria-label` fijo en su lengua hace que el texto visible (`VAL`) no coincida con el nombre accesible. WCAG 2.5.3 pide que el nombre accesible contenga el texto visible; hay que decidir cómo cumplirlo (por ejemplo "VAL, Valencià"), o aceptar la diferencia.
- Un cambio de foco en el selector no debe romper el foco global ni otros componentes.

## Decisiones

- **Nombre accesible fijo y en su propia lengua** (resuelve la duda de la especificación): el lector pronuncia bien cada idioma con su `lang` y no cambia al conmutar. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Foco con `outline-offset` y tokens existentes**: separa el anillo del fondo activo sin añadir tokens.

## Dudas pendientes

- Formato exacto del nombre accesible respecto a WCAG 2.5.3 (ver Riesgos); se cierra en el diseño.
- Vía para leer los JSON en el test de paridad; se cierra en el diseño.

## Discrepancias

- Nada.

## Descartado

- Reescribir `Idioma` o `SelectorIdioma`: cumplen y están testeados.
- Nuevo token de foco: `--color-focus` basta con `outline-offset`.
- Nombre accesible traducido al idioma activo: cambia al conmutar y confunde al lector.

## Fuera de alcance

- Cabecera y su integración del selector.
- Detección del idioma del navegador, más idiomas y textos definitivos.
