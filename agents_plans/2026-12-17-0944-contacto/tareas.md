---
type: plan
description: Tareas para implementar Contacto: catálogo en core, modelo, validadores, servicio Whatsapp, servicio de preselección, estilos y token, i18n, componente, botón en tarjetas, tests unitarios y e2e, falsación y wiki.
sources:
  - resource: diseno/diseno-web.md
---

# Tareas: sección Contacto

Implementa el [diseño](diseno.md) y el [diseño web](diseno/diseno-web.md) en `features/contacto/`, `core/`, `features/servicio/`, los estilos globales, los dos JSON y `e2e/`.

## Intención

Dejar un formulario de presupuesto que abre WhatsApp con el mensaje preparado, validado y accesible, con el botón de las tarjetas de Servicios, probado de verdad y sin datos ni teléfonos inventados.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md), [diseño](diseno.md), [diseño web](diseno/diseno-web.md). Wiki: [diseño](/agents_wiki/front/diseno.md), [arquitectura](/agents_wiki/front/arquitectura.md), [estilos](/agents_wiki/front/estilos.md), [i18n](/agents_wiki/front/i18n.md), [datos](/agents_wiki/front/datos.md), [contratación](/agents_wiki/dominio/contratacion.md), [servicios](/agents_wiki/dominio/servicios.md).
- Se aplica con `/do-plan-aplicar` en una rama `ft/*` derivada de `dev` (nunca `main`), sin commit, push ni merge si no se piden. El árbol de trabajo tiene cambios ajenos sin confirmar: no tocar ficheros que esta lista no nombre.
- Comandos: `npm test -- --watch=false`, `npm run build`, `npm run test:e2e`; formato con `npx prettier --check` solo en los ficheros tocados.
- No existen skills `/do-test*`: tests con Vitest y Playwright como en Servicios (`servicio.spec.ts`, `e2e/servicios.spec.ts`) y el falsador `/.claude/skills/do-skill/subagents/falsador.md`.
- Antes de escribir código con Angular (Reactive Forms tipados, `effect`, `toSignal`) y ngx-translate (`instant`, parámetros), consultar Context7.
- Modelos por rol (AGENTS.md): implementar con sonnet, búsqueda con haiku, planificación con opus. Máximo 2 intentos por fallo, con diagnóstico previo.

## Tareas

- [✅] **1. Mover el catálogo de servicios a `core/config`**
  - Archivos: `src/app/core/config/servicios.config.ts` (nuevo), `src/app/features/servicio/servicio.model.ts`, `servicio.data.ts`, `servicio.ts`, `servicio.spec.ts`, `componentes/tarjeta-servicio/tarjeta-servicio.ts` y `.spec.ts`.
  - Cambio: crear `servicios.config.ts` con `Servicio`, `SERVICIOS` (idéntico, `as const satisfies`) y `ServicioId`; dejar en `servicio.model.ts` solo `EstiloMusical` y en `servicio.data.ts` solo `ESTILOS_MUSICALES`; actualizar importaciones a `@core/config/servicios.config`.
  - Verificación: `npm run build` y `npm test -- --watch=false` pasan; Grep: `SERVICIOS` solo se define en core.

- [✅] **2. Servicio de preselección en `core`**
  - Archivos: `src/app/core/contratacion/preseleccion-evento.ts`, `preseleccion-evento.spec.ts`.
  - Cambio: servicio `providedIn: 'root'` con signal `{id, n}` y `solicitar(id)` como en el [diseño](diseno.md).
  - Verificación: spec: estado inicial `null`; `solicitar` fija el id; dos llamadas con el mismo id producen valores distintos (`n` crece).

- [✅] **3. Modelo y datos de contacto**
  - Archivos: `features/contacto/contacto.model.ts`, `contacto.data.ts`.
  - Cambio: `TipoEventoId`, `DuracionId`, `SolicitudContacto` y tipos del formulario; `DURACIONES`, `TIPOS_EVENTO` (derivado de `SERVICIOS` más «otros») y `LIMITES`, con `readonly`, `as const` y `satisfies`.
  - Verificación: `npm run build` compila; los ids de `TIPOS_EVENTO` son los seis de `SERVICIOS` más `otros`.

