---
type: plan
description: Fase 5. Componente calendario accesible en Angular con cuadrícula, estados con icono, teclado, leyenda, aviso y textos en castellano y valenciano, aún sin integrar en Contacto.
sources:
  - resource: tareas-004.md
  - resource: diseno/diseno-web.md
---

# Tareas · Fase 5: componente calendario

Implementa `app-calendario` de [diseno-web](diseno/diseno-web.md).

## Intención

Un calendario propio, legible y operable con teclado y lector de pantalla, que se pueda probar solo antes de integrarlo.

## Contexto

- Reglas comunes en [tareas-001](tareas-001.md). Requiere la fase 4.
- Estilos: [estilos](/agents_wiki/front/estilos.md) y [diseño](/agents_wiki/front/diseno.md) (BEM, `c-`, tokens, capas SCSS). Textos: [i18n](/agents_wiki/front/i18n.md). Presupuesto de estilos por componente 4 kB / 8 kB.
- Las features no se importan entre sí; el componente vive en `features/contacto/calendario/`.

## Tareas

- [✅] **18. Utilidades de cuadrícula**
  - Archivos: `src/app/features/contacto/calendario/calendario.utilidades.ts`, `calendario.utilidades.spec.ts`.
  - Cambio: funciones puras para la cuadrícula de 6 filas con semana desde lunes, longitud de mes (incluido febrero de 2028), navegación entre meses y años, límites de ventana (mes actual a +12) y movimiento de foco por teclado.
  - Verificación: tests de años bisiestos, cambio de año, primer día en lunes y en domingo, y límites pasan.

- [✅] **19. Textos del calendario**
  - Archivos: `public/i18n/es.json`, `public/i18n/ca.json`.
  - Cambio: claves `contacto.calendario.*` de [diseno-web](diseno/diseno-web.md) (meses, días, leyenda, estados, aviso orientativo, carga, error, reintentar, nombre accesible del día, resumen de la selección) en los dos idiomas.
  - Verificación: las claves existen en ambos ficheros con la misma estructura (Grep y test de i18n existente si lo hay); `npx prettier --check` en los dos ficheros.

- [✅] **20. Componente `app-calendario`**
  - Archivos: `calendario.ts`, `calendario.html`, `calendario.scss`, `calendario.spec.ts` (en `src/app/features/contacto/calendario/`).
  - Cambio: componente standalone `OnPush` con `input` `seleccionada` y `output` `elegida`; tarjeta oscura; cabecera con botones anterior/siguiente deshabilitados en los extremos; cuadrícula `role="grid"` con `tabindex` itinerante; estados con color, icono y texto; leyenda y aviso permanente; región `aria-live` y botón de reintentar; ocupados y pasados `aria-disabled` y enfocables; días fuera del mes vacíos. Tests: render por estado, día actual, pasados, ocupado no elegible, teclado completo (flechas, Inicio/Fin, AvPág/RePág, Enter/Espacio), cambio de mes y año, carga y error (ningún día «disponible»), nombre accesible por idioma, límites de navegación.
  - Verificación: `npm test -- --watch=false` pasa; el SCSS del componente no supera el aviso de 4 kB en `npm run build:prod`.

- [✅] **21. Comprobación de la fase**
  - Archivos: ninguno.
  - Verificación: `npm test -- --watch=false`, `npm run build`, `npm run build:prod` y `npx prettier --check` en los ficheros tocados terminan en 0; el contraste de los estados sobre la tarjeta se anota (comprobación manual con herramienta de contraste o ADR-12).

## Decisiones

- **Componente controlado**: no escribe en el formulario; emite la fecha elegida.

## Documentación

Nada en esta fase; se recoge en la [fase 7](tareas-007.md).

## Dudas pendientes

- Textos exactos, propuestos y pendientes de validar con el equipo.

## Discrepancias

- Ninguna nueva.

## Descartado

- Rellenar con días del mes anterior y siguiente.

## Fuera de alcance

- Integración en Contacto (fase 6).
