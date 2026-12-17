export interface Entorno {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DEV_AUTH_USERNAME?: string;
  DEV_AUTH_PASSWORD?: string;
}

export interface Credenciales {
  usuario: string;
  clave: string;
}

const REALM = 'Basic realm="Desarrollo", charset="UTF-8"';
const ENCODER = new TextEncoder();

/** Extrae usuario y contraseña de una cabecera `Authorization: Basic …`; `null` si está mal formada. */
export function leerCredenciales(cabecera: string | null): Credenciales | null {
  if (!cabecera || !/^basic /i.test(cabecera)) return null;
  let texto: string;
  try {
    const binario = atob(cabecera.slice(6).trim());
    const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
    texto = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
  const separador = texto.indexOf(':');
  if (separador < 0) return null;
  return { usuario: texto.slice(0, separador), clave: texto.slice(separador + 1) };
}

async function resumen(texto: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', ENCODER.encode(texto)));
}

/** Compara dos textos por su SHA-256 acumulando diferencias, sin salir antes de tiempo. */
export async function iguales(recibido: string, esperado: string): Promise<boolean> {
  const [a, b] = await Promise.all([resumen(recibido), resumen(esperado)]);
  let diferencia = 0;
  for (let i = 0; i < a.length; i++) diferencia |= a[i] ^ b[i];
  return diferencia === 0;
}

function denegar(estado: number, cuerpo: string, extra: Record<string, string> = {}): Response {
  return new Response(cuerpo, {
    status: estado,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
      ...extra,
    },
  });
}

export async function manejar(request: Request, env: Entorno): Promise<Response> {
  if (new URL(request.url).protocol !== 'https:') {
    return denegar(403, 'HTTPS requerido');
  }
  const usuario = env.DEV_AUTH_USERNAME;
  const clave = env.DEV_AUTH_PASSWORD;
  if (!usuario || !clave) {
    return denegar(503, 'Servicio no disponible');
  }

  const recibidas = leerCredenciales(request.headers.get('Authorization'));
  if (recibidas) {
    const [okUsuario, okClave] = await Promise.all([
      iguales(recibidas.usuario, usuario),
      iguales(recibidas.clave, clave),
    ]);
    if (okUsuario && okClave) {
      const respuesta = await env.ASSETS.fetch(request);
      const salida = new Response(respuesta.body, respuesta);
      salida.headers.set('Cache-Control', 'private, no-store');
      salida.headers.append('Vary', 'Authorization');
      return salida;
    }
  }
  return denegar(401, 'Autenticación requerida', { 'WWW-Authenticate': REALM });
}

export default { fetch: manejar };
