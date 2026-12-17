---
type: plan
description: Fase 7. Actualizar la wiki (arquitectura, API, reglas, despliegue de tres Workers, secretos, configuración de Google y Cloudflare, ADR) y separar las tareas manuales del responsable, con revisión final.
sources:
  - resource: tareas-006.md
---

# Tareas · Fase 7: documentación y tareas manuales

Documenta lo implementado y deja claro qué debe hacer el responsable a mano.

## Intención

Que quien herede el proyecto sepa cómo funciona el calendario, cómo desplegarlo y rotar credenciales, y que ningún paso manual se quede sin dueño.

## Contexto

- Reglas comunes en [tareas-001](tareas-001.md). Requiere todas las fases anteriores. Wiki: [index](/agents_wiki/index.md), [despliegue](/agents_wiki/front/despliegue.md), [arquitectura](/agents_wiki/front/arquitectura.md), [datos](/agents_wiki/front/datos.md), [compilar y arrancar](/agents_wiki/front/compilar-y-arrancar.md), [i18n](/agents_wiki/front/i18n.md), [estilos](/agents_wiki/front/estilos.md), [contratación](/agents_wiki/dominio/contratacion.md), [ADR](/agents_wiki/front/ADR.md). Se escribe siguiendo la skill `k-wiki`.

## Tareas

### Parte 1 · Wiki (automático)

- [✅] **26. Página del calendario**
  - Archivos: `agents_wiki/front/calendario.md`.
  - Cambio: arquitectura (Worker y Angular), servicio externo (Google Calendar `freeBusy`), API `GET /disponibilidad`, reglas de negocio (30 min, 60 min, 06:00, todo el día, pendientes con «Mostrar como»), privacidad, caché y errores, variables y secretos, mock en desarrollo y cómo se prueba.
  - Verificación: la página tiene `description`; los datos coinciden con el código.

- [✅] **27. Guía de configuración y operación**
  - Archivos: `agents_wiki/front/calendario-configuracion.md`.
  - Cambio: configuración de Google Cloud y del calendario (zona Europe/Madrid, compartir con la cuenta de servicio, «Mostrar como: Disponible» para pendientes del cliente y «Ocupado» para los de la xaranga), gestión de actuaciones desde el móvil, cambio de calendario (nuevo ID en `GOOGLE_CALENDAR_ID`), rotación de credenciales (nueva clave de la cuenta de servicio, `wrangler secret put`, borrar la antigua), comprobaciones con `curl` y regla opcional de WAF. Todo sin valores reales.
  - Verificación: no contiene IDs, correos ni claves reales (Grep).

- [✅] **28. Páginas existentes e índice**
  - Archivos: `agents_wiki/front/despliegue.md`, `arquitectura.md`, `datos.md`, `compilar-y-arrancar.md`, `i18n.md`, `estilos.md`, `diseno.md`, `agents_wiki/dominio/contratacion.md`, `agents_wiki/index.md`.
  - Cambio: tres Workers, ramas, comandos (`npx wrangler deploy --config workers/calendar/wrangler.jsonc`, `npm run dev:calendar`, build y tests), carpeta `workers/calendar`, servicio HTTP y mock (corregir lo que decía «sin backend», «sin servicios HTTP» y «`/workers/` contiene `auth-dev`»), claves `contacto.calendario.*`, maquetación de Contacto, la fecha del formulario y el calendario; añadir las páginas nuevas a `index.md` y actualizar las descripciones tocadas.
  - Verificación: Grep de «sin backend» y «sin servicios HTTP» no deja afirmaciones falsas; cada página cambiada conserva su `description` actualizada.

- [✅] **29. ADR**
  - Archivos: `agents_wiki/front/ADR.md`.
  - Cambio: añadir ADR-35 a ADR-38 con el formato del proyecto (texto abajo). Reescribir ADR-02 y ADR-03 si el cambio las contradice, sin crear duplicados.
  - Verificación: numeración correlativa y cada entrada con Contexto, Decisión, Alternativas descartadas y Consecuencias.

### Parte 2 · Tareas manuales del responsable (no se marcan sin confirmación)

- [ ] **30. (manual) Integrar en `main`**
  - Archivos: ninguno.
  - Cambio: cuando se aprueben las fases, integrar la rama en `dev` y después `dev` en `main` por el flujo habitual del equipo (pull request o `/do-git-flow`), porque `web-calendar` construye desde `main`.
  - Verificación: `git ls-tree -r main --name-only | grep calendar` muestra `workers/calendar/`.

- [ ] **31. (manual) Crear y configurar el Worker `web-calendar`**
  - Archivos: ninguno.
  - Cambio: en Cloudflare, nuevo Worker conectado al repositorio, rama `main`, comando de deploy `npx wrangler deploy --config workers/calendar/wrangler.jsonc`, sin build; confirmar que los builds de `web` y `web-production` no cambian.
  - Verificación: un push a `main` dispara `web-production` y `web-calendar`; uno a `dev`, solo `web`.

- [ ] **32. (manual) Secretos reales**
  - Archivos: ninguno.
  - Cambio: crear `GOOGLE_CALENDAR_ID` y `GOOGLE_SERVICE_ACCOUNT_JSON` como secretos del Worker (panel o `npx wrangler secret put …`), nunca en el chat ni en el repositorio; el calendario real en zona Europe/Madrid y compartido con la cuenta de servicio.
  - Verificación: `npx wrangler secret list --config workers/calendar/wrangler.jsonc` muestra los dos nombres.

