---
type: plan
description: Sección Contacto («¿Montamos una fiesta?») con formulario de presupuesto en Reactive Forms tipados que abre WhatsApp (wa.me) con el mensaje preparado en el idioma activo, sin backend, y botón de solicitud en cada tarjeta de servicio que preselecciona el tipo de evento.
sources:
  - resource: /agents_wiki/front/diseno.md
  - resource: /agents_wiki/front/arquitectura.md
  - resource: /agents_wiki/front/datos.md
  - resource: /agents_wiki/front/i18n.md
  - resource: /agents_wiki/front/estilos.md
  - resource: /agents_wiki/dominio/contratacion.md
  - resource: /agents_wiki/dominio/servicios.md
  - resource: /agents_wiki/front/ADR.md
---

# Especificación: sección Contacto

Convertir el formulario provisional de Contacto en un formulario de solicitud de presupuesto, sencillo y accesible, que prepara un mensaje de WhatsApp con los datos del evento y lo abre para que el cliente lo revise y lo envíe.

## Intención

Hoy `features/contacto/` solo tiene nombre y mensaje y no envía nada. La web existe para facilitar la contratación de actuaciones y el cliente no debería redactar a mano toda la información necesaria. Se quiere un formulario rápido (seis datos básicos y unas observaciones) que genere el mensaje en el idioma activo y abra WhatsApp mediante una acción directa del usuario, sin backend, sin base de datos, sin WhatsApp Business API, sin servicios externos de formularios y sin autenticación. El cliente confirma el envío dentro de WhatsApp.

## Contexto

- Componente actual: `src/app/features/contacto/` (`contacto.ts`, `.html`, `.scss`, `.spec.ts`, `contacto.model.ts` con `SolicitudContacto {nombre, mensaje}`, `servicios/whatsapp.ts` que solo concatena nombre y mensaje en un enlace `wa.me`, y su spec).
- Teléfono: `src/app/core/config/contacto.config.ts` (`CONTACTO_CONFIG.telefonoWhatsapp`, hoy `''`). Lo usa también `shared/common/boton-whatsapp/` (flotante, deshabilitado sin teléfono). No hay número real: no se inventa.
- Montaje: `src/app/app.html` ya coloca `app-contacto#contacto` tras la galería y antes del pie. La cabecera («Contrátanos») y el Hero («Pide presupuesto») ya enlazan a `#contacto`; `scroll-padding-top` evita que la cabecera fija tape el destino (ADR-01).
- Servicios reales (`src/app/features/servicio/servicio.data.ts`): `fallas`, `fiestas-patronales`, `moros-cristianos`, `semana-santa`, `despedidas`, `eventos-privados`. **No existe «Bodas»** (la wiki lo dice en [servicios](/agents_wiki/dominio/servicios.md)); el listado de tipos de evento que figura en el encargo es orientativo.
- Estilos existentes: `c-input`, `c-select`, `c-textarea` (fondo oscuro, texto blanco, `--invalid`), `c-button` (`--primary`, `--secondary`, `--on-accent`, `__icon`), `c-title`, `l-section` (`--alt`), `l-grid`, `l-container`. `--color-error` es `#ef4444`: 2,2:1 sobre el verde y 3,76:1 sobre blanco, por debajo de AA para texto.
- i18n: ngx-translate con `es.json` y `ca.json` y test de paridad de claves. Hoy `contacto.*` tiene `titulo`, `nombre`, `mensaje` y `enviar`.
- Tests: Vitest (`ng test`) y Playwright (`e2e/`, tres navegadores, `npm run test:e2e`). **No existen skills `/do-test*`**; el verificador de calidad es el subagente falsador `/.claude/skills/do-skill/subagents/falsador.md`.
- La wiki [contratación](/agents_wiki/dominio/contratacion.md) pide también apellidos y teléfono: contradice esta especificación (ver Discrepancias).

## Quién lo usa