- [✅] **4. Validadores**
  - Archivos: `features/contacto/contacto.validadores.ts`, `contacto.validadores.spec.ts`.
  - Cambio: `textoRequerido`, `fechaDesdeHoy`, `opcionDe` y `hoyLocal` como en el [diseño](diseno.md), sin `Date` UTC.
  - Verificación: spec: vacío, solo espacios, mínimo, máximo (con espacios en los extremos), acentos/apóstrofes/guiones válidos; fecha ayer inválida, hoy válida, mañana válida, `2026-02-30` y texto no fecha inválidos; `hoyLocal` con una fecha cercana a medianoche y distintas zonas (`TZ`) devuelve el día local; `opcionDe` rechaza ids inexistentes.

- [✅] **5. Servicio `Whatsapp`**
  - Archivos: `features/contacto/servicios/whatsapp.ts`, `whatsapp.spec.ts`.
  - Cambio: `normalizar`, `construirMensaje`, `telefonoValido`, `construirEnlace(telefono, mensaje)` (devuelve `null` si el teléfono no vale) y `abrir(enlace)`; reescribir el test antiguo.
  - Verificación: spec con `TranslateService` real cargado con los JSON (`resolveJsonModule` ya activo en tests): mensaje completo en es y ca con el texto exacto del encargo; sin observaciones se omite el apartado y su línea en blanco; hora vacía → «Por determinar»/«Per determinar»; duración «Por determinar»; fecha `2026-12-07` → `07/12/2026`; no aparecen ids ni claves; enlace codifica `&`, `#`, `+`, `%`, acentos, apóstrofes, `·`, emojis y saltos de línea (se decodifica y coincide con el mensaje); teléfono `''`, `+34…`, con espacios o con letras → `null`; `34600000000` → URL correcta; `abrir` llama a `window.open` mockeado con `_blank` y `noopener`; el spec no abre nada real.

- [✅] **6. Claves de i18n**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: sustituir el bloque `contacto` y añadir `servicios.solicitar` y `servicios.solicitarAria` según la tabla del [diseño](diseno.md); eliminar `contacto.nombre`, `contacto.mensaje` y `contacto.enviar` antiguos.
  - Verificación: el test de paridad pasa; Grep: ninguna referencia a las claves eliminadas en `src/`; Grep: no quedan mensajes literales en `whatsapp.ts`.

- [✅] **7. Token y modificadores de estilo**
  - Archivos: `src/styles/s03_base/_tokens.scss`, `s04_components/_c-input.scss`, `_c-select.scss`, `_c-textarea.scss`, `_c-button.scss`, `s05_layouts/_l-section.scss`.
  - Cambio: `--color-error-on-accent`, `--on-accent` en los tres controles, `--dark` en el botón y `l-section--accent` según el [diseño](diseno.md). Medir contraste (fórmula WCAG) del token sobre `#20e600` y sobre blanco, y del placeholder sobre blanco; ajustar el valor si alguno baja de 4,5:1.
  - Verificación: cifras de contraste anotadas en la respuesta final y en la wiki; `npx prettier --check`; Grep: sin colores literales fuera de `_tokens.scss`.

- [✅] **8. Componente `Contacto`**
  - Archivos: `features/contacto/contacto.ts`, `contacto.html`, `contacto.scss`.
  - Cambio: formulario tipado, `fechaMinima`, `enviar()`, foco al primer inválido, errores accesibles, contador, aviso sin WhatsApp, `effect` de preselección, icono SVG de WhatsApp y de aviso, y layout de [diseno-web](diseno/diseno-web.md). Importa solo `@core/*` y `@shared/*`.
  - Verificación: `npm run build` compila; Grep: `contacto` no importa de `@features/servicio` ni al revés; sin `localStorage`, `sessionStorage` ni `console` en `features/contacto` y `core/contratacion`.

- [✅] **9. Botón «Solicitar presupuesto» en la tarjeta**
  - Archivos: `features/servicio/componentes/tarjeta-servicio/tarjeta-servicio.ts`, `.html`, `.scss`.
  - Cambio: enlace `href="#contacto"` con `aria-label`, `solicitar()` hacia `PreseleccionEvento`, estilo con `c-button--secondary`.
  - Verificación: `npm run build` compila; el enlace es el único elemento enfocable de la tarjeta.

