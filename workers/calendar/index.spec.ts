import assert from 'node:assert/strict';
import { afterEach, before, describe, it, mock } from 'node:test';
import { crearManejador, type CacheApi, type Deps, type Entorno } from './index.ts';
import { crearCacheToken, URL_FREEBUSY, URL_TOKEN } from './google-calendar.ts';

const CALENDARIO = 'calendario-ficticio@group.calendar.example';
const CORREO = 'cuenta-ficticia@proyecto.example';
const TOKEN = 'token-ficticio-de-acceso';
const BASE = 'https://api.ejemplo.test';
/** 15 de marzo de 2027 (12:00 UTC). */
const AHORA = Date.UTC(2027, 2, 15, 12);
const PRODUCCION = 'https://xarangaelbecuadro.com';
const DESARROLLO = 'https://dev.xarangaelbecuadro.com';

let env: Entorno;

function base64(bytes: Uint8Array): string {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s);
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
  const pkcs8 = new Uint8Array(await crypto.subtle.exportKey('pkcs8', par.privateKey));
  const pem = `-----BEGIN PRIVATE KEY-----\n${base64(pkcs8)
    .match(/.{1,64}/g)!
    .join('\n')}\n-----END PRIVATE KEY-----\n`;
  env = {
    GOOGLE_CALENDAR_ID: CALENDARIO,
    GOOGLE_SERVICE_ACCOUNT_JSON: JSON.stringify({ client_email: CORREO, private_key: pem }),
  };
});

afterEach(() => mock.restoreAll());

interface Busy {
  start: string;
  end: string;
}

/** Caché en memoria con la misma semántica que usa el manejador. */
function crearCache(): CacheApi & { entradas: Map<string, Response> } {
  const entradas = new Map<string, Response>();
  return {
    entradas,
    async match(request) {
      return entradas.get(request.url)?.clone();
    },
    async put(request, response) {
      entradas.set(request.url, response);
    },
  };
}

type Google = (url: string) => Response | Promise<Response>;

function jsonResp(cuerpo: unknown, estado = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { 'Content-Type': 'application/json' },
  });
}

function googleOk(busy: Busy[] = []): Google {
  return (url) =>
    url === URL_TOKEN
      ? jsonResp({ access_token: TOKEN, expires_in: 3600 })
      : jsonResp({ calendars: { [CALENDARIO]: { busy } } });
}

function crear(google: Google = googleOk(), inicial = AHORA) {
  const reloj = { ms: inicial };
  const llamadas: string[] = [];
  const cache = crearCache();
  const pendientes: Promise<unknown>[] = [];
  const deps: Deps = {
    ahora: () => reloj.ms,
    fetch: async (url) => {
      llamadas.push(url);
      return google(url);
    },
    cache,
    tokens: crearCacheToken(),
    esperar: (trabajo) => {
      pendientes.push(trabajo);
    },
  };
  const manejar = crearManejador(deps);
  return {
    reloj,
    llamadas,
    cache,
    freebusy: () => llamadas.filter((u) => u === URL_FREEBUSY).length,
    /** Respuestas públicas guardadas (sin la entrada interna de bloques). */
    publicas: () =>
      [...cache.entradas].filter(([clave]) => !clave.includes('/__bloques')).map(([, r]) => r),
    /** Claves internas de bloques guardadas. */
    internas: () => [...cache.entradas.keys()].filter((clave) => clave.includes('/__bloques')),
    pedir: async (ruta: string, init: RequestInit = {}, entorno: Entorno = env) => {
      const respuesta = await manejar(new Request(`${BASE}${ruta}`, init), entorno);
      await Promise.all(pendientes);
      return respuesta;
    },
  };
}

function conOrigen(origen: string): RequestInit {
  return { headers: { Origin: origen } };
}

