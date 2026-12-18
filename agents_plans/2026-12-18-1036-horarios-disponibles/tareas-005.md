---
type: plan
description: Fase 5. Wiki y ADR (incluida la reescritura de ADR-36), tareas manuales del responsable con el calendario real y revisión final.
sources:
  - resource: tareas-004.md
---

# Tareas · Fase 5: wiki, tareas manuales y revisión final

Actualiza la wiki con lo ya implementado y verificado, y deja claro qué comprueba el responsable con el calendario real.

## Intención

La wiki describe cómo es el sistema; tras las fases 1 a 4 hay que dejarla al día, reescribir ADR-36 (que ya no es verdad) y separar lo automático de lo que solo puede probar una persona con las credenciales reales.

## Contexto

- Cadena: [fase 4](tareas-004.md), [diseño](diseno.md), [especificación](especificacion.md). Wiki afectada: ver «Documentación».
- Reglas comunes: las de la fase 1. Antes de escribir ADR, leer el último número de `agents_wiki/front/ADR.md` y numerar a continuación.
- Las tareas manuales no se marcan sin confirmación del responsable. El push a `main`, que despliega `web-calendar` y `web-production`, lo hace el responsable.

## Tareas

### Parte 1 · Wiki (automático)

- [✅] **23. Páginas de la wiki**
  - Archivos: las de «Documentación», más `agents_wiki/index.md` si cambia alguna descripción.
  - Cambio: reglas y configuración de márgenes, algoritmo, contrato de `/horarios`, formulario, caché, límites técnicos y despliegue, sin copiar el plan.
  - Verificación: cada página enlaza, no contradice al código y su `description` está actualizada.

- [✅] **24. ADR**
  - Archivos: `agents_wiki/front/ADR.md`.
  - Cambio: reescribir ADR-36 y añadir los ADR propuestos al final, numerados a continuación del último.
  - Verificación: ninguna referencia a ADR-36 sigue diciendo 60 min o corte a las 06:00.

### Parte 2 · Tareas manuales del responsable (no se marcan sin confirmación)

- [✅] **25. Probar con el calendario real de pruebas**
  - Archivos: ninguno.
  - Cambio: en el calendario de pruebas, crear una actuación de 12:00 a 14:00, una recurrente, una de día completo y una que cruce medianoche y varios días; llamar a `/horarios` con 30 y 120 min y comparar con el ejemplo obligatorio.
  - Verificación: las horas válidas coinciden; el mes y el desplegable no se contradicen; los eventos «Mostrar como: Disponible» no bloquean.

- [✅] **26. Comprobar caché y privacidad en el dominio propio**
  - Archivos: ninguno.
  - Cambio: con `api.xarangaelbecuadro.com` conectado, comprobar `Cache-Control` y una sola consulta a Google por mes en los logs, y que `/__bloques` da 404.
  - Verificación: `curl -I` muestra `public, max-age=60`; ninguna respuesta contiene horas de actuaciones.

### Parte 3 · Revisión final

- [✅] **27. Revisión final**
  - Archivos: ninguno.
  - Cambio: ejecutar todo.
  - Verificación: `npm test -- --watch=false`, `npm run test:worker`, `npm run test:seo`, `npm run build`, `npm run build:prod`, `npx tsc -p workers/tsconfig.json --noEmit` y los e2e en chromium terminan en 0; `npx wrangler deploy --dry-run` de los tres Workers funciona; los otros dos Workers no cambian.

## Decisiones

- **La wiki se actualiza una sola vez, al final**: describe lo verificado.

## Documentación

- `/agents_wiki/front/calendario.md`: reglas de 90 min sin corte, algoritmo, `/horarios`, caché de intervalos y límites.
- `/agents_wiki/front/calendario-configuracion.md`: comprobaciones manuales y rutas del Worker.
- `/agents_wiki/dominio/contratacion.md`: duración libre, hora obligatoria, consulta excepcional y mensaje.
- `/agents_wiki/front/diseno.md`: formulario, resumen, avisos y hoy `pasado`.
- `/agents_wiki/front/i18n.md`: claves nuevas y las eliminadas.
- `/agents_wiki/front/datos.md`: modelo de la solicitud y reglas del cliente.
- `/agents_wiki/front/despliegue.md`: la API tiene dos rutas.
- `/agents_wiki/front/ADR.md`: reescritura de ADR-36 y ADR nuevos.

