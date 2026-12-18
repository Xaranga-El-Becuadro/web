---
type: plan
description: Qué implica ampliar el calendario con horas de inicio por duración: estado actual del Worker y del formulario, datos, flujos, límites técnicos (CPU, caché, cambio de hora) y riesgos.
sources:
  - resource: especificacion.md
---

# Análisis: horarios disponibles

Qué cambia en el Worker `web-calendar` y en el formulario de Contacto para calcular y mostrar las horas de inicio compatibles con la duración pedida.

## Intención

La especificación fija las reglas de negocio; este análisis recoge cómo es hoy el sistema, qué piezas cambian y qué puede salir mal, para que el diseño no empiece de cero ni rompa lo que ya funciona (los tres Workers, el calendario mensual y el formulario).

## Contexto

- Especificación: [especificacion.md](especificacion.md). Wiki: [calendario](/agents_wiki/front/calendario.md), [contratación](/agents_wiki/dominio/contratacion.md), [ADR](/agents_wiki/front/ADR.md) (ADR-35 a ADR-38).
- Código leído: `workers/calendar/` (`index.ts`, `disponibilidad.ts`, `google-calendar.ts`, `zona-horaria.ts` y sus tests) y `src/app/features/contacto/` (`contacto.ts`, `contacto.html`, `contacto.data.ts`, `contacto.model.ts`, `servicios/disponibilidad.ts`, `servicios/whatsapp.ts`).
- La wiki y el código coinciden en lo relevante; no se ha encontrado ninguna contradicción.

## Situación actual

**Worker**
- `index.ts` atiende solo `GET /disponibilidad?mes=AAAA-MM`: valida el mes, busca en `caches.default` (clave solo con `mes`), consulta Google si no está, y guarda el cuerpo ya calculado 5 minutos. Tiene memoria de errores de 30 s y reutiliza consultas en vuelo por mes.
- `google-calendar.ts` pide `freeBusy` de un mes: desde las 00:00 del día anterior al primero hasta las 00:00 del día posterior al último, y devuelve `Bloque[]` (`inicio`, `fin` en ms). Un error de Google nunca es «libre».
- `disponibilidad.ts` (`calcularMes`) reparte los bloques por día, amplía cada tramo 60 min, funde solapes y mira si queda un hueco de 30 min; trata aparte el corte de las 06:00, los fines a medianoche y los días intermedios. No conoce horas de inicio ni duraciones.
- `zona-horaria.ts` ofrece `fechaLocal`, `minutosDelDia`, `inicioDelDia`, `sumarDias`, `duracionDelDia` y `diasDelMes`, todos con `Intl.DateTimeFormat`.

**Angular**
- `contacto.model.ts`: `hora` es `HH:mm` o vacía; `duracion` es `DuracionId` (`por-determinar|1h|…|mas-4h`), con `DURACIONES` en `contacto.data.ts`. `ORDEN_CAMPOS` pone `hora` antes de `duracion`, después de `localidad`.
- `servicios/disponibilidad.ts` pide un mes por petición (espera máxima 8 s, validación estricta de la forma, sin repeticiones) y `estadoDeFecha` da `desconocido` si el mes no está cargado.
- `contacto.ts` es dueño de la fecha: el calendario y el campo se sincronizan, y `fechaDisponible` solo invalida con `ocupado`.
- `servicios/whatsapp.ts` construye el mensaje con hora y duración traducidas; sin hora escribe «Por determinar».

## Datos y entidades implicados

- **Bloque ocupado** `{inicio, fin}` en ms (ya existe): único dato que sale de Google, solo interno.
- **Reglas** (nuevas, `workers/calendar/reglas.ts`): duración mínima, paso, duración máxima automática, margen, transporte, separación (= margen + transporte), antelación y meses futuros; copia para el cliente en `core/config/disponibilidad.config.ts`.
- **Candidato**: hora de inicio de la fecha, cada 10 min, con su instante real. **Bloque ampliado**: `[inicio − separación, fin + separación)`.
- **Respuesta de `/horarios`**: `{ fecha, duracion, horariosDisponibles: ["HH:mm", …] }`.
- **Solicitud** (Angular): sustituye `duracion: DuracionId` por una duración en minutos (horas + minutos en el formulario), mantiene `hora` y deriva el fin; añade el motivo de una consulta excepcional (`sin-horas`, `sin-comprobar`, `mas-24h`) o ninguno.

## Flujos y casos de uso

1. **Normal:** el cliente elige una fecha (`disponible` o `parcial`) y una duración válida; la web pide `/horarios` y rellena el desplegable; elige hora y el resumen muestra el fin.
2. **Sin hueco:** fecha `parcial` pero sin horas para esa duración: mensaje informativo y consulta manual por WhatsApp. Una fecha `ocupado` no se puede elegir.
3. **Cambio de duración o fecha:** se recalculan las horas y se conserva la elegida solo si sigue en la lista.
4. **API caída o fecha `desconocida`:** aviso y hora escrita a mano; el mensaje lleva «Consulta excepcional: no se ha podido comprobar».
5. **Más de 24 h:** aviso con botón de WhatsApp; mensaje con «Consulta excepcional: más de 24 horas».
6. **Hoy por la tarde:** con 6 h de antelación, a partir de las 17:50 (23:50 − 6 h) hoy no tiene inicios válidos y el cliente lo pinta `pasado`; los inicios de madrugada son de la fecha de mañana.
7. **Cruce de medianoche, mes, año o cambio de hora:** la actuación pertenece a su fecha de inicio; los bloques de los días vecinos se tienen en cuenta.