describe('validación de mes', () => {
  it('sin mes: 400', async () => {
    const r = await crear().pedir('/disponibilidad');
    assert.equal(r.status, 400);
    assert.deepEqual(await r.json(), { error: 'mes-invalido' });
  });

  for (const mes of [
    '2027-3',
    '2027-13',
    '2027-00',
    'abril',
    '2027-03-01',
    '20270-03',
    '2027-03 ',
    '',
  ]) {
    it(`mal formado «${mes}»: 400`, async () => {
      const g = crear();
      const r = await g.pedir(`/disponibilidad?mes=${encodeURIComponent(mes)}`);
      assert.equal(r.status, 400);
      assert.equal(g.llamadas.length, 0, 'no debe llamar a Google');
    });
  }

  it('mes pasado: 400', async () => {
    const g = crear();
    assert.equal((await g.pedir('/disponibilidad?mes=2027-02')).status, 400);
    assert.equal(g.llamadas.length, 0);
  });

  it('mes actual: 200', async () => {
    assert.equal((await crear().pedir('/disponibilidad?mes=2027-03')).status, 200);
  });

  it('mes +12: 200', async () => {
    assert.equal((await crear().pedir('/disponibilidad?mes=2028-03')).status, 200);
  });

  it('mes +13: 400', async () => {
    const g = crear();
    assert.equal((await g.pedir('/disponibilidad?mes=2028-04')).status, 400);
    assert.equal(g.llamadas.length, 0);
  });

  it('el rango usa la fecha de Madrid: el 31 a las 23:30 UTC ya es el mes siguiente', async () => {
    const g = crear(googleOk(), Date.UTC(2027, 2, 31, 23, 30));
    assert.equal((await g.pedir('/disponibilidad?mes=2027-03')).status, 400);
    assert.equal((await g.pedir('/disponibilidad?mes=2027-04')).status, 200);
  });

  it('el cliente no puede indicar el calendario', async () => {
    const g = crear();
    const trampa = encodeURIComponent('otro@group.calendar.example');
    await g.pedir(
      `/disponibilidad?mes=2027-03&calendario=${trampa}&calendarId=${trampa}&id=${trampa}`,
    );
    assert.ok(!g.llamadas.some((u) => u.includes('otro')));
  });
});

describe('respuesta correcta', () => {
  it('devuelve mes y un estado por día con las cabeceras del diseño', async () => {
    const r = await crear().pedir('/disponibilidad?mes=2027-04');
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('Content-Type'), 'application/json; charset=utf-8');
    assert.equal(r.headers.get('Cache-Control'), 'public, max-age=300');
    assert.equal(r.headers.get('X-Content-Type-Options'), 'nosniff');
    assert.equal(r.headers.get('Vary'), 'Origin');

    const cuerpo = (await r.json()) as { mes: string; dias: { fecha: string; estado: string }[] };
    assert.equal(cuerpo.mes, '2027-04');
    assert.equal(cuerpo.dias.length, 30);
    assert.deepEqual(cuerpo.dias[0], { fecha: '2027-04-01', estado: 'disponible' });
  });

  it('refleja las actuaciones como parcial u ocupado', async () => {
    const busy: Busy[] = [
      { start: '2027-04-10T20:00:00+02:00', end: '2027-04-10T22:00:00+02:00' },
      { start: '2027-04-20T00:00:00+02:00', end: '2027-04-21T00:00:00+02:00' },
    ];
    const r = await crear(googleOk(busy)).pedir('/disponibilidad?mes=2027-04');
    const dias = Object.fromEntries(
      ((await r.json()) as { dias: { fecha: string; estado: string }[] }).dias.map((d) => [
        d.fecha,
        d.estado,
      ]),
    );
    assert.equal(dias['2027-04-10'], 'parcial');
    assert.equal(dias['2027-04-20'], 'ocupado');
    // La separación de 90 min tras un evento de día completo recorta el día siguiente.
    assert.equal(dias['2027-04-21'], 'parcial');
    assert.equal(dias['2027-04-22'], 'disponible');
  });
});

describe('métodos y rutas', () => {
  for (const metodo of ['POST', 'PUT', 'DELETE', 'PATCH']) {
    it(`${metodo}: 405 con Allow`, async () => {
      const r = await crear().pedir('/disponibilidad?mes=2027-04', { method: metodo });
      assert.equal(r.status, 405);
      assert.equal(r.headers.get('Allow'), 'GET, OPTIONS');
    });
  }

  for (const ruta of ['/', '/otra', '/disponibilidad/', '/api/disponibilidad']) {
    it(`ruta ${ruta}: 404`, async () => {
      const g = crear();
      assert.equal((await g.pedir(ruta)).status, 404);
      assert.equal(g.llamadas.length, 0);
    });
  }
});

