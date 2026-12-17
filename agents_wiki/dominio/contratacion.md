---
description: Proceso de contratación de una actuación mediante formulario y WhatsApp, calendario de disponibilidad orientativo y datos que se piden
---

# Contratación

- Quien quiere contratar una actuación rellena el formulario de la sección Contacto («¿Montamos una fiesta?») y la web abre WhatsApp con un mensaje ya redactado, en el idioma activo. El visitante revisa el mensaje y lo envía desde WhatsApp; el presupuesto y los detalles se cierran por chat.
- Tras abrir WhatsApp el formulario se vacía, y el botón «Cancelar» lo vacía también sin enviar nada.
- La web no guarda nada: no hay base de datos, y no se envía nada a WhatsApp hasta que el visitante pulsa el botón. Solo consulta la disponibilidad de fechas, sin enviar ningún dato del visitante.
- No se piden apellidos, teléfono ni correo del cliente.

## Datos que pide el formulario

- Nombre (obligatorio, de 2 a 80 caracteres).
- Tipo de evento (obligatorio): los seis [servicios](/agents_wiki/dominio/servicios.md) y «Otros».
- Fecha del evento (obligatoria, desde hoy y en un día que no esté ocupado). Se escribe o se elige en el calendario de disponibilidad.
- Localidad (obligatoria, de 2 a 100 caracteres).
- Hora de inicio (opcional; sin ella el mensaje dice «Por determinar»).
- Duración aproximada (opcional; por defecto «Por determinar»).
- Observaciones (opcional, hasta 500 caracteres; sin ellas el apartado no aparece en el mensaje).

## Calendario de disponibilidad

- Junto al formulario hay un calendario que orienta sobre qué días puede actuar la xaranga, a partir del calendario que ya usan los responsables. Es orientativo y no reserva nada: la disponibilidad se confirma siempre por WhatsApp.
- Cada día aparece como disponible, parcial, ocupado o sin información. Es parcial cuando hay una actuación pero queda un hueco libre de al menos media hora, dejando una hora de margen a cada lado de cada actuación. Una actuación que acaba pasadas las seis de la mañana del día siguiente ocupa también ese día.
- Un día ocupado o pasado no se puede elegir, y una fecha ocupada escrita a mano no deja enviar el formulario. Un día sin información sí se puede elegir.
- Si no se puede consultar la disponibilidad, ningún día aparece como disponible y se puede contratar igualmente.
- Los responsables marcan las actuaciones en su calendario como «Ocupado» y las peticiones aún por confirmar como «Disponible», para que estas últimas no bloqueen el día. Detalle técnico en [calendario de disponibilidad](/agents_wiki/front/calendario.md).

## Mensaje

- Saludo, petición de presupuesto, una línea por dato con su emoji, las observaciones si las hay y una despedida. Los textos están en los ficheros de traducción de los dos idiomas y la fecha sale como `DD/MM/AAAA`.

## Estado

- El mensaje se envía al WhatsApp de la xaranga (+34 681 89 48 26, configurado en `core/config/contacto.config.ts`). Si el teléfono estuviera vacío o no fuera válido, enviar un formulario válido no abre nada y muestra un aviso. Los tests sustituyen el teléfono para no depender del real.
- Los textos de errores, avisos, opciones y botones son propuestos y están pendientes de validar. La política de privacidad tampoco existe todavía.
- Contexto técnico en ADR-03 y ADR-35 de [ADR.md](/agents_wiki/front/ADR.md).
