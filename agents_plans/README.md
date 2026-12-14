# Planes

Un plan describe un cambio concreto antes de programarlo. La wiki (`/agents_wiki/`) describe cómo es el sistema; un plan, qué se va a cambiar y por qué. Los planes los escribe la skill `do-plan` (`/.claude/skills/do-plan/SKILL.md`) y los aplica `do-plan-aplicar`: esta página recoge las reglas y no las duplica.

## Carpetas

- Cada proyecto tiene su carpeta `AAAA-MM-DD-HHmm-nombre/`, con la fecha y la hora reales de su creación.
- Un fichero por clase de plan: `especificacion.md`, `analisis.md`, `diseno.md` y `tareas.md`. Con varias fases, `tareas-001.md`, `tareas-002.md`…
- Los anexos de un plan van en una subcarpeta con su nombre (`diseno/diseno-web.md`).
- Solo se guardan planes en esta carpeta. Los planes no se mantienen después de implementarse: la wiki recoge lo que debe durar.

## Cabecera

```yaml
---
type: plan
description: <resume el plan para entenderlo sin abrirlo>
sources:
  - resource: analisis.md
  - resource: /agents_wiki/dominio/servicios.md
    title: Servicios
---
```

- `type: plan` va siempre y solo en los planes. No hay `subtype`: el nombre del fichero dice la clase de plan.
- `sources` lista los planes, anexos o páginas de los que parte, con `resource` obligatorio y `title` opcional. Un plan que no parte de nada no lleva `sources`.
- Una ruta sin `/` delante se lee desde la carpeta del fichero. Con `/` delante, desde la raíz del repositorio (una página de la wiki). Las URLs están permitidas y no se siguen.

## Cadena

- La cadena es especificación → análisis → diseño (con sus anexos) → tareas. Cada documento cita al anterior en `sources`.
- Un plan se lee siguiendo la cadena de `sources` desde el último documento hasta el primero. `python .claude/skills/do-plan/planes.py [documento]` la muestra en orden de lectura.
- Las hojas son los documentos que ningún otro cita: el último plan de un proyecto.
- Lo que un plan anterior ya dice se enlaza, no se copia. Sus decisiones, lo descartado y lo que queda fuera de alcance siguen valiendo; si un plan choca con uno anterior, lo apunta en Discrepancias y no toca el anterior.

## Contenido

Todo plan sigue este esqueleto, en este orden:

1. Título y una o dos frases con el objetivo.
2. **Intención**: qué y, sobre todo, por qué.
3. **Contexto**: lo averiguado (ficheros, enlaces, fuentes, personas).
4. El cuerpo propio de su clase de plan.
5. **Decisiones**, con su porqué; las que deben quedar en la wiki se marcan como candidatas a ADR.
6. **Documentación** (solo en el plan que se aplica): las páginas de la wiki que habrá que actualizar y el texto de cada ADR.
7. **Dudas pendientes** y, en un plan hijo, **Discrepancias**.
8. **Descartado**, aunque sea «Nada».
9. **Fuera de alcance**, aunque sea «Nada».

Las tareas son checks `- [ ] **N. Tarea**` de `tareas.md`, con `Archivos` y `Verificación` debajo. Estados: `- [ ]` pendiente, `- [✅]` hecha, `- [❌]` fallida. Al aplicar un plan solo se cambian sus checks.
