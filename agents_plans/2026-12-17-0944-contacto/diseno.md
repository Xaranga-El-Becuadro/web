---
type: plan
description: Diseño técnico de Contacto: catálogo de servicios en core, modelo y datos del formulario, validadores, servicio Whatsapp (mensaje, enlace y apertura), servicio core de preselección, estilos y token nuevos, claves i18n con sus textos propuestos y botón en las tarjetas de servicio.
sources:
  - resource: analisis.md
---

# Diseño: sección Contacto

Cómo se construye el formulario de presupuesto por WhatsApp y la preselección desde las tarjetas de Servicios respetando la arquitectura por capas.

## Intención

Entregar el formulario con la menor cantidad de piezas nuevas, reutilizando el catálogo de servicios, el teléfono de `core/config/`, los componentes CSS y el sistema de i18n, y dejando la lógica de mensaje y de apertura separada del formulario para poder probarla sin abrir el navegador.

## Contexto

Ver [análisis](analisis.md) y [especificación](especificacion.md). Convenciones: componentes standalone con `OnPush`, signals, `inject()`, `@if`/`@for`, ficheros en kebab-case, alias `@core/*`, `@shared/*`, `@features/*`.

## Visión general

Estructura final:

```
core/config/servicios.config.ts      (NUEVO: interfaz Servicio + SERVICIOS, movidos de features/servicio)
core/config/contacto.config.ts       (sin cambios)
core/contratacion/preseleccion-evento.ts (NUEVO: servicio con signal)
features/contacto/
  contacto.ts / .html / .scss / .spec.ts
  contacto.model.ts      (SolicitudContacto, ids, FormularioContacto)
  contacto.data.ts       (DURACIONES, TIPOS_EVENTO)
  contacto.validadores.ts (NUEVO)  + .spec.ts
  servicios/whatsapp.ts + whatsapp.spec.ts
features/servicio/servicio.model.ts   (solo EstiloMusical)
features/servicio/servicio.data.ts    (solo ESTILOS_MUSICALES)
features/servicio/componentes/tarjeta-servicio/ (botón «Solicitar presupuesto»)
```

`contacto.validadores.ts` es una pieza añadida a la estructura prevista para mantener `contacto.ts` pequeño y los validadores probables de forma aislada.

### Catálogo (core)
- `servicios.config.ts` exporta `interface Servicio`, `SERVICIOS` (los seis, `as const satisfies readonly Servicio[]`) y `type ServicioId = (typeof SERVICIOS)[number]['id']`. `servicio.ts`, `tarjeta-servicio.ts` y sus specs importan desde `@core/config/servicios.config`. `servicio.model.ts` conserva `EstiloMusical`; `servicio.data.ts` conserva `ESTILOS_MUSICALES`. Mantiene el comentario de contenido pendiente.

### Modelo y datos de contacto
- `contacto.model.ts`: `TipoEventoId = ServicioId | 'otros'`, `DuracionId`, `SolicitudContacto { nombre; tipoEvento: TipoEventoId; fecha: string /*AAAA-MM-DD*/; localidad; hora: string /*HH:mm o ''*/; duracion: DuracionId; observaciones }`, y el tipo de controles del `FormGroup` tipado (`tipoEvento` y `duracion` como `TipoEventoId | ''` y `DuracionId`).
- `contacto.data.ts`: `DURACIONES` (`{id, clave}` con `contacto.duraciones.<id>`), `TIPO_EVENTO_OTROS` (`{id:'otros', clave:'contacto.tiposEvento.otros'}`) y `TIPOS_EVENTO` = `[...SERVICIOS.map(s => ({id: s.id, clave: s.claveNombre})), TIPO_EVENTO_OTROS]`, `LIMITES` (nombre 2–80, localidad 2–100, observaciones 500).

### Validadores (`contacto.validadores.ts`)
- `textoRequerido(min, max)`: errores `requerido` (vacío), `soloEspacios` (no vacío y vacío tras `trim`), `longitudMinima {min}` y `longitudMaxima {max}` sobre el valor recortado.
- `fechaDesdeHoy(hoy = hoyLocal)`: errores `fechaInvalida` (no coincide con `AAAA-MM-DD` o no es un día real, comprobado con componentes, sin `Date` UTC) y `fechaPasada` (cadena anterior a la de hoy). Vacía → `requerido` lo resuelve `Validators.required`.
- `opcionDe(ids)`: error `opcionInvalida` si el valor no está en la lista (vacío lo cubre `required`).
- `hoyLocal(ahora = new Date())`: devuelve `AAAA-MM-DD` con `getFullYear/getMonth/getDate` locales. Se usa para el atributo `min` y para el validador (se evalúa en cada validación, así que no queda obsoleto pasada la medianoche).
- `Validators.maxLength(500)` en observaciones, más el atributo `maxlength="500"`.

