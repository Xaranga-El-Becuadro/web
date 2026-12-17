---
type: plan
description: Tareas para completar la internacionalización: etiqueta VAL, nombre accesible del selector, tsconfig de tests y pruebas de idioma, fallback, selector y paridad de claves.
sources:
  - resource: diseno.md
---

# Tareas: internacionalización

Aplica el diseño: cambios en los JSON y en la plantilla del selector, una opción de `tsconfig.spec.json` y los tests que faltan.

## Intención

El sistema de idioma ya existe y funciona; faltan la etiqueta `VAL`, el nombre accesible de cada botón y los tests que garanticen persistencia robusta, fallback y paridad de claves. Estas tareas lo cierran sin reescribir `Idioma` ni `SelectorIdioma`, y dejan el selector listo para la cabecera.

## Contexto

- Diseño: [diseno.md](diseno.md), con [analisis.md](analisis.md) y [especificacion.md](especificacion.md). Wiki: [i18n](/agents_wiki/front/i18n.md), [ADR](/agents_wiki/front/ADR.md) (último: ADR-12).
- Se aplica con `/do-plan-aplicar` en una rama `ft/*`, sin commit, push ni merge.
- Comandos: `npm test -- --watch=false`, `npm run build`, `npm run format:check` (el formato se arregla con `npm run format`).
- Tests con Vitest (`vitest/globals`): los fallos de `localStorage` se simulan con `vi.spyOn(Storage.prototype, …)` y se restauran en `afterEach`.

## Tareas

- [✅] **1. Actualizar las claves de idioma en los dos JSON**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: `idioma.ca` pasa a `"VAL"`; se añade `idioma.nombre` con `"es": "Castellano"` y `"ca": "Valencià"`, idéntico en ambos ficheros.
  - Verificación: ambos JSON son válidos y tienen las mismas claves; `npm run format:check` pasa en ellos.

- [✅] **2. Dar nombre accesible a los botones del selector**
  - Archivos: `src/app/shared/common/selector-idioma/selector-idioma.html`.
  - Cambio: cada botón añade `[attr.aria-label]="('idioma.' + codigo | translate) + ', ' + ('idioma.nombre.' + codigo | translate)"`; se mantienen `aria-pressed`, `[attr.lang]` y el texto visible.
  - Verificación: el botón de valenciano lee «VAL, Valencià» y el de castellano «ES, Castellano»; el texto visible es `ES` y `VAL`.

- [✅] **3. Activar `resolveJsonModule` solo en los tests**
  - Archivos: `tsconfig.spec.json`.
  - Cambio: añadir `"resolveJsonModule": true` a `compilerOptions`. No se toca `tsconfig.json` ni `tsconfig.app.json`.
  - Verificación: un `import es from '…/public/i18n/es.json'` en un spec compila y `npm run build` sigue pasando.

- [✅] **4. Ampliar los tests del servicio `Idioma`**
  - Archivos: `src/app/core/idioma/idioma.spec.ts`.
  - Casos nuevos: valor guardado vacío → `es`; `getItem` que lanza → `es`; `setItem` que lanza → `cambiar('ca')` no falla y el idioma queda en `ca`; `lang` correcto tras `cambiar('ca')` y volver a `es`; fallback: con `setTranslation('es', { a: 'texto es', b: 'solo es' })` y `setTranslation('ca', { a: 'text ca' })`, usar `ca` devuelve `text ca` para `a` y `solo es` para `b`.
  - Verificación: `npm test -- --watch=false` pasa y cada caso falla si se rompe la regla que comprueba.

- [✅] **5. Ampliar los tests del selector**
  - Archivos: `src/app/shared/common/selector-idioma/selector-idioma.spec.ts`.
  - Casos nuevos: el texto visible de los botones es `ES` y `VAL` (cargando los textos reales de los JSON con `setTranslation`); el `aria-label` es `ES, Castellano` y `VAL, Valencià`; cada botón tiene `lang` `es`/`ca`; son `<button type="button">` nativos; `aria-pressed` refleja el idioma activo al cambiar.
  - Verificación: `npm test -- --watch=false` pasa.

- [✅] **6. Crear el test de paridad de claves**
  - Archivos: `src/app/core/idioma/i18n-paridad.spec.ts`.
  - Cambio: importa `es.json` y `ca.json` desde `public/i18n/`, aplana las claves (`a.b.c`), las ordena y las compara. Si difieren, falla con un mensaje que lista las claves que faltan o sobran en cada fichero.
  - Verificación: pasa con los JSON actuales; si se quita una clave de `ca.json` falla y la nombra (comprobación manual, sin dejar el cambio).

- [✅] **7. Verificación final**
  - Archivos: ninguno.
  - Verificación: `npm test -- --watch=false`, `npm run build` y `npm run format:check` pasan. Comprobación manual con `npm start`: Tab llega a ambos botones, Enter/Espacio cambia el idioma, el foco se ve sobre el botón activo y sobre el inactivo, y al recargar se mantiene la preferencia.

- [✅] **8. Crear el handler de traducciones ausentes y registrarlo**
  - Archivos: `src/app/core/idioma/traduccion-ausente.ts`, `src/app/app.config.ts`.
  - Cambio: clase `@Injectable()` `TraduccionAusente` que implementa `MissingTranslationHandler`; `handle({ key })` hace `console.warn` con la clave y devuelve `''`. Se registra en `provideTranslateService` con `missingTranslationHandler: provideMissingTranslationHandler(TraduccionAusente)`.
  - Verificación: `npm run build` pasa y `core` no importa `shared` ni `features`.

