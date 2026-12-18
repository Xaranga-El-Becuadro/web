import assert from 'node:assert/strict';
import { afterEach, before, describe, it, mock } from 'node:test';
import {
  AMBITO,
  consultarOcupacion,
  crearCacheToken,
  ErrorGoogle,
  GRANT_TYPE,
  URL_FREEBUSY,
  URL_TOKEN,
  type DepsGoogle,
  type EntornoGoogle,
  type TipoErrorGoogle,
} from './google-calendar.ts';
import { inicioDelDia } from './zona-horaria.ts';

const CALENDARIO = 'calendario-ficticio@group.calendar.example';
const CORREO = 'cuenta-ficticia@proyecto.example';
const TOKEN = 'token-ficticio-de-acceso';
const AHORA = Date.UTC(2027, 2, 10, 12);

let clavePublica: CryptoKey;
let env: EntornoGoogle;

function base64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
}

function desdeBase64Url(texto: string): Uint8Array {
  const relleno = texto
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(texto.length / 4) * 4, '=');
  return Uint8Array.from(atob(relleno), (c) => c.charCodeAt(0));
}

before(async () => {
  const par = await crypto.subtle.generateKey(
    {
      name: 'RSASSA-PKCS1-v1_5',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['sign', 'verify'],
  );
  clavePublica = par.publicKey;
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', par.privateKey));
  const pem = `-----BEGIN PRIVATE KEY-----\n${base64(pkcs8)
    .match(/.{1,64}/g)!
    .join('\n')}\n-----END PRIVATE KEY-----\n`;
  env = {
    GOOGLE_CALENDAR_ID: CALENDARIO,
    GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: CORREO, private_key: pem }),
  };
});

interface Llamada {
  url: string;
  init: RequestInit;
}

type Respuesta = Response | Error | (() => Response | Promise<Response>);

function json(cuerpo: unknown, estado = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json' },
  });
}

function tokenOk(segundos = 3600): Response {
  return json({ access_token: TOKEN, expires_in: segundos, token_type: 'Bearer' });
}

function freebusyOk(busy: { start: string; end: string }[] = []): Response {
  return json({ calendars: { [CALENDARIO]: { busy } } });
}

/** Google simulado: una respuesta por URL, en cola; la última se repite. */
function crearDeps(
  respuestas: { token?: Respuesta[]; freebusy?: Respuesta[] },
  inicial = AHORA,
): DepsGoogle & { llamadas: Llamada[]; reloj: { ms: number } } {
  const llamadas: Llamada[] = [];
  const reloj = { ms: inicial };
  const colas = {
    token: [...(respuestas.token ?? [tokenOk()])],
    freebusy: [...(respuestas.freebusy ?? [freebusyOk()])],
  };
  return {
    llamadas,
    reloj,
    ahora: () => reloj.ms,
    tokens: crearCacheToken(),
    async fetch(url, init) {
      llamadas.push({ url, init });
      const cola = url === URL_TOKEN ? colas.token : colas.freebusy;
      const siguiente = cola.length > 1 ? cola.shift()! : cola[0];
      if (siguiente instanceof Error) throw siguiente;
      return typeof siguiente === 'function' ? siguiente() : siguiente.clone();
    },
  };
}

function deToken(llamadas: Llamada[]): Llamada[] {
  return llamadas.filter((l) => l.url === URL_TOKEN);
}

function deFreebusy(llamadas: Llamada[]): Llamada[] {
  return llamadas.filter((l) => l.url === URL_FREEBUSY);
}

async function fallo(promesa: Promise<unknown>): Promise<TipoErrorGoogle> {
  try {
    await promesa;
  } catch (e) {
    assert.ok(e instanceof ErrorGoogle, 'debe ser un ErrorGoogle');
    return e.tipo;
  }
  assert.fail('debía fallar');
}

afterEach(() => mock.restoreAll());

