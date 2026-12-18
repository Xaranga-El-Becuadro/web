---
type: plan
description: Cómo se calculan y sirven las horas de inicio (reglas.ts, horarios.ts, GET /horarios, caché interna de intervalos) y cómo cambia el formulario de Contacto, el servicio de horarios, la validación y el mensaje de WhatsApp.
sources:
  - resource: analisis.md
---

# Diseño: horarios disponibles

Un cálculo único de horas válidas en el Worker `web-calendar`, del que salen el estado de cada día y las horas de `GET /horarios`, y un formulario que pide esas horas con debounce y las muestra en un desplegable.

## Intención

Reglas en un solo sitio, un solo algoritmo para mes y horas (no se pueden contradecir), cálculo barato en CPU y un formulario que sigue funcionando si la API falla. Se reutiliza todo lo existente: credenciales, `freeBusy`, caché, CORS, memoria de errores, signals, RxJS, el calendario y el sistema de diseño.

## Contexto

- [Análisis](analisis.md) y [especificación](especificacion.md). Código: `workers/calendar/` y `src/app/features/contacto/`.
- Límite de CPU del Worker (plan gratuito, unos 10 ms): condiciona el algoritmo.

## Visión general

**Worker (`workers/calendar/`)**
- `reglas.ts` (nuevo): `REGLAS` con `duracionMinimaMin` 30, `pasoMin` 10, `duracionMaximaMin` 1440, `margenMin` 60, `transporteMin` 30, `separacionMin` (= margen + transporte), `antelacionMin` 360 y `mesesFuturos` 12. Cada valor se cambia por separado. Sustituye `ACTUACION_MINIMA_MS`, `MARGEN_MS`, `CORTE_MADRUGADA_MIN` y `MESES_FUTUROS` de `index.ts`.
- `horarios.ts` (nuevo): funciones puras y sin Google.
  - `candidatosDelDia(fecha)`: inicios cada `pasoMin` en tiempo real desde `inicioDelDia(fecha)`, con `{ instante, etiqueta }`. Etiqueta por desplazamiento, sin `Intl` por candidato: solo se mira el desfase al principio y al final del día, y en los días de cambio de hora se busca la transición una vez. En marzo no hay candidatos inexistentes y en octubre cada etiqueta se ofrece una sola vez (la primera, de verano).
  - `ampliarYFundir(bloques)`: cada bloque `[inicio, fin)` pasa a `[inicio − separación, fin + separación)`, se ordena y se funden los solapes. El margen se aplica aquí y no se vuelve a aplicar.
  - `horasValidas(fecha, duracionMin, bloques, ahora?)`: recorre candidatos y bloques con dos punteros (O(candidatos + bloques)); un candidato `[s, s + duración)` vale si no se solapa con ningún bloque ampliado; tocar el límite es válido. Si `ahora` viene (solo `/horarios`), descarta `s < ahora + antelación`.
  - `estadoDelDia(fecha, bloques)`: `disponible` si valen todos los candidatos para 30 min, `parcial` si vale alguno, `ocupado` si ninguno. `calcularMes` se reescribe sobre esta función y sigue exportando `Bloque`, `EstadoDisponibilidad` y `calcularMes`; el contrato de `/disponibilidad` no cambia. Desaparece el corte de las 06:00.
- `google-calendar.ts`: `consultarOcupacion` pasa a pedir el mes ampliado, de `primero − 1 día` a `último + 3 días`, y devuelve los bloques sin cambiar su forma.
- `index.ts`:
  - Dos rutas, `/disponibilidad` y `/horarios`; el resto, `404`.
  - `GET /horarios?fecha=AAAA-MM-DD&duracion=N`: valida `fecha` (formato, fecha real, entre hoy y fin del mes +12) y `duracion` (entero múltiplo de 10 entre 30 y 1440); si no, `400 fecha-invalida` o `duracion-invalida` antes de tocar caché o Google. Responde `{ fecha, duracion, horariosDisponibles }` con `Cache-Control: public, max-age=60`, mismas cabeceras y CORS que el mensual, y `503` con `Retry-After` y la misma memoria de errores si Google falla.
  - **Intervalos compartidos:** los bloques del mes se guardan 5 minutos en `caches.default` bajo una clave interna (`/__bloques?mes=AAAA-MM`) que el Worker nunca sirve (cualquier petición externa a esa ruta da `404`). `/disponibilidad` y `/horarios` leen de ahí; una sola consulta a Google por mes y 5 minutos, compartida (`enVuelo`) entre ambos endpoints. La caché del cuerpo mensual público se mantiene (no depende de «ahora»).
  - Nunca salen bloques, ni horas de actuaciones, ni errores de Google en una respuesta o en los logs.

