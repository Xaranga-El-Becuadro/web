---
type: plan
description: Qué implica construir el formulario de presupuesto por WhatsApp: estado actual, entidades (solicitud, tipo de evento, duración), flujos de envío y de preselección desde Servicios, restricciones de arquitectura y contraste, y riesgos.
sources:
  - resource: especificacion.md
---

# Análisis: sección Contacto

Analizar qué toca y qué riesgos hay al sustituir el formulario provisional por el de presupuesto con WhatsApp y al conectarlo con las tarjetas de Servicios.

## Intención

Saber antes de diseñar qué se reutiliza, qué se mueve y qué puede fallar: el catálogo de servicios está dentro de otra feature, los controles de formulario son oscuros, el color de error no cumple AA sobre verde y el teléfono no existe todavía.

## Contexto

Ver [especificación](especificacion.md). Código leído: `features/contacto/*`, `core/config/contacto.config.ts`, `shared/common/boton-whatsapp/*`, `features/servicio/*`, `app.ts`/`app.html`, estilos `s04_components` y `s05_layouts`, tokens, `es.json`, y wiki de arquitectura, datos, i18n, diseño y ADR.

## Situación actual

- `Contacto` usa `FormBuilder.nonNullable` con `nombre` y `mensaje` obligatorios; `enviar()` solo hace `markAllAsTouched()` y no conecta WhatsApp. Sección con `l-section--alt` (fondo `neutral-900`) y título `contacto.titulo` = «Contacto».
- `Whatsapp.construirEnlace(telefono, solicitud)` concatena `nombre\nmensaje`; no traduce, no formatea fecha, no valida teléfono ni abre nada.
- `CONTACTO_CONFIG.telefonoWhatsapp` vacío. El botón flotante se basa en esa misma constante y se deshabilita sin ella.
- `SERVICIOS` y la interfaz `Servicio` viven en `features/servicio/` (`servicio.data.ts`, `servicio.model.ts`); `tarjeta-servicio` es un `article` sin interacción (ADR-24) con test que lo comprueba.
- `c-input`, `c-select` y `c-textarea` son oscuros (`--color-bg-surface`, texto blanco), con foco amarillo y `--invalid` con `--color-error`. `c-button--secondary` es negro con borde blanco; no hay botón negro de borde negro.
- No hay `nav.contacto` ni política de privacidad. Los tests e2e existentes son de cabecera, nosotros, servicios y galería.

## Datos y entidades implicados

- **Servicio** (movido a `core/config/servicios.config.ts`): `id`, `claveNombre`, `claveDescripcion`, `claveAlt`, `imagen?`. Fuente única del catálogo.
- **TipoEvento**: id de servicio o `otros`; clave de nombre. Derivado del catálogo más «Otros».
- **Duración**: id estable (`por-determinar`, `1h`, `1h30`, `2h`, `2h30`, `3h`, `4h`, `mas-4h`) y clave de traducción.
- **SolicitudContacto**: `nombre`, `tipoEvento`, `fecha` (`AAAA-MM-DD`), `localidad`, `hora` (`HH:mm` o vacío), `duracion`, `observaciones`; valores ya normalizados (recortados).
- **Preselección**: señal con el id de tipo de evento pedido y un contador para que volver a pulsar el mismo servicio vuelva a aplicarse.
- Configuración: teléfono en `CONTACTO_CONFIG`.

## Flujos y casos de uso

1. **Solicitud válida con teléfono**: el usuario rellena y pulsa el botón → el formulario valida → el componente construye la solicitud normalizada → `Whatsapp` genera el mensaje en el idioma activo y la URL → `Whatsapp` abre `wa.me` en una pestaña nueva con `noopener`. No se borra nada.
2. **Solicitud inválida**: `markAllAsTouched()`, errores visibles, foco en el primer campo inválido por orden de formulario, sin abrir nada.
3. **Teléfono vacío o inválido**: la solicitud válida no abre nada; se muestra el aviso `role="alert"` y desaparece el texto informativo normal.
4. **Cambio de idioma**: el pipe `translate` reevalúa etiquetas, opciones y errores; el `FormGroup` no se recrea, así que los datos persisten. El mensaje usa el idioma vigente al pulsar.
5. **Preselección desde una tarjeta**: la tarjeta (`<a href="#contacto">`) fija la señal del servicio y el ancla desplaza la página; `Contacto` observa la señal con un `effect` y asigna `tipoEvento` sin tocar el resto de controles.
6. **Navegación**: «Contrátanos» y «Pide presupuesto» siguen enlazando a `#contacto`.

