---
type: plan
description: Diseño de pantalla del calendario en Contacto: disposición responsive, estados visuales con iconos, accesibilidad por teclado, sincronización con el campo fecha, textos i18n y carga diferida.
sources:
  - resource: ../diseno.md
---

# Diseño web: calendario de disponibilidad

El calendario propio se integra en Contacto, con el formulario a su lado, y comparte la fecha con él.

## Intención

Que el cliente vea de un vistazo qué días hay hueco y elija fecha sin teclearla, sin que la disponibilidad bloquee la carga ni rompa el formulario si el servicio falla.

## Contexto

- `contacto.html`: `section.contacto.l-section--accent` (fondo verde `--color-bg-accent`), con `contacto__layout` (texto + formulario en `2fr 3fr` desde `lg`). El campo `fecha` es `<input type="date">` con `fechaDesdeHoy`.
- Presupuesto de estilos por componente: 4 kB (aviso) y 8 kB (error). Reglas de capas SCSS y BEM: [estilos](/agents_wiki/front/estilos.md). Textos: [i18n](/agents_wiki/front/i18n.md). Las features no se importan entre sí: todo va dentro de `features/contacto/`.

## Pantallas

### Disposición de Contacto

- **Móvil:** título y descripción, después el calendario y por último el formulario (orden del DOM).
- **Escritorio (`lg`):** título y descripción ocupan las dos columnas; debajo, calendario a la izquierda y formulario a la derecha en `minmax(0, 1fr) minmax(0, 1fr)`. Los campos del formulario pasan a una columna dentro de la mitad si no caben dos de al menos 15 rem (`repeat(auto-fit, minmax(15rem, 1fr))`).
- No se crea sección ni entrada de menú.

### Componente `app-calendario` (`features/contacto/calendario/`)

- Tarjeta oscura (`--color-bg-secondary`, texto claro) sobre el verde, con: cabecera (mes y año, botones anterior/siguiente), fila de días (lunes a domingo), cuadrícula de 6 filas fijas (altura estable), leyenda y aviso orientativo permanente.
- Celdas de al menos 44 px. Los días fuera del mes no se pintan (celdas vacías).
- Altura reservada con `min-block-size` en el hueco del `@defer` para evitar saltos de diseño.
- Estados (color de los tokens existentes + forma/icono + texto accesible; sin tokens nuevos):

| Estado | Color | Marca visual | Seleccionable |
|---|---|---|---|
| Disponible | `--color-success` | icono ✓ | Sí |
| Parcial | `--color-warning` | icono ◐ | Sí |
| Ocupado | `--color-error` | icono ✕ | No |
| Seleccionado | `--color-secondary` | fondo relleno y borde grueso | — |
| Pasado | neutro (`--color-neutral-600`) | número tachado | No |
| Desconocido / cargando | neutro | borde discontinuo e icono ? | Sí, con aviso |
| Hoy | — | anillo y etiqueta «hoy» en el nombre accesible | Según estado |

- Debajo de la cuadrícula, una línea con `aria-live="polite"` explica la fecha elegida («15 de marzo de 2027: disponibilidad parcial, se confirmará por WhatsApp») y el estado de carga o error, con botón «Reintentar» si el mes falló.
- Los iconos son SVG en línea, como en el resto de Contacto, con `aria-hidden`.

### Interacción y accesibilidad

- Patrón de cuadrícula: `role="grid"`, filas `role="row"`, celdas `role="gridcell"` con un `<button>` dentro y `tabindex` itinerante (solo la celda activa es tabulable).
- Teclado: flechas mueven por días; `Inicio`/`Fin` a lunes/domingo de la semana; `AvPág`/`RePág` cambian de mes; `Enter`/`Espacio` eligen. Los días ocupados y pasados llevan `aria-disabled="true"` y siguen enfocables para que el lector de pantalla anuncie su estado, pero no se eligen.
- Nombre accesible de cada día: «15 de marzo de 2027, disponible» (con claves de traducción y parámetros); el seleccionado añade `aria-selected`.
- Cambio de mes: se anuncia en la región `aria-live`. Los botones anterior/siguiente se deshabilitan en el mes actual y en el mes +12.
- Foco visible con `--color-focus`; contraste de los estados sobre la tarjeta comprobado en los tests de estilos o a mano según ADR-12.

### Sincronización con el formulario