### ADR propuestos

```markdown
## ADR-36 · El estado de cada día se deriva de las horas de inicio válidas
**Contexto:** `freeBusy` solo da bloques ocupados; el mes y el desplegable de horas deben coincidir siempre.
**Decisión:** actuación mínima de 30 minutos, separación de 90 minutos por lado (margen 60 y transporte 30, separados), 24 horas al día sin corte de madrugada. Un día es `disponible` si valen todas las horas de inicio para 30 minutos, `parcial` si vale alguna y `ocupado` si no vale ninguna. Los pendientes siguen marcándose con «Mostrar como: Disponible».
**Alternativas descartadas:** un cálculo de huecos aparte para el mes, porque puede dar días `parcial` sin horas; mantener el corte de las 06:00, porque deja de tener sentido sin franja máxima.
**Consecuencias:** `calcularMes` y `/horarios` usan el mismo código; los valores están en `workers/calendar/reglas.ts`; la convención «Mostrar como» sigue dependiendo de que se marque bien.

## ADR-NN · Las horas de inicio se calculan por tiempo real con una sola función
**Contexto:** hay que dar horas cada 10 minutos con cambios de hora, cruces de medianoche y poco presupuesto de CPU en el Worker.
**Decisión:** los candidatos se generan desde la medianoche local en pasos reales de 10 minutos, con la etiqueta por desplazamiento y sin `Intl` por candidato; en octubre solo se ofrece la primera repetición y en marzo no existen las horas saltadas. Los bloques se amplían una sola vez y los candidatos se comparan sin volver a aplicar el margen.
**Alternativas descartadas:** comparar cada candidato con cada bloque usando `Intl`, por CPU; reloj de pared para la duración, por finales erróneos.
**Consecuencias:** la actuación pertenece a su fecha de inicio; los tests de cambio de hora son obligatorios.

## ADR-NN+1 · Los intervalos ocupados se comparten en una clave interna de la caché
**Contexto:** el mes y las horas necesitan los mismos intervalos privados y no se debe llamar a Google en cada cambio de duración.
**Decisión:** el Worker guarda los bloques del mes ampliado 5 minutos en `caches.default` bajo una clave que ninguna ruta sirve; `/horarios` responde con `Cache-Control: public, max-age=60`.
**Alternativas descartadas:** memoria del isolate, por más consultas y cuota; `no-store`, porque cada cambio del formulario llegaría al Worker.
**Consecuencias:** una consulta a Google por mes y 5 minutos; el desfase máximo con Google Calendar es de 5 minutos; hay que comprobar la clave interna en el dominio propio.

## ADR-NN+2 · Las reglas viven en el Worker y el cliente copia lo que ve
**Contexto:** Angular no puede importar de `/workers`, pero ambos deben coincidir.
**Decisión:** `workers/calendar/reglas.ts` manda; `core/config/disponibilidad.reglas.ts` tiene la copia mínima y un test del Worker falla si difieren.
**Alternativas descartadas:** que la API exponga las reglas, por la petición previa; un JSON compartido, por romper la independencia de `/workers`.
**Consecuencias:** cambiar una regla del cliente obliga a cambiar las dos y el test lo comprueba.

## ADR-NN+3 · La hora es obligatoria y, si no se puede comprobar, se escribe a mano con consulta por WhatsApp
**Contexto:** el formulario no puede bloquear al cliente si falla la API ni ofrecer horas que no existen.
**Decisión:** hora de inicio obligatoria; con la API caída o la fecha desconocida se pasa a un campo de hora; hoy se pinta `pasado` cuando `ahora + 6 h` supera las 23:50; la consulta excepcional (sin horas, no comprobado, más de 24 h) añade una línea al mismo mensaje de WhatsApp.
**Alternativas descartadas:** hora opcional con «por determinar», porque dejaría de comprobarse; bloquear el formulario sin API.
**Consecuencias:** el cliente siempre puede contactar; la comprobación de huecos solo se salta cuando no hay datos.
```

## Dudas pendientes

- Nada.

## Discrepancias

- ADR-36 se reescribe y las páginas del calendario cambian de reglas.

## Descartado

- Escribir la wiki fase a fase: cambiaría con cada fase.

## Fuera de alcance

- Cambios en otros Workers, SEO o autenticación, y los commits, el push y el despliegue.