describe('CORS', () => {
  it('origen de producción permitido', async () => {
    const r = await crear().pedir('/disponibilidad?mes=2027-04', conOrigen(PRODUCCION));
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), PRODUCCION);
  });

  it('origen de desarrollo permitido', async () => {
    const r = await crear().pedir('/disponibilidad?mes=2027-04', conOrigen(DESARROLLO));
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), DESARROLLO);
  });

  it('origen no permitido: sin cabecera CORS', async () => {
    const r = await crear().pedir('/disponibilidad?mes=2027-04', conOrigen('https://otro.example'));
    assert.equal(r.status, 200);
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
  });

  it('un origen parecido no cuela', async () => {
    for (const origen of [
      `${PRODUCCION}.atacante.example`,
      'http://xarangaelbecuadro.com',
      `${PRODUCCION}/`,
      'null',
    ]) {
      const r = await crear().pedir('/disponibilidad?mes=2027-04', conOrigen(origen));
      assert.equal(r.headers.get('Access-Control-Allow-Origin'), null, origen);
    }
  });

  it('sin origen: sin cabecera CORS', async () => {
    const r = await crear().pedir('/disponibilidad?mes=2027-04');
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
  });

  it('preflight de origen permitido: 204 con CORS', async () => {
    const g = crear();
    const r = await g.pedir('/disponibilidad', {
      method: 'OPTIONS',
      headers: { Origin: PRODUCCION },
    });
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), PRODUCCION);
    assert.equal(r.headers.get('Access-Control-Allow-Methods'), 'GET, OPTIONS');
    assert.equal(g.llamadas.length, 0);
  });

  it('preflight de origen no permitido: 204 sin CORS', async () => {
    const r = await crear().pedir('/disponibilidad', {
      method: 'OPTIONS',
      headers: { Origin: 'https://otro.example' },
    });
    assert.equal(r.status, 204);
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
  });

  it('localhost solo con PERMITIR_LOCALHOST=true', async () => {
    const con = await crear().pedir(
      '/disponibilidad?mes=2027-04',
      conOrigen('http://localhost:4200'),
      {
        ...env,
        PERMITIR_LOCALHOST: 'true',
      },
    );
    assert.equal(con.headers.get('Access-Control-Allow-Origin'), 'http://localhost:4200');

    const sin = await crear().pedir(
      '/disponibilidad?mes=2027-04',
      conOrigen('http://localhost:4200'),
    );
    assert.equal(sin.headers.get('Access-Control-Allow-Origin'), null);

    const otraVariable = await crear().pedir(
      '/disponibilidad?mes=2027-04',
      conOrigen('http://localhost:4200'),
      {
        ...env,
        PERMITIR_LOCALHOST: 'si',
      },
    );
    assert.equal(otraVariable.headers.get('Access-Control-Allow-Origin'), null);
  });

  it('otro puerto de localhost no se permite ni con la variable', async () => {
    const r = await crear().pedir(
      '/disponibilidad?mes=2027-04',
      conOrigen('http://localhost:9999'),
      {
        ...env,
        PERMITIR_LOCALHOST: 'true',
      },
    );
    assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
  });
});

describe('caché', () => {
  it('la segunda petición no llama a Google', async () => {
    const g = crear();
    await g.pedir('/disponibilidad?mes=2027-04');
    const antes = g.llamadas.length;
    const r = await g.pedir('/disponibilidad?mes=2027-04');
    assert.equal(r.status, 200);
    assert.equal(g.llamadas.length, antes);
    assert.equal(g.freebusy(), 1);
  });

  it('cada mes tiene su entrada', async () => {
    const g = crear();
    await g.pedir('/disponibilidad?mes=2027-04');
    await g.pedir('/disponibilidad?mes=2027-05');
    assert.equal(g.freebusy(), 2);
    assert.equal(g.publicas().length, 2);
    assert.equal(g.internas().length, 2);
  });

  it('parámetros extra no cambian la clave', async () => {
    const g = crear();
    await g.pedir('/disponibilidad?mes=2027-04');
    await g.pedir('/disponibilidad?mes=2027-04&x=1');
    await g.pedir('/disponibilidad?x=2&mes=2027-04&y=3');
    assert.equal(g.freebusy(), 1);
    assert.equal(g.publicas().length, 1);
    assert.equal(g.internas().length, 1);
  });

  it('el cuerpo cacheado no lleva CORS y la respuesta sí, según el origen', async () => {
    const g = crear();
    await g.pedir('/disponibilidad?mes=2027-04', conOrigen(PRODUCCION));
    const [guardada] = g.publicas();
    assert.equal(guardada.headers.get('Access-Control-Allow-Origin'), null);
    assert.equal(guardada.headers.get('Vary'), null);

    const deDesarrollo = await g.pedir('/disponibilidad?mes=2027-04', conOrigen(DESARROLLO));
    assert.equal(deDesarrollo.headers.get('Access-Control-Allow-Origin'), DESARROLLO);
    const deProduccion = await g.pedir('/disponibilidad?mes=2027-04', conOrigen(PRODUCCION));
    assert.equal(deProduccion.headers.get('Access-Control-Allow-Origin'), PRODUCCION);
    const sinOrigen = await g.pedir('/disponibilidad?mes=2027-04');
    assert.equal(sinOrigen.headers.get('Access-Control-Allow-Origin'), null);
    assert.equal(g.freebusy(), 1);
  });

  it('la respuesta desde caché mantiene las cabeceras de la respuesta', async () => {
    const g = crear();
    await g.pedir('/disponibilidad?mes=2027-04');
    const r = await g.pedir('/disponibilidad?mes=2027-04');
    assert.equal(r.headers.get('Cache-Control'), 'public, max-age=300');
    assert.equal(r.headers.get('Vary'), 'Origin');
    assert.equal(r.headers.get('X-Content-Type-Options'), 'nosniff');
  });

  it('las peticiones simultáneas del mismo mes comparten una sola consulta', async () => {
    const g = crear();
    const respuestas = await Promise.all(
      [1, 2, 3].map(() => g.pedir('/disponibilidad?mes=2027-04')),
    );
    assert.ok(respuestas.every((r) => r.status === 200));
    assert.equal(g.freebusy(), 1);
  });
});