- `Contacto` es el dueño del estado. `app-calendario` recibe `seleccionada` (`input`, `AAAA-MM-DD` o vacía) y emite `elegida` (`output`). Al elegir, `Contacto` escribe `fecha` y la marca como tocada; al cambiar el campo (teclado o selector nativo), el calendario marca el día y muestra su mes.
- Validador nuevo `fechaDisponible` en `contacto.validadores.ts`: error `fechaOcupada` si el servicio dice `ocupado`; `desconocido` o fuera de ventana nunca invalidan. Se reevalúa con `updateValueAndValidity` cuando llegan datos de ese mes. Se añade a `PRIORIDAD_ERRORES` tras `fechaPasada`.
- Si el campo cae en un mes no cargado, se pide ese mes.
- El resto del formulario (campos, mensaje de WhatsApp, cancelar y vaciado) no cambia; «Cancelar» y el envío también limpian la selección del calendario.

### Datos y peticiones

- `servicios/disponibilidad.ts` guarda un `Map` de meses en un signal (`cargando`, `error` o `listo` con un mapa fecha → estado). Una petición por mes: si está cargando o listo no se repite; si falló se puede reintentar. Una petición abandonada por navegar rápido termina en su propia entrada sin pisar el mes visible; no hace falta cancelarla.
- `HttpClient` con límite de espera de 8 s y validación de la respuesta (solo se aceptan los tres estados y fechas del mes pedido). Cualquier otra cosa cuenta como error.
- El calendario solo pide meses de la ventana (mes actual a +12).

### Carga diferida

- `@defer (on viewport)` con `@placeholder` que reserva la altura. Contacto aprovecha el `prefetch` en reposo para descargar el código antes. Se comprueba en la implementación si la versión de Angular admite un margen de viewport para anticipar la carga.
- Nada se consulta durante el build ni al cargar la página: la petición ocurre al entrar el calendario.

### Textos (i18n, `es` y `ca`)

Claves nuevas bajo `contacto.calendario`: `titulo`, `anterior`, `siguiente`, `meses` (12), `diasSemana` (7 y abreviaturas), `leyenda` y `estados` (disponible, parcial, ocupado, seleccionado, pasado, desconocido), `hoy`, `aviso` (orientativa, sujeta a confirmación), `cargando`, `error`, `reintentar`, `diaAria`, `resumenSeleccion*` y `mesAnunciado`. Más `contacto.errores.fechaOcupada`. Textos propuestos y pendientes de validar, como el resto de Contacto.

### Pruebas de esta parte

Unitarias de la cuadrícula (semana desde lunes, meses de 28/29/30/31 días, febrero de 2028), de navegación entre meses y años, de teclado, del servicio (deduplicación, error, respuesta malformada) y de la sincronización con el formulario. Playwright: calendario encima del formulario en móvil y en dos columnas en escritorio, sin desbordamiento horizontal, con la API simulada. i18n: las claves existen en ambos idiomas.

## Navegación

- No cambia: Contacto sigue siendo el ancla `#contacto`; no hay rutas ni entrada de menú nueva.

## Decisiones

- **Tarjeta oscura con iconos por estado**: el verde «disponible» no se distinguiría sobre el fondo verde de Contacto y el color solo no basta. _Candidata a ADR → /agents_wiki/front/ADR.md_
- **Cuadrícula de 6 filas fijas y altura reservada**: evita saltos de diseño.
- **Días ocupados y pasados enfocables con `aria-disabled`**: el lector de pantalla puede anunciar su estado.
- **`Contacto` es dueño de la fecha; el calendario es un componente controlado**: una sola fuente de verdad y calendario reutilizable.
- **`desconocido` nunca invalida el formulario**: si Google falla, se puede contratar igualmente.
- **Claves de traducción para meses y días**: según la regla del proyecto y la decisión del usuario.

## Dudas pendientes

- Textos exactos de aviso y estados (propuestos, pendientes de validar con el equipo).
- Margen de `@defer (on viewport)`: depende de la versión de Angular.

## Discrepancias

- Ninguna con el diseño; el cambio de la maquetación de `contacto__layout` modifica las notas de [estilos](/agents_wiki/front/estilos.md) sobre Contacto.

## Descartado

- Iframe o librería de calendario: no permiten los estados propios ni la accesibilidad requerida.
- Cancelar peticiones al navegar: el estado por mes ya evita pisar el mes visible y reutiliza lo cargado.
- Rellenar los días del mes anterior y siguiente: añaden botones inútiles.

## Fuera de alcance

- Cambiar el mensaje de WhatsApp o el resto de campos.
- Selección de rangos de fechas.
