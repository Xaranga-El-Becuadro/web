---
type: plan
description: Horas de inicio disponibles en el formulario de contacto según fecha y duración, calculadas por el Worker web-calendar (GET /horarios) con 90 minutos de separación, 24 horas al día y sin reservas automáticas.
sources:
  - resource: /agents_wiki/front/calendario.md
  - resource: /agents_wiki/dominio/contratacion.md
  - resource: /agents_wiki/front/ADR.md
---

# Especificación: horarios disponibles

El cliente elige fecha, indica la duración y escoge en un desplegable solo las horas de inicio compatibles con las actuaciones que ya hay en Google Calendar. Sigue siendo orientativo: no hay reservas.

## Intención

Hoy el calendario dice si un día está disponible, parcial u ocupado, pero la hora es un campo libre y la duración un selector cerrado («1h … más de 4 h»). El cliente puede pedir una hora que choca con otra actuación y todo se aclara por WhatsApp. Se quiere que la web calcule, con las reglas de la agrupación (60 min de margen más 30 de transporte entre actuaciones, 24 horas al día), qué horas de inicio caben para la duración pedida, sin reservar nada ni exponer datos de las actuaciones.

## Contexto

- Calendario actual, Worker `web-calendar` y formulario: [calendario](/agents_wiki/front/calendario.md), [contratación](/agents_wiki/dominio/contratacion.md), ADR-35 a ADR-38 en [ADR.md](/agents_wiki/front/ADR.md). Plan que los creó: `agents_plans/2026-12-17-2317-calendario-disponibilidad/` (no se toca).
- `GET /disponibilidad?mes=AAAA-MM` devuelve solo `fecha` y `estado`; consulta `freeBusy` un mes por petición, con caché de 5 minutos en `caches.default`. Hoy usa 60 min de margen y corte de madrugada a las 06:00 (`workers/calendar/disponibilidad.ts`).
- `freeBusy` solo da bloques ocupados, sin título ni estado. Los eventos «Mostrar como: Disponible» no bloquean.
- Formulario (`src/app/features/contacto/`): `hora` es `HH:mm` o vacío; `duracion` es `DuracionId` (`por-determinar|1h|…|mas-4h`); el mensaje de WhatsApp pone «Por determinar» sin hora.
- Zona horaria `Europe/Madrid`. Hay tres Workers (`web`, `web-production`, `web-calendar`) y no se crea ninguno nuevo.

## Quién lo usa

- **Clientes** (ayuntamientos, comisiones, particulares, empresas): eligen fecha, duración y hora de inicio compatible.
- **Responsables de la xaranga:** siguen gestionando las actuaciones en Google Calendar; la web se actualiza sola.

## Requisitos

**Reglas de negocio** (en una única configuración del Worker, `workers/calendar/reglas.ts`, con cada valor por separado)
- Duración mínima 30 min. Sin máximo comercial; el cálculo automático llega a 24 h (1440 min).
- Inicios cada 10 minutos, de 00:00 a 23:50 de la fecha elegida.
- Margen entre actuaciones 60 min y transporte 30 min, separados para poder cambiarlos por separado: separación total 90 min, aplicada **una sola vez** por lado.
- Antelación mínima de 6 horas sobre la hora actual, solo para hoy.
- Disponibilidad las 24 horas; se permiten actuaciones que terminen de madrugada o atraviesen varios días.
- Fecha de inicio entre hoy y 12 meses después, en `Europe/Madrid`.
- El cliente solo copia lo que necesita (paso, mínima, máxima, antelación) en `core/config/disponibilidad.config.ts`; un test falla si difieren.

**Algoritmo** (en el Worker)
- Para cada hora candidata `s` de la fecha: `fin = s + duración` en tiempo real. Cada ocupación `[b, f)` se amplía a `[b − 90 min, f + 90 min)`; el candidato vale si `[s, fin)` no se solapa con ninguna ampliada. Tocar el límite exacto es válido.
- Ejemplo obligatorio: actuación 12:00–14:00 → bloqueo 10:30–15:30. De 30 min: 10:00 y 15:30 válidos; 10:10 y 15:20 no. De 2 h: 08:30 y 15:30 válidos; 08:40 no.
- Contempla eventos de día completo, recurrentes, solapados, consecutivos, de varios días, que cruzan medianoche, mes y año, y los de los días anterior y posterior. La consulta a Google cubre desde antes del inicio hasta después del fin más los márgenes; nunca se supone libre lo no consultado.
- Cambio de hora: la duración es tiempo real. En marzo se omiten las horas inexistentes; en octubre solo se ofrece la primera repetición (horario de verano).
- Los eventos «Mostrar como: Disponible» no bloquean.

