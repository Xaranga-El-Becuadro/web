---
type: plan
description: Fase 4. Modelos, configuración con sustitución en desarrollo, servicio de disponibilidad con mock y validador de fecha ocupada en Angular, sin cambios visuales.
sources:
  - resource: tareas-003.md
  - resource: diseno/diseno-web.md
---

# Tareas · Fase 4: capa de datos de Angular

Implementa la parte sin interfaz de [diseno-web](diseno/diseno-web.md): modelos, configuración, servicio y validador.

## Intención

Tener la lógica de datos del calendario probada y funcionando con `npm start` sin credenciales, antes de dibujar nada.

## Contexto

- Reglas comunes en [tareas-001](tareas-001.md). No requiere el Worker desplegado: los tests simulan HTTP.
- `app.config.ts` ya incluye `provideHttpClient()`. La configuración `production` es la de `ng build`; solo `ng serve` usa `development`, donde se sustituye la configuración.
- Contexto de datos: [datos](/agents_wiki/front/datos.md) y ADR-29 (fecha como cadena).

## Tareas

- [✅] **14. Modelos y configuración**
  - Archivos: `src/app/features/contacto/disponibilidad.model.ts`, `src/app/core/config/disponibilidad.config.ts`, `src/app/core/config/disponibilidad.config.desarrollo.ts`, `angular.json`.
  - Cambio: tipos `EstadoDisponibilidad`, `EstadoDia`, `DisponibilidadMes`, `EstadoMes`; `DISPONIBILIDAD_CONFIG` con `url` de producción y `mesesFuturos: 12`; versión de desarrollo con `url: null`; `fileReplacements` en la configuración `development`.
  - Verificación: `npm run build` y `npx ng build --configuration development` compilan; en el bundle de producción no aparece `disponibilidad.mock`.

- [✅] **15. Servicio de disponibilidad y mock**
  - Archivos: `src/app/features/contacto/servicios/disponibilidad.ts`, `servicios/disponibilidad.spec.ts`, `servicios/disponibilidad.mock.ts`.
  - Cambio: estado por mes en un signal, una petición por mes (deduplicada), reintento tras error, límite de espera de 8 s, validación de la respuesta (solo tres estados y fechas del mes), solo meses de la ventana, mock determinista cargado con `import()` cuando `url` es `null`. Tests: carga, dos solicitudes simultáneas del mismo mes, navegación rápida (un mes abandonado no pisa el visible), error y reintento, respuesta malformada, mes fuera de ventana, mock.
  - Verificación: `npm test -- --watch=false` pasa y el servicio no hace ninguna petición sin que alguien la pida.

- [✅] **16. Validador `fechaDisponible`**
  - Archivos: `src/app/features/contacto/contacto.validadores.ts`, `contacto.validadores.spec.ts`.
  - Cambio: `fechaDisponible(estadoDe)` que devuelve `{ fechaOcupada: true }` solo si el estado es `ocupado`; `desconocido`, cargando, error y fuera de ventana no invalidan. Sin cambios en los validadores existentes.
  - Verificación: tests nuevos y existentes pasan.

- [✅] **17. Comprobación de la fase**
  - Archivos: ninguno.
  - Verificación: `npm test -- --watch=false`, `npm run build`, `npm run build:prod` y `npx prettier --check` en los ficheros tocados terminan en 0; `npm start` arranca sin credenciales.

## Decisiones

- **El mock solo existe en `development`**: no llega al bundle de producción.

## Documentación

Nada en esta fase; se recoge en la [fase 7](tareas-007.md).

## Dudas pendientes

- Ninguna.

## Discrepancias

- `datos.md` dice que no hay servicios HTTP de negocio ni mocks globales; se corrige en la fase 7.

## Descartado

- Cancelar peticiones: el estado por mes ya evita pisar el mes visible.

## Fuera de alcance

- Componente visual y cambios en Contacto (fases 5 y 6).