describe('errores', () => {
  const GOOGLE_CAIDO: Google = (url) => (url === URL_TOKEN ? jsonResp({}, 500) : jsonResp({}, 500));

  it('sin secretos: 503 genérico sin llamar a Google', async () => {
    const g = crear();
    const r = await g.pedir('/disponibilidad?mes=2027-04', {}, {});
    assert.equal(r.status, 503);
    assert.equal(g.llamadas.length, 0);
  });

  it('con Google caído: 503 sin detalles, no cacheable y con Retry-After', async () => {
    const g = crear(GOOGLE_CAIDO);
    const r = await g.pedir('/disponibilidad?mes=2027-04');
    assert.equal(r.status, 503);
    assert.deepEqual(await r.json(), { error: 'no-disponible' });
    assert.equal(r.headers.get('Cache-Control'), 'no-store');
    assert.equal(r.headers.get('Retry-After'), '30');
    assert.equal(g.cache.entradas.size, 0, 'un error no se cachea');
  });

  it('un error no filtra el motivo ni los secretos', async () => {
    const g = crear((url) =>
      url === URL_TOKEN ? jsonResp({ error: 'detalle-secreto-de-google' }, 401) : jsonResp({}),
    );
    const r = await g.pedir('/disponibilidad?mes=2027-04', conOrigen(PRODUCCION));
    const texto = JSON.stringify([...r.headers]) + (await r.text());
    for (const prohibido of [
      'detalle-secreto-de-google',
      TOKEN,
      CORREO,
      CALENDARIO,
      'PRIVATE KEY',
      'autenticacion',
    ]) {
      assert.ok(!texto.includes(prohibido), `no debe contener ${prohibido}`);
    }
  });

  it('un 503 nunca marca días como disponibles', async () => {
    const r = await crear(GOOGLE_CAIDO).pedir('/disponibilidad?mes=2027-04');
    assert.ok(!('dias' in ((await r.json()) as object)));
  });

  it('memoria de 30 s: no vuelve a llamar a Google y pasados 30 s sí', async () => {
    let caido = true;
    const g = crear((url) => {
      if (caido) return jsonResp({}, 500);
      return googleOk()(url);
    });
    assert.equal((await g.pedir('/disponibilidad?mes=2027-04')).status, 503);
    const llamadasTrasElFallo = g.llamadas.length;

    caido = false;
    g.reloj.ms += 29_000;
    assert.equal((await g.pedir('/disponibilidad?mes=2027-04')).status, 503);
    assert.equal(g.llamadas.length, llamadasTrasElFallo, 'dentro de los 30 s no llama a Google');

    g.reloj.ms += 2_000;
    assert.equal((await g.pedir('/disponibilidad?mes=2027-04')).status, 200);
    assert.ok(g.llamadas.length > llamadasTrasElFallo);
  });

  it('la memoria de error es por mes', async () => {
    let caido = true;
    const g = crear((url) => (caido && url === URL_FREEBUSY ? jsonResp({}, 500) : googleOk()(url)));
    assert.equal((await g.pedir('/disponibilidad?mes=2027-04')).status, 503);
    caido = false;
    assert.equal((await g.pedir('/disponibilidad?mes=2027-05')).status, 200);
  });

  it('los errores solo escriben la etiqueta en el log', async () => {
    const espia = mock.method(console, 'error', () => {});
    const g = crear((url) =>
      url === URL_TOKEN ? jsonResp({ error: 'detalle-secreto-de-google' }, 401) : jsonResp({}),
    );
    await g.pedir('/disponibilidad?mes=2027-04', conOrigen(PRODUCCION));
    const escrito = JSON.stringify(espia.mock.calls.map((c) => c.arguments));
    assert.match(escrito, /autenticacion/);
    for (const prohibido of [
      'detalle-secreto-de-google',
      TOKEN,
      CORREO,
      CALENDARIO,
      'PRIVATE KEY',
      PRODUCCION,
    ]) {
      assert.ok(!escrito.includes(prohibido), `no debe escribir ${prohibido}`);
    }
  });
});