### Servicio `Whatsapp` (`servicios/whatsapp.ts`)
- `normalizar(solicitud)`: recorta textos, observaciones, y devuelve la solicitud limpia.
- `construirMensaje(solicitud): string`: con `TranslateService.instant` y claves `contacto.mensaje.*`: líneas `[saludo, '', intro, '', nombre, evento, fecha, localidad, hora, duracion]`, y, si hay observaciones, `['', observaciones]`, y `['', despedida]`, unidas con `\n`. `evento` y `duracion` se traducen desde su clave (`TIPOS_EVENTO`, `DURACIONES`); `hora` vacía → `contacto.mensaje.porDeterminar`; fecha → `DD/MM/AAAA` troceando la cadena. Las etiquetas con emoji viven en el JSON.
- `telefonoValido(telefono): boolean`: `^\d{8,15}$`.
- `construirEnlace(telefono, mensaje): string | null`: `null` si el teléfono no es válido; si lo es, `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`. Cambia la firma actual (`SolicitudContacto`) y el test existente se reescribe.
- `abrir(enlace)`: `inject(DOCUMENT).defaultView?.open(enlace, '_blank', 'noopener')`. Es la única operación de navegador y se sustituye (`spyOn`) en los tests.
- El servicio no importa nada de presentación.

### Preselección (core)
- `core/contratacion/preseleccion-evento.ts`: `@Injectable({providedIn:'root'})` con `private _solicitud = signal<{id: ServicioId; n: number} | null>(null)`, `readonly solicitud = this._solicitud.asReadonly()` y `solicitar(id)` que incrementa `n`.
- `Contacto` hace `effect(() => { const s = this.preseleccion.solicitud(); if (s) this.formulario.controls.tipoEvento.setValue(s.id); })`, sin `emitEvent` especial y sin tocar los demás controles.

### Componente `Contacto`
- `formulario = fb.group({ nombre, tipoEvento, fecha, localidad, hora, duracion, observaciones })` con `NonNullableFormBuilder`. Iniciales: `''` salvo `duracion: 'por-determinar'`.
- `fechaMinima = hoyLocal()` para el `min` del `input`.
- `enviar()`: si inválido → `markAllAsTouched()`, `enfocarPrimerInvalido()` y `return`. Si válido → solicitud normalizada → `construirMensaje` → `construirEnlace`; si es `null` → `sinWhatsapp.set(true)`; si no → `abrir(enlace)` sincrónicamente. `sinWhatsapp` se reinicia en cada intento.
- `enfocarPrimerInvalido()`: recorre `ORDEN_CAMPOS` y enfoca `#contacto-<campo>` del primer control inválido (`document.getElementById`).
- `mensajeError(campo): string | null` devuelve la clave y parámetros del primer error si `touched` o el envío fue intentado; la plantilla lo traduce.
- `contador = toSignal(observaciones.valueChanges)` → longitud actual.
- El teléfono se lee de `CONTACTO_CONFIG` (misma fuente que `boton-whatsapp`); sin él, `sinTelefono = !telefonoValido(...)` condiciona el texto informativo.
- No hay `localStorage`, `console` ni peticiones.

### Estilos y tokens
- `_tokens.scss`: `--color-error-on-accent: #8b0000` (candidato: ≈5,9:1 sobre `#20e600` y ≈10:1 sobre blanco; se verifica numéricamente en la tarea y se ajusta si no cumple).
- `_l-section.scss`: `&--accent { background-color: var(--color-bg-accent); color: var(--color-text-inverse); }`.
- `_c-input.scss`, `_c-select.scss`, `_c-textarea.scss`: `&--on-accent` con fondo `--color-white`, texto `--color-black`, borde `--color-black`, foco con outline negro de 3 px y separación de 2 px sin resplandor amarillo, placeholder `--color-neutral-500`→ comprobar contraste (si no llega a 4,5:1 sobre blanco se usa `--color-neutral-700`) y `--invalid` con borde grueso `--color-error-on-accent`.
- `_c-button.scss`: `&--dark { background-color: var(--color-black); border-color: var(--color-black); color: var(--color-white); }` con hover `--color-neutral-800`, `:active` heredado, `:focus-visible` con outline negro de 3 px sobre el verde y separación de 2 px, y sin resplandor.
- `contacto.scss`: solo layout propio (`contacto__layout`, `__texto`, `__formulario`, `__campo`, `__error`, `__contador`, `__aviso`) con tokens. Etiquetas negras, error en `--color-error-on-accent` con negrita y un icono SVG inline de aviso.

