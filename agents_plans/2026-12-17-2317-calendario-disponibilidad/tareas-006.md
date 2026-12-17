---
type: plan
description: Fase 6. Integrar el calendario en Contacto con maquetación responsive, @defer, sincronización con el campo fecha, error de fecha ocupada y pruebas de interfaz, builds y verificación global.
sources:
  - resource: tareas-005.md
  - resource: diseno/diseno-web.md
---

# Tareas · Fase 6: integración en Contacto

Une calendario y formulario como describe [diseno-web](diseno/diseno-web.md).

## Intención

Que Contacto ofrezca elegir la fecha en el calendario sin perder nada del formulario ni de WhatsApp, y siga funcionando si la disponibilidad falla.

## Contexto

- Reglas comunes en [tareas-001](tareas-001.md). Requiere las fases 4 y 5.
- Contacto: `contacto.ts`, `contacto.html`, `contacto.scss`. ADR-15: el responsive se prueba con Playwright en tres navegadores (`e2e/`).

## Tareas

- [✅] **22. Integración y sincronización**
  - Archivos: `src/app/features/contacto/contacto.ts`, `contacto.html`, `contacto.scss`, `contacto.spec.ts`.
  - Cambio: `@defer (on viewport)` con `@placeholder` de altura reservada y `prefetch` en reposo (comprobar en la documentación de Angular si admite margen de viewport); `app-calendario` entre el texto y el formulario; validador `fechaDisponible` en el campo `fecha` y `fechaOcupada` en `PRIORIDAD_ERRORES`; `updateValueAndValidity` cuando llegan datos del mes; petición del mes cuando el campo cambia a uno no cargado; «Cancelar» y el envío limpian la selección. Maquetación: móvil calendario primero; `lg` dos columnas `minmax(0, 1fr)` con título a todo el ancho y campos en `repeat(auto-fit, minmax(15rem, 1fr))`. Sin cambios en el mensaje de WhatsApp.
  - Verificación: tests nuevos (elegir en el calendario rellena el campo; escribir en el campo marca el día y cambia de mes; ocupado invalida y bloquea el envío; desconocido no invalida; error de red mantiene el formulario operativo; Cancelar limpia) y los existentes pasan.

- [✅] **23. Texto de error de fecha ocupada**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: `contacto.errores.fechaOcupada` en ambos idiomas.
  - Verificación: la clave existe en los dos; `npx prettier --check`.

- [✅] **24. Pruebas de interfaz**
  - Archivos: `e2e/` (el spec de Contacto o responsive que corresponda), `playwright.config.ts` solo si hace falta.
  - Cambio: con la API simulada (`page.route`): calendario encima del formulario en móvil y en dos columnas en escritorio; sin desbordamiento horizontal; elegir un día rellena la fecha; error de API deja el formulario operativo; sin saltos de diseño relevantes al entrar el calendario.
  - Verificación: `npm run test:e2e` pasa en los tres navegadores en los anchos del proyecto.

- [✅] **25. Verificación global**
  - Archivos: ninguno.
  - Verificación: `npm test -- --watch=false`, `npm run test:seo`, `npm run test:worker`, `npm run build`, `npm run build:prod`, `npm run seo:comprobar`, `npx tsc -p workers/tsconfig.json --noEmit` y `npx prettier --check` en los ficheros tocados terminan en 0; el build de Angular no hace ninguna petición a Google; `npm start` muestra el calendario con datos de prueba; Grep de secretos: solo nombres, nunca valores.

## Decisiones

- **`desconocido` nunca invalida el formulario.**

## Documentación

Nada en esta fase; se recoge en la [fase 7](tareas-007.md).

## Dudas pendientes

- Margen de viewport en `@defer`: depende de la versión de Angular.

## Discrepancias

- La maquetación de Contacto cambia lo que dicen las páginas de estilos; se corrige en la fase 7.

## Descartado

- Iframe o librería de calendario.

## Fuera de alcance

- Cambiar los campos o el mensaje de WhatsApp.
