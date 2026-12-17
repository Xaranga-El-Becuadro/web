---
type: plan
description: Tareas para implementar el Worker de Basic Auth de desarrollo, separar los ficheros de Wrangler, verificar ambos builds, y guía de los pasos manuales en Cloudflare (secretos, rotación, despliegue y comprobaciones).
sources:
  - resource: diseno.md
---

# Tareas: autenticación del entorno de desarrollo

Implementa el [diseño](diseno.md) en `workers/`, `wrangler.jsonc`, `wrangler.production.jsonc` y `package.json`, y deja documentados los pasos manuales de Cloudflare.

## Intención

Dejar `dev.xarangaelbecuadro.com` accesible solo con correo y contraseña, con credenciales únicamente en Worker Secrets, y `xarangaelbecuadro.com` público, sin Worker y sin secretos, probado en código y verificado tras el despliegue.

## Contexto

- Cadena: [especificación](especificacion.md), [análisis](analisis.md) y [diseño](diseno.md). Wiki: [despliegue](/agents_wiki/front/despliegue.md), [arquitectura](/agents_wiki/front/arquitectura.md), [compilar y arrancar](/agents_wiki/front/compilar-y-arrancar.md) y [ADR](/agents_wiki/front/ADR.md).
- Se aplica con `/do-plan-aplicar` en `ft/auth` (derivada de `dev`), sin commit, push, merge ni despliegue. No tocar ficheros que la tarea no nombre.
- Nunca pedir ni escribir las credenciales reales; los tests y las pruebas locales usan valores ficticios.
- Comandos: `npm test -- --watch=false`, `npm run test:seo`, `npm run test:worker`, `npm run build`, `npm run build:prod`, `npm run seo:comprobar` y `npx prettier --check` solo en los ficheros tocados.
- Antes de escribir código con Cloudflare Workers, Workers Assets y Wrangler, consultar Context7 o la documentación oficial.
- Modelos (AGENTS.md): implementar con sonnet, búsqueda con haiku, planificación con opus. Máximo 2 intentos por fallo, con diagnóstico previo.
- Las tareas **(manual)** las hace el responsable en Cloudflare: `do-plan-aplicar` pide confirmación y no marca nada sin ella.

## Tareas

### Parte 1 · Worker

- [✅] **1. Worker de autenticación**
  - Archivos: `workers/auth-dev/index.ts`, `workers/tsconfig.json`.
  - Cambio: flujo del [diseño](diseno.md) (403 en `http`, 503 sin secretos, 401 con `WWW-Authenticate`, comparación SHA-256 en tiempo constante, `Cache-Control: private, no-store`, `Vary: Authorization`, delegación en `ASSETS`), con tipos mínimos locales y funciones puras exportadas.
  - Verificación: `npx tsc -p workers/tsconfig.json --noEmit` sin errores; Grep: sin credenciales ni `===` entre secretos y datos recibidos.

- [✅] **2. Tests del Worker**
  - Archivos: `workers/auth-dev/index.spec.ts`, `package.json` (script `test:worker`).
  - Cambio: `node:test` con `ASSETS` simulado: sin credenciales, usuario o contraseña incorrectos por separado, correctas (con `:` en la contraseña y caracteres no ASCII), malformadas (sin `Basic`, base64 inválido, sin `:`), secretos ausentes o vacíos, `http` → 403, rutas estáticas (`/`, `.js`, `.css`, imagen, `robots.txt`, `_headers`), cabeceras de caché y que `X-Robots-Tag` de `ASSETS` se conserva.
  - Verificación: `npm run test:worker` pasa; cambiar a propósito la comparación para que acepte cualquier contraseña hace fallar al menos un test.

### Parte 2 · Configuración de Wrangler

- [✅] **3. Dos ficheros de Wrangler**
  - Archivos: `wrangler.jsonc`, `wrangler.production.jsonc`.
  - Cambio: `wrangler.jsonc` solo desarrollo (`name: web`, `main`, `assets` con `binding: ASSETS` y `run_worker_first: true`, `workers_dev: false`, `preview_urls: false`, sin `env`); `wrangler.production.jsonc` con `name: web-production`, solo `assets`, `workers_dev: false`, `preview_urls: false`, sin `main`, sin binding y sin `routes`.
  - Verificación: `npx wrangler deploy --dry-run` muestra el Worker `web` con `env.ASSETS`; `npx wrangler deploy --dry-run --config wrangler.production.jsonc` muestra `web-production` sin Worker ni bindings; ambos usan `dist/web/browser`. Sin despliegues.

