import { calcularMes } from './disponibilidad.ts';
import {
  consultarOcupacion,
  crearCacheToken,
  ErrorGoogle,
  type CacheToken,
  type DepsGoogle,
  type EntornoGoogle,
} from './google-calendar.ts';
import { mesActual, sumarMeses } from './zona-horaria.ts';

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
export const MESES_FUTUROS = 12;
export const CACHE_SEGUNDOS = 300;
export const MEMORIA_ERROR_MS = 30_000;
export const REINTENTO_SEGUNDOS = 30;

const RUTA = '/disponibilidad';
const FORMATO_MES = /^\d{4}-(0[1-9]|1[0-2])$/;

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

function etiquetaDeError(error: unknown): string {
  return error instanceof ErrorGoogle ? error.tipo : 'calendario';
}

/** Manejador con el reloj, `fetch`, la caché y el token inyectados. Guarda en memoria los meses que fallaron y los en vuelo. */
export function crearManejador(deps: Deps): (request: Request, env: Entorno) => Promise<Response> {
  const fallos = new Map<string, number>();
  const enVuelo = new Map<string, Promise<string>>();

  function consultar(mes: string, env: Entorno): Promise<string> {
    let promesa = enVuelo.get(mes);
    if (!promesa) {
      promesa = consultarOcupacion(env, mes, deps)
        .then((bloques) =>
          JSON.stringify({
            mes,
            dias: calcularMes(mes, bloques).map(({ fecha, estado }) => ({ fecha, estado })),
          }),
        )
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

  return async function manejar(request, env) {
    const url = new URL(request.url);
    if (url.pathname !== RUTA) return sinCache(request, env, 404, 'no-encontrado');

    if (request.method === 'OPTIONS') {
      return responder(request, env, 204, null, {
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Max-Age': '86400',
      });
    }
    if (request.method !== 'GET') {
      return sinCache(request, env, 405, 'metodo-no-permitido', { Allow: 'GET, OPTIONS' });
    }

    const mes = url.searchParams.get('mes');
    const actual = mesActual(deps.ahora());
    if (
      mes === null ||
      !FORMATO_MES.test(mes) ||
      mes < actual ||
      mes > sumarMeses(actual, MESES_FUTUROS)
    ) {
      return sinCache(request, env, 400, 'mes-invalido');
    }

    const exito = (cuerpo: string) =>
      json(request, env, 200, JSON.parse(cuerpo), {
        'Cache-Control': `public, max-age=${CACHE_SEGUNDOS}`,
      });
    const noDisponible = () =>
      sinCache(request, env, 503, 'no-disponible', { 'Retry-After': String(REINTENTO_SEGUNDOS) });

    // La clave solo lleva `mes`: otros parámetros no la saltan.
    const clave = new Request(`${url.origin}${RUTA}?mes=${mes}`);
    const guardada = await deps.cache.match(clave);
    if (guardada) return exito(await guardada.text());

    if ((fallos.get(mes) ?? 0) > deps.ahora()) return noDisponible();

    let cuerpo: string;
    try {
      cuerpo = await consultar(mes, env);
    } catch {
      return noDisponible();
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