**Estado diario del calendario mensual** (misma regla que las horas)
- Un día es `disponible` si ninguna ocupación ampliada lo toca, `parcial` si hay alguna hora de inicio válida para 30 min, `ocupado` si no hay ninguna. Sin corte de las 06:00. La antelación no entra en este estado.
- El cliente pinta hoy como `pasado` cuando ya no quedan horas por la antelación (desde las 18:00). Un inicio posterior a medianoche cuenta como la fecha siguiente.

**API** — `GET /horarios?fecha=AAAA-MM-DD&duracion=<minutos>`
- `200 { "fecha", "duracion", "horariosDisponibles": ["08:00", …] }` y nada más: ni nombres, ni ubicaciones, ni horas de las actuaciones, ni ids.
- `fecha` dentro de la ventana y `duracion` entero múltiplo de 10 entre 30 y 1440; si no, `400 { "error": "fecha-invalida" | "duracion-invalida" }` antes de tocar caché o Google.
- Mismas cabeceras, CORS, `503` genérico con `Retry-After` y memoria de errores que `/disponibilidad`. El endpoint mensual no cambia de contrato.
- Caché: los intervalos ocupados se piden a Google una vez y se reutilizan 5 minutos para cualquier duración; ni el mensual ni `/horarios` pueden quedar incoherentes. No se pide a Google por cada cambio de duración.

**Formulario** (orden: fecha → duración → hora; calendario a la izquierda, formulario a la derecha, vertical en móvil)
- Duración: campo numérico de horas (0 a 24) y selector de minutos (0, 10, 20, 30, 40, 50); total entre 30 min y 24 h. Junto a ella, un aviso «¿Más de 24 h? Escríbenos por WhatsApp» con el botón de consulta excepcional.
- Hora de inicio: desplegable con `optgroup` — Madrugada 00:00–05:50, Mañana 06:00–11:50, Tarde 12:00–19:50, Noche 20:00–23:50 —, deshabilitado hasta tener fecha y duración válidas, recalculado al cambiar cualquiera; conserva la selección solo si sigue siendo válida; sin horas pasadas.
- Obligatoria. Desaparecen «por determinar» y «más de 4 h».
- Si la API falla o la fecha está «desconocida»: aviso y campo de hora a mano (`HH:mm`), sin comprobación de huecos.
- Peticiones con debounce y cancelación de las obsoletas, con RxJS y signals existentes; nada en cada pulsación.
- Resumen al elegir hora: fecha, inicio, duración y fin, con la fecha de fin si es otro día.
- Aviso discreto: «La disponibilidad es orientativa y está sujeta a confirmación por parte de la xaranga.»
- Sin horas: «No tenemos horarios disponibles para la duración seleccionada. Contacta con nosotros y estudiaremos otras posibilidades.», con consulta manual por WhatsApp. Se distingue una fecha `ocupado` (no seleccionable) de una `parcial` sin hueco para esa duración.
- Estados visuales del calendario sin cambios; una fecha parcial sigue siendo seleccionable.
- Textos en `es` y `ca`; teclado y lector de pantalla.

**WhatsApp**
- El mensaje añade hora de inicio, duración, fecha y hora de fin, además de lo actual. La consulta excepcional (sin horas, no comprobado, más de 24 h) lleva la línea extra «Consulta excepcional: …». No se escribe nada en Google Calendar.

**Pruebas y documentación**
- Unitarias, de integración y e2e: duración mínima y paso, separación exacta de 90 min sin márgenes duplicados, eventos antes y después de medianoche, >24 h, cambios de fecha, mes, año y de hora, horas pasadas y antelación, días ocupados y sin hueco, cambio de duración que invalida la hora, errores de Google y de red, caché y concurrencia, mensaje de WhatsApp y privacidad. Los tests actuales siguen pasando.
- Wiki: reglas y configuración de márgenes, algoritmo, contrato de `/horarios`, formulario, caché, límites y despliegue; ADR nuevos y reescritura de ADR-36.

## Criterios de aceptación

