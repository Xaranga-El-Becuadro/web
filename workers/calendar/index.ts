import { calcularMes } from './disponibilidad.ts';
import {
  consultarOcupacion,
  crearCacheToken,
  ErrorGoogle,
  type CacheToken,
  type DepsGoogle,
  type EntornoGoogle,
} from './google-calendar.ts';
import { horasValidas, type Bloque } from './horarios.ts';
import { REGLAS } from './reglas.ts';
import { fechaLocal, mesActual, sumarMeses } from './zona-horaria.ts';

export interface Entorno extends EntornoGoogle {
  /** Solo en `.dev.vars`: permite el origen `http://localhost:4200`. */
  PERMITIR_LOCALHOST?: string;
}

/** Parte de la Cache API de Workers que usa el manejador; `caches.default` no existe en Node. */
export interface CacheApi {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

export interface Deps {
  ahora: () => number;
  fetch: DepsGoogle['fetch'];
  cache: CacheApi;
  tokens: CacheToken;
  /** Equivale a `ctx.waitUntil`: trabajo que sigue tras responder. */
  esperar: (trabajo: Promise<unknown>) => void;
}

export const ORIGENES_PERMITIDOS = [
  'https://xarangaelbecuadro.com',
  'https://dev.xarangaelbecuadro.com',
];
export const ORIGEN_LOCAL = 'http://localhost:4200';
export const CACHE_SEGUNDOS = 300;
export const CACHE_HORARIOS_SEGUNDOS = 60;
export const MEMORIA_ERROR_MS = 30_000;
export const REINTENTO_SEGUNDOS = 30;

const RUTA_DISPONIBILIDAD = '/disponibilidad';
const RUTA_HORARIOS = '/horarios';
/** Clave interna de la caché de bloques: ninguna ruta del Worker la sirve. */
const RUTA_BLOQUES = '/__bloques';
const FORMATO_MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const FORMATO_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const FORMATO_DURACION = /^[1-9]\d{1,3}$/;

function origenPermitido(origen: string | null, env: Entorno): origen is string {
  if (!origen) return false;
  return (
    ORIGENES_PERMITIDOS.includes(origen) ||
    (env.PERMITIR_LOCALHOST === 'true' && origen === ORIGEN_LOCAL)
  );
}

function cabecerasCors(request: Request, env: Entorno): Record<string, string> {
  const origen = request.headers.get('Origin');
  return origenPermitido(origen, env) ? { 'Access-Control-Allow-Origin': origen } : {};
}

function responder(
  request: Request,
  env: Entorno,
  estado: number,
  cuerpo: string | null,
  extra: Record<string, string> = {},
): Response {
  return new Response(cuerpo, {
    status: estado,
    headers: {
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Origin',
      ...cabecerasCors(request, env),
      ...extra,
    },
  });
}

function json(
  request: Request,
  env: Entorno,
  estado: number,
  cuerpo: unknown,
  extra: Record<string, string>,
): Response {
  return responder(request, env, estado, JSON.stringify(cuerpo), {
    'Content-Type': 'application/json; charset=utf-8',
    ...extra,
  });
}

function sinCache(
  request: Request,
  env: Entorno,
  estado: number,
  error: string,
  extra: Record<string, string> = {},
) {
  return json(request, env, estado, { error }, { 'Cache-Control': 'no-store', ...extra });
}

function noDisponible(request: Request, env: Entorno): Response {
  return sinCache(request, env, 503, 'no-disponible', {
    'Retry-After': String(REINTENTO_SEGUNDOS),
  });
}

function etiquetaDeError(error: unknown): string {
  return error instanceof ErrorGoogle ? error.tipo : 'calendario';
}

function esFechaReal(fecha: string): boolean {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  return d.getUTCFullYear() === anio && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
}

/** Valor único de un parámetro de la URL, o `null` si falta o está repetido. */
function parametro(url: URL, nombre: string): string | null {
  const valores = url.searchParams.getAll(nombre);
  return valores.length === 1 ? valores[0] : null;
}

/** Fecha real entre hoy y el fin del mes de dentro de `mesesFuturos` meses, en `Europe/Madrid`. */
function fechaValida(fecha: string | null, ahora: number): fecha is string {
  if (fecha === null || !FORMATO_FECHA.test(fecha) || !esFechaReal(fecha)) return false;
  const ultimoMes = sumarMeses(mesActual(ahora), REGLAS.mesesFuturos);
  return fecha >= fechaLocal(ahora) && fecha.slice(0, 7) <= ultimoMes;
}

/** Minutos de una duración entera, múltiplo del paso y dentro de los límites; si no, `null`. */
function duracionValida(duracion: string | null): number | null {
  if (duracion === null || !FORMATO_DURACION.test(duracion)) return null;
  const minutos = Number(duracion);
  const valida =
    minutos % REGLAS.pasoMin === 0 &&
    minutos >= REGLAS.duracionMinimaMin &&
    minutos <= REGLAS.duracionMaximaMin;
  return valida ? minutos : null;
}

function bloquesValidos(valor: unknown): Bloque[] | null {
  if (!Array.isArray(valor)) return null;
  const bloques: Bloque[] = [];
  for (const b of valor) {
    if (typeof b?.inicio !== 'number' || typeof b?.fin !== 'number') return null;
    bloques.push({ inicio: b.inicio, fin: b.fin });
  }
  return bloques;
}

/**
 * Manejador con el reloj, `fetch`, la caché y el token inyectados. Guarda en memoria los meses que
 * fallaron y los en vuelo. Los bloques ocupados del mes se guardan en la caché bajo una clave
 * interna que ninguna ruta sirve, y de ella leen `/disponibilidad` y `/horarios`.
 */
export function crearManejador(deps: Deps): (request: Request, env: Entorno) => Promise<Response> {
  const fallos = new Map<string, number>();
  const enVuelo = new Map<string, Promise<Bloque[]>>();

  function consultar(mes: string, env: Entorno, claveBloques: Request): Promise<Bloque[]> {
    let promesa = enVuelo.get(mes);
    if (!promesa) {
      promesa = consultarOcupacion(env, mes, deps)
        .then((bloques) => {
          deps.esperar(
            deps.cache.put(
              claveBloques,
              new Response(JSON.stringify(bloques), {
                headers: {
                  'Content-Type': 'application/json; charset=utf-8',
                  'Cache-Control': `public, max-age=${CACHE_SEGUNDOS}`,
                },
              }),
            ),
          );
          return bloques;
        })
        .catch((error: unknown) => {
          fallos.set(mes, deps.ahora() + MEMORIA_ERROR_MS);
          // Solo la etiqueta del tipo de error: nunca valores, tokens ni respuestas de Google.
          console.error(`[web-calendar] error: ${etiquetaDeError(error)}`);
          throw error;
        })
        .finally(() => {
          enVuelo.delete(mes);
        });
      enVuelo.set(mes, promesa);
    }
    return promesa;
  }

  /** Bloques del mes: caché interna, memoria de errores y, si no, una única consulta a Google. */
  async function bloquesDelMes(mes: string, env: Entorno, url: URL): Promise<Bloque[]> {
    const claveBloques = new Request(`${url.origin}${RUTA_BLOQUES}?mes=${mes}`);
    const guardados = await deps.cache.match(claveBloques);
    if (guardados) {
      const bloques = bloquesValidos(await guardados.json().catch(() => null));
      if (bloques) return bloques;
    }
    if ((fallos.get(mes) ?? 0) > deps.ahora()) throw new ErrorGoogle('calendario');
    return consultar(mes, env, claveBloques);
  }

  async function disponibilidad(request: Request, env: Entorno, url: URL): Promise<Response> {
    const mes = parametro(url, 'mes');
    const actual = mesActual(deps.ahora());
    if (
      mes === null ||
      !FORMATO_MES.test(mes) ||
      mes < actual ||
      mes > sumarMeses(actual, REGLAS.mesesFuturos)
    ) {
      return sinCache(request, env, 400, 'mes-invalido');
    }

    const exito = (cuerpo: string) =>
      json(request, env, 200, JSON.parse(cuerpo), {
        'Cache-Control': `public, max-age=${CACHE_SEGUNDOS}`,
      });

    // La clave solo lleva `mes`: otros parámetros no la saltan.
    const clave = new Request(`${url.origin}${RUTA_DISPONIBILIDAD}?mes=${mes}`);
    const guardada = await deps.cache.match(clave);
    if (guardada) return exito(await guardada.text());

    let cuerpo: string;
    try {
      const bloques = await bloquesDelMes(mes, env, url);
      cuerpo = JSON.stringify({
        mes,
        dias: calcularMes(mes, bloques).map(({ fecha, estado }) => ({ fecha, estado })),
      });
    } catch {
      return noDisponible(request, env);
    }

    // Se guarda sin cabeceras CORS: valen para cualquier origen y se añaden en cada respuesta.
    deps.esperar(
      deps.cache.put(
        clave,
        new Response(cuerpo, {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': `public, max-age=${CACHE_SEGUNDOS}`,
          },
        }),
      ),
    );
    return exito(cuerpo);
  }