describe('token de la cuenta de servicio', () => {
  it('firma un JWT RS256 con cabecera, claims y ámbito exactos', async () => {
    const deps = crearDeps({});
    await consultarOcupacion(env, '2027-04', deps);

    const [peticion] = deToken(deps.llamadas);
    assert.equal(peticion.init.method, 'POST');
    assert.equal(
      new Headers(peticion.init.headers).get('Content-Type'),
      'application/x-www-form-urlencoded',
    );

    const cuerpo = new URLSearchParams(peticion.init.body as string);
    assert.equal(cuerpo.get('grant_type'), GRANT_TYPE);
    assert.equal(GRANT_TYPE, 'urn:ietf:params:oauth:grant-type:jwt-bearer');

    const [cabecera, reclamaciones, firma] = cuerpo.get('assertion')!.split('.');
    assert.deepEqual(JSON.parse(new TextDecoder().decode(desdeBase64Url(cabecera))), {
      alg: 'RS256',
      typ: 'JWT',
    });

    const claims = JSON.parse(new TextDecoder().decode(desdeBase64Url(reclamaciones)));
    assert.deepEqual(Object.keys(claims).sort(), ['aud', 'exp', 'iat', 'iss', 'scope']);
    assert.equal(claims.iss, CORREO);
    assert.equal(claims.scope, 'https://www.googleapis.com/auth/calendar.events.freebusy');
    assert.equal(AMBITO, claims.scope);
    assert.equal(claims.aud, 'https://oauth2.googleapis.com/token');
    assert.equal(claims.iat, Math.floor(AHORA / 1000));
    assert.equal(claims.exp, claims.iat + 3600);

    const valida = await crypto.subtle.verify(
      'RSASSA-PKCS1-v1_5',
      clavePublica,
      desdeBase64Url(firma),
      new TextEncoder().encode(`${cabecera}.${reclamaciones}`),
    );
    assert.ok(valida, 'la firma debe verificarse con la clave pública');
  });

  it('pide el token siempre a la URL fija', async () => {
    const deps = crearDeps({});
    await consultarOcupacion(env, '2027-04', deps);
    assert.equal(deToken(deps.llamadas)[0].url, 'https://oauth2.googleapis.com/token');
  });

  it('no usa un token_uri del JSON de la cuenta', async () => {
    const cuenta = JSON.parse(env.GOOGLE_SERVICE_ACCOUNT_JSON!);
    cuenta.token_uri = 'https://atacante.example/token';
    const deps = crearDeps({});
    await consultarOcupacion(
      { ...env, GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify(cuenta) },
      '2027-04',
      deps,
    );
    assert.ok(deps.llamadas.every((l) => !l.url.includes('atacante')));
  });

  it('reutiliza el token mientras no esté a punto de caducar', async () => {
    const deps = crearDeps({});
    await consultarOcupacion(env, '2027-04', deps);
    deps.reloj.ms += 54 * 60_000;
    await consultarOcupacion(env, '2027-05', deps);
    assert.equal(deToken(deps.llamadas).length, 1);
    assert.equal(deFreebusy(deps.llamadas).length, 2);
  });

  it('renueva el token 5 min antes de que caduque', async () => {
    const deps = crearDeps({});
    await consultarOcupacion(env, '2027-04', deps);
    deps.reloj.ms += 55 * 60_000;
    await consultarOcupacion(env, '2027-05', deps);
    assert.equal(deToken(deps.llamadas).length, 2);
  });

  it('con llamadas simultáneas hace una sola petición de token', async () => {
    const deps = crearDeps({});
    await Promise.all([
      consultarOcupacion(env, '2027-04', deps),
      consultarOcupacion(env, '2027-05', deps),
      consultarOcupacion(env, '2027-06', deps),
    ]);
    assert.equal(deToken(deps.llamadas).length, 1);
    assert.equal(deFreebusy(deps.llamadas).length, 3);
  });

  it('tras un fallo de token, la siguiente llamada lo vuelve a pedir', async () => {
    const deps = crearDeps({ token: [json({}, 500), tokenOk()] });
    assert.equal(await fallo(consultarOcupacion(env, '2027-04', deps)), 'red');
    await consultarOcupacion(env, '2027-04', deps);
    assert.equal(deToken(deps.llamadas).length, 2);
  });

  it('un 401 de freeBusy descarta el token guardado', async () => {
    const deps = crearDeps({ freebusy: [json({}, 401), freebusyOk()] });
    assert.equal(await fallo(consultarOcupacion(env, '2027-04', deps)), 'autenticacion');
    await consultarOcupacion(env, '2027-04', deps);
    assert.equal(deToken(deps.llamadas).length, 2);
  });
});

