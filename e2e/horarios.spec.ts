import { expect, test, type Page } from '@playwright/test';

const ANCHOS = [320, 375, 425, 768, 1024, 1440, 1920];
const DIA = '.calendario__dia[data-fecha]';
const CAMPOS = [
  'nombre',
  'tipoEvento',
  'fecha',
  'duracionHoras',
  'duracionMinutos',
  'hora',
  'localidad',
  'observaciones',
];

/** Va a Contacto y espera a que el calendario, cargado con @defer, tenga días. */
const verContacto = async (page: Page, ruta = '/') => {
  await page.goto(ruta);
  await page.locator('#contacto h2').scrollIntoViewIfNeeded();
  await expect(page.locator(DIA).first()).toBeVisible();
};

/**
 * Elige el primer día `disponible` o `parcial` del mes siguiente (los datos de prueba hacen
 * parcial los múltiplos de 3 y ocupados los de 7) y devuelve su fecha.
 */
const elegirDia = async (page: Page, estado: 'disponible' | 'parcial') => {
  const mesInicial = await page.locator('.calendario__mes').innerText();
  await page.getByRole('button', { name: 'Mes siguiente' }).click();
  await expect(page.locator('.calendario__mes')).not.toHaveText(mesInicial, { ignoreCase: true });
  const dia = page.locator(`${DIA}.calendario__dia--${estado}:not([aria-disabled="true"])`).first();
  await expect(dia).toBeVisible();
  const fecha = (await dia.getAttribute('data-fecha'))!;
  await dia.click();
  await expect(page.locator('#contacto-fecha')).toHaveValue(fecha);
  return fecha;
};

const duracion = async (page: Page, horas: string, minutos = '0') => {
  await page.locator('#contacto-duracionHoras').fill(horas);
  await page.locator('#contacto-duracionMinutos').selectOption({ label: minutos.padStart(2, '0') });
};

const rellenarContacto = async (page: Page) => {
  await page.locator('#contacto-nombre').fill('Ana');
  await page.locator('#contacto-tipoEvento').selectOption('fallas');
  await page.locator('#contacto-localidad').fill('Silla');
};

const hora = (page: Page) => page.locator('#contacto-hora');
const ayuda = (page: Page) => page.locator('#contacto-hora-ayuda');

test.describe('horarios: orden y diseño', () => {
  for (const ancho of ANCHOS) {
    test(`a ${ancho} px: sin scroll horizontal, horas y minutos en la misma fila y orden del diseño`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await verContacto(page);

      const desborde = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(desborde).toBeLessThanOrEqual(0);

      const cajas = await Promise.all(
        CAMPOS.map(async (campo) => {
          const caja = (await page.locator(`#contacto-${campo}`).boundingBox())!;
          return { campo, x: Math.round(caja.x), y: Math.round(caja.y / 4), ancho: caja.width };
        }),
      );
      const horas = cajas.find((c) => c.campo === 'duracionHoras')!;
      const minutos = cajas.find((c) => c.campo === 'duracionMinutos')!;
      expect(Math.abs(horas.y - minutos.y)).toBeLessThanOrEqual(1);
      expect(minutos.x).toBeGreaterThan(horas.x);
      for (const c of cajas) expect(c.x + c.ancho).toBeLessThanOrEqual(ancho);

      const ordenados = [...cajas].sort((a, b) => a.y - b.y || a.x - b.x).map((c) => c.campo);
      expect(ordenados).toEqual(CAMPOS);
    });
  }
});