describe('privacidad', () => {
  const HOSTIL = {
    calendars: {
      [CALENDARIO]: {
        kind: 'calendar#freeBusyCalendar',
        summary: 'Boda de Maria Lopez',
        location: 'Calle Falsa 123',
        id: 'evento-id-secreto',
        creator: { email: 'cliente@ejemplo.test' },
        description: 'Telefono 600 123 456',
        busy: [
          {
            start: '2027-04-10T20:00:00+02:00',
            end: '2027-04-10T22:00:00+02:00',
            summary: 'Boda de Maria Lopez',
            location: 'Calle Falsa 123',
            id: 'evento-id-secreto',
            email: 'cliente@ejemplo.test',
            phone: '600 123 456',
          },
        ],
      },
    },
    summary: 'Boda de Maria Lopez',
  };

  it('el cuerpo solo contiene mes, dias[].fecha y dias[].estado', async () => {
    const r = await crear((url) =>
      url === URL_TOKEN ? jsonResp({ access_token: TOKEN, expires_in: 3600 }) : jsonResp(HOSTIL),
    ).pedir('/disponibilidad?mes=2027-04');
    const texto = await r.text();
    for (const prohibido of [
      'Maria',
      'Calle Falsa',
      'evento-id-secreto',
      'cliente@',
      '600 123',
      'summary',
      'location',
    ]) {
      assert.ok(!texto.includes(prohibido), `no debe contener ${prohibido}`);
    }
    const cuerpo = JSON.parse(texto);
    assert.deepEqual(Object.keys(cuerpo).sort(), ['dias', 'mes']);
    for (const dia of cuerpo.dias) assert.deepEqual(Object.keys(dia).sort(), ['estado', 'fecha']);
  });

  it('con Google hostil tampoco se cachea nada más que mes y días', async () => {
    const g = crear((url) =>
      url === URL_TOKEN ? jsonResp({ access_token: TOKEN, expires_in: 3600 }) : jsonResp(HOSTIL),
    );
    await g.pedir('/disponibilidad?mes=2027-04');
    const [guardada] = g.publicas();
    const texto = await guardada.text();
    assert.deepEqual(Object.keys(JSON.parse(texto)).sort(), ['dias', 'mes']);
    assert.ok(!texto.includes('Maria'));
  });

  it('un Google hostil no escribe datos en el log', async () => {
    const espias = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
      mock.method(console, m, () => {}),
    );
    const g = crear((url) =>
      url === URL_TOKEN ? jsonResp({ access_token: TOKEN, expires_in: 3600 }) : jsonResp(HOSTIL),
    );
    await g.pedir('/disponibilidad?mes=2027-04');
    const escrito = espias
      .flatMap((e) => e.mock.calls.map((c) => JSON.stringify(c.arguments)))
      .join(' ');
    for (const prohibido of [
      'Maria',
      'Calle Falsa',
      'evento-id-secreto',
      'cliente@',
      '600 123',
      TOKEN,
      CORREO,
    ]) {
      assert.ok(!escrito.includes(prohibido), `no debe escribir ${prohibido}`);
    }
  });
});

describe('caché interna de bloques', () => {
  const ACTUACION: Busy[] = [
    { start: '2027-04-10T12:00:00+02:00', end: '2027-04-10T14:00:00+02:00' },
  ];

  it('una sola consulta a Google sirve al mes y a las horas, con cualquier duración', async () => {
    const g = crear(googleOk(ACTUACION));
    await g.pedir('/disponibilidad?mes=2027-04');
    await g.pedir('/horarios?fecha=2027-04-10&duracion=30');
    await g.pedir('/horarios?fecha=2027-04-10&duracion=120');
    await g.pedir('/horarios?fecha=2027-04-11&duracion=240');
    assert.equal(g.freebusy(), 1);
  });

  it('las horas también alimentan al mes: el orden de las peticiones da igual', async () => {
    const g = crear(googleOk(ACTUACION));
    await g.pedir('/horarios?fecha=2027-04-10&duracion=30');
    const r = await g.pedir('/disponibilidad?mes=2027-04');
    assert.equal(r.status, 200);
    assert.equal(g.freebusy(), 1);
  });

  it('la clave interna no se sirve nunca, esté o no en la caché', async () => {
    const g = crear(googleOk(ACTUACION));
    assert.equal((await g.pedir('/__bloques?mes=2027-04')).status, 404);
    await g.pedir('/horarios?fecha=2027-04-10&duracion=30');
    assert.equal(g.internas().length, 1);
    const r = await g.pedir('/__bloques?mes=2027-04');
    assert.equal(r.status, 404);
    assert.deepEqual(await r.json(), { error: 'no-encontrado' });
  });

  it('la memoria de errores se comparte entre los dos endpoints', async () => {
    const g = crear(() => jsonResp({}, 500));
    assert.equal((await g.pedir('/horarios?fecha=2027-04-10&duracion=30')).status, 503);
    const llamadas = g.llamadas.length;
    assert.equal((await g.pedir('/disponibilidad?mes=2027-04')).status, 503);
    assert.equal((await g.pedir('/horarios?fecha=2027-04-11&duracion=60')).status, 503);
    assert.equal(g.llamadas.length, llamadas);
  });

  it('peticiones simultáneas de mes y horas comparten una consulta en vuelo', async () => {
    const g = crear(googleOk(ACTUACION));
    const respuestas = await Promise.all([
      g.pedir('/disponibilidad?mes=2027-04'),
      g.pedir('/horarios?fecha=2027-04-10&duracion=30'),
      g.pedir('/horarios?fecha=2027-04-10&duracion=120'),
      g.pedir('/horarios?fecha=2027-04-20&duracion=60'),
    ]);
    assert.ok(respuestas.every((r) => r.status === 200));
    assert.equal(g.freebusy(), 1);
  });

  it('una entrada interna corrupta se ignora y se vuelve a consultar', async () => {
    const g = crear(googleOk(ACTUACION));
    await g.cache.put(new Request(`${BASE}/__bloques?mes=2027-04`), new Response('no es json'));
    const r = await g.pedir('/horarios?fecha=2027-04-10&duracion=30');
    assert.equal(r.status, 200);
    assert.equal(g.freebusy(), 1);
  });

  it('el mes y las horas son coherentes: solo un día ocupado no tiene horas de 30 min', async () => {
    const g = crear(googleOk(ACTUACION));
    const mes = (await (await g.pedir('/disponibilidad?mes=2027-04')).json()) as {
      dias: { fecha: string; estado: string }[];
    };
    for (const { fecha, estado } of mes.dias) {
      const horas = (await (await g.pedir(`/horarios?fecha=${fecha}&duracion=30`)).json()) as {
        horariosDisponibles: string[];
      };
      assert.equal(estado === 'ocupado', horas.horariosDisponibles.length === 0, fecha);
    }
  });
});