describe('consulta freeBusy', () => {
  it('envía el cuerpo con ámbito mínimo, zona y un único calendario', async () => {
    const deps = crearDeps({});
    await consultarOcupacion(env, '2027-03', deps);

    const [peticion] = deFreebusy(deps.llamadas);
    assert.equal(peticion.url, 'https://www.googleapis.com/calendar/v3/freeBusy');
    assert.equal(peticion.init.method, 'POST');
    assert.equal(new Headers(peticion.init.headers).get('Authorization'), `Bearer ${TOKEN}`);

    const cuerpo = JSON.parse(peticion.init.body as string);
    assert.deepEqual(Object.keys(cuerpo).sort(), ['items', 'timeMax', 'timeMin', 'timeZone']);
    assert.equal(cuerpo.timeZone, 'Europe/Madrid');
    assert.deepEqual(cuerpo.items, [{ id: CALENDARIO }]);
    // Desde las 00:00 del 28 de febrero hasta las 00:00 del 3 de abril (ya con horario de verano).
    assert.equal(cuerpo.timeMin, new Date(inicioDelDia('2027-02-28')).toISOString());
    assert.equal(cuerpo.timeMax, new Date(inicioDelDia('2027-04-03')).toISOString());
    assert.equal(cuerpo.timeMin, '2027-02-27T23:00:00.000Z');
    assert.equal(cuerpo.timeMax, '2027-04-02T22:00:00.000Z');
  });

  it('la ventana va de un día antes del primero a tres días después del último', async () => {
    const casos: [mes: string, desde: string, hasta: string][] = [
      ['2027-02', '2027-01-31', '2027-03-03'], // 28 días
      ['2028-02', '2028-01-31', '2028-03-03'], // 29 días
      ['2027-04', '2027-03-31', '2027-05-03'], // 30 días
      ['2027-01', '2026-12-31', '2027-02-03'], // 31 días
      ['2027-03', '2027-02-28', '2027-04-03'], // cambio de hora de primavera dentro del mes
      ['2027-10', '2027-09-30', '2027-11-03'], // cambio de hora de otoño dentro del mes
      ['2027-12', '2027-11-30', '2028-01-03'], // cambio de año
    ];
    for (const [mes, desde, hasta] of casos) {
      const deps = crearDeps({});
      await consultarOcupacion(env, mes, deps);
      const cuerpo = JSON.parse(deFreebusy(deps.llamadas)[0].init.body as string);
      assert.equal(cuerpo.timeMin, new Date(inicioDelDia(desde)).toISOString(), mes);
      assert.equal(cuerpo.timeMax, new Date(inicioDelDia(hasta)).toISOString(), mes);
    }
  });

  it('el primer día de enero consulta desde el 31 de diciembre', async () => {
    const deps = crearDeps({});
    await consultarOcupacion(env, '2028-01', deps);
    const cuerpo = JSON.parse(deFreebusy(deps.llamadas)[0].init.body as string);
    assert.equal(cuerpo.timeMin, '2027-12-30T23:00:00.000Z');
  });

  it('convierte los bloques ocupados a instantes', async () => {
    const deps = crearDeps({
      freebusy: [
        freebusyOk([{ start: '2027-03-10T20:00:00+01:00', end: '2027-03-10T22:30:00+01:00' }]),
      ],
    });
    const bloques = await consultarOcupacion(env, '2027-03', deps);
    assert.deepEqual(bloques, [
      { inicio: Date.UTC(2027, 2, 10, 19), fin: Date.UTC(2027, 2, 10, 21, 30) },
    ]);
  });

  it('un calendario sin bloques devuelve una lista vacía', async () => {
    assert.deepEqual(await consultarOcupacion(env, '2027-03', crearDeps({})), []);
  });
});

