---
type: plan
description: Cómo cambia la sección Contacto: duración en horas y minutos, desplegable de horas por franjas, resumen, avisos, consulta excepcional por WhatsApp y calendario con hoy pasado, en móvil y escritorio.
sources:
  - resource: ../diseno.md
---

# Diseño web: horarios disponibles

Cambios visibles en la sección Contacto, que mantiene su estructura: calendario a la izquierda y formulario a la derecha en `lg`, y vertical en móvil.

## Intención

Que elegir fecha, duración y hora sea un camino claro y sin ruido, con mensajes cuando no hay horas o no se puede comprobar, y que nunca se bloquee al cliente: siempre queda la consulta por WhatsApp.

## Contexto

- Sección actual: [calendario](/agents_wiki/front/calendario.md) y `src/app/features/contacto/contacto.html`; formulario sobre fondo verde con `c-input--on-accent`, `c-select--on-accent`, errores con icono y texto, y botones `c-button--on-accent`.
- Sistema de diseño y accesibilidad existentes: [diseño](/agents_wiki/front/diseno.md).

## Pantallas

**Contacto (formulario)**, en este orden: nombre, tipo de evento, **fecha**, **duración**, **hora de inicio**, localidad, observaciones.
- **Duración:** un grupo con una leyenda «Duración» y dos controles en una fila (también en móvil): «Horas» (campo numérico 0–24, `inputmode="numeric"`) y «Minutos» (selector 00, 10, …, 50). Error de duración mínima de 30 min o de más de 24 h. Con más de 24 h aparece el aviso «¿Más de 24 h? Escríbenos por WhatsApp» con un botón secundario «Consultar por WhatsApp».
- **Hora de inicio:** `select` con una primera opción «Elige una hora», deshabilitado hasta tener fecha y duración válidas, con un texto de ayuda («Elige primero fecha y duración»). Las opciones van en `optgroup` Madrugada, Mañana, Tarde y Noche (`00:00–05:50`, `06:00–11:50`, `12:00–19:50`, `20:00–23:50`), cada 10 minutos, solo las disponibles. Mientras carga muestra «Buscando horas…» (`aria-live="polite"`) y al terminar el número de horas encontradas.
- **Cambio que invalida la hora:** si la hora elegida deja de estar disponible se vacía y un mensaje `role="status"` lo explica.
- **Sin horas:** mensaje «No tenemos horarios disponibles para la duración seleccionada. Contacta con nosotros y estudiaremos otras posibilidades.» con el botón «Consultar por WhatsApp». Distinto del caso de una fecha `ocupado`, que no se puede elegir.
- **Sin poder comprobar** (API caída o fecha `desconocida`): aviso «No podemos comprobar la disponibilidad ahora» y la hora pasa a un campo de hora (`type="time"`, paso de 10 min) escrito a mano; el formulario sigue operativo.
- **Resumen** (`role="status"`, tras elegir hora): lista «Fecha · Hora de inicio · Duración · Finalización», con la fecha de fin si es otro día (p. ej. «17 de marzo de 2027 a las 01:30»).
- **Nota discreta** bajo el resumen: «La disponibilidad es orientativa y está sujeta a confirmación por parte de la xaranga.»
- **Botones:** «Enviar por WhatsApp» (válido solo con todo correcto) y «Cancelar» sin cambios; el botón de consulta excepcional exige nombre, tipo, fecha y localidad válidos y abre WhatsApp con la línea «Consulta excepcional: …».

**Calendario:** los estados, la leyenda y la navegación no cambian. `parcial` sigue siendo seleccionable y `ocupado` y `pasado`, no. Hoy se pinta `pasado` cuando ya no quedan inicios por la antelación (hacia las 17:50).

**Mensaje de WhatsApp:** añade «Hora de inicio», «Duración» (p. ej. «2 h 30 min») y «Finalización» (`DD/MM/AAAA HH:mm`), y la línea «Consulta excepcional: sin horarios disponibles / no se ha podido comprobar / más de 24 horas» cuando corresponde.

## Navegación

- Sin cambios: la sección sigue sin entrada de menú. Teclado: orden de tabulación fecha → horas → minutos → hora; el foco no salta al recalcular; los avisos se anuncian con `aria-live`/`role="status"`; los errores siguen el patrón de icono y texto actual.
- Responsive: en móvil todo en una columna con el calendario primero; «Horas» y «Minutos» siempre en la misma fila; el desplegable de horas a ancho completo.

## Decisiones

- **Duración con dos controles en una fila**: cabe en móvil y deja ver el total sin abrir un selector largo.
- **Hora en `select` nativo con `optgroup`**: máximo de accesibilidad y funciona bien en móvil; son 144 opciones como mucho.
- **Resumen y nota orientativa visibles, texto discreto**: informa sin recargar la sección.
- **Hora a mano solo cuando no se puede comprobar**: mantiene el formulario operativo sin saltarse la comprobación cuando sí hay datos.
- **Hoy `pasado` por antelación**: coherente con los demás días no elegibles. _Candidata a ADR → /agents_wiki/front/ADR.md_

## Dudas pendientes

- Textos definitivos de los avisos y de la leyenda en `es` y `ca` (se redactan al implementar y se revisan).
- Revisar la altura reservada del calendario (`contacto__calendario-reserva`) con el formulario nuevo.

## Discrepancias

- Cambia el orden de campos respecto a la pantalla actual (`localidad` pasa tras `hora`) y la hora pasa de opcional libre a obligatoria; afecta a [contratación](/agents_wiki/dominio/contratacion.md) y a `contacto.html`.

## Descartado

- Selector nativo `type="time"` como campo principal: no puede ofrecer solo las horas disponibles.
- Un modal o paso aparte para la hora: añade fricción.
- Mostrar las horas ocupadas o su motivo: no se expone ningún dato de las actuaciones.

## Fuera de alcance

- Nuevos estados visuales del calendario, entrada de menú propia y cambios en otras secciones.