- [✅] **4. Comprobación local de la protección**
  - Archivos: ninguno (`.dev.vars` temporal fuera del repositorio, borrado al terminar).
  - Cambio: con `npm run build`, `npx wrangler dev --local-protocol https` y secretos ficticios: 401 sin credenciales, 401 con incorrectas, 200 con correctas y `X-Robots-Tag: noindex, nofollow` presente. Con `npm run build:prod` y la configuración de producción: 200 sin credenciales.
  - Verificación: `git status` no muestra ningún `.dev.vars`; los resultados anteriores se anotan en el chat.

### Parte 3 · Verificación global

- [✅] **5. Tests y builds**
  - Archivos: ninguno.
  - Cambio: ejecutar la batería completa.
  - Verificación: `npm test -- --watch=false`, `npm run test:seo`, `npm run test:worker`, `npm run build`, `npm run build:prod` y `npm run seo:comprobar` terminan en 0; `npx prettier --check` en los ficheros tocados; Grep de `DEV_AUTH` y de cadenas tipo contraseña: los secretos solo aparecen como nombres, nunca como valores.

- [✅] **6. Falsador de los tests**
  - Archivos: ninguno (revisión).
  - Cambio: lanzar `/.claude/skills/do-skill/subagents/falsador.md` con `model: sonnet` sobre los tests de la tarea 2 y reforzar los tautológicos.
  - Verificación: devuelve `PASS` (máximo 2 intentos; si no, parar y pedir ayuda). La tarea 5 sigue pasando.

### Parte 4 · Pasos manuales (los hace el responsable)

- [✅] **7. (manual) Crear los secretos del Worker `web`**
  - Archivos: panel de Cloudflare o terminal del responsable.
  - Cambio: crear `DEV_AUTH_USERNAME` (correo del equipo) y `DEV_AUTH_PASSWORD` (al menos 20 caracteres, generada con un gestor) como **secretos de ejecución** del Worker `web`: panel → Workers y Pages → `web` → Settings → Variables and Secrets → Add → tipo *Secret*; o `npx wrangler secret put DEV_AUTH_USERNAME` y `npx wrangler secret put DEV_AUTH_PASSWORD` (pide el valor por consola). No usar variables de compilación, que no llegan al Worker. No se pega ninguna credencial en el chat ni en el repositorio.
  - Verificación: los dos secretos aparecen en el panel como valores cifrados; `npx wrangler secret list` los muestra.

- [ ] **8. (manual) Ajustar los comandos y los dominios**
  - Archivos: panel de Cloudflare.
  - Cambio: `web` sigue con build `npm run build` y deploy `npx wrangler deploy`; `web-production` pasa a deploy `npx wrangler deploy --config wrangler.production.jsonc` (actualiza la tarea 13 del plan SEO, aún pendiente); comprobar que `workers.dev` y las URLs de previsualización de ambos Workers quedan desactivadas tras el despliegue; activar «Always Use HTTPS» para la zona.
  - Verificación: el panel de cada Worker no muestra dominio `workers.dev` activo y `http://dev.xarangaelbecuadro.com` redirige a `https`.

- [ ] **9. (manual) Desplegar y comprobar**
  - Archivos: ninguno.
  - Cambio: tras `push` a `dev` y a `main` (cuando el responsable lo decida), comprobar: `curl -I https://dev.xarangaelbecuadro.com` → 401 con `WWW-Authenticate`; `curl -I -u correo:contraseña-incorrecta ...` → 401; `curl -I -u "$USUARIO:$CLAVE" ...` (variables locales, nunca escritas en ficheros) → 200 con `X-Robots-Tag: noindex, nofollow`; un recurso como `/robots.txt` → 401 sin credenciales; `https://xarangaelbecuadro.com` → 200 sin credenciales y sin `WWW-Authenticate`; la URL `workers.dev` de ambos no sirve la web.
  - Verificación: todas las respuestas coinciden. Si falta un secreto, desarrollo responde 503 y no sirve contenido.

- [ ] **10. (manual) Rotación de secretos**
  - Archivos: panel de Cloudflare o terminal del responsable.
  - Cambio: repetir `npx wrangler secret put DEV_AUTH_PASSWORD` (o editar el secreto en el panel) con una contraseña nueva, comunicarla al equipo por un canal seguro y rotar al salir una persona del equipo o ante cualquier sospecha. No hace falta redesplegar: el valor nuevo se aplica a las peticiones siguientes.
  - Verificación: la contraseña antigua da 401 y la nueva 200.

- [ ] **11. (manual) Cerrar la tarea 15 del plan SEO**
  - Archivos: `agents_plans/2026-12-17-1524-seo-metadatos/tareas.md` (solo el check de la tarea 15).
  - Cambio: solo tras verificar la tarea 9, el responsable decide marcar la tarea 15 como descartada y sustituida por HTTP Basic Authentication.
  - Verificación: confirmación escrita del responsable; no se marca antes.