Ayuntamientos, comisiones falleras y festeras, particulares, empresas y locales, en castellano o valenciano, sobre todo desde móvil.

## Requisitos

### Diseño de la sección
- `h2` «¿Montamos una fiesta?» / «Muntem una festa?» y debajo «Cuéntanos qué tienes en mente y te prepararemos un presupuesto personalizado sin compromiso.» / «Conta'ns què tens en ment i et prepararem un pressupost personalitzat sense compromís.»
- Fondo verde corporativo, título negro con la tipografía de títulos, campos blancos con texto negro, botón negro con texto blanco e icono de WhatsApp, espaciado amplio, sin salpicaduras ni animaciones excesivas. Tokens y componentes CSS del sistema de diseño.
- Escritorio (desde `lg`): dos columnas ≈40 % (título y descripción) y ≈60 % (formulario). Fila 1: nombre y tipo de evento. Fila 2: fecha y localidad. Fila 3: hora de inicio y duración. Fila 4: observaciones a todo el ancho. Fila 5: texto informativo de WhatsApp. Fila 6: botón a todo el ancho. Alineación y separación uniformes.
- Móvil: una columna en este orden: título, descripción, nombre, tipo de evento, fecha, localidad, hora, duración, observaciones, información de WhatsApp, botón. Campos y botón a todo el ancho.

### Formulario (Reactive Forms estrictamente tipados, sin `ngModel`)
Formulario y generación del mensaje de WhatsApp separados.
- **Nombre** (`text`, obligatorio, 2–80 caracteres, no solo espacios, `autocomplete="name"`). Sin patrón restrictivo: se admiten acentos, guiones, apóstrofes y caracteres valencianos. Etiqueta «Nombre» / «Nom».
- **Tipo de evento** (`select`, obligatorio, opción inicial sin seleccionar, ids estables independientes del idioma). Opciones: los seis servicios reales más «Otros». Sin duplicar la definición de los servicios. Etiqueta «Tipo de evento» / «Tipus d'esdeveniment».
- **Fecha del evento** (`date`, obligatoria, desde hoy inclusive, atributo `min` y validador). Fecha local, sin desfases UTC. Etiqueta «Fecha del evento» / «Data de l'esdeveniment».
- **Localidad** (`text`, obligatoria, 2–100 caracteres, no solo espacios, caracteres especiales de municipios). Etiqueta «Localidad» / «Localitat».
- **Hora de inicio** (`time`, 24 h, opcional). Vacía → «Por determinar» / traducción en el mensaje. Etiqueta «Hora de inicio» / «Hora d'inici».
- **Duración aproximada** (`select`, opcional): Por determinar, 1 hora, 1 hora y media, 2 horas, 2 horas y media, 3 horas, 4 horas, Más de 4 horas, con ids independientes del idioma, definidas en `contacto.data.ts` y traducidas. Etiqueta «Duración aproximada» / «Duració aproximada».
- **Observaciones** (`textarea`, opcional, máximo 500, saltos de línea, contador, sin superar el máximo, recorte de espacios en los extremos). Placeholder «Cuéntanos cualquier detalle adicional sobre tu evento...» / «Conta'ns qualsevol detall addicional sobre el teu esdeveniment...». Sin observaciones, el apartado se omite del mensaje.

### Validación
- Mensajes específicos por campo: obligatorio, longitud mínima, longitud máxima, fecha anterior a hoy, fecha inválida, solo espacios y opción inexistente, en ambos idiomas.
- Se muestran al abandonar un campo tras interactuar y al intentar enviar un formulario inválido. Enviar inválido: `markAllAsTouched()`, errores visibles, foco en el primer campo inválido y WhatsApp sin abrir.
- Accesibles: `aria-invalid`, errores asociados con `aria-describedby`, campos obligatorios identificados, no depender solo del color, contraste AA sobre el verde y sobre las superficies blancas, tokens semánticos.