test.describe('horarios: comportamiento', () => {
  test.beforeEach(async ({ context, page }) => {
    // Nada de lo que haga la prueba puede llegar a WhatsApp.
    await context.route('**/wa.me/**', (ruta) => ruta.abort());
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  test('sin fecha ni duración la hora está bloqueada y explica qué falta', async ({ page }) => {
    await verContacto(page);
    await expect(hora(page)).toBeDisabled();
    await expect(ayuda(page)).toHaveText('Elige primero fecha y duración');
    await expect(page.locator('#contacto-hora option')).toHaveCount(1);
  });

  test('con fecha y duración válidas se habilita y agrupa las horas por franjas', async ({
    page,
  }) => {
    await verContacto(page);
    await elegirDia(page, 'disponible');
    await expect(hora(page)).toBeDisabled();

    await duracion(page, '2');

    await expect(hora(page)).toBeEnabled();
    await expect(ayuda(page)).toHaveText('144 horas disponibles');
    const grupos = await page
      .locator('#contacto-hora optgroup')
      .evaluateAll((g) => g.map((e) => (e as HTMLOptGroupElement).label));
    expect(grupos).toEqual([
      'Madrugada (00:00–05:50)',
      'Mañana (06:00–11:50)',
      'Tarde (12:00–19:50)',
      'Noche (20:00–23:50)',
    ]);
  });

  test('cambiar la duración recalcula las horas: un día parcial las recorta', async ({ page }) => {
    await verContacto(page);
    await elegirDia(page, 'parcial');
    await duracion(page, '0', '30');
    await expect(hora(page)).toBeEnabled();
    const corta = await page.locator('#contacto-hora option').count();
    await expect(page.locator('#contacto-hora option[value="10:00"]')).toHaveCount(1);
    await expect(page.locator('#contacto-hora option[value="10:10"]')).toHaveCount(0);

    await duracion(page, '3');

    await expect(page.locator('#contacto-hora option[value="07:30"]')).toHaveCount(1);
    await expect(page.locator('#contacto-hora option[value="07:40"]')).toHaveCount(0);
    expect(await page.locator('#contacto-hora option').count()).toBeLessThan(corta);
  });

  test('elegir una hora muestra el resumen, con la fecha de fin si es otro día', async ({
    page,
  }) => {
    await verContacto(page);
    await elegirDia(page, 'disponible');
    await duracion(page, '2');
    await expect(hora(page)).toBeEnabled();

    await hora(page).selectOption('18:30');
    const resumen = page.locator('.contacto__resumen');
    await expect(resumen).toContainText('18:30');
    await expect(resumen).toContainText('2 h');
    await expect(resumen).toContainText('20:30');
    await expect(resumen).not.toContainText(' a las ');

    await hora(page).selectOption('23:00');
    await expect(resumen).toContainText('a las 01:00');
    await expect(page.locator('.contacto__nota')).toContainText('orientativa');
  });

  test('si la hora elegida deja de estar disponible, se vacía y se avisa', async ({ page }) => {
    await verContacto(page);
    await elegirDia(page, 'parcial');
    await duracion(page, '0', '30');
    await expect(hora(page)).toBeEnabled();
    await hora(page).selectOption('09:00');

    await duracion(page, '5');

    await expect(page.locator('.contacto__aviso[role="status"]')).toContainText(
      'ya no está disponible',
    );
    await expect(hora(page)).toHaveValue('');
    await expect(page.locator('.contacto__resumen')).toHaveCount(0);
  });

  test('sin horas para la duración: mensaje y consulta por WhatsApp', async ({ page }) => {
    await verContacto(page);
    await elegirDia(page, 'parcial');
    await rellenarContacto(page);

    await duracion(page, '21');

    const consulta = page.locator('.contacto__consulta');
    await expect(consulta).toContainText('No tenemos horarios disponibles');
    await expect(hora(page)).toBeDisabled();

    const peticion = page.context().waitForEvent('request', (r) => r.url().includes('wa.me'));
    await consulta.getByRole('button', { name: 'Consultar por WhatsApp' }).click();
    const url = decodeURIComponent((await peticion).url());
    expect(url).toContain('⚠️ Consulta excepcional: sin horarios disponibles');
    expect(url).toContain('⏳ Duración: 21 h');
  });

  test('más de 24 horas: error, aviso y consulta por WhatsApp', async ({ page }) => {
    await verContacto(page);
    await elegirDia(page, 'disponible');
    await rellenarContacto(page);

    await duracion(page, '25');
    await page.locator('#contacto-duracionHoras').blur();

    await expect(page.locator('#contacto-duracionHoras-error')).toContainText(
      'máxima es de 24 horas',
    );
    const consulta = page.locator('.contacto__consulta');
    await expect(consulta).toContainText('¿Más de 24 h?');
    const peticion = page.context().waitForEvent('request', (r) => r.url().includes('wa.me'));
    await consulta.getByRole('button', { name: 'Consultar por WhatsApp' }).click();
    expect(decodeURIComponent((await peticion).url())).toContain(
      '⚠️ Consulta excepcional: más de 24 horas',
    );
  });

  test('con la API caída la hora se escribe a mano y el mensaje lo indica', async ({ page }) => {
    await verContacto(page, '/?disponibilidad=error');
    await page
      .locator(`${DIA}.calendario__dia--desconocido:not([aria-disabled="true"])`)
      .last()
      .click();
    await rellenarContacto(page);
    await duracion(page, '2');

    await expect(hora(page)).toHaveAttribute('type', 'time');
    await expect(hora(page)).toHaveAttribute('step', '600');
    await expect(ayuda(page)).toContainText('No podemos comprobar la disponibilidad');

    await hora(page).fill('12:00');
    const peticion = page.context().waitForEvent('request', (r) => r.url().includes('wa.me'));
    await page.getByRole('button', { name: /Solicitar presupuesto/ }).click();
    const url = decodeURIComponent((await peticion).url());
    expect(url).toContain('🕐 Hora de inicio: 12:00');
    expect(url).toContain('⚠️ Consulta excepcional: no se ha podido comprobar');
  });

  test('enviar sin hora no abre WhatsApp y enfoca la hora', async ({ page }) => {
    await verContacto(page);
    await elegirDia(page, 'disponible');
    await rellenarContacto(page);
    await duracion(page, '2');
    await expect(hora(page)).toBeEnabled();

    await page.getByRole('button', { name: /Solicitar presupuesto/ }).click();

    await expect(hora(page)).toBeFocused();
    await expect(page.locator('#contacto-hora-error')).toBeVisible();
  });

  test('el formulario se traduce al valenciano', async ({ page }) => {
    await verContacto(page);
    await page.getByRole('button', { name: 'VAL, Valencià' }).click();

    await expect(page.locator('#contacto fieldset legend')).toContainText('Duració');
    await expect(page.locator('label[for="contacto-duracionHoras"]')).toHaveText('Hores');
    await expect(ayuda(page)).toHaveText('Tria primer la data i la duració');
  });

  test('con el teclado se recorre horas, minutos y hora, y la hora bloqueada se salta', async ({
    page,
  }) => {
    await verContacto(page);
    await page.locator('#contacto-duracionHoras').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#contacto-duracionMinutos')).toBeFocused();
    await page.keyboard.press('Tab');
    // La hora sigue bloqueada: el foco salta a la localidad.
    await expect(page.locator('#contacto-localidad')).toBeFocused();

    await elegirDia(page, 'disponible');
    await duracion(page, '2');
    await expect(hora(page)).toBeEnabled();
    await page.locator('#contacto-duracionMinutos').focus();
    await page.keyboard.press('Tab');
    await expect(hora(page)).toBeFocused();
  });
});

test.describe('horarios: hoy y la antelación', () => {
  const montarA = async (page: Page, hora: number, minuto: number) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.clock.setFixedTime(new Date(2030, 5, 10, hora, minuto));
    await verContacto(page);
  };

  test('a las 17:50 hoy se puede elegir', async ({ page }) => {
    await montarA(page, 17, 50);
    await expect(page.locator(`${DIA}[data-fecha="2030-06-10"]`)).not.toHaveClass(
      /calendario__dia--pasado/,
    );
  });

  test('a las 18:00 hoy ya es pasado y mañana no', async ({ page }) => {
    await montarA(page, 18, 0);
    await expect(page.locator(`${DIA}[data-fecha="2030-06-10"]`)).toHaveClass(
      /calendario__dia--pasado/,
    );
    await expect(page.locator(`${DIA}[data-fecha="2030-06-11"]`)).not.toHaveClass(
      /calendario__dia--pasado/,
    );
  });
});