describe('GET /horarios', () => {
  const ACTUACION: Busy[] = [
    { start: '2027-04-10T12:00:00+02:00', end: '2027-04-10T14:00:00+02:00' },
  ];

  interface Cuerpo {
    fecha: string;
    duracion: number;
    horariosDisponibles: string[];
  }

  async function horas(g: ReturnType<typeof crear>, ruta: string): Promise<Cuerpo> {
    const r = await g.pedir(ruta);
    assert.equal(r.status, 200);
    return (await r.json()) as Cuerpo;
  }

  describe('validación', () => {
    const invalidas: [ruta: string, error: string][] = [
      ['/horarios', 'fecha-invalida'],
      ['/horarios?duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2027-04-10', 'duracion-invalida'],
      ['/horarios?fecha=10-04-2027&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2027-4-10&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2027-02-30&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2027-13-01&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2027-00-10&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2027-03-14&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2020-01-01&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2028-04-01&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2027-04-10&fecha=2027-04-11&duracion=30', 'fecha-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=29', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=0', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=1441', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=1450', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=35', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=-30', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=NaN', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=30.5', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=1e2', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=030', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=', 'duracion-invalida'],
      ['/horarios?fecha=2027-04-10&duracion=30&duracion=60', 'duracion-invalida'],
    ];

    for (const [ruta, error] of invalidas) {
      it(`${ruta}: 400 ${error} sin tocar caché ni Google`, async () => {
        const g = crear();
        const r = await g.pedir(ruta);
        assert.equal(r.status, 400);
        assert.deepEqual(await r.json(), { error });
        assert.equal(r.headers.get('Cache-Control'), 'no-store');
        assert.equal(g.llamadas.length, 0);
        assert.equal(g.cache.entradas.size, 0);
      });
    }

    it('hoy, el último día del mes 12 y los límites de duración son válidos', async () => {
      const g = crear();
      for (const ruta of [
        '/horarios?fecha=2027-03-15&duracion=30',
        '/horarios?fecha=2028-03-31&duracion=1440',
      ]) {
        assert.equal((await g.pedir(ruta)).status, 200, ruta);
      }
    });

    it('«hoy» se mide en Europe/Madrid', async () => {
      // 23:30 UTC del 15 de marzo ya es el 16 en Madrid.
      const g = crear(googleOk(), Date.UTC(2027, 2, 15, 23, 30));
      assert.equal((await g.pedir('/horarios?fecha=2027-03-15&duracion=30')).status, 400);
      assert.equal((await g.pedir('/horarios?fecha=2027-03-16&duracion=30')).status, 200);
    });
  });

  describe('respuesta', () => {
    it('ejemplo obligatorio de 30 min con una actuación de 12:00 a 14:00', async () => {
      const cuerpo = await horas(
        crear(googleOk(ACTUACION)),
        '/horarios?fecha=2027-04-10&duracion=30',
      );
      assert.equal(cuerpo.fecha, '2027-04-10');
      assert.equal(cuerpo.duracion, 30);
      const h = cuerpo.horariosDisponibles;
      assert.ok(h.includes('10:00') && h.includes('15:30'));
      assert.ok(!h.includes('10:10') && !h.includes('15:20'));
      assert.deepEqual([...h].sort(), h, 'ordenadas');
      assert.equal(new Set(h).size, h.length, 'sin repetidas');
    });

    it('ejemplo obligatorio de 2 h', async () => {
      const h = (await horas(crear(googleOk(ACTUACION)), '/horarios?fecha=2027-04-10&duracion=120'))
        .horariosDisponibles;
      assert.ok(h.includes('08:30') && h.includes('15:30'));
      assert.ok(!h.includes('08:40'));
    });

    it('cabeceras: JSON, nosniff y caché pública de 60 s', async () => {
      const r = await crear().pedir('/horarios?fecha=2027-04-10&duracion=30');
      assert.equal(r.headers.get('Content-Type'), 'application/json; charset=utf-8');
      assert.equal(r.headers.get('Cache-Control'), 'public, max-age=60');
      assert.equal(r.headers.get('X-Content-Type-Options'), 'nosniff');
      assert.equal(r.headers.get('Vary'), 'Origin');
    });

    it('una fecha sin huecos devuelve la lista vacía', async () => {
      const completo: Busy[] = [
        { start: '2027-04-10T00:00:00+02:00', end: '2027-04-11T00:00:00+02:00' },
      ];
      const cuerpo = await horas(
        crear(googleOk(completo)),
        '/horarios?fecha=2027-04-10&duracion=30',
      );
      assert.deepEqual(cuerpo.horariosDisponibles, []);
    });

    it('una actuación del día anterior que cruza la medianoche se respeta', async () => {
      const cruza: Busy[] = [
        { start: '2027-04-09T23:00:00+02:00', end: '2027-04-10T01:00:00+02:00' },
      ];
      const cuerpo = await horas(crear(googleOk(cruza)), '/horarios?fecha=2027-04-10&duracion=30');
      assert.equal(cuerpo.horariosDisponibles[0], '02:30');
    });

    it('la antelación solo afecta a hoy (13:00 en Madrid: hoy desde las 19:00)', async () => {
      const g = crear();
      const hoy = await horas(g, '/horarios?fecha=2027-03-15&duracion=30');
      assert.equal(hoy.horariosDisponibles[0], '19:00');
      const manana = await horas(g, '/horarios?fecha=2027-03-16&duracion=30');
      assert.equal(manana.horariosDisponibles.length, 144);
    });

    it('el reloj avanza: pasados 30 min la primera hora de hoy también avanza', async () => {
      const g = crear();
      g.reloj.ms += 30 * 60_000;
      const hoy = await horas(g, '/horarios?fecha=2027-03-15&duracion=30');
      assert.equal(hoy.horariosDisponibles[0], '19:30');
    });
  });

  describe('métodos, rutas y CORS', () => {
    it('OPTIONS responde 204 con los métodos permitidos', async () => {
      const r = await crear().pedir('/horarios', { method: 'OPTIONS', ...conOrigen(PRODUCCION) });
      assert.equal(r.status, 204);
      assert.equal(r.headers.get('Access-Control-Allow-Methods'), 'GET, OPTIONS');
      assert.equal(r.headers.get('Access-Control-Allow-Origin'), PRODUCCION);
    });

    for (const metodo of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      it(`${metodo}: 405 con Allow`, async () => {
        const r = await crear().pedir('/horarios?fecha=2027-04-10&duracion=30', {
          method: metodo,
        });
        assert.equal(r.status, 405);
        assert.equal(r.headers.get('Allow'), 'GET, OPTIONS');
      });
    }

    for (const ruta of ['/horarios/', '/horario', '/api/horarios']) {
      it(`ruta ${ruta}: 404`, async () => {
        assert.equal((await crear().pedir(ruta)).status, 404);
      });
    }

    it('CORS: solo los orígenes permitidos reciben la cabecera', async () => {
      const g = crear();
      const ruta = '/horarios?fecha=2027-04-10&duracion=30';
      for (const origen of [PRODUCCION, DESARROLLO]) {
        const r = await g.pedir(ruta, conOrigen(origen));
        assert.equal(r.headers.get('Access-Control-Allow-Origin'), origen);
      }
      for (const origen of ['https://otro.example', 'http://localhost:4200']) {
        const r = await g.pedir(ruta, conOrigen(origen));
        assert.equal(r.headers.get('Access-Control-Allow-Origin'), null);
      }
      assert.equal((await g.pedir(ruta)).headers.get('Access-Control-Allow-Origin'), null);
    });

    it('localhost solo con PERMITIR_LOCALHOST', async () => {
      const r = await crear().pedir(
        '/horarios?fecha=2027-04-10&duracion=30',
        conOrigen('http://localhost:4200'),
        { ...env, PERMITIR_LOCALHOST: 'true' },
      );
      assert.equal(r.headers.get('Access-Control-Allow-Origin'), 'http://localhost:4200');
    });
  });

  describe('errores', () => {
    it('Google caído: 503 genérico, no cacheable y con Retry-After', async () => {
      const g = crear(() => jsonResp({}, 500));
      const r = await g.pedir('/horarios?fecha=2027-04-10&duracion=30');
      assert.equal(r.status, 503);
      assert.deepEqual(await r.json(), { error: 'no-disponible' });
      assert.equal(r.headers.get('Cache-Control'), 'no-store');
      assert.equal(r.headers.get('Retry-After'), '30');
      assert.equal(g.cache.entradas.size, 0);
    });

    it('sin secretos: 503 sin llamar a Google', async () => {
      const g = crear();
      const r = await g.pedir('/horarios?fecha=2027-04-10&duracion=30', {}, {});
      assert.equal(r.status, 503);
      assert.equal(g.llamadas.length, 0);
    });

    it('error de red: 503', async () => {
      const g = crear(() => {
        throw new TypeError('fallo de red');
      });
      assert.equal((await g.pedir('/horarios?fecha=2027-04-10&duracion=30')).status, 503);
    });

    it('un error no cuela horas libres y la memoria de 30 s se respeta', async () => {
      let caido = true;
      const g = crear((url) => (caido ? jsonResp({}, 500) : googleOk()(url)));
      const ruta = '/horarios?fecha=2027-04-10&duracion=30';
      assert.equal((await g.pedir(ruta)).status, 503);
      const llamadas = g.llamadas.length;
      caido = false;
      g.reloj.ms += 29_000;
      assert.equal((await g.pedir(ruta)).status, 503);
      assert.equal(g.llamadas.length, llamadas);
      g.reloj.ms += 2_000;
      assert.equal((await g.pedir(ruta)).status, 200);
    });
  });

  describe('privacidad', () => {
    const HOSTIL_HORAS = {
      calendars: {
        [CALENDARIO]: {
          summary: 'Boda de Maria Lopez',
          location: 'Calle Falsa 123',
          id: 'evento-id-secreto',
          busy: [
            {
              start: '2027-04-10T12:00:00+02:00',
              end: '2027-04-10T14:00:00+02:00',
              summary: 'Boda de Maria Lopez',
              location: 'Calle Falsa 123',
              id: 'evento-id-secreto',
              email: 'cliente@ejemplo.test',
            },
          ],
        },
      },
    };
    const googleHostil: Google = (url) =>
      url === URL_TOKEN
        ? jsonResp({ access_token: TOKEN, expires_in: 3600 })
        : jsonResp(HOSTIL_HORAS);

    it('la respuesta solo lleva fecha, duracion y horariosDisponibles', async () => {
      const g = crear(googleHostil);
      const r = await g.pedir('/horarios?fecha=2027-04-10&duracion=30', conOrigen(PRODUCCION));
      const texto = JSON.stringify([...r.headers]) + (await r.clone().text());
      for (const prohibido of [
        'Maria',
        'Calle Falsa',
        'evento-id-secreto',
        'cliente@',
        TOKEN,
        CORREO,
      ]) {
        assert.ok(!texto.includes(prohibido), `no debe contener ${prohibido}`);
      }
      assert.deepEqual(Object.keys(await r.json()).sort(), [
        'duracion',
        'fecha',
        'horariosDisponibles',
      ]);
    });

    it('la caché interna guarda solo instantes y no datos de las actuaciones', async () => {
      const g = crear(googleHostil);
      await g.pedir('/horarios?fecha=2027-04-10&duracion=30');
      const [clave] = g.internas();
      const guardado = JSON.parse(await g.cache.entradas.get(clave)!.text()) as object[];
      assert.equal(guardado.length, 1);
      for (const bloque of guardado) {
        assert.deepEqual(Object.keys(bloque).sort(), ['fin', 'inicio']);
      }
    });

    it('los errores no escriben datos en el log', async () => {
      const espias = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) =>
        mock.method(console, m, () => {}),
      );
      const g = crear((url) =>
        url === URL_TOKEN ? jsonResp({ access_token: TOKEN, expires_in: 3600 }) : jsonResp({}, 500),
      );
      await g.pedir('/horarios?fecha=2027-04-10&duracion=30');
      const escrito = espias
        .flatMap((e) => e.mock.calls.map((c) => JSON.stringify(c.arguments)))
        .join(' ');
      for (const prohibido of [TOKEN, CORREO, CALENDARIO]) {
        assert.ok(!escrito.includes(prohibido), `no debe escribir ${prohibido}`);
      }
    });
  });
});
