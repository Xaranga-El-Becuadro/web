---
type: plan
description: Fase 3. Lógica de Angular: configuración, modelo sin DuracionId, servicio de horarios con mock, utilidades de fin y franjas, validadores y mensaje de WhatsApp.
sources:
  - resource: tareas-002.md
---

# Tareas · Fase 3: servicios y lógica de Angular

Implementa los servicios, el modelo, las utilidades y el mensaje de WhatsApp del [diseño](diseno.md), sin tocar aún las plantillas.

## Intención

Dejar la lógica del cliente probada y desacoplada de la plantilla: qué se pide a la API, cómo se valida y cómo se calcula el fin, para que la fase 4 solo tenga que montarla.

## Contexto

- Cadena: [fase 2](tareas-002.md), [diseño](diseno.md), [diseño web](diseno/diseno-web.md). Wiki: [datos](/agents_wiki/front/datos.md), [arquitectura](/agents_wiki/front/arquitectura.md).
- Reglas comunes: las de la fase 1. Antes de escribir Angular, consultar Context7. Los textos van en `es.json` y `ca.json` (fase 4).
- Comandos: `npm test -- --watch=false`, `npm run build`.

## Tareas

- [✅] **11. Configuración y modelo**
  - Archivos: `src/app/core/config/disponibilidad.config.ts`, `src/app/core/config/disponibilidad.config.desarrollo.ts`, `src/app/features/contacto/contacto.model.ts`, `src/app/features/contacto/contacto.data.ts`.
  - Cambio: `urlHorarios` y reexportación de `REGLAS_CLIENTE`; `duracionMin` y `consulta` en `SolicitudContacto`; controles `duracionHoras`, `duracionMinutos` y `hora`; se eliminan `DuracionId` y `DURACIONES`; nuevo orden de `ORDEN_CAMPOS`.
  - Verificación: `npm run build` compila (los usos de lo eliminado se corrigen en las tareas siguientes).

- [✅] **12. Servicio `Horarios` y mock**
  - Archivos: `src/app/features/contacto/servicios/horarios.ts`, `horarios.spec.ts`, `horarios.mock.ts`, `horarios.origen.ts`, `horarios.origen.desarrollo.ts`, `angular.json`.
  - Cambio: `consultar(fecha, duracionMin)` con `HttpClient`, espera de 8 s y validación de la forma exacta de la respuesta; mock determinista; sustitución por `angular.json` como en el mock mensual.
  - Verificación: tests de forma válida, forma inválida (fecha o duración distintas, horas repetidas, no múltiplos de 10, orden), error HTTP, tiempo de espera y cancelación; el build de producción no incluye el mock.

- [✅] **13. Utilidades puras**
  - Archivos: `src/app/features/contacto/contacto.utilidades.ts`, `contacto.utilidades.spec.ts`.
  - Cambio: `finDeActuacion(fecha, hora, minutos)` en tiempo real con `Europe/Madrid`, `agruparHoras(horas)` en Madrugada, Mañana, Tarde y Noche, `formatearDuracion(minutos)` y `sinInicioHoy(ahora)`.
  - Verificación: tests de fin al día siguiente, a medianoche exacta, cambio de mes y de año, cambio de hora de marzo y octubre, límites de franja (05:50/06:00, 11:50/12:00, 19:50/20:00, 23:50) y `sinInicioHoy` en 17:50 y 17:51.

- [✅] **14. Validadores**
  - Archivos: `src/app/features/contacto/contacto.validadores.ts`, `contacto.validadores.spec.ts`.
  - Cambio: `duracionValida` (30–1440, múltiplo de 10; `duracionExcesiva` para más de 24 h) y `horaDisponible` (en la lista, o formato y antelación en el modo manual).
  - Verificación: tests de 29, 30, 1440 y 1450 minutos, hora fuera de lista, hora a mano pasada hoy y hora a mano válida mañana.

- [✅] **15. Mensaje de WhatsApp**
  - Archivos: `src/app/features/contacto/servicios/whatsapp.ts`, `whatsapp.spec.ts`.
  - Cambio: `Hora de inicio`, `Duración`, `Finalización` y la línea `Consulta excepcional: …`; sin `DURACIONES`.
  - Verificación: tests del mensaje en `es` y `ca`, con fin al día siguiente, con cada motivo de consulta excepcional, sin hora y con observaciones.

- [✅] **16. Comprobación de la fase**
  - Archivos: ninguno.
  - Cambio: tests y compilación.
  - Verificación: `npm test -- --watch=false` y `npm run build` terminan en 0 (los tests de plantilla que dependen de la fase 4 se actualizan allí; hasta entonces se marcan solo los que ya no aplican).

## Decisiones

- **Utilidades puras y probadas aparte**: el fin y las franjas se prueban sin plantilla.
- **`DuracionId` se elimina del todo**: evita dos fuentes de duración.

## Documentación

- Nada en esta fase.

## Dudas pendientes

- Nada.

## Discrepancias

- Cambia `SolicitudContacto` respecto a [contratación](/agents_wiki/dominio/contratacion.md).

## Descartado

- Conservar `DuracionId` para compatibilidad: no hay otro consumidor.

## Fuera de alcance

- Plantillas, estilos, textos y wiki.