**Angular (`src/app/`)**
- `core/config/disponibilidad.reglas.ts` (nuevo, sin imports): `REGLAS_CLIENTE` con `pasoMin`, `duracionMinimaMin`, `duracionMaximaMin` y `antelacionMin`; `disponibilidad.config.ts` lo reexporta y añade `urlHorarios`. Un test en el Worker (`reglas.spec.ts`) lee ese fichero como texto y falla si sus números difieren de `REGLAS`.
- `features/contacto/servicios/horarios.ts` (nuevo, `Horarios`): `consultar(fecha, duracionMin)` devuelve un `Observable` de `{ estado: 'cargando' | 'error' | 'listo', horas }`. Pide por `HttpClient`, espera como máximo 8 s y acepta solo la forma exacta (`fecha` y `duracion` iguales a lo pedido, `horas` únicas, ordenadas y en `HH:mm` múltiplo de 10). `horarios.mock.ts` para `npm start`, con la misma sustitución por `angular.json` que el mock mensual.
- `contacto.ts`:
  - Controles `duracionHoras` (0–24), `duracionMinutos` (0, 10, … 50) y `hora`; desaparece `duracion` (`DuracionId` y `DURACIONES`).
  - `clave = computed(...)` con fecha válida y duración válida; `toObservable(clave).pipe(debounceTime(400), distinctUntilChanged(), switchMap(...))` cancela las peticiones obsoletas y no pide con cada pulsación.
  - Una señal de horas agrupadas en Madrugada, Mañana, Tarde y Noche. Si la hora elegida ya no está en la lista, se vacía con un aviso accesible.
  - Estados: `hora` deshabilitada sin clave; con `error` o fecha `desconocida`, `hora` pasa a un `<input type="time" step="600">` con aviso, y solo se exige el formato y que no sea anterior a `ahora + antelación` si es hoy.
  - Resumen: `finDeActuacion(fecha, hora, minutos)` calcula el fin en tiempo real con `Europe/Madrid` (también en días de cambio de hora) y lo muestra con su fecha si es otro día.
- Validadores nuevos: `duracionValida`, `horaDisponible` (hora en la lista, o formato y antelación en el modo manual).
- `servicios/whatsapp.ts`: el mensaje añade `Hora de inicio`, `Duración` (p. ej. «2 h 30 min»), `Finalización` (`DD/MM/AAAA HH:mm`) y, si hay motivo, `Consulta excepcional: <motivo>` (`sin-horas`, `sin-comprobar`, `mas-24h`). Se mantiene `Por determinar` solo para campos no obligatorios.
- Calendario (`calendario/`): hoy se pinta `pasado` cuando `ahora + antelación` supera las 23:50; el resto de estados no cambia.

## Cambios en datos

- `SolicitudContacto`: `duracion: DuracionId` → `duracionMin: number`; `hora` obligatoria salvo consulta excepcional; nuevo `consulta: 'sin-horas' | 'sin-comprobar' | 'mas-24h' | null`.
- Respuesta de `/horarios`: `{ fecha: 'AAAA-MM-DD', duracion: number, horariosDisponibles: ['HH:mm', …] }`.
- Textos nuevos `contacto.duracion.*`, `contacto.hora.*` (grupos y avisos), `contacto.resumen.*`, `contacto.mensaje.*` en `es` y `ca`; se borran `contacto.duraciones.*`.
- Wiki: [calendario](/agents_wiki/front/calendario.md) (reglas, API, caché), [contratación](/agents_wiki/dominio/contratacion.md), [diseno](/agents_wiki/front/diseno.md), [i18n](/agents_wiki/front/i18n.md) y [datos](/agents_wiki/front/datos.md).

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **Intervalos compartidos en `caches.default` con clave interna**: una consulta a Google por mes sirve a los dos endpoints y a todos los isolates; la clave no se sirve. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **`/horarios` con `Cache-Control: public, max-age=60`**: apenas hay desfase con la antelación y se evitan repeticiones al ir y volver entre duraciones.
- **Orden del formulario: nombre, tipo, fecha, duración, hora, localidad, observaciones**: los tres campos de horario quedan seguidos, con el resumen debajo.
- **Consulta excepcional exige nombre, tipo, fecha y localidad válidos**: no hay mensajes vacíos y no se bloquea al cliente con duración o hora imposibles.
- **Propuestas técnicas sin impacto de negocio (se pueden cambiar sin replanificar)**: debounce de 400 ms, espera máxima de 8 s (como el mensual), `step` de 600 s en la hora a mano y mock determinista para `npm start`.

## Dudas pendientes

- Si `tsc -p workers/tsconfig.json` admite el test de paridad leyendo `src/`; si no, se lee como texto.
- Comportamiento de `freeBusy` con eventos recurrentes y de día completo en la cuenta real.
- Revisar las alturas medidas del hueco reservado del calendario (`contacto.scss`, `e2e/calendario.spec.ts`) cuando cambie la altura del formulario.

## Discrepancias

- Las de la especificación y el análisis. Además, `disponibilidad.config.ts` pasa a depender de `disponibilidad.reglas.ts` y `index.ts` deja de definir `MESES_FUTUROS`.

## Descartado

- Guardar los intervalos en memoria del isolate: más consultas a Google y más riesgo de cuota.
- `no-store` en `/horarios`: cada cambio del formulario llegaría al Worker.
- Dejar `localidad` entre fecha y duración: rompe la continuidad del horario.
- Exigir todo el formulario válido para la consulta excepcional: imposible con más de 24 h.

## Fuera de alcance

- Nada que no esté en la especificación y el análisis.
