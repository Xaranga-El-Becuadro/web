---
type: plan
description: Fase 3 del sistema de diseño: eliminar los tokens antiguos y comprobar contraste, formato, compilación, pruebas y fuentes servidas.
sources:
  - resource: tareas-002.md
---

# Tareas 003: limpieza y comprobación final

Quita la compatibilidad temporal y comprueba que todo el sistema cumple la especificación.

## Intención

Cierra el sistema de diseño: sin tokens ni mixins antiguos, con contraste AA en los pares usados, y con compilación, pruebas, formato y fuentes verificados.

## Contexto

- [tareas-002.md](tareas-002.md), [diseno.md](diseno.md) y la tabla de contraste de [analisis.md](analisis.md).

## Tareas

- [✅] **1. Eliminar la compatibilidad de tokens**
  - Archivos: `src/styles/s03_base/_tokens.scss`.
  - Verificación: no existe el bloque `Compatibilidad`; `grep -rn "color-green\|color-yellow\|color-grey\|--color-bg)\|--color-text)\|var(--radius)" src` no devuelve nada; `npm run build` pasa.

- [✅] **2. Comprobar el contraste de los pares usados**
  - Archivos: ninguno (solo comprobación).
  - Verificación: se lista cada par de texto y fondo de `src/styles` y `src/app/**/*.scss` y se compara con la tabla de contraste de [analisis.md](analisis.md): ningún texto blanco sobre `--color-primary`, `--color-secondary` ni sus variantes; ningún borde de control con `--color-border`; los placeholders con `--color-text-on-placeholder`. Se enseña la lista; si hay un par que no pasa, la tarea queda en ❌.

- [✅] **3. Formato, compilación y pruebas**
  - Archivos: ninguno.
  - Verificación: `npm run format:check`, `npm run build` y `npm test -- --watch=false` pasan.

- [✅] **4. Fuentes servidas sin 404**
  - Archivos: ninguno.
  - Verificación: con `npm start` en segundo plano, `curl` a `/`, `/fonts/anton-latin-400.woff2`, `/fonts/inter-latin-400.woff2` y `/fonts/inter-latin-700.woff2` devuelve 200; después se detiene el servidor.

- [✅] **5. Criterios de la especificación**
  - Archivos: ninguno.
  - Verificación: se repasan uno a uno los criterios de aceptación de [especificacion.md](especificacion.md) y se enseña cuáles se cumplen y con qué comprobación; los que dependen de la vista (transiciones, foco) se apoyan en la revisión visual de la fase 002.

## Decisiones

- **El bloque de compatibilidad se elimina al final**: así los componentes ya están migrados y la limpieza no cambia el aspecto.

## Documentación

- `/agents_wiki/front/diseno.md` e `/agents_wiki/index.md`: comprobar que describen el sistema tal como ha quedado y que sus `description` coinciden; sin cambios nuevos salvo que la comprobación revele diferencias.

## Dudas pendientes

- Ninguna.

## Discrepancias

- Ninguna con los planes anteriores.

## Descartado

- Medir el contraste con una herramienta automática en el build: se deja la tabla de [analisis.md](analisis.md) como referencia, sin añadir dependencias.

## Fuera de alcance

- Rediseñar las secciones, `c-card`, `c-link`, `c-field`, `c-badge`, `@keyframes`, logotipo, formulario y menú móvil.
