---
type: plan
description: Fase 3. Endpoint GET /disponibilidad del Worker web-calendar con validación, CORS, caché de 5 minutos, errores controlados y su propio Wrangler, sin tocar los otros dos Workers.
sources:
  - resource: tareas-002.md
---

# Tareas · Fase 3: endpoint y configuración del Worker

Implementa `index.ts` y `wrangler.jsonc` del [diseño](diseno.md).

## Intención

Exponer la disponibilidad como API pública, mínima y cacheada, con límites de entrada claros y fallos que nunca aparezcan como «disponible», y dejarla lista para desplegar sin afectar a la web.

## Contexto

- Reglas comunes en [tareas-001](tareas-001.md); requiere las fases 1 y 2.
- `caches.default` no existe en Node: el manejador recibe la caché por inyección. `workers_dev` y `preview_urls` deben quedar en `false`, sin `routes`.
- Wrangler no debe cambiar el comportamiento de `wrangler.jsonc` ni `wrangler.production.jsonc`.

## Tareas

- [✅] **9. Manejador del Worker**
  - Archivos: `workers/calendar/index.ts`.
  - Cambio: `crearManejador(deps)` y `export default { fetch }`; rutas `GET /disponibilidad`, `OPTIONS`, `405` con `Allow`, `404`; validación de `mes` y de rango (mes actual a +12 en Madrid); CORS para los dos orígenes y `http://localhost:4200` solo con `PERMITIR_LOCALHOST=true`; caché por mes con clave reconstruida sin CORS; memoria de 30 s tras un error por mes; promesa compartida por mes; `503` genérico con `Retry-After`; cabeceras del diseño; respuesta solo con `mes`, `fecha` y `estado`.
  - Verificación: tipos sin errores; Grep: no hay `console.log` ni valores de secretos.

- [✅] **10. Tests del endpoint**
  - Archivos: `workers/calendar/index.spec.ts`.
  - Cambio: `mes` ausente, mal formado, pasado, `+13` y `+12`; otros métodos y rutas; CORS (origen permitido, no permitido, sin origen, preflight, localhost con y sin variable); caché (segunda petición sin llamar a Google, parámetros extra no cambian la clave, el cuerpo cacheado no lleva CORS y la respuesta sí según el origen); `503` sin secretos y con Google caído, sin detalles y sin cachear; memoria de 30 s con reloj inyectado; privacidad: con un Google simulado hostil (eventos con título, ubicación, id, correo y teléfono en los datos), el cuerpo solo contiene `mes`, `dias[].fecha` y `dias[].estado`; ningún log con datos.
  - Verificación: `npm run test:worker` pasa; añadir a propósito un campo al cuerpo hace fallar el test de privacidad.

- [✅] **11. Wrangler y scripts**
  - Archivos: `workers/calendar/wrangler.jsonc`, `package.json`.
  - Cambio: configuración del [diseño](diseno.md) (`name: web-calendar`, `main: ./index.ts`, `workers_dev: false`, `preview_urls: false`, sin `routes`, `assets`, `vars` ni bindings); script `dev:calendar` (`wrangler dev --config workers/calendar/wrangler.jsonc`).
  - Verificación: `npx wrangler deploy --dry-run --config workers/calendar/wrangler.jsonc` compila y no muestra bindings; la salida de `npx wrangler deploy --dry-run` y de `npx wrangler deploy --dry-run --config wrangler.production.jsonc` es idéntica a la anotada antes de empezar esta fase. Sin despliegues.

- [✅] **12. (manual) Prueba local con curl**
  - Archivos: ninguno (`.dev.vars` local).
  - Cambio: con `npm run dev:calendar` y el calendario de pruebas, `curl` a `/disponibilidad?mes=<mes actual>`, a un mes inválido y a uno fuera de rango; comprobar cabeceras y el cuerpo mínimo.
  - Verificación: respuestas `200`, `400` y `400`; ningún campo extra; anotar en el chat.

- [✅] **13. Comprobación de la fase**
  - Archivos: ninguno.
  - Verificación: tipos, `npm run test:worker`, `npx prettier --check` en los ficheros tocados y `git status` sin `.dev.vars` terminan bien.

## Decisiones

- **Los errores no se cachean en la caché de 5 min**: mantendrían el fallo tras recuperarse Google.

## Documentación

Nada en esta fase; se recoge en la [fase 7](tareas-007.md).

## Dudas pendientes

- Que la caché de Workers funcione en `api.xarangaelbecuadro.com`: se comprueba tras conectar el dominio (fase 7, tareas manuales).

## Discrepancias

- Ninguna nueva.

## Descartado

- Rate limiting con binding y reglas de WAF automatizadas: el usuario eligió solo caché.

## Fuera de alcance

- Despliegue, secretos reales y dominio (manual, fase 7).
