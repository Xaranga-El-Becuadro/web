---
description: Proceso de contratación de una actuación mediante formulario y WhatsApp, y datos que se piden
---

# Contratación

- Quien quiere contratar una actuación rellena el formulario de la sección Contacto y la web abre WhatsApp con un mensaje ya redactado. El presupuesto y los detalles se cierran por chat.
- La web no guarda nada: no hay servidor ni base de datos.

## Datos que pide el formulario

- Nombre.
- Apellidos.
- Número de teléfono.
- Fecha del evento.
- Lugar del evento.
- Duración de la actuación.
- Tipo de evento (ver [servicios](/agents_wiki/dominio/servicios.md)).

## Estado

- El formulario actual (`/src/app/features/contacto/`) es provisional y solo tiene nombre y mensaje; faltan los campos de arriba.
- La apertura real de WhatsApp aún no está conectada. El enlace se construye en `servicios/whatsapp.ts`.
- Pendiente: qué campos son obligatorios y el formato del mensaje de WhatsApp.
- Contexto técnico en [ADR-03](/agents_wiki/front/ADR.md).