- [ ] `/horarios` da exactamente los resultados del ejemplo obligatorio (30 min y 2 h).
- [ ] Ninguna hora devuelta deja menos de 90 min con una actuación; un límite exacto sí es válido.
- [ ] Una actuación que cruza medianoche o abarca varios días se respeta antes y después, también en cambios de mes, año y hora.
- [ ] Duración fuera de 30–1440 o no múltiplo de 10, y fecha fuera de ventana, devuelven `400` sin consultar a Google.
- [ ] El calendario mensual y el desplegable nunca se contradicen: un día `parcial` tiene alguna hora para 30 min.
- [ ] El selector se deshabilita sin fecha y duración válidas, se recalcula, conserva la hora válida y descarta la inválida.
- [ ] Con 6 h de antelación, hoy no ofrece horas antes de ese margen y se pinta `pasado` desde las 18:00.
- [ ] Con la API caída el formulario sigue operativo con hora a mano y ningún día sale «disponible».
- [ ] La respuesta de `/horarios` no contiene datos privados; el mensaje de WhatsApp incluye inicio, duración y fin, y distingue la consulta excepcional.
- [ ] `npm start`, `npm run build`, `npm test`, `npm run test:worker`, `npm run test:seo` y los e2e siguen pasando; los otros dos Workers no cambian.

## Decisiones

- **Una sola regla para mes y horas**: dos cálculos distintos darían días `parcial` sin horas. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Margen y transporte separados, 90 min aplicados una vez por lado**: se pueden cambiar por separado y no se duplican al comparar. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Tope automático de 24 h**: acota el cálculo y la ventana a Google; lo que lo supera se pide por WhatsApp.
- **Duración en horas (0–24) y minutos de 10 en 10**: inicio y fin caen siempre en la rejilla de 10.
- **Hora obligatoria, con hora a mano si falla la API**: el formulario no queda bloqueado; el cálculo de huecos solo se salta cuando no hay datos.
- **Antelación de 6 h, solo hoy**: da tiempo a confirmar; hoy pasa a `pasado` desde las 18:00 y un inicio tras medianoche es de la fecha siguiente. El Worker aplica la antelación en `/horarios`; el cliente pinta hoy.
- **Tiempo real y primera repetición en octubre**: evita finales erróneos y ambigüedades en los cambios de hora.
- **Pendientes «Mostrar como: Disponible» no bloquean**: se mantiene la convención de ADR-36.
- **Privacidad aceptada**: la lista de horas deja deducir huecos, pero no hay datos de las actuaciones. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Caché de 5 minutos de los intervalos ocupados**: misma frescura que el mensual, sin llamar a Google por cada cambio de duración.
- **El Worker manda, el cliente copia, con test de paridad**: Angular no puede importar de `/workers`. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Consulta excepcional con una línea extra en el mismo mensaje**: un solo formato de WhatsApp.

## Dudas pendientes

- Comportamiento de `freeBusy` con eventos recurrentes y de día completo en la cuenta real (ya pendiente en el plan del calendario).
- Ventana exacta de consulta a Google y granularidad de la caché de intervalos: se decide en el análisis y el diseño.
- Valor del debounce y `step` del campo de hora a mano: se deciden en el diseño.

## Discrepancias

- ADR-36 y [calendario](/agents_wiki/front/calendario.md): fijan 60 min de margen y corte a las 06:00; este plan usa 90 min y 24 h sin corte. Afecta a ADR-36, a «Reglas de negocio» de calendario.md y a `workers/calendar/disponibilidad.ts`.
- [contratación](/agents_wiki/dominio/contratacion.md) y `contacto.model.ts`: hora opcional y duración cerrada; aquí hora obligatoria y duración libre.

## Descartado

- Reservas automáticas o escribir en Google Calendar: la web es solo de consulta.
- Mapas o geolocalización para el transporte: es una estimación fija de 30 min.
- Un Worker nuevo: se amplía `web-calendar`.
- Duración automática ilimitada: tope de 24 h para evitar cálculos abusivos.
- Ocultar las horas en franjas (mañana/tarde/noche): el desplegable de horas concretas es lo pedido.
- Que la API exponga las reglas, y un JSON compartido entre Worker y Angular: rompen la independencia de `/workers` o añaden una petición previa.
- Antelaciones de 2 h y de 24 h, y reloj de pared para la duración.

## Fuera de alcance

- Reservas, pagos o confirmación automática.
- Cambios en SEO, autenticación o en `web` y `web-production`.
- Contratar servicios o modificar credenciales o Google Calendar.
- Cálculo automático de más de 24 h.
- Commits, merges, push y despliegues.