### Integración con WhatsApp
- Enlace `https://wa.me/<telefono>?text=<mensaje-codificado>` con `encodeURIComponent`. Teléfono solo desde `core/config/` (el mismo del botón flotante), en formato internacional sin `+`, espacios ni guiones. Sin número válido: no se genera ningún enlace, se muestra un aviso traducido de que WhatsApp no está disponible y el número se incorpora después editando un único fichero.
- `servicios/whatsapp.ts` recibe los datos validados, los normaliza, genera el mensaje en el idioma activo, formatea la fecha como `DD/MM/AAAA`, codifica y construye la URL. Generación del mensaje y de la URL separadas de la apertura del navegador (testeable).
- Abre WhatsApp solo por acción directa del usuario, compatible con móvil, WhatsApp Web y aplicación de escritorio. No envía nada automáticamente, no muestra confirmación de envío y no borra los datos.
- Formato del mensaje (castellano; el valenciano en el encargo es equivalente):

```
¡Hola, Xaranga El Becuadro! 🎺

Me gustaría solicitar un presupuesto para una actuación.

👤 Nombre: {nombre}
🎉 Evento: {evento}
📅 Fecha: {fecha}
📍 Localidad: {localidad}
🕐 Hora de inicio: {hora}
⏳ Duración: {duracion}

📝 Observaciones: {observaciones}

¡Muchas gracias!
```

  Valenciano: «Hola, Xaranga El Becuadro! 🎺 / M'agradaria sol·licitar un pressupost per a una actuació. / 👤 Nom · 🎉 Esdeveniment · 📅 Data · 📍 Localitat · 🕐 Hora d'inici · ⏳ Duració · 📝 Observacions / Moltes gràcies!». Se codifican correctamente acentos, apóstrofes, emojis, saltos de línea y `&`, `#`, `+`, `%`. Nunca se ven ids ni claves de traducción en el mensaje.

### Botón y texto informativo
- «Solicitar presupuesto por WhatsApp» / «Sol·licitar pressupost per WhatsApp»: fondo negro, texto blanco, icono de WhatsApp, ancho completo, táctil, estados hover, active y focus-visible, con los componentes CSS existentes.
- Junto al botón: «Se abrirá WhatsApp con tu solicitud preparada para enviar.» / «S'obrirà WhatsApp amb la teua sol·licitud preparada per a enviar.»

### Integración con Servicios
- Cada tarjeta de servicio incorpora un botón «Solicitar presupuesto» que desplaza a `#contacto` y selecciona el tipo de evento de esa tarjeta, conservando el resto de datos escritos. `servicio` y `contacto` no se importan entre sí; se comunican mediante un servicio con signals de `core/`.

### Navegación, i18n, privacidad y responsive
- Se mantiene `#contacto`; funciona desde «Contrátanos», «Pide presupuesto» y las tarjetas; la cabecera fija no oculta el formulario; el botón flotante sigue siendo independiente.
- Mismas claves en `es.json` y `ca.json` para título, descripción, etiquetas, placeholders, opciones, errores, avisos, botón, mensaje de WhatsApp y atributos de accesibilidad. Cambiar de idioma no reinicia ni borra el formulario.
- Sin `localStorage` ni `sessionStorage` para los datos del formulario, sin backend, sin consola con datos personales, nada a WhatsApp antes de pulsar el botón, sin pedir teléfono ni correo, y gancho preparado para la política de privacidad futura.
- Mobile First, sin scroll horizontal a 320, 375, 425, 768, 1024, 1440 y 1920 px; HTML semántico (`form`, `label` asociados, ids únicos), teclado, foco visible, lectores de pantalla, táctil. Los placeholders no sustituyen a las etiquetas.

## Criterios de aceptación

