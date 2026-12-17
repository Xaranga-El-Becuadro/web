import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import manejador, { iguales, leerCredenciales, type Entorno } from './index.ts';

const USUARIO = 'equipo@ejemplo.test';
const CLAVE = 'clave-ficticia:con-dos-puntos-ñ-€';

function basic(usuario: string, clave: string): string {
  const bytes = new TextEncoder().encode(`${usuario}:${clave}`);
  return 'Basic ' + btoa(String.fromCharCode(...bytes));
}

function entorno(parcial: Partial<Entorno> = {}): Entorno & { llamadas: number } {
  const e = {
    llamadas: 0,
    DEV_AUTH_USERNAME: USUARIO,
    DEV_AUTH_PASSWORD: CLAVE,
    ASSETS: {
      async fetch(): Promise<Response> {
        e.llamadas++;
        return new Response('contenido', {
          headers: { 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'public, max-age=60' },
        });
      },
    },
    ...parcial,
  };
  return e;
}

function peticion(ruta = '/', autorizacion?: string, base = 'https://dev.ejemplo.test'): Request {
  return new Request(base + ruta, autorizacion ? { headers: { Authorization: autorizacion } } : {});
}

describe('auth-dev', () => {
  it('responde 401 con WWW-Authenticate sin credenciales y no consulta ASSETS', async () => {
    const env = entorno();
    const r = await manejador.fetch(peticion(), env);
    assert.equal(r.status, 401);
    assert.match(r.headers.get('WWW-Authenticate') ?? '', /^Basic realm="Desarrollo"/);
    assert.equal(r.headers.get('Cache-Control'), 'no-store');
    assert.equal(r.headers.get('X-Robots-Tag'), 'noindex, nofollow');
    assert.equal(env.llamadas, 0);
  });

  it('rechaza un usuario incorrecto con la contraseña correcta', async () => {
    const env = entorno();
    const r = await manejador.fetch(peticion('/', basic('otro@ejemplo.test', CLAVE)), env);
    assert.equal(r.status, 401);
    assert.equal(env.llamadas, 0);
  });

  it('rechaza una contraseña incorrecta con el usuario correcto', async () => {
    const env = entorno();
    const r = await manejador.fetch(peticion('/', basic(USUARIO, CLAVE + 'x')), env);
    assert.equal(r.status, 401);
    assert.equal(env.llamadas, 0);
  });

  it('acepta credenciales correctas con ":" y caracteres no ASCII, y delega en ASSETS', async () => {
    const env = entorno();
    const r = await manejador.fetch(peticion('/', basic(USUARIO, CLAVE)), env);
    assert.equal(r.status, 200);
    assert.equal(await r.text(), 'contenido');
    assert.equal(env.llamadas, 1);
  });

  it('acepta el esquema Basic sin distinguir mayúsculas', async () => {
    const r = await manejador.fetch(
      peticion('/', basic(USUARIO, CLAVE).replace('Basic', 'bAsIc')),
      entorno(),
    );
    assert.equal(r.status, 200);
  });

  it('rechaza cabeceras malformadas', async () => {
    for (const cabecera of [
      'Bearer abc',
      'Basic ',
      'Basic !!!no-es-base64!!!',
      'Basic ' + btoa('sin-dos-puntos'),
      'Basic ' + btoa('\xff\xfe:\xff'),
    ]) {
      const env = entorno();
      const r = await manejador.fetch(peticion('/', cabecera), env);
      assert.equal(r.status, 401, cabecera);
      assert.equal(env.llamadas, 0, cabecera);
    }
  });

  it('rechaza esquemas distintos de Basic aunque la carga sea correcta', async () => {
    const carga = basic(USUARIO, CLAVE).slice('Basic '.length);
    for (const esquema of ['Bearer', 'Digest', 'Token']) {
      const env = entorno();
      const r = await manejador.fetch(peticion('/', `${esquema} ${carga}`), env);
      assert.equal(r.status, 401, esquema);
      assert.equal(env.llamadas, 0, esquema);
    }
  });

  it('rechaza bytes que no son UTF-8 válido aunque el reemplazo coincidiera con los secretos', async () => {
    const env = entorno({ DEV_AUTH_USERNAME: '�', DEV_AUTH_PASSWORD: '�' });
    const r = await manejador.fetch(peticion('/', 'Basic ' + btoa('\xff:\xff')), env);
    assert.equal(r.status, 401);
    assert.equal(env.llamadas, 0);
  });

  it('responde 503 sin secretos, vacíos o parciales, incluso con credenciales', async () => {
    const casos: Partial<Entorno>[] = [
      { DEV_AUTH_USERNAME: undefined, DEV_AUTH_PASSWORD: undefined },
      { DEV_AUTH_USERNAME: '', DEV_AUTH_PASSWORD: '' },
      { DEV_AUTH_PASSWORD: undefined },
      { DEV_AUTH_USERNAME: '' },
    ];
    for (const caso of casos) {
      const env = entorno(caso);
      const r = await manejador.fetch(peticion('/', basic(USUARIO, CLAVE)), env);
      assert.equal(r.status, 503);
      assert.equal(r.headers.get('WWW-Authenticate'), null);
      assert.equal(env.llamadas, 0);
    }
  });

  it('un usuario y contraseña vacíos no entran si los secretos existen', async () => {
    const r = await manejador.fetch(peticion('/', basic('', '')), entorno());
    assert.equal(r.status, 401);
  });

  it('responde 403 en http aunque las credenciales sean correctas', async () => {
    const env = entorno();
    const r = await manejador.fetch(
      peticion('/', basic(USUARIO, CLAVE), 'http://dev.ejemplo.test'),
      env,
    );
    assert.equal(r.status, 403);
    assert.equal(env.llamadas, 0);
  });

  it('protege todas las rutas estáticas', async () => {
    for (const ruta of [
      '/',
      '/main-ABC.js',
      '/styles.css',
      '/images/a.webp',
      '/robots.txt',
      '/_headers',
    ]) {
      const env = entorno();
      const sin = await manejador.fetch(peticion(ruta), env);
      assert.equal(sin.status, 401, ruta);
      assert.equal(env.llamadas, 0, ruta);
      const con = await manejador.fetch(peticion(ruta, basic(USUARIO, CLAVE)), env);
      assert.equal(con.status, 200, ruta);
      assert.equal(env.llamadas, 1, ruta);
    }
  });

  it('marca la respuesta autenticada como privada, añade Vary y conserva X-Robots-Tag', async () => {
    const r = await manejador.fetch(peticion('/', basic(USUARIO, CLAVE)), entorno());
    assert.equal(r.headers.get('Cache-Control'), 'private, no-store');
    assert.match(r.headers.get('Vary') ?? '', /Authorization/);
    assert.equal(r.headers.get('X-Robots-Tag'), 'noindex, nofollow');
  });

  it('leerCredenciales separa en el primer ":"', () => {
    assert.deepEqual(leerCredenciales(basic('u', 'a:b:c')), { usuario: 'u', clave: 'a:b:c' });
    assert.equal(leerCredenciales(null), null);
  });

  it('iguales distingue textos de distinta longitud y mismo prefijo', async () => {
    assert.equal(await iguales('abc', 'abc'), true);
    assert.equal(await iguales('abc', 'abcd'), false);
    assert.equal(await iguales('', 'a'), false);
  });
});
