---
type: plan
description: Qué implica sustituir el Nosotros provisional: estado actual, reutilización de imagen y visor, trocear los resaltados en claves y riesgos de layout y pruebas.
sources:
  - resource: especificacion.md
---

# Análisis: sección Nosotros

Qué hay hoy en Nosotros, qué se reutiliza y qué riesgos tiene pasar al contenido definitivo.

## Intención

Saber qué cambia y qué no antes de diseñar: la sección no necesita servicios ni modelos, pero sí resolver tres cosas que el código actual no cubre: los resaltados sin HTML, la foto que llegará después y la distribución 55/45.

## Contexto

- Cadena: [especificación](especificacion.md). Wiki: [diseño](/agents_wiki/front/diseno.md), [arquitectura](/agents_wiki/front/arquitectura.md), [i18n](/agents_wiki/front/i18n.md), [estilos](/agents_wiki/front/estilos.md).
- `app.nombre` ya existe en ambos JSON («Xaranga El Becuadro») y el pie lo usa.

## Situación actual

- `nosotros.html`: `section.nosotros.l-section.l-section--alt`, `h2.c-title`, un `<p>` con `nosotros.texto` y `app-placeholder` con `placeholder.imagen`.
- `nosotros.ts`: importa `TranslatePipe` y `Placeholder`; sin estado. `nosotros.scss`: solo `&__texto`. `nosotros.spec.ts`: un test que comprueba que hay un `h2`.
- `app-imagen`: sin `origen` muestra el placeholder con su proporción y el texto «Imagen no disponible» (no pide nada); con `origen` pide la imagen con `loading="lazy"`; si es `ampliable` y está cargada emite `ampliar`.
- `app-visor-imagen`: `abrir(indice?, disparador?)`; si no recibe disparador usa el elemento activo y le devuelve el foco al cerrar.
- `l-grid` solo ofrece columnas iguales (`--2`, `--3`): no sirve para 55/45.
- Pruebas: Vitest para unitarias (`i18n-paridad.spec.ts` exige las mismas claves en `es` y `ca`) y Playwright con `e2e/cabecera.spec.ts` (anchos, scroll horizontal).

## Datos y entidades implicados

- Ninguno nuevo: ni servicio, ni modelo, ni `*.data.ts`. La foto es una constante en `nosotros.ts` (`FOTO_GRUPO`, `null` hoy) y un `input` con ese valor por defecto para poder probar con foto sin cambiar la constante.
- Claves i18n: `nosotros.titulo`, `nosotros.parrafo1.*` (fragmentos), `nosotros.parrafo2`, `nosotros.parrafo3`, `nosotros.fraseDestacada`, `nosotros.imagenAlt`. Se reutiliza `app.nombre`.

## Flujos y casos de uso

- Visitante sin foto: ve título, placeholder 3:2, párrafos y frase; nada que ampliar.
- Visitante con foto: la imagen carga de forma diferida; al pulsarla se abre el visor con esa única imagen (sin navegación), y al cerrar vuelve el foco.
- Cambio de idioma: todos los textos y el alt cambian sin recargar (el pipe `translate` lo resuelve).
- Navegación por ancla `#nosotros` o por el menú: la sección se alinea bajo la cabecera.

## Restricciones

- Capas: `features` solo importa `shared` y `core` ([arquitectura](/agents_wiki/front/arquitectura.md)); `nosotros` puede usar `imagen` y `visor-imagen`.
- Sin HTML ni marcadores en traducciones; las claves de cada idioma coinciden.
- BEM con `nosotros__*`, sin valores sueltos: colores, espaciado y tipografía de tokens; media queries con `u.breakpoint('lg')`.
- Contraste: verde y amarillo sobre negro superan AA (ver [diseño](/agents_wiki/front/diseno.md)).
- Sin animaciones; nada que requiera `prefers-reduced-motion` salvo lo heredado de `imagen` (fundido).

## Riesgos

- **Espacios al trocear frases**: ngx-translate no conserva bien espacios al inicio o final de una clave, y Angular colapsa los de la plantilla. Mitigación: las claves no llevan espacios en los extremos, la plantilla los pone, y un test compara el texto completo de cada párrafo, en los dos idiomas, con el definitivo.
- **Traducción por fragmentos**: la frase del valenciano no siempre se parte igual que la del castellano. Mitigación: las claves se llaman por función (`lugar`, `pasiones`), no por orden.
- **Pruebas de layout**: jsdom no calcula CSS; el 55/45 y las columnas solo se comprueban en Playwright.
- **Cabecera fija**: el título puede quedar tapado si el padding superior de la sección no cuenta; ya existe `scroll-padding-top`, se comprueba en e2e.
- **Foto 3:2 real**: si llega con otra proporción se recorta con `object-fit: cover`; no rompe el layout.
- **Sin skills `/do-test*`**: no hay procedimiento de tests del proyecto más allá de la wiki; el verificador de tests se define en las tareas.

## Decisiones

- **La foto es una constante más un `input` con ese valor por defecto**: permite probar el caso «con foto» sin tocar la constante ni crear un servicio.
- **Se usa `app-imagen` y no `app-placeholder` directo**: el placeholder aparece solo; activar la foto es cambiar un valor, sin tocar plantilla ni estilos.
- **Resaltados con claves sueltas por función**: ver [diseño](diseno.md). _Candidata a ADR → /agents_wiki/front/ADR.md_

## Dudas pendientes

- Las de la [especificación](especificacion.md).

## Descartado

- Servicio o `nosotros.data.ts`: no hay datos que compartir.
- `app-placeholder` directo: obligaría a tocar la plantilla al llegar la foto.

## Fuera de alcance

- Lo de la [especificación](especificacion.md).
