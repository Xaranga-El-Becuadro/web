---
description: Proceso de contratación de una actuación mediante formulario y WhatsApp, y datos que se piden
---

# Contratación

- Quien quiere contratar una actuación rellena el formulario de la sección Contacto («¿Montamos una fiesta?») y la web abre WhatsApp con un mensaje ya redactado, en el idioma activo. El visitante revisa el mensaje y lo envía desde WhatsApp; el presupuesto y los detalles se cierran por chat.
- Tras abrir WhatsApp el formulario se vacía, y el botón «Cancelar» lo vacía también sin enviar nada.
- La web no guarda nada: no hay servidor ni base de datos, y no se envía nada a WhatsApp hasta que el visitante pulsa el botón.
- No se piden apellidos, teléfono ni correo del cliente.

## Datos que pide el formulario

- Nombre (obligatorio, de 2 a 80 caracteres).
- Tipo de evento (obligatorio): los seis [servicios](/agents_wiki/dominio/servicios.md) y «Otros».
- Fecha del evento (obligatoria, desde hoy).
- Localidad (obligatoria, de 2 a 100 caracteres).
- Hora de inicio (opcional; sin ella el mensaje dice «Por determinar»).
- Duración aproximada (opcional; por defecto «Por determinar»).
- Observaciones (opcional, hasta 500 caracteres; sin ellas el apartado no aparece en el mensaje).

## Mensaje

- Saludo, petición de presupuesto, una línea por dato con su emoji, las observaciones si las hay y una despedida. Los textos están en los ficheros de traducción de los dos idiomas y la fecha sale como `DD/MM/AAAA`.

## Estado

- El mensaje se envía al WhatsApp de la xaranga (+34 681 89 48 26, configurado en `core/config/contacto.config.ts`). Si el teléfono estuviera vacío o no fuera válido, enviar un formulario válido no abre nada y muestra un aviso. Los tests sustituyen el teléfono para no depender del real.
- Los textos de errores, avisos, opciones y botones son propuestos y están pendientes de validar. La política de privacidad tampoco existe todavía.
- Contexto técnico en [ADR-03](/agents_wiki/front/ADR.md).
