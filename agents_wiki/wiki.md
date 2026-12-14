---
description: "Cómo funciona esta wiki: carpetas, tipos de fichero y formato de las páginas"
---

# Cómo funciona la wiki

- La wiki guarda lo que no se deduce del código.
- La carpeta se define con la clave `wiki` de `/agents.config.json`.

## Carpetas

- `dominio/`: qué hace la web y para quién, sin código.
- `front/`: lo técnico de la aplicación Angular.
- `comun/` y `back/` solo existen si el repositorio tiene más de una parte técnica.

## Ficheros

- `index.md`: entrada, con el resumen y todas las páginas.
- `wiki.md`: esta página.
- `glosario.md`: palabras propias de su carpeta, una por línea y en orden alfabético.
- `ADR.md`: decisiones no obvias de su carpeta, numeradas `ADR-01`, `ADR-02`…
- `TEMA.md`: entrada de un asunto que no cabe en una página y tiene su propia carpeta.
- Cualquier otro: una página sobre un concepto, en minúsculas y con guiones.

## Formato

- Frontmatter con solo `description` (qué contiene la página), después el título `#` y viñetas. `index.md` no lleva frontmatter.
- La `description` es la misma frase en la página y en `index.md`.
- Enlaces `[texto](ruta)`: con `/` inicial desde la raíz del repositorio, sin él desde la carpeta de la página.
- Una decisión que cambia se reescribe; no se deja la antigua ni «antes era…».