## Decisiones

- **Un solo `tareas.md`, con la configuración manual al final**: lo automático se puede probar sin Cloudflare; lo manual depende del responsable.
- **Secretos como secretos de ejecución del Worker, no variables de compilación**: solo los primeros llegan al Worker.
- **Los pasos manuales no se marcan sin confirmación**: la protección solo cuenta como verificada tras la tarea 9.

## Documentación

- `/agents_wiki/front/despliegue.md`: reescribir con los dos ficheros de Wrangler, el Worker de autenticación, los secretos, la guía manual (creación y rotación de secretos, comandos y comprobaciones con `curl`) y el cierre de Access.
- `/agents_wiki/front/seo.md`: el `X-Robots-Tag` y el `noindex` conviven con la autenticación; en desarrollo nada se sirve sin credenciales.
- `/agents_wiki/front/compilar-y-arrancar.md`: script `test:worker` y cómo probar el Worker en local.
- `/agents_wiki/front/arquitectura.md`: carpeta `workers/` independiente de `src/`.
- `/agents_wiki/front/glosario.md`: «Basic Auth» y «Worker Secret» si hacen falta.
- `/agents_wiki/front/ADR.md`: reescribir ADR-33 y añadir ADR-34.
- `/agents_wiki/index.md`: las `description` cambiadas.

### ADR propuestos

```markdown
## ADR-33 · Dos Workers se despliegan desde dos ficheros de Wrangler
**Contexto:** desarrollo (`dev`) y producción (`main`) comparten repositorio y deben desplegarse de forma independiente; desarrollo ejecuta un Worker de autenticación y producción no debe heredarlo.
**Decisión:** `wrangler.jsonc` define solo el Worker `web` (desarrollo, con `main`, `ASSETS` y `run_worker_first`) y `wrangler.production.jsonc` define solo `web-production` con assets, sin Worker. Ninguno declara `routes`, y ambos cierran `workers.dev` y las previsualizaciones; los dominios se conectan en el panel; la cabecera `X-Robots-Tag` va en `_headers`.
**Alternativas descartadas:** un solo fichero con `env.production` (depende de la herencia de Wrangler), dos proyectos o carpetas (duplica código) y rutas y dominios declarados en el repositorio (un despliegue podría modificar la cuenta).
**Consecuencias:** producción se despliega con `npx wrangler deploy --config wrangler.production.jsonc`; cada configuración se comprueba con `--dry-run`.

## ADR-34 · Desarrollo se protege con Basic Auth en un Worker, no con Cloudflare Access
**Contexto:** el entorno de desarrollo es público; Cloudflare Access exige cuenta Zero Trust y puede requerir datos de pago.
**Decisión:** `workers/auth-dev` exige HTTP Basic Authentication (correo y contraseña de los secretos `DEV_AUTH_USERNAME` y `DEV_AUTH_PASSWORD`) antes de servir cualquier recurso; compara en tiempo constante, responde 401 con `WWW-Authenticate`, 503 si faltan secretos y 403 en `http`, y marca las respuestas como `private, no-store`. Producción no la usa.
**Alternativas descartadas:** Cloudflare Access (coste y cuenta), límite de intentos con KV o Durable Objects (estado y coste), `robots.txt` público y credenciales en el código o en `wrangler.jsonc`.
**Consecuencias:** sin secretos, desarrollo queda inaccesible; la contraseña debe tener al menos 20 caracteres y rotarse al salir alguien del equipo; la protección se verifica tras el despliegue.
```

## Dudas pendientes

- ¿Añadir `.dev.vars*` a `.gitignore`? Hoy no está; las tareas usan un `.dev.vars` temporal fuera del repositorio.
- Confirmar con la documentación de Cloudflare que `ASSETS.fetch` aplica `_headers` y que `wrangler deploy` conserva los secretos.

## Discrepancias

- Plan SEO ([tareas](/agents_plans/2026-12-17-1524-seo-metadatos/tareas.md)): la tarea 15 (Access) se descarta y se cierra en la tarea 11; la tarea 13 cambia el comando de producción a `--config wrangler.production.jsonc`. ADR-33 se reescribe. El plan SEO no se toca salvo el check de la tarea 15, tras verificar.

## Descartado

- Cloudflare Access, KV o Durable Objects para limitar intentos, `robots.txt` público y redirección `http` en el Worker.
- Un solo `wrangler.jsonc` con `env.production`.
- Marcar la tarea 15 del plan SEO antes de verificar la protección.

## Fuera de alcance

- Login propio, sesiones, roles y doble factor.
- Cambios en producción, en la cuenta de Cloudflare, en Angular o en funcionalidades ajenas.
- Commits, merges, pushes y despliegues.
