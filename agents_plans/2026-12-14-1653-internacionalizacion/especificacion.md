---
type: plan
description: Completar y endurecer la internacionalización existente (es/ca, ngx-translate) con selector ES/VAL accesible, persistencia robusta y tests, sin reescribir lo ya hecho.
---

# Especificación: internacionalización

Completar el sistema de idioma ya montado para que cumpla todos los requisitos: selector ES/VAL accesible por teclado, persistencia tolerante a fallos, paridad de claves garantizada por test y cobertura de pruebas.

## Intención

La web debe poder verse en castellano y valenciano y cambiar de idioma sin recargar, recordando la elección. Ya existe la mayor parte (servicio `Idioma`, `SelectorIdioma`, ngx-translate, JSON es/ca, tests básicos). El objetivo no es rehacerlo sino cerrar las carencias frente a los requisitos y dejar el selector listo para integrarse después en la cabecera.

## Contexto

- Ya hecho y a reutilizar: `src/app/core/idioma/idioma.ts` (signal `actual`, `cambiar()`, clave `xaranga.idioma`, valida valores guardados, try/catch de `localStorage`, actualiza `document.documentElement.lang`, `traductor.use`), `src/app/app.config.ts` (`provideTranslateService` con `lang` y `fallbackLang` = `es`, loader HTTP), `src/app/app.ts` (inyecta `Idioma`), `src/app/shared/common/selector-idioma/` (dos botones con `aria-pressed`, BEM `selector-idioma__opcion`), `public/i18n/es.json` y `ca.json`.
- Wiki: `agents_wiki/front/i18n.md`, `arquitectura.md`, `ADR.md` (ADR-04), `estilos.md`.
- Carencias detectadas:
  - La etiqueta del valenciano es `CA` (`idioma.ca` en ambos JSON); se pide `VAL`.
  - Los botones no tienen nombre accesible completo ("Castellano"/"Valencià").
  - El foco visible global (`_base.scss`, `--color-focus` = `--color-secondary`) se confunde con el fondo del botón activo (`--color-secondary`).
  - No hay test de paridad de claves entre `es.json` y `ca.json`.
  - Tests ausentes de: fallback a castellano, `localStorage` que lanza excepción, `Idioma` con valores guardados nulos/vacíos, lang inicial en `app`, teclado en el selector.
- La wiki (`i18n.md`) no contradice al código.

## Quién lo usa

Visitantes de la web (ayuntamientos, comisiones, particulares, músicos) que prefieren castellano o valenciano, incluidos los que navegan con teclado o lector de pantalla.

## Requisitos

- Dos idiomas: `es` (castellano) y `ca` (valenciano); el selector muestra `ES` y `VAL`.
- Castellano predeterminado y de respaldo.
- Preferencia en `localStorage` (`xaranga.idioma`); valores inválidos o almacenamiento no disponible se ignoran y se usa castellano.
- Cambio de idioma de toda la app sin recargar; `document.documentElement.lang` siempre sincronizado.
- `es.json` y `ca.json` con exactamente las mismas claves, comprobado por test.
- Gestión centralizada en `core/idioma/`; selector en `shared/common/selector-idioma/`; signals; BEM y tokens del sistema de diseño; sin romper reglas de dependencias.
- Selector accesible por teclado: botones nativos operables con Tab, Enter y Espacio; foco visible con contraste suficiente también sobre la opción activa; `aria-pressed` y `aria-label` con el nombre completo del idioma en su propia lengua, además del `lang` propio de cada botón.
- Selector autocontenido, sin depender de la cabecera, listo para integrarse en ella.
- Pruebas unitarias de servicio, selector y paridad de JSON.

## Criterios de aceptación

- [ ] El selector muestra `ES` y `VAL`; `ca.json` y `es.json` definen `idioma.ca` = `VAL`.
- [ ] Cada botón tiene nombre accesible completo, y el foco por teclado se ve claramente en ambos estados.
- [ ] Con `localStorage` vacío, inválido (`fr`, cadena vacía) o que lanza error, la app arranca en `es` con `lang="es"`.
- [ ] Cambiar a `ca` actualiza textos y `lang` sin recargar, y persiste tras recargar.
- [ ] Una clave ausente en `ca` usa el texto en castellano (fallback verificado por test).
- [ ] Un test falla si `es.json` y `ca.json` difieren en claves.
- [ ] `npm test -- --watch=false`, `npm run build` y `npm run format:check` pasan.

## Decisiones

- **Solo carencias, sin reescribir**: lo existente cumple casi todo y está testeado; reescribir añade riesgo sin valor.
- **Botones nativos con `aria-pressed`, no radiogroup con flechas**: Tab/Enter/Espacio ya dan accesibilidad por teclado con menos código; se añade foco visible y `aria-label`.
- **Test de paridad de claves leyendo los JSON desde el spec**: garantiza automáticamente el requisito de mismas claves.
- **Código `ca` interno, etiqueta `VAL` visible**: el código ISO sigue siendo `ca`; solo cambia el texto del selector (vía clave `idioma.ca`).

## Dudas pendientes

- Nombre accesible en la propia lengua de cada idioma ("Castellano"/"Valencià", fijo) o traducido al idioma activo; se propone fijo y propio de cada idioma, con `lang` en el botón (decidir en el diseño).

## Discrepancias

- Nada (proyecto nuevo, sin planes anteriores).

## Descartado

- Reescribir servicio y selector desde cero: ya funcionan y tienen tests.
- `@angular/localize`: ya descartado en ADR-04 (no cambia de idioma sin recargar).
- Radiogroup con flechas: más complejidad sin necesidad.

## Fuera de alcance

- Cabecera completa y su integración del selector.
- Contenido real de las secciones y textos definitivos.
- Detección del idioma del navegador.
- Más idiomas.