- [ ] **33. (manual) Dominio y comprobaciones**
  - Archivos: ninguno.
  - Cambio: conectar `api.xarangaelbecuadro.com` al Worker; comprobar HTTPS, desactivados `workers.dev` y previsualizaciones; con `curl`: `200` con el origen de producción y de dev, sin `Access-Control-Allow-Origin` con otro origen, `400` fuera de rango, cabeceras de caché y que una segunda petición se sirve de la caché; ver el calendario en `https://xarangaelbecuadro.com` y `https://dev.xarangaelbecuadro.com`.
  - Verificación: todos los resultados se anotan en el chat; si la caché no actúa, se replantea en una sesión de plan.

### Parte 3 · Revisión final

- [✅] **34. Falsador y revisión**
  - Archivos: ninguno (revisión con subagentes de AGENTS.md).
  - Cambio: revisar tests y código contra los criterios de la [especificación](especificacion.md) y buscar fugas de datos o de secretos.
  - Verificación: todos los criterios de aceptación marcados; sin credenciales en el repositorio; los dos Workers existentes sin cambios de comportamiento.

## Decisiones

- **Las tareas manuales van separadas y numeradas**: así queda claro qué puede hacer el agente y qué solo el responsable.

## Documentación

- `/agents_wiki/front/calendario.md` (nueva) y `/agents_wiki/front/calendario-configuracion.md` (nueva): ver tareas 26 y 27.
- `/agents_wiki/front/despliegue.md`, `arquitectura.md`, `datos.md`, `compilar-y-arrancar.md`, `i18n.md`, `estilos.md`, `diseno.md`, `/agents_wiki/dominio/contratacion.md` y `/agents_wiki/index.md`: ver tarea 28.

### ADR propuestos

```markdown
## ADR-35 · La disponibilidad se sirve desde un tercer Worker de solo lectura
**Contexto:** Los responsables gestionan las actuaciones en Google Calendar y la web, estática, debe mostrar su disponibilidad sin exponer datos ni usar servicios de pago.
**Decisión:** Un Worker `web-calendar` (rama `main`, `api.xarangaelbecuadro.com`, su propio `wrangler.jsonc` en `workers/calendar/`) consulta `freeBusy` con una cuenta de servicio y expone solo `GET /disponibilidad?mes=AAAA-MM` con fecha y estado. Las credenciales viven solo en Worker Secrets.
**Alternativas descartadas:** Iframe de Google Calendar (sin estados propios ni privacidad); añadir la API al Worker `web` o `web-production` (mezcla la autenticación de dev con la API pública); base de datos o KV (coste y estado).
**Consecuencias:** Hay tres Workers; un push a `main` dispara dos builds; la web ya no es solo estática y ADR-02 y ADR-03 se acotan a los datos de negocio. Se comprueba con los tests del Worker y con `curl` tras desplegar.

## ADR-36 · El estado de cada día se calcula por huecos y los pendientes se marcan con «Mostrar como»
**Contexto:** `freeBusy` solo da bloques ocupados, sin título ni estado, y una xaranga puede tener varias actuaciones el mismo día.
**Decisión:** Actuación mínima de 30 min, margen de 60 min por lado, franja de todo el día, corte de madrugada a las 06:00 (un fin posterior deja el día siguiente ocupado entero). Estados `disponible`, `parcial` y `ocupado`. Los pendientes del cliente se marcan «Disponible» (no bloquean) y los de la xaranga «Ocupado».
**Alternativas descartadas:** Segundo calendario de pendientes (otro secreto y otro servicio); estado binario por día (anuncia libre un día casi lleno); distinguir desplazamientos (`freeBusy` no da la localización).
**Consecuencias:** La convención depende de que los responsables marquen bien los eventos; el comportamiento de `freeBusy` se comprobó con un calendario de pruebas. Se verifica con los tests de `disponibilidad.spec.ts`.

## ADR-37 · La API pública solo se protege con validación y caché, sin límite de peticiones propio
**Contexto:** El endpoint es público y CORS no es autenticación; no se pueden contratar servicios.
**Decisión:** Validar `mes` y su rango, caché de 5 minutos por mes, `503` genérico no cacheado con memoria de 30 s tras un error, y sin parámetros de calendario controlados por el cliente.
**Alternativas descartadas:** Binding de Rate Limiting y reglas de WAF automatizadas (el responsable prefirió no añadirlos); cachear los errores en la caché de 5 min.
**Consecuencias:** Como mucho 13 meses distintos por ventana y centro de datos llegan a Google; una regla de WAF queda como medida manual opcional. Se comprueba con los tests de caché y validación.

## ADR-38 · El calendario es una tarjeta oscura con iconos por estado y `npm start` usa datos de prueba
**Contexto:** Contacto tiene fondo verde, donde un «disponible» verde no se distinguiría, y `npm start` no debe necesitar credenciales.
**Decisión:** Calendario propio dentro de `features/contacto/` en una tarjeta oscura, con color, icono y texto por estado y accesibilidad de cuadrícula; en `development`, `fileReplacements` sustituye la configuración para usar un mock que no llega al bundle de producción.
**Alternativas descartadas:** Dibujar sobre el verde (contraste); proveedor por entorno en `app.config` (el mock quedaría en producción); librería de calendario (dependencia innecesaria).
**Consecuencias:** El estado `desconocido` nunca invalida el formulario; la altura del calendario se reserva para evitar saltos. Se comprueba con los tests del componente y los de Playwright.
```

## Dudas pendientes

- Resultado de las comprobaciones de la tarea 7 (fase 2) y de la caché en el dominio real (tarea 33).

## Discrepancias

- `.gitignore` está versionado pero AGENTS.md dice que no se sube: el usuario decide si se incluye el cambio de la tarea 1.

## Descartado

- Documentar la wiki fase a fase: se redacta una vez con todo verificado.

## Fuera de alcance

- Search Console, SEO del dominio `api.` y cualquier cambio en `web` o `web-production`.