- [ ] El formulario valida los campos obligatorios y rechaza fechas anteriores a hoy (hoy es válido).
- [ ] Los errores son accesibles, traducidos y con contraste AA sobre verde y blanco.
- [ ] Cambiar de idioma conserva los datos y el mensaje sale en el idioma activo.
- [ ] La URL de WhatsApp se construye bien (acentos, apóstrofes, emojis, saltos de línea, `& # + %`) con el teléfono de `core/config/`.
- [ ] Sin teléfono válido no se abre nada y se muestra el aviso traducido.
- [ ] Un formulario inválido no abre WhatsApp y lleva el foco al primer campo inválido.
- [ ] Pulsar «Solicitar presupuesto» en una tarjeta lleva a `#contacto` y selecciona su tipo de evento sin perder los demás datos.
- [ ] No se guarda ningún dato personal y no hay peticiones de red del formulario.
- [ ] Navegación por anclas desde la cabecera y el Hero con el formulario visible bajo la cabecera fija.
- [ ] Diseño responsive sin scroll horizontal en los siete anchos.
- [ ] Tests unitarios y e2e pasan, el falsador da PASS y `npm run build` compila.

## Decisiones

- **Proyecto nuevo `2026-12-17-0944-contacto`**: funcionalidad distinta de Galería.
- **Tipos de evento = seis servicios reales + «Otros», sin «Bodas»**: no se inventan servicios que la web no ofrece. `SERVICIOS` pasa a `core/config/` para no duplicarlo y no importar entre features.
- **El botón de las tarjetas entra en esta misma fase**: lo decidió el usuario; revoca ADR-24 (ver Discrepancias).
- **Sin teléfono, el botón sigue activo y avisa**: permite probar y usar las validaciones; el aviso traducido (`role="alert"`) sustituye al texto «Se abrirá WhatsApp…».
- **Token propio `--color-error-on-accent`**: `--color-error` no llega a AA como texto sobre verde ni sobre blanco.
- **Modificadores de estilo** `l-section--accent`, `c-input|select|textarea--on-accent` y `c-button--dark`, en la línea de ADR-23.
- **El mensaje vive en los JSON de i18n** y la fecha se formatea sin `Date`; la apertura de WhatsApp es un método aparte y sustituible en tests.
- **Icono de WhatsApp en SVG inline**, sin ficheros ni dependencias nuevas.
- **Tests con Vitest, Playwright y falsador**: no existen `/do-test*`.

## Dudas pendientes

- Los textos de errores, aviso sin WhatsApp, opciones, contador y botón de tarjeta son propuestos por mí (sin texto del usuario) y están pendientes de validar; se listan en el [diseño](diseno.md).
- Teléfono real de WhatsApp y política de privacidad: no existen aún; se dejan preparados, no inventados.

## Discrepancias

- [contratación](/agents_wiki/dominio/contratacion.md) pide nombre, apellidos, teléfono, fecha, lugar, duración y tipo de evento; esta especificación (del usuario) pide nombre, tipo, fecha, localidad, hora, duración y observaciones, sin apellidos ni teléfono. Gana la especificación; la wiki se corrige al implementar.
- ADR-24 (tarjetas no interactivas) y el plan `2026-12-17-0905-servicios` (preselección fuera de alcance) chocan con el botón de las tarjetas. El plan anterior no se toca; ADR-24 se reescribe al implementar.
- El encargo lista «Bodas» como tipo de evento y [servicios](/agents_wiki/dominio/servicios.md) dice que no se muestra: se usa el catálogo real.

## Descartado

- Deshabilitar el botón sin teléfono (como el flotante): impediría usar y probar las validaciones.
- Rojo `--color-error` actual para el texto de error: no cumple AA.
- Duplicar la lista de servicios en `contacto.data.ts`: dos fuentes de verdad.

## Fuera de alcance

Backend, base de datos, envío automático de mensajes o correos, WhatsApp Business API, reservas, calendario de disponibilidad, calculadora de precios, pagos, registro de clientes, gestión privada, almacenamiento de solicitudes, teléfono y correo del cliente, y escribir la política de privacidad.
