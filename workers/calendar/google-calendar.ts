import type { Bloque } from './disponibilidad.ts';
import { diasDelMes, inicioDelDia, MS_MINUTO, sumarDias, ZONA } from './zona-horaria.ts';

export type TipoErrorGoogle = 'credenciales' | 'autenticacion' | 'cuota' | 'calendario' | 'red';

/** Error controlado: solo lleva una etiqueta del motivo, nunca valores, tokens ni respuestas de Google. */
export class ErrorGoogle extends Error {
  readonly tipo: TipoErrorGoogle;

  constructor(tipo: TipoErrorGoogle) {
    super(tipo);
    this.name = 'ErrorGoogle';
    this.tipo = tipo;
  }
}

export interface EntornoGoogle {
  GOOGLE_CALENDAR_ID?: string;
  GOOGLE_SERVICE_ACCOUNT_JSON?: string;
}

export interface TokenGuardado {
  correo: string;
  valor: string;
  caduca: number;
}

/** Token de acceso en memoria, con la petición en vuelo compartida entre llamadas simultáneas. */
export interface CacheToken {
  token?: TokenGuardado;
  enVuelo?: Promise<TokenGuardado>;
}

export interface DepsGoogle {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  /** Reloj en ms. */
  ahora: () => number;
  tokens: CacheToken;
}

/** URL fija: nunca se lee del JSON de la cuenta de servicio. */
export const URL_TOKEN = 'https://oauth2.googleapis.com/token';
export const URL_FREEBUSY = 'https://www.googleapis.com/calendar/v3/freeBusy';
export const AMBITO = 'https://www.googleapis.com/auth/calendar.events.freebusy';
export const GRANT_TYPE = 'urn:ietf:params:oauth:grant-type:jwt-bearer';

/** Vigencia de la aserción JWT (Google admite como máximo 1 hora). */
const VIGENCIA_JWT_S = 3600;
/** El token se renueva con este margen antes de caducar. */
const MARGEN_RENOVACION_MS = 5 * MS_MINUTO;
/** Días que se piden por detrás del último día del mes (cubren 24 h de duración más la separación). */
const DIAS_DESPUES = 3;

interface Credenciales {
  calendarId: string;
  correo: string;
  clavePrivada: string;
}

export function crearCacheToken(): CacheToken {
  return {};
}

function textoNoVacio(valor: unknown): valor is string {
  return typeof valor === 'string' && valor.trim().length > 0;
}

/** Valida los secretos; cualquier carencia es `credenciales`. */
export function leerCredenciales(env: EntornoGoogle): Credenciales {
  const calendarId = env.GOOGLE_CALENDAR_ID;
  const bruto = env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!textoNoVacio(calendarId) || !textoNoVacio(bruto)) throw new ErrorGoogle('credenciales');

  let cuenta: unknown;
  try {
    cuenta = JSON.parse(bruto);
  } catch {
    throw new ErrorGoogle('credenciales');
  }
  if (typeof cuenta !== 'object' || cuenta === null) throw new ErrorGoogle('credenciales');
  const { client_email: correo, private_key: clave } = cuenta as Record<string, unknown>;
  if (!textoNoVacio(correo) || !textoNoVacio(clave)) throw new ErrorGoogle('credenciales');

  return { calendarId: calendarId.trim(), correo: correo.trim(), clavePrivada: clave };
}

