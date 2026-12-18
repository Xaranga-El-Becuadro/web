---
description: Proceso de contratación de una actuación mediante formulario y WhatsApp, calendario y horas de inicio orientativos, consulta excepcional y datos que se piden
---

# Contratación

- Quien quiere contratar una actuación rellena el formulario de la sección Contacto («¿Montamos una fiesta?») y la web abre WhatsApp con un mensaje ya redactado, en el idioma activo. El visitante revisa el mensaje y lo envía desde WhatsApp; el presupuesto y los detalles se cierran por chat.
- Tras abrir WhatsApp el formulario se vacía, y el botón «Cancelar» lo vacía también sin enviar nada.
- La web no guarda nada: no hay base de datos, y no se envía nada a WhatsApp hasta que el visitante pulsa el botón. Solo consulta la disponibilidad de fechas y horas, sin enviar ningún dato del visitante.
- No se piden apellidos, teléfono ni correo del cliente.

## Datos que pide el formulario

- Nombre (obligatorio, de 2 a 80 caracteres).
- Tipo de evento (obligatorio): los seis [servicios](/agents_wiki/dominio/servicios.md) y «Otros».
- Fecha del evento (obligatoria, desde hoy y en un día que no esté ocupado). Se escribe o se elige en el calendario de disponibilidad.
- Duración (obligatoria): un desplegable de 30 minutos a 5 horas de 10 en 10 minutos, más una última opción «Más de 5 horas», que no se calcula: el aviso pide especificar la duración en observaciones y se consulta por WhatsApp.
- Hora de inicio (obligatoria): se elige en un desplegable con solo las horas compatibles con las actuaciones ya acordadas, cada 10 minutos y agrupadas en madrugada, mañana, tarde y noche. Hasta tener fecha y duración válidas no se puede elegir.
- Localidad (obligatoria, de 2 a 100 caracteres).
- Observaciones (opcional, hasta 500 caracteres; sin ellas el apartado no aparece en el mensaje).

## Calendario de disponibilidad

- Junto al formulario hay un calendario que orienta sobre qué días puede actuar la xaranga, a partir del calendario que ya usan los responsables. Es orientativo y no reserva nada: la disponibilidad se confirma siempre por WhatsApp.
- Cada día aparece como disponible, parcial, ocupado o sin información. Entre una actuación y la siguiente la xaranga necesita 90 minutos (60 de margen más 30 de transporte) por cada lado, y trabaja las 24 horas del día: puede acabar de madrugada o actuar varios días seguidos. Un día es parcial cuando queda alguna hora en que cabe una actuación de media hora y ocupado cuando no queda ninguna.
- Un día ocupado o pasado no se puede elegir, y una fecha ocupada escrita a mano no deja enviar el formulario. Un día sin información sí se puede elegir. Hoy se da por pasado desde las 17:51, porque hace falta una antelación de 6 horas sobre la hora actual y el último inicio posible es a las 23:50.
- Si no se puede consultar la disponibilidad, ningún día aparece como disponible y se puede contratar igualmente.
- Los responsables marcan las actuaciones en su calendario como «Ocupado» y las peticiones aún por confirmar como «Disponible», para que estas últimas no bloqueen el día. Detalle técnico en [calendario de disponibilidad](/agents_wiki/front/calendario.md).

## Horas de inicio

- Al elegir fecha y duración, la web calcula las horas de inicio posibles sin tocar nada del calendario: ofrece solo las que dejan 90 minutos con la actuación anterior y la siguiente (con una actuación de 12:00 a 14:00, una de media hora puede empezar a las 10:00 o a las 15:30, y una de dos horas, a las 08:30 o a las 15:30) y, hoy, solo las que empiezan al menos 6 horas después de la hora actual. Con los cambios de hora de marzo y octubre la duración cuenta en tiempo real.
- Si la hora elegida deja de estar disponible al cambiar la fecha o la duración, se vacía y se avisa. Al elegir una hora, un resumen muestra fecha, inicio, duración y fin (con su fecha si acaba otro día), y una nota recuerda que la disponibilidad es orientativa y está sujeta a confirmación por parte de la xaranga.
- Consulta excepcional: si no hay ninguna hora para esa duración, si la duración pasa de 5 horas o si no se puede comprobar la disponibilidad, el visitante contacta por WhatsApp igualmente. Para las dos primeras hay un botón «Consultar por WhatsApp» que solo pide nombre, tipo de evento, fecha y localidad; para la tercera la hora se escribe a mano y el mensaje sale con el motivo.

## Mensaje

- Saludo, petición de presupuesto, una línea por dato con su emoji (nombre, evento, fecha, localidad, hora de inicio, duración y finalización con fecha y hora), la línea «Consulta excepcional» con su motivo (sin horarios disponibles, no se ha podido comprobar o más de 5 horas) si corresponde, las observaciones si las hay y una despedida. Los textos están en los ficheros de traducción de los dos idiomas, la fecha sale como `DD/MM/AAAA` y la duración como «2 h 30 min». «Por determinar» solo aparece en una consulta excepcional que no tiene hora o duración, y entonces no hay finalización.

## Estado

- El mensaje se envía al WhatsApp de la xaranga (+34 681 89 48 26, configurado en `core/config/contacto.config.ts`). Si el teléfono estuviera vacío o no fuera válido, enviar un formulario válido no abre nada y muestra un aviso. Los tests sustituyen el teléfono para no depender del real.
- Los textos de errores, avisos, opciones y botones son propuestos y están pendientes de validar. La política de privacidad tampoco existe todavía.
- Contexto técnico en ADR-03 y ADR-35 de [ADR.md](/agents_wiki/front/ADR.md).
