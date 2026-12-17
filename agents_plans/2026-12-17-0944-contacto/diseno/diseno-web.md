---
type: plan
description: Pantalla de Contacto (sección verde de dos columnas con formulario de nueve filas de campos), botón de solicitud en las tarjetas de Servicios y navegación por anclas, con comportamiento por ancho y accesibilidad.
sources:
  - resource: ../diseno.md
---

# Diseño web: sección Contacto

Qué ve y qué puede hacer el visitante en la sección Contacto y en el botón nuevo de las tarjetas de Servicios.

## Intención

Que pedir un presupuesto sea cuestión de unos segundos desde el móvil: pocos campos, errores claros y WhatsApp abierto con el mensaje listo.

## Contexto

Ver [diseño](../diseno.md). Referentes: Hero de Inicio (sección verde con texto negro, `c-button--on-accent`), Nosotros (dos columnas desde `lg`) y Servicios (tarjetas).

## Pantallas

### Sección Contacto (`#contacto`)
- `<section class="contacto l-section l-section--accent" aria-labelledby="contacto-titulo">` con `l-container`. Sin salpicaduras ni imágenes.
- **Bajo `lg`**: una columna. Orden: `h2.c-title` (negro), descripción, nota «Los campos con * son obligatorios», campos, texto informativo/aviso, botón. Desde `md` los campos se agrupan en dos columnas (nombre/tipo, fecha/localidad, hora/duración); observaciones, informativo y botón ocupan todo el ancho. A 320–425 px, siempre una columna.
- **Desde `lg`**: dos columnas `2fr 3fr` (≈40/60) alineadas arriba: izquierda título y descripción; derecha el formulario con las mismas seis filas (3 filas de 2 campos, observaciones, informativo, botón). Separación uniforme con `--space-*`.
- **Campo**: `label` visible negra encima, asterisco `aria-hidden` en los obligatorios, control `--on-accent` (blanco, texto negro), debajo el error (si lo hay). Los obligatorios llevan `required`/`aria-required`; el nombre, `autocomplete="name"`; localidad, `autocomplete="address-level2"`.
- **Error**: bajo el campo, `id="contacto-<campo>-error"`, icono de aviso SVG `aria-hidden`, prefijo oculto visualmente «Error:» (`g-visually-hidden`), texto en negrita con `--color-error-on-accent`; el control lleva `aria-invalid="true"`, `aria-describedby` apuntando al error y `c-*--invalid` (borde grueso). Visible si el campo está `touched` o tras un envío inválido.
- **Observaciones**: `textarea` con `maxlength=500` y contador «n / 500 caracteres» debajo a la derecha (en `aria-describedby`, sin región viva).
- **Texto informativo** («Se abrirá WhatsApp…») sobre el botón. Sin teléfono configurado se sustituye por el aviso `contacto.sinWhatsapp` (`role="alert"`) tras un intento de envío válido.
- **Botón** `c-button c-button--dark` a todo el ancho, mínimo 44 px, con icono WhatsApp SVG inline y el texto «Solicitar presupuesto por WhatsApp». Hover y `active` del sistema; `focus-visible` con anillo negro de 3 px.
- **Idioma**: cambiar de idioma retraduce todo y mantiene los valores.

### Tarjeta de servicio
- Debajo de la descripción, enlace con apariencia de botón secundario «Solicitar presupuesto» (`href="#contacto"`) con `aria-label` que incluye el nombre del servicio. Al pulsar, la página baja a Contacto y el tipo de evento queda seleccionado.

## Navegación

- `#contacto` se mantiene en `app.html`. «Contrátanos» (cabecera, escritorio y menú móvil), «Pide presupuesto» (Hero) y el botón de cada tarjeta enlazan a él; `scroll-padding-top` deja el `h2` visible bajo la cabecera fija.
- El botón flotante de WhatsApp sigue independiente (no depende de este formulario).
- Tras un envío inválido, el foco va al primer campo inválido y el navegador lo desplaza a la vista (con `scroll-padding-top`).

## Decisiones

- **Dos filas de campos desde `md` y dos columnas de sección desde `lg`**: a 768 px el formulario ya cabe en dos columnas y la sección completa no.
- **Etiquetas fuera del campo y placeholder solo en observaciones**: los placeholders no sustituyen a las etiquetas.
- **Aviso sin teléfono en el mismo hueco del texto informativo**: evita dos mensajes contradictorios.

## Dudas pendientes

- Nada nuevo; ver [diseño](../diseno.md).

## Discrepancias

- Ver [diseño](../diseno.md).

## Descartado

- Modal o página aparte para el formulario: la web es de una sola página y el ancla basta.
- Selector de fecha propio: el nativo es accesible y compatible con móvil.

## Fuera de alcance

- Cambios en cabecera, Hero, Nosotros y Galería, y el botón flotante.