- [✅] **9. Probar el handler y el fallback**
  - Archivos: `src/app/core/idioma/traduccion-ausente.spec.ts`.
  - Casos nuevos: una clave ausente en `es` y en `ca` devuelve `''` y llama a `console.warn` con la clave (`vi.spyOn(console, 'warn')`, restaurado en `afterEach`); una clave que solo existe en `es` sigue cayendo a castellano sin aviso. Si la librería invoca el handler también en el fallback, el test se ajusta a lo que haga realmente.
  - Verificación: `npm test -- --watch=false` pasa y el primer caso falla si se quita el handler.

- [✅] **10. Verificación final y wiki**
  - Archivos: ninguno de código.
  - Verificación: `npm test -- --watch=false` y `npm run build` pasan; `npm run format:check` se comprueba solo en los ficheros nuevos y modificados (el resto ya falla por CRLF). Manual con `npm start`: quitar temporalmente una clave de los dos JSON, comprobar que no se ve la clave y que aparece el aviso en consola, y restaurar los ficheros.

## Decisiones

- **Nombre accesible `ES, Castellano` / `VAL, Valencià`**, con `aria-label` fijo y `lang` en el botón: contiene el texto visible (WCAG 2.5.3) y el lector pronuncia cada lengua bien. Heredada de [diseno.md](diseno.md). _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`resolveJsonModule` solo en `tsconfig.spec.json`** y **paridad por claves aplanadas con diff**: heredadas de [diseno.md](diseno.md).
- **Sin cambios de estilos**: el foco global ya tiene `outline-offset: 2px`, así que no se toca `selector-idioma.scss` (ver Discrepancias).

- **Clave ausente en ambos idiomas → cadena vacía y `console.warn` con la clave**, mediante un `MissingTranslationHandler` en `core/idioma/`: no enseña claves técnicas al visitante y deja rastro del fallo. _Candidata a ADR-14 → /agents_wiki/front/ADR.md_

## Documentación

- `/agents_wiki/front/i18n.md`: etiqueta `VAL` del selector, nombre accesible por botón, claves `idioma.nombre.*`, test de paridad de claves y que `resolveJsonModule` está activo solo en `tsconfig.spec.json`.
- `/agents_wiki/front/ADR.md`: nueva entrada ADR-13 (abajo) y, tras las tareas 8 a 10, ADR-14 con la decisión de claves ausentes.
- `/agents_wiki/front/i18n.md`: regla de claves ausentes (fallback a `es`; ausente en ambos idiomas → vacío y aviso en consola) y ruta del handler.
- `/agents_wiki/index.md`: actualizar la `description` de Internacionalización si cambia en `i18n.md`.

### ADR propuestos

```markdown
## ADR-13 · El selector de idioma lleva un nombre accesible fijo y en su propia lengua
**Contexto:** el selector muestra `ES` y `VAL`, que un lector de pantalla no pronuncia bien, y el nombre accesible debe contener el texto visible (WCAG 2.5.3).
**Decisión:** cada botón lleva `aria-label` con el texto visible y el nombre del idioma en su propia lengua (`ES, Castellano`, `VAL, Valencià`) y `lang` propio, con claves `idioma.nombre.*` idénticas en ambos JSON.
**Alternativas descartadas:** nombre traducido al idioma activo, porque cambia al conmutar y confunde al lector; solo `Castellano`/`Valencià`, porque no contiene el texto visible `ES`.
**Consecuencias:** un idioma nuevo exige su clave `idioma.nombre.<código>`; el test de paridad de claves lo comprueba en los dos ficheros.
```

### ADR propuesto (tareas 8 a 10)

```markdown
## ADR-14 · Una clave ausente en ambos idiomas se muestra vacía y se avisa por consola
**Contexto:** una clave que falta en `ca` cae a `es`, pero una ausente en ambos mostraba la clave técnica al visitante.
**Decisión:** un `MissingTranslationHandler` en `core/idioma/` devuelve `''` y hace `console.warn` con la clave.
**Alternativas descartadas:** mostrar la clave, porque enseña texto técnico; un texto genérico fijo, porque oculta el fallo.
**Consecuencias:** un texto vacío en pantalla indica una clave sin definir; el aviso en consola la nombra.
```

## Dudas pendientes

- Nada.

## Discrepancias

- El foco global (`src/styles/s03_base/_base.scss`) ya define `outline-offset: 2px`, por lo que no hace falta añadirlo en `selector-idioma.scss`. Afecta a [analisis.md](analisis.md) (carencia de foco, riesgos y decisión de foco) y a [diseno.md](diseno.md) (fila de `selector-idioma.scss` y decisión de foco). Los planes anteriores no se tocan; esta fase no cambia ese fichero y comprueba el foco a mano.

- Las tareas 8 a 10 amplían el plan ya aplicado (1 a 7). El selector ya estaba integrado en la cabecera (`cabecera.html`, con test en `cabecera.spec.ts`): lo que el apartado «Fuera de alcance» da por pendiente ya existe y no hace falta tocarlo. Afecta a «Fuera de alcance» de este fichero.

## Descartado

- Reescribir `Idioma` o `SelectorIdioma`: ya cumplen y tienen tests.
- Radiogroup con flechas y cargar JSON con `HttpTestingController`: ver [diseno.md](diseno.md).
- Estilo de foco propio en el selector: duplica el global.

## Fuera de alcance

- Detección del idioma del navegador, más idiomas y textos definitivos.