- [✅] **10. Tests unitarios del formulario**
  - Archivos: `features/contacto/contacto.spec.ts`.
  - Casos: creación; estado inicial (sin errores visibles, `duracion` = por determinar, `min` = hoy, una etiqueta por campo y `for`/`id` coincidentes); cada campo obligatorio vacío, solo espacios, mínimos y máximos (nombre 2/80, localidad 2/100); fecha ayer/hoy/mañana; opcionales vacíos válidos; contador y `maxlength`; observaciones con saltos de línea; formulario válido (con `abrir` espiado y teléfono configurado vía mock de `CONTACTO_CONFIG` o inyectable) abre una vez con el enlace correcto; inválido: `markAllAsTouched`, no abre, el foco va al primer inválido y `aria-invalid`/`aria-describedby` correctos; sin teléfono: no abre y aparece el aviso `role="alert"`; envío por teclado (Enter en un input); cambio de idioma conserva valores y retraduce etiquetas y errores; preselección cambia solo `tipoEvento` y conserva el resto, y repetirla vuelve a aplicarse; `localStorage`/`sessionStorage` sin escrituras (espías); sin `console` (espía).
  - Verificación: `npm test -- --watch=false` pasa; cada test falla si se rompe la regla (mutación mental revisada con el falsador).

- [✅] **11. Tests de la tarjeta y de Servicios**
  - Archivos: `tarjeta-servicio.spec.ts`, `servicio.spec.ts`.
  - Casos: reemplazar «ninguna tarjeta es enfocable» por «cada tarjeta tiene un enlace `href="#contacto"` con `aria-label` con el nombre»; pulsarlo llama a `PreseleccionEvento.solicitar` con el id; las píldoras de estilos siguen sin ser interactivas; cambio de idioma.
  - Verificación: `npm test -- --watch=false` pasa.

- [✅] **12. Tests e2e**
  - Archivos: `e2e/contacto.spec.ts`; ajustar `e2e/servicios.spec.ts` (tarjetas ya no son no-interactivas).
  - Casos: a 320, 375, 425, 768, 1024, 1440 y 1920 px: sin scroll horizontal, una o dos columnas según ancho y orden de campos; desde «Contrátanos» y «Pide presupuesto» el `h2` queda visible bajo la cabecera; la tarjeta lleva a `#contacto` y selecciona el tipo; enviar vacío muestra errores y no abre pestaña (`context.on('page')`); enviar válido sin teléfono muestra el aviso; con `page.route`/`context.route` sobre `wa.me` aborta cualquier petición real y comprueba la URL del popup con un teléfono inyectado (si el teléfono sigue vacío, solo el aviso); sin peticiones de red a terceros al cargar el formulario; cambio de idioma conserva datos.
  - Verificación: `npm run test:e2e` pasa en Chromium, Firefox y WebKit (el foco con Tab en WebKit se salta, como en ADR-15).

- [✅] **13. Verificación global y falsación**
  - Archivos: ninguno nuevo.
  - Cambio: ejecutar `npm test -- --watch=false`, `npm run build`, `npm run test:e2e` y `npx prettier --check` sobre lo tocado; lanzar el falsador (`falsador.md`, modelo sonnet) sobre los tests nuevos.
  - Verificación: todo en verde y el falsador responde `PASS`; con `FAIL` se corrige y se repite una vez como máximo.

- [✅] **14. Actualizar la wiki**
  - Archivos: las páginas de la sección Documentación.
  - Cambio: aplicar lo que dice «Documentación» con `/do-wiki-update`.
  - Verificación: `index.md` refleja las descripciones nuevas.

## Decisiones

- **Una sola fase**: el usuario quiso el botón de las tarjetas junto con el formulario. _Candidata a ADR → /agents_wiki/front/ADR.md_ (reescribe ADR-24).
- **Servicio de preselección en `core/contratacion/`**: ver [diseño](diseno.md). _Candidata a ADR → /agents_wiki/front/ADR.md_
- **El teléfono lo inyecta el test; no se inventa uno en producción**: los tests sustituyen `CONTACTO_CONFIG` o el valor leído, nunca el fichero real.

## Documentación

- `/agents_wiki/dominio/contratacion.md`: reescribir los datos que pide el formulario (nombre, tipo de evento, fecha, localidad, hora, duración y observaciones), quitar apellidos y teléfono, describir el mensaje y el estado (teléfono pendiente).
- `/agents_wiki/dominio/servicios.md`: las tarjetas ya tienen botón «Solicitar presupuesto»; los estilos siguen sin interacción; los tipos de evento del formulario son los seis servicios más «Otros».
- `/agents_wiki/front/arquitectura.md`: `core/contratacion/preseleccion-evento.ts`, `core/config/servicios.config.ts` y Contacto terminado.
- `/agents_wiki/front/datos.md`: `servicios.config.ts` en core, `contacto.data.ts` y modelo de la solicitud.
- `/agents_wiki/front/diseno.md` y `/agents_wiki/front/estilos.md`: sección Contacto, `l-section--accent`, `--on-accent`, `c-button--dark` y `--color-error-on-accent` con sus contrastes medidos.
- `/agents_wiki/front/i18n.md`: claves `contacto.*` y `servicios.solicitar*`.
- `/agents_wiki/front/glosario.md`: preselección, solicitud.
- `/agents_wiki/front/ADR.md`: añadir ADR-27 a ADR-30, reescribir ADR-24 y revisar ADR-03.
- `/agents_wiki/index.md`: actualizar descripciones.