function base64Url(bytes: Uint8Array): string {
  let binario = '';
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function textoBase64Url(texto: string): string {
  return base64Url(new TextEncoder().encode(texto));
}

async function importarClave(pem: string): Promise<CryptoKey> {
  try {
    const cuerpo = pem
      .replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '')
      .replace(/\\n/g, '')
      .replace(/\s+/g, '');
    const der = Uint8Array.from(atob(cuerpo), (c) => c.charCodeAt(0));
    return await crypto.subtle.importKey(
      'pkcs8',
      der,
      { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
      false,
      ['sign'],
    );
  } catch {
    throw new ErrorGoogle('credenciales');
  }
}

/** Aserción JWT RS256 firmada con la clave de la cuenta de servicio. */
export async function firmarJwt(credenciales: Credenciales, ahoraMs: number): Promise<string> {
  const clave = await importarClave(credenciales.clavePrivada);
  const iat = Math.floor(ahoraMs / 1000);
  const cabecera = textoBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const reclamaciones = textoBase64Url(
    JSON.stringify({
      iss: credenciales.correo,
      scope: AMBITO,
      aud: URL_TOKEN,
      iat,
      exp: iat + VIGENCIA_JWT_S,
    }),
  );
  const firmando = `${cabecera}.${reclamaciones}`;
  let firma: ArrayBuffer;
  try {
    firma = await crypto.subtle.sign(
      'RSASSA-PKCS1-v1_5',
      clave,
      new TextEncoder().encode(firmando),
    );
  } catch {
    throw new ErrorGoogle('credenciales');
  }
  return `${firmando}.${base64Url(new Uint8Array(firma))}`;
}

function errorPorEstado(estado: number, trasAutenticar: boolean): ErrorGoogle {
  if (estado === 429) return new ErrorGoogle('cuota');
  if (estado >= 500) return new ErrorGoogle('red');
  if (trasAutenticar) return new ErrorGoogle(estado === 401 ? 'autenticacion' : 'calendario');
  return new ErrorGoogle('autenticacion');
}

async function llamar(deps: DepsGoogle, url: string, init: RequestInit): Promise<Response> {
  try {
    return await deps.fetch(url, init);
  } catch {
    throw new ErrorGoogle('red');
  }
}

async function leerJson(respuesta: Response, tipo: TipoErrorGoogle): Promise<unknown> {
  try {
    return await respuesta.json();
  } catch {
    throw new ErrorGoogle(tipo);
  }
}

async function pedirToken(credenciales: Credenciales, deps: DepsGoogle): Promise<TokenGuardado> {
  const ahora = deps.ahora();
  const aserto = await firmarJwt(credenciales, ahora);
  const cuerpo = new URLSearchParams({ grant_type: GRANT_TYPE, assertion: aserto });
  const respuesta = await llamar(deps, URL_TOKEN, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: cuerpo.toString(),
  });
  if (!respuesta.ok) throw errorPorEstado(respuesta.status, false);

  const datos = (await leerJson(respuesta, 'autenticacion')) as Record<string, unknown> | null;
  const valor = datos?.['access_token'];
  const segundos = datos?.['expires_in'];
  if (!textoNoVacio(valor) || typeof segundos !== 'number' || !(segundos > 0)) {
    throw new ErrorGoogle('autenticacion');
  }
  return { correo: credenciales.correo, valor, caduca: ahora + segundos * 1000 };
}

/** Token de acceso reutilizado hasta 5 min antes de caducar; las llamadas simultáneas comparten una petición. */
async function obtenerToken(credenciales: Credenciales, deps: DepsGoogle): Promise<string> {
  const { tokens } = deps;
  const guardado = tokens.token;
  if (
    guardado &&
    guardado.correo === credenciales.correo &&
    deps.ahora() < guardado.caduca - MARGEN_RENOVACION_MS
  ) {
    return guardado.valor;
  }

  tokens.enVuelo ??= pedirToken(credenciales, deps)
    .then((nuevo) => {
      tokens.token = nuevo;
      return nuevo;
    })
    .finally(() => {
      tokens.enVuelo = undefined;
    });
  return (await tokens.enVuelo).valor;
}

function aInstante(valor: unknown): number {
  const instante = typeof valor === 'string' ? Date.parse(valor) : NaN;
  if (Number.isNaN(instante)) throw new ErrorGoogle('calendario');
  return instante;
}

/**
 * Bloques ocupados del calendario para el mes `AAAA-MM`, ampliado: desde las 00:00 del día anterior
 * al primero hasta las 00:00 del tercer día posterior al último. Un inicio de cualquier fecha del
 * mes con la duración máxima (24 h) y la separación llega a 2 días y 90 min después de su fecha.
 * Cualquier fallo, o un `errors` no vacío, lanza `ErrorGoogle`: nunca se interpreta como «libre».
 */
export async function consultarOcupacion(
  env: EntornoGoogle,
  mes: string,
  deps: DepsGoogle,
): Promise<Bloque[]> {
  const credenciales = leerCredenciales(env);
  const dias = diasDelMes(mes);
  const timeMin = new Date(inicioDelDia(sumarDias(dias[0], -1))).toISOString();
  const timeMax = new Date(
    inicioDelDia(sumarDias(dias[dias.length - 1], DIAS_DESPUES)),
  ).toISOString();

  const token = await obtenerToken(credenciales, deps);
  const respuesta = await llamar(deps, URL_FREEBUSY, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      timeMin,
      timeMax,
      timeZone: ZONA,
      items: [{ id: credenciales.calendarId }],
    }),
  });
  if (!respuesta.ok) {
    if (respuesta.status === 401) deps.tokens.token = undefined;
    throw errorPorEstado(respuesta.status, true);
  }

  const datos = (await leerJson(respuesta, 'calendario')) as {
    calendars?: Record<string, { errors?: unknown[]; busy?: { start?: unknown; end?: unknown }[] }>;
  } | null;
  const calendario = datos?.calendars?.[credenciales.calendarId];
  if (!calendario || (calendario.errors?.length ?? 0) > 0 || !Array.isArray(calendario.busy)) {
    throw new ErrorGoogle('calendario');
  }

  return calendario.busy.map((b) => ({ inicio: aInstante(b?.start), fin: aInstante(b?.end) }));
}
