---
type: plan
description: Fase 4. Interfaz de Contacto: formulario con duración, desplegable de horas por franjas, resumen y avisos, consulta excepcional, calendario con hoy pasado, textos es/ca y pruebas e2e.
sources:
  - resource: tareas-003.md
---

# Tareas · Fase 4: interfaz de Contacto

Monta en `src/app/features/contacto/` la pantalla de [diseno-web.md](diseno/diseno-web.md) sobre la lógica de la fase 3.

## Intención

Que el cliente elija fecha, duración y hora sin ruido, con avisos claros cuando no hay horas o no se puede comprobar, y que el formulario nunca quede bloqueado.

## Contexto

- Cadena: [fase 3](tareas-003.md), [diseño web](diseno/diseno-web.md), [diseño](diseno.md). Wiki: [diseño](/agents_wiki/front/diseno.md), [estilos](/agents_wiki/front/estilos.md), [i18n](/agents_wiki/front/i18n.md).
- Reglas comunes: las de la fase 1. SCSS en las seis capas con BEM y tokens (ver [estilos](/agents_wiki/front/estilos.md)); textos siempre con ngx-translate.
- Comandos: `npm test -- --watch=false`, `npm run build`, `npx playwright test e2e/calendario.spec.ts e2e/horarios.spec.ts --project=chromium`.

## Tareas

- [✅] **17. Lógica reactiva de `Contacto`**
  - Archivos: `src/app/features/contacto/contacto.ts`, `contacto.spec.ts`.
  - Cambio: `clave` computada; `toObservable` con `debounceTime(400)`, `distinctUntilChanged` y `switchMap`; señales de horas agrupadas, estado de carga y modo manual; conservar o vaciar la hora con aviso; botón de consulta excepcional con sus motivos y su validación (nombre, tipo, fecha y localidad).
  - Verificación: tests de: sin petición con fecha o duración inválidas; una sola petición con varias pulsaciones; respuesta obsoleta descartada; conserva la hora si sigue válida y la vacía si no; `error` y fecha `desconocida` activan la hora a mano; sin horas muestra el mensaje y la consulta; más de 24 h; cancelar y enviar vacían todo.

- [✅] **18. Plantilla y estilos**
  - Archivos: `src/app/features/contacto/contacto.html`, `contacto.scss`.
  - Cambio: orden nombre, tipo, fecha, duración, hora, localidad, observaciones; grupo de duración con horas y minutos en una fila; `select` de hora con `optgroup`, ayuda, estado de carga, resumen, nota orientativa y avisos con `aria-live`/`role="status"`; hora a mano; botón de consulta. Alturas del hueco reservado del calendario revisadas.
  - Verificación: sin scroll horizontal de 320 a 1920 px; teclado completo; contraste AA en las zonas nuevas.

- [✅] **19. Hoy como `pasado`**
  - Archivos: `src/app/features/contacto/calendario/calendario.ts`, `calendario.utilidades.ts` y sus tests.
  - Cambio: el día de hoy se pinta y se trata como `pasado` cuando `sinInicioHoy(ahora)`; el resto de estados no cambia.
  - Verificación: tests a las 17:50 y 17:51 y en el cambio de día.

- [✅] **20. Textos `es` y `ca`**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: claves `contacto.duracion.*`, `contacto.hora.*`, `contacto.resumen.*`, `contacto.aviso.*` y `contacto.mensaje.*` nuevas; se eliminan `contacto.duraciones.*`.
  - Verificación: las dos lenguas tienen las mismas claves y ninguna sin usar; el test de i18n existente pasa.

- [✅] **21. Pruebas e2e**
  - Archivos: `e2e/horarios.spec.ts`, `e2e/calendario.spec.ts`.
  - Cambio: con los datos de prueba (mock) y en los anchos del proyecto: orden fecha → duración → hora, hora deshabilitada hasta tener fecha y duración válidas, recálculo al cambiar la duración, resumen con fin al día siguiente, sin horas, modo manual con `?disponibilidad=error`, en `es` y `ca`, y la altura reservada del calendario.
  - Verificación: `npx playwright test e2e/calendario.spec.ts e2e/horarios.spec.ts --project=chromium` pasa.

- [✅] **22. Comprobación de la fase**
  - Archivos: ninguno.
  - Cambio: tests, compilación y formato.
  - Verificación: `npm test -- --watch=false`, `npm run build`, `npm run build:prod` y `npx prettier --check` en los ficheros tocados terminan en 0; los e2e de Contacto, Servicios y Galería pasan en chromium.

## Decisiones

- **Debounce de 400 ms y `step` de 600 s**: propuestas técnicas del diseño, cambiables sin replanificar.
- **El botón de consulta excepcional es secundario**: el camino principal es el envío normal.

## Documentación

- Nada en esta fase.

## Dudas pendientes

- Textos definitivos de avisos y leyendas: se revisan con el responsable al terminar la fase.

## Discrepancias

- Cambia el orden de campos respecto a la pantalla actual y la hora pasa a obligatoria.

## Descartado

- Un modal o paso aparte para la hora: añade fricción.

## Fuera de alcance

- La wiki, el Worker y los otros dos Workers.