### i18n
Claves nuevas en ambos JSON (el bloque `contacto` actual se sustituye; `mensaje` y `enviar` se eliminan). Textos del usuario literales; el resto propuestos y pendientes de validar:

| Clave | es | ca |
|---|---|---|
| `contacto.titulo` | ¿Montamos una fiesta? | Muntem una festa? |
| `contacto.descripcion` | Cuéntanos qué tienes en mente y te prepararemos un presupuesto personalizado sin compromiso. | Conta'ns què tens en ment i et prepararem un pressupost personalitzat sense compromís. |
| `contacto.etiquetas.nombre` | Nombre | Nom |
| `contacto.etiquetas.tipoEvento` | Tipo de evento | Tipus d'esdeveniment |
| `contacto.etiquetas.fecha` | Fecha del evento | Data de l'esdeveniment |
| `contacto.etiquetas.localidad` | Localidad | Localitat |
| `contacto.etiquetas.hora` | Hora de inicio | Hora d'inici |
| `contacto.etiquetas.duracion` | Duración aproximada | Duració aproximada |
| `contacto.etiquetas.observaciones` | Observaciones | Observacions |
| `contacto.placeholders.observaciones` | Cuéntanos cualquier detalle adicional sobre tu evento... | Conta'ns qualsevol detall addicional sobre el teu esdeveniment... |
| `contacto.seleccionar` | Selecciona una opción | Selecciona una opció |
| `contacto.obligatorios` | Los campos marcados con * son obligatorios. | Els camps marcats amb * són obligatoris. |
| `contacto.tiposEvento.otros` | Otros | Altres |
| `contacto.duraciones.por-determinar` | Por determinar | Per determinar |
| `contacto.duraciones.1h` | 1 hora | 1 hora |
| `contacto.duraciones.1h30` | 1 hora y media | 1 hora i mitja |
| `contacto.duraciones.2h` | 2 horas | 2 hores |
| `contacto.duraciones.2h30` | 2 horas y media | 2 hores i mitja |
| `contacto.duraciones.3h` | 3 horas | 3 hores |
| `contacto.duraciones.4h` | 4 horas | 4 hores |
| `contacto.duraciones.mas-4h` | Más de 4 horas | Més de 4 hores |
| `contacto.contador` | {{actual}} / {{max}} caracteres | {{actual}} / {{max}} caràcters |
| `contacto.errores.prefijo` | Error: | Error: |
| `contacto.errores.requerido` | Este campo es obligatorio. | Aquest camp és obligatori. |
| `contacto.errores.longitudMinima` | Escribe al menos {{min}} caracteres. | Escriu almenys {{min}} caràcters. |
| `contacto.errores.longitudMaxima` | No puede superar los {{max}} caracteres. | No pot superar els {{max}} caràcters. |
| `contacto.errores.soloEspacios` | No puede contener solo espacios. | No pot contindre només espais. |
| `contacto.errores.fechaInvalida` | Introduce una fecha válida. | Introdueix una data vàlida. |
| `contacto.errores.fechaPasada` | La fecha no puede ser anterior a hoy. | La data no pot ser anterior a hui. |
| `contacto.errores.opcionInvalida` | Elige una de las opciones de la lista. | Tria una de les opcions de la llista. |
| `contacto.boton` | Solicitar presupuesto por WhatsApp | Sol·licitar pressupost per WhatsApp |
| `contacto.infoWhatsapp` | Se abrirá WhatsApp con tu solicitud preparada para enviar. | S'obrirà WhatsApp amb la teua sol·licitud preparada per a enviar. |
| `contacto.sinWhatsapp` | Ahora mismo no se puede abrir WhatsApp desde la web. Vuelve a intentarlo más tarde. | Ara mateix no es pot obrir WhatsApp des del web. Torna-ho a provar més tard. |
| `contacto.mensaje.saludo` | ¡Hola, Xaranga El Becuadro! 🎺 | Hola, Xaranga El Becuadro! 🎺 |
| `contacto.mensaje.intro` | Me gustaría solicitar un presupuesto para una actuación. | M'agradaria sol·licitar un pressupost per a una actuació. |
| `contacto.mensaje.nombre` | 👤 Nombre: | 👤 Nom: |
| `contacto.mensaje.evento` | 🎉 Evento: | 🎉 Esdeveniment: |
| `contacto.mensaje.fecha` | 📅 Fecha: | 📅 Data: |
| `contacto.mensaje.localidad` | 📍 Localidad: | 📍 Localitat: |
| `contacto.mensaje.hora` | 🕐 Hora de inicio: | 🕐 Hora d'inici: |
| `contacto.mensaje.duracion` | ⏳ Duración: | ⏳ Duració: |
| `contacto.mensaje.observaciones` | 📝 Observaciones: | 📝 Observacions: |
| `contacto.mensaje.porDeterminar` | Por determinar | Per determinar |
| `contacto.mensaje.despedida` | ¡Muchas gracias! | Moltes gràcies! |
| `servicios.solicitar` | Solicitar presupuesto | Sol·licitar pressupost |
| `servicios.solicitarAria` | Solicitar presupuesto para {{servicio}} | Sol·licitar pressupost per a {{servicio}} |