  async function horarios(request: Request, env: Entorno, url: URL): Promise<Response> {
    const ahora = deps.ahora();
    const fecha = parametro(url, 'fecha');
    if (!fechaValida(fecha, ahora)) return sinCache(request, env, 400, 'fecha-invalida');
    const duracion = duracionValida(parametro(url, 'duracion'));
    if (duracion === null) return sinCache(request, env, 400, 'duracion-invalida');

    let horas: string[];
    try {
      const bloques = await bloquesDelMes(fecha.slice(0, 7), env, url);
      horas = horasValidas(fecha, duracion, bloques, ahora);
    } catch {
      return noDisponible(request, env);
    }
    // Solo estos tres campos: nada de las actuaciones sale en la respuesta.
    return json(
      request,
      env,
      200,
      { fecha, duracion, horariosDisponibles: horas },
      { 'Cache-Control': `public, max-age=${CACHE_HORARIOS_SEGUNDOS}` },
    );
  }

  return async function manejar(request, env) {
    const url = new URL(request.url);
    const ruta =
      url.pathname === RUTA_DISPONIBILIDAD
        ? disponibilidad
        : url.pathname === RUTA_HORARIOS
          ? horarios
          : null;
    if (!ruta) return sinCache(request, env, 404, 'no-encontrado');

    if (request.method === 'OPTIONS') {
      return responder(request, env, 204, null, {
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
      });
    }
    if (request.method !== 'GET') {
      return sinCache(request, env, 405, 'metodo-no-permitido', { Allow: 'GET, OPTIONS' });
    }
    return ruta(request, env, url);
  };
}

const tokens = crearCacheToken();

export default {
  async fetch(
    request: Request,
    env: Entorno,
    ctx: { waitUntil(trabajo: Promise<unknown>): void },
  ): Promise<Response> {
    return manejadorPorDefecto(ctx)(request, env);
  },
};

let manejador: ((request: Request, env: Entorno) => Promise<Response>) | undefined;
let contexto: { waitUntil(trabajo: Promise<unknown>): void } | undefined;

function manejadorPorDefecto(ctx: { waitUntil(trabajo: Promise<unknown>): void }) {
  contexto = ctx;
  manejador ??= crearManejador({
    ahora: () => Date.now(),
    fetch: (url, init) => fetch(url, init),
    cache: (caches as unknown as { default: CacheApi }).default,
    tokens,
    esperar: (trabajo) => contexto?.waitUntil(trabajo),
  });
  return manejador;
}