## Restricciones

- Sin Worker nuevo, sin credenciales nuevas, sin tocar Google Calendar y sin base de datos.
- `/workers` no importa de `src/` y a la inversa: las reglas del cliente son una copia con test de paridad.
- CPU del Worker: el plan gratuito limita a unos 10 ms por petición. Calcular el mes con `Intl.DateTimeFormat` por cada candidato (31 días × 144 candidatos) puede pasarse; hay que calcular los candidatos por desplazamientos desde `inicioDelDia` y usar `Intl` solo en los límites de día.
- Compatibilidad: el contrato de `/disponibilidad` no cambia; el mock de desarrollo y `npm start` siguen sin credenciales.
- No más de 12 meses de ventana ni de 24 h de duración automática.

## Riesgos

- **Estado mensual distinto del desplegable:** si el mes y las horas usan código distinto. Mitigación: una única función de horas válidas de la que se deriva el estado (disponible si todas valen, parcial si alguna vale para 30 min, ocupado si ninguna).
- **Cambio de hora:** candidatos con etiquetas repetidas en octubre o saltos en marzo. Mitigación: generar por tiempo real desde la medianoche local, descartar etiquetas repetidas y no ofrecer las inexistentes.
- **Ventana de `freeBusy`:** un candidato de la fecha `D` llega hasta `D + 48 h`; los bloques que importan están en `(D − 90 min, D + 48 h + 90 min)`. Una consulta mensual ampliada (`primero − 1 día` a `último + 3 días`) cubre cualquier fecha del mes y permite compartir caché.
- **Privacidad de la caché:** hoy se guarda el cuerpo público ya calculado; compartir caché de intervalos obligaría a guardar horas privadas en `caches.default` (solo accesible por el Worker) o a guardarlas en memoria del isolate (más consultas a Google). Se decide en el diseño.
- **Cabeceras de caché de `/horarios`:** la antelación depende de «ahora»; una respuesta pública de 5 minutos puede ofrecer una hora que ya no cumple. Se decide en el diseño.
- **Reloj del cliente:** el cliente usa su reloj para pintar «hoy» como `pasado`; el Worker es quien aplica la antelación a las horas.
- **Recurrentes y día completo:** `freeBusy` los expande (según la documentación) pero falta comprobarlo con el calendario real.
- **Tests existentes:** `disponibilidad.spec.ts` e `index.spec.ts` asumen 60 min y corte a las 06:00; hay que reescribirlos y añadir los casos de cambio de hora, medianoche y varios días.
- **Formulario:** cambia el orden (fecha → duración → hora), desaparecen `DuracionId` y sus traducciones, y `contacto.spec.ts` y `whatsapp.spec.ts` dependen de ello.

## Decisiones

- **Estado diario derivado del conjunto de horas válidas de 30 min**: garantiza que mes y desplegable no se contradigan. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Candidatos por tiempo real, sin `Intl` por candidato**: respeta el límite de CPU y resuelve el cambio de hora. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Consulta mensual ampliada y compartida** (`primero − 1 día` a `último + 3 días`) como base de `/disponibilidad` y `/horarios`: una sola fuente evita incoherencias y reduce consultas a Google.
- **Aplicar el margen una sola vez**, ampliando los bloques y comparando candidatos sin margen: evita duplicarlo.
- **La fecha de una actuación es la de su inicio**: simplifica los cruces de medianoche, de mes y de año.
- **Antelación**: un inicio vale si es mayor o igual que `ahora + 6 h`; «desde las 18:00» de la especificación es, exactamente, cuando `ahora + 6 h` supera las 23:50.

## Dudas pendientes

- Dónde se guardan los intervalos compartidos (caché del Worker o memoria del isolate) y qué cabeceras de caché lleva `/horarios`.
- Valor del debounce, tipo y `step` del campo de hora a mano, y textos exactos de los avisos en `es` y `ca`.
- Comportamiento de `freeBusy` con eventos recurrentes y de día completo en la cuenta real.

## Discrepancias

- Las de la especificación sobre ADR-36, calendario.md y contratación.md, sin cambios.
- `calcularMes` (por meses y días) no sirve para horas: se sustituye por un cálculo común de horas válidas; afecta a `workers/calendar/disponibilidad.ts` y a sus tests.

## Descartado

- Probar cada candidato con `Intl` y recorrer cada bloque: no cabe en el límite de CPU.
- Una caché por cada duración y fecha: multiplica entradas sin ahorrar consultas a Google.
- Reutilizar `calcularMes` ampliándolo: mezcla la lógica de días y de horas y mantiene el corte de las 06:00.

## Fuera de alcance

- Nada que no esté en la especificación: reservas, escritura en Google Calendar, geolocalización, cambios de SEO o autenticación, y commits, push o despliegues.