describe('errores de Google', () => {
  const casos: [string, { token?: Respuesta[]; freebusy?: Respuesta[] }, TipoErrorGoogle][] = [
    ['token 400', { token: [json({}, 400)] }, 'autenticacion'],
    ['token 401', { token: [json({}, 401)] }, 'autenticacion'],
    ['token 429', { token: [json({}, 429)] }, 'cuota'],
    ['token 503', { token: [json({}, 503)] }, 'red'],
    ['token sin access_token', { token: [json({ expires_in: 3600 })] }, 'autenticacion'],
    ['token sin expires_in', { token: [json({ access_token: TOKEN })] }, 'autenticacion'],
    [
      'token con JSON mal formado',
      { token: [new Response('no es json', { status: 200 })] },
      'autenticacion',
    ],
    ['token con error de red', { token: [new TypeError('red caída')] }, 'red'],
    ['freeBusy 401', { freebusy: [json({}, 401)] }, 'autenticacion'],
    ['freeBusy 403', { freebusy: [json({}, 403)] }, 'calendario'],
    ['freeBusy 404', { freebusy: [json({}, 404)] }, 'calendario'],
    ['freeBusy 429', { freebusy: [json({}, 429)] }, 'cuota'],
    ['freeBusy 500', { freebusy: [json({}, 500)] }, 'red'],
    ['freeBusy 503', { freebusy: [json({}, 503)] }, 'red'],
    ['freeBusy con error de red', { freebusy: [new TypeError('red caída')] }, 'red'],
    [
      'freeBusy con JSON mal formado',
      { freebusy: [new Response('<html>', { status: 200 })] },
      'calendario',
    ],
    ['freeBusy con JSON vacío', { freebusy: [json({})] }, 'calendario'],
    [
      'freeBusy con calendario ausente',
      { freebusy: [json({ calendars: { otro: { busy: [] } } })] },
      'calendario',
    ],
    [
      'freeBusy con errors en el calendario',
      {
        freebusy: [
          json({ calendars: { [CALENDARIO]: { errors: [{ reason: 'notFound' }], busy: [] } } }),
        ],
      },
      'calendario',
    ],
    ['freeBusy sin busy', { freebusy: [json({ calendars: { [CALENDARIO]: {} } })] }, 'calendario'],
    [
      'freeBusy con bloque de fecha inválida',
      { freebusy: [freebusyOk([{ start: 'ayer', end: 'hoy' }])] },
      'calendario',
    ],
  ];

  for (const [nombre, respuestas, tipo] of casos) {
    it(`${nombre}: ErrorGoogle '${tipo}'`, async () => {
      assert.equal(await fallo(consultarOcupacion(env, '2027-04', crearDeps(respuestas))), tipo);
    });
  }

  it('un error no contiene valores de Google ni secretos', async () => {
    const deps = crearDeps({
      freebusy: [json({ error: { message: 'detalle-secreto-de-google' } }, 500)],
    });
    try {
      await consultarOcupacion(env, '2027-04', deps);
      assert.fail('debía fallar');
    } catch (e) {
      const texto = `${(e as Error).message} ${(e as Error).stack}`;
      assert.ok(!texto.includes('detalle-secreto-de-google'));
      assert.ok(!texto.includes(TOKEN));
      assert.ok(!texto.includes(CORREO));
    }
  });
});

describe('credenciales', () => {
  const sinGoogle = async (): Promise<Response> => {
    assert.fail('no debe llamar a Google sin credenciales válidas');
  };

  async function sinCredenciales(parcial: EntornoGoogle): Promise<void> {
    const deps: DepsGoogle = { fetch: sinGoogle, ahora: () => AHORA, tokens: crearCacheToken() };
    assert.equal(await fallo(consultarOcupacion(parcial, '2027-04', deps)), 'credenciales');
  }

  it('falta GOOGLE_CALENDAR_ID', () => sinCredenciales({ ...env, GOOGLE_CALENDAR_ID: undefined }));
  it('GOOGLE_CALENDAR_ID vacío', () => sinCredenciales({ ...env, GOOGLE_CALENDAR_ID: '  ' }));
  it('falta GOOGLE_SERVICE_ACCOUNT_JSON', () =>
    sinCredenciales({ ...env, GOOGLE_SERVICE_ACCOUNT_JSON: undefined }));
  it('GOOGLE_SERVICE_ACCOUNT_JSON vacío', () =>
    sinCredenciales({ ...env, GOOGLE_SERVICE_ACCOUNT_JSON: '' }));
  it('JSON inválido', () =>
    sinCredenciales({ ...env, GOOGLE_SERVICE_ACCOUNT_JSON: '{no es json' }));
  it('JSON que no es un objeto', () =>
    sinCredenciales({ ...env, GOOGLE_SERVICE_ACCOUNT_JSON: '"texto"' }));
  it('sin client_email', () =>
    sinCredenciales({ ...env, GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({ private_key: 'x' }) }));
  it('sin private_key', () =>
    sinCredenciales({
      ...env,
      GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: CORREO }),
    }));
  it('private_key que no es una clave', () =>
    sinCredenciales({
      ...env,
      GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({
        client_email: CORREO,
        private_key: 'no-es-una-clave',
      }),
    }));
});

describe('privacidad en logs', () => {
  it('ningún valor sensible se escribe en consola, con éxito o con fallo', async () => {
    const espias = (['log', 'info', 'warn', 'error', 'debug'] as const).map((metodo) =>
      mock.method(console, metodo, () => {}),
    );

    await consultarOcupacion(env, '2027-04', crearDeps({}));
    await fallo(consultarOcupacion(env, '2027-04', crearDeps({ freebusy: [json({}, 500)] })));
    await fallo(
      consultarOcupacion({ ...env, GOOGLE_SERVICE_ACCOUNT_JSON: '{' }, '2027-04', crearDeps({})),
    );

    const escrito = espias
      .flatMap((espia) => espia.mock.calls.map((c) => JSON.stringify(c.arguments)))
      .join(' ');
    for (const secreto of [TOKEN, CORREO, CALENDARIO, 'PRIVATE KEY']) {
      assert.ok(!escrito.includes(secreto), `no debe escribir ${secreto}`);
    }
  });
});