### ADR propuestos

```markdown
## ADR-27 · El catálogo de servicios vive en `core/config`
**Contexto:** Servicios y Contacto necesitan la misma lista y las features no pueden importarse entre sí.
**Decisión:** `Servicio`, `SERVICIOS` y `ServicioId` están en `/src/app/core/config/servicios.config.ts`; Servicios y Contacto lo importan de `core`.
**Alternativas descartadas:** duplicar los ids en Contacto, porque hay dos fuentes de verdad; importar desde `features/servicio`, porque viola ADR-05.
**Consecuencias:** un servicio nuevo se añade en un único fichero y aparece en la sección y en el desplegable del formulario; el tipo de evento incluye siempre «Otros».

## ADR-28 · La preselección del tipo de evento usa un servicio de `core` con signal
**Contexto:** el botón de cada tarjeta de Servicios debe fijar el tipo de evento del formulario de Contacto sin que las features se conozcan.
**Decisión:** `PreseleccionEvento` (`core/contratacion/`) guarda un signal con el id y un contador; la tarjeta llama a `solicitar(id)` y Contacto lo aplica con un `effect`.
**Alternativas descartadas:** pasar el estado por `app.ts` con `input()`/`output()`, por más código y acoplamiento con el componente raíz; `localStorage`, por privacidad.
**Consecuencias:** las tarjetas pasan a tener un enlace a `#contacto` (sustituye a ADR-24 en lo que se refiere a las tarjetas); los estilos musicales siguen sin interacción.

## ADR-29 · El mensaje de WhatsApp se genera con las traducciones y la fecha se trata como cadena
**Contexto:** el mensaje debe salir en el idioma activo sin desfases de fecha por UTC y sin abrir el navegador en las pruebas.
**Decisión:** `Whatsapp` genera el mensaje con `TranslateService.instant` y claves `contacto.mensaje.*`, convierte `AAAA-MM-DD` a `DD/MM/AAAA` sin `Date`, construye la URL con `encodeURIComponent` y abre la ventana en un método aparte.
**Alternativas descartadas:** plantillas en TypeScript, porque los textos viven en los JSON; `new Date(fecha)`, por el desfase UTC.
**Consecuencias:** cambiar el texto del mensaje es tocar los JSON; un teléfono no válido produce `null` y el formulario avisa en vez de abrir nada.

## ADR-30 · Los errores sobre fondos de acento usan un token propio
**Contexto:** `--color-error` da 2,2:1 sobre el verde y 3,76:1 sobre blanco, por debajo de AA para texto.
**Decisión:** `--color-error-on-accent` (rojo oscuro, contrastes medidos en la implementación) para texto y bordes de error en la sección verde, con icono y prefijo accesible para no depender solo del color; controles `--on-accent` y `c-button--dark`.
**Alternativas descartadas:** usar `--color-error` tal cual, por no cumplir AA; texto de error negro sin color, por perder la señal visual.
**Consecuencias:** cada par nuevo de texto y fondo se comprueba contra [Sistema de diseño](diseno.md).
```

## Dudas pendientes

- Textos propuestos pendientes de validar y teléfono real de WhatsApp (ver [diseño](diseno.md)). Mientras el teléfono esté vacío, la apertura real de WhatsApp solo se prueba con un teléfono inyectado en los tests.

## Discrepancias

- ADR-24 y el plan `2026-12-17-0905-servicios`: ver [especificación](especificacion.md). `contratacion.md`: se corrige al aplicar la tarea 14.

## Descartado

- Aplicar el botón de las tarjetas en una segunda fase: el usuario prefirió una sola.
- Mantener el test de «tarjetas sin controles»: contradice el botón nuevo; se reescribe en la tarea 11.

## Fuera de alcance

Lo de la [especificación](especificacion.md).