Las claves de duración con dígito se escriben en el JSON como `"1h"`, etc.; la paridad de claves la cubre el test existente.

### Tarjeta de servicio
- `tarjeta-servicio.html`: tras la descripción, `<a class="c-button c-button--secondary tarjeta-servicio__solicitar" href="#contacto" [attr.aria-label]="'servicios.solicitarAria' | translate: {servicio: ...}" (click)="solicitar()">` con el texto `servicios.solicitar`. `solicitar()` llama a `PreseleccionEvento.solicitar(servicio().id)`. El ancla desplaza (scroll suave y `scroll-padding-top`, ADR-01); no hay router.

## Cambios en datos

- Nuevo `servicios.config.ts` (movido, sin cambios de contenido). `servicio.data.ts` y `servicio.model.ts` reducidos a estilos.
- `contacto.model.ts` y `contacto.data.ts` reescritos; `SolicitudContacto` pierde `mensaje`.
- `es.json` y `ca.json`: bloque `contacto` sustituido y claves `servicios.solicitar*` añadidas.
- Tokens: `--color-error-on-accent`.

## Anexos

- [diseno-web](diseno/diseno-web.md)

## Decisiones

- **Catálogo en `core/config/servicios.config.ts`** y **preselección con un servicio de `core/` con signal**: _Candidata a ADR → /agents_wiki/front/ADR.md_ (ver [análisis](analisis.md)).
- **Mensaje en i18n, fecha como cadena, apertura como método propio**: _Candidata a ADR → /agents_wiki/front/ADR.md_. Permite probar sin navegador y respeta la regla de que todo texto visible vive en los JSON.
- **Token `--color-error-on-accent` y modificadores `--on-accent`/`--dark`/`--accent`**: _Candidata a ADR → /agents_wiki/front/ADR.md_. Cumplen AA sin CSS suelto.
- **Botón de tarjeta como enlace `<a href="#contacto">` y no como `<button>`**: es navegación, funciona sin JavaScript para el desplazamiento y reutiliza el scroll del ancla.
- **`duracion` empieza en «Por determinar»**: es opcional y esa opción ya expresa «sin indicar»; evita una opción vacía duplicada.
- **Validación sobre el valor recortado**: así «  ab  » vale 2 caracteres.

## Dudas pendientes

- Validar los textos propuestos de la tabla (errores, aviso, opciones, contador, tarjeta).
- Valor final de `--color-error-on-accent` y del color del placeholder blanco: se confirman midiendo el contraste en la implementación.

## Discrepancias

- Reescribe lo que decían ADR-24 y el diseño de Servicios (tarjetas sin acción); no se tocan los planes anteriores.
- La estructura de ficheros prevista en el encargo se amplía con `contacto.validadores.ts`, `core/contratacion/preseleccion-evento.ts` y `core/config/servicios.config.ts`.

## Descartado

- Validar con patrón de caracteres para nombres y localidades: rechazaría nombres legítimos.
- `<input type="datetime-local">`: no permite hora opcional.
- Mantener `SERVICIOS` en `features/servicio` e importarlo desde contacto: viola ADR-05.

## Fuera de alcance

Lo de la [especificación](especificacion.md).