## Restricciones

- ADR-05: `features` no se importan entre sí ni `core` depende de nada. El catálogo y el servicio de preselección van a `core/`; ambos componentes los consumen.
- Los textos visibles solo vía ngx-translate; datos con claves. Mismas claves en los dos JSON (test de paridad).
- Estilos: tokens, BEM `c-`, `l-`, sin mixins (ADR-09), sin colores sueltos, Mobile First, `prefers-reduced-motion`.
- Contraste: texto negro sobre verde 15,59:1; blanco/negro en campos; error texto ≥ 4,5:1 sobre verde y blanco con token nuevo. Controles ≥ 3:1 de borde.
- Privacidad: sin storage de datos del formulario, sin `console` con datos, sin red antes de pulsar. Se abre `wa.me`, un servicio de terceros, solo al pulsar.
- El teléfono real no existe; no se inventa. Formato `^\d{8,15}$` (internacional sin `+`).
- No tocar el resto de cambios sin confirmar del árbol de trabajo (`git status` muestra muchos ficheros modificados de otras funcionalidades).

## Riesgos

- **Contraste de error**: `#ef4444` no pasa AA como texto. Mitigación: `--color-error-on-accent` verificado numéricamente en la tarea de estilos.
- **Fechas y UTC**: `new Date('2026-12-17')` es UTC. Mitigación: tratar la fecha como cadena; construir «hoy» con componentes locales; test con zona horaria distinta.
- **Bloqueo de popups**: `window.open` fuera de un gesto directo se bloquea. Mitigación: llamar a `abrir` directamente dentro del `submit` y sin `await` intermedios.
- **Codificación**: `&`, `#`, `+`, `%`, emojis y saltos de línea. Mitigación: un solo `encodeURIComponent` sobre el mensaje completo y tests con esos símbolos.
- **Preselección con el mismo valor**: un signal con el mismo valor no notifica. Mitigación: objeto con contador.
- **Reabrir ADR-24**: el test de «tarjetas no enfocables» y el e2e de Servicios fallarán y hay que reescribirlos.
- **Foco al primer inválido**: con `OnPush` el DOM se actualiza después; se resuelve por el orden de controles y el id, no leyendo `aria-invalid`.
- **`<select>` con ids de Angular**: usar `[value]` con ids de cadena; opción inicial `value=""` válida solo como «sin seleccionar».
- **Textos propuestos** sin validar por el usuario.

## Decisiones

- **El catálogo se mueve a `core/config/servicios.config.ts`**: fuente única accesible para dos features; coherente con que `core/config` ya guarda datos y configuración. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Preselección por un servicio de `core/` con signal**: más simple que pasar por `app.ts` con inputs/outputs y desacopla ambas features. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Fecha como cadena `AAAA-MM-DD`**: evita desfases UTC y convierte a `DD/MM/AAAA` sin `Date`. _Candidata a ADR → /agents_wiki/front/ADR.md_

## Dudas pendientes

- Ninguna técnica; las de textos y datos reales están en la [especificación](especificacion.md).

## Discrepancias

- Las de la [especificación](especificacion.md): contratacion.md, ADR-24 y plan de Servicios, «Bodas».

## Descartado

- Pasar la preselección por `app.ts`: `app` tendría que mediar con `input()`/`output()` y estado, más código que un servicio con signal.
- Guardar la preselección en `localStorage`: viola la privacidad pedida y no hace falta.
- Una librería de formularios o de teléfonos: dependencias sin necesidad.

## Fuera de alcance

Lo de la [especificación](especificacion.md).
