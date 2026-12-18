import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { provideTranslateService, TranslateService } from '@ngx-translate/core';
import ca from '../../../../../public/i18n/ca.json';
import es from '../../../../../public/i18n/es.json';
import { SolicitudContacto } from '../contacto.model';
import { Whatsapp } from './whatsapp';

const SOLICITUD: SolicitudContacto = {
  nombre: 'Ana',
  tipoEvento: 'fallas',
  fecha: '2026-12-07',
  localidad: 'Silla',
  hora: '18:30',
  duracionMin: 150,
  observaciones: 'Con pasacalles',
  consulta: null,
};

const MENSAJE_ES = [
  '¡Hola, Xaranga El Becuadro! 🎺',
  '',
  'Me gustaría solicitar un presupuesto para una actuación.',
  '',
  '👤 Nombre: Ana',
  '🎉 Evento: Fallas',
  '📅 Fecha: 07/12/2026',
  '📍 Localidad: Silla',
  '🕐 Hora de inicio: 18:30',
  '⏳ Duración: 2 h 30 min',
  '🏁 Finalización: 07/12/2026 21:00',
  '',
  '📝 Observaciones: Con pasacalles',
  '',
  '¡Muchas gracias!',
].join('\n');

const MENSAJE_CA = [
  'Hola, Xaranga El Becuadro! 🎺',
  '',
  "M'agradaria sol·licitar un pressupost per a una actuació.",
  '',
  '👤 Nom: Ana',
  '🎉 Esdeveniment: Falles',
  '📅 Data: 07/12/2026',
  '📍 Localitat: Silla',
  "🕐 Hora d'inici: 18:30",
  '⏳ Duració: 2 h 30 min',
  '🏁 Finalització: 07/12/2026 21:00',
  '',
  '📝 Observacions: Amb passacarrers',
  '',
  'Moltes gràcies!',
].join('\n');

describe('Whatsapp', () => {
  let servicio: Whatsapp;
  let traductor: TranslateService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideTranslateService({ lang: 'es', fallbackLang: 'es', langs: ['es', 'ca'] })],
    });
    traductor = TestBed.inject(TranslateService);
    traductor.setTranslation('es', es);
    traductor.setTranslation('ca', ca);
    servicio = TestBed.inject(Whatsapp);
  });

  describe('construirMensaje', () => {
    it('genera el mensaje completo en castellano', () => {
      expect(servicio.construirMensaje(SOLICITUD)).toBe(MENSAJE_ES);
    });

    it('genera el mensaje completo en valenciano', async () => {
      await traductor.use('ca');

      expect(servicio.construirMensaje({ ...SOLICITUD, observaciones: 'Amb passacarrers' })).toBe(
        MENSAJE_CA,
      );
    });

    it('sin observaciones omite el apartado y su línea en blanco', () => {
      const mensaje = servicio.construirMensaje({ ...SOLICITUD, observaciones: '' });

      expect(mensaje).not.toContain('Observaciones');
      expect(mensaje).toContain('🏁 Finalización: 07/12/2026 21:00\n\n¡Muchas gracias!');
      expect(mensaje).not.toContain('\n\n\n');
    });

    it('incluye hora de inicio, duración y finalización', () => {
      const mensaje = servicio.construirMensaje(SOLICITUD);

      expect(mensaje).toContain('🕐 Hora de inicio: 18:30');
      expect(mensaje).toContain('⏳ Duración: 2 h 30 min');
      expect(mensaje).toContain('🏁 Finalización: 07/12/2026 21:00');
    });

    it('la finalización lleva la fecha del día siguiente si cruza la medianoche', () => {
      const mensaje = servicio.construirMensaje({ ...SOLICITUD, hora: '23:00' });

      expect(mensaje).toContain('🏁 Finalización: 08/12/2026 01:30');
    });

    it('una duración de 24 h acaba a la misma hora del día siguiente', () => {
      const mensaje = servicio.construirMensaje({ ...SOLICITUD, duracionMin: 1440 });

      expect(mensaje).toContain('⏳ Duración: 24 h');
      expect(mensaje).toContain('🏁 Finalización: 08/12/2026 18:30');
    });

    it('sin consulta excepcional no hay línea de consulta', () => {
      expect(servicio.construirMensaje(SOLICITUD)).not.toContain('Consulta excepcional');
    });

    it.each([
      ['sin-horas', 'sin horarios disponibles'],
      ['sin-comprobar', 'no se ha podido comprobar'],
      ['mas-24h', 'más de 24 horas'],
    ] as const)('consulta excepcional «%s» añade su línea', (consulta, motivo) => {
      const mensaje = servicio.construirMensaje({ ...SOLICITUD, consulta });

      expect(mensaje).toContain(`⚠️ Consulta excepcional: ${motivo}`);
      expect(mensaje).not.toContain('\n\n\n');
    });

    it('la consulta excepcional va en valenciano en su idioma', async () => {
      await traductor.use('ca');

      expect(servicio.construirMensaje({ ...SOLICITUD, consulta: 'sin-horas' })).toContain(
        '⚠️ Consulta excepcional: sense horaris disponibles',
      );
      expect(servicio.construirMensaje({ ...SOLICITUD, consulta: 'mas-24h' })).toContain(
        'més de 24 hores',
      );
    });

    it('en una consulta sin hora ni duración salen como «Por determinar» y sin finalización', () => {
      const mensaje = servicio.construirMensaje({
        ...SOLICITUD,
        hora: '',
        duracionMin: 0,
        consulta: 'sin-comprobar',
      });

      expect(mensaje).toContain('🕐 Hora de inicio: Por determinar');
      expect(mensaje).toContain('⏳ Duración: Por determinar');
      expect(mensaje).not.toContain('Finalización');
    });

    it('con duración pero sin hora no calcula la finalización', () => {
      const mensaje = servicio.construirMensaje({ ...SOLICITUD, hora: '', consulta: 'sin-horas' });

      expect(mensaje).toContain('⏳ Duración: 2 h 30 min');
      expect(mensaje).not.toContain('Finalización');
    });

    it('en el cambio de hora la finalización usa tiempo real', () => {
      const mensaje = servicio.construirMensaje({
        ...SOLICITUD,
        fecha: '2027-03-28',
        hora: '00:00',
        duracionMin: 300,
      });

      expect(mensaje).toContain('🏁 Finalización: 28/03/2027 06:00');
    });

    it('en valenciano la hora vacía sale «Per determinar»', async () => {
      await traductor.use('ca');

      expect(servicio.construirMensaje({ ...SOLICITUD, hora: '' })).toContain(
        "🕐 Hora d'inici: Per determinar",
      );
    });

    it('formatea la fecha como DD/MM/AAAA', () => {
      expect(servicio.construirMensaje(SOLICITUD)).toContain('📅 Fecha: 07/12/2026');
    });

    it('no deja ids ni claves de traducción', () => {
      const mensaje = servicio.construirMensaje({ ...SOLICITUD, tipoEvento: 'otros' });

      expect(mensaje).toContain('🎉 Evento: Otros');
      expect(mensaje).not.toMatch(/contacto\.|servicios\.|por-determinar|fiestas-patronales/);
    });
  });

  describe('normalizar', () => {
    it('observaciones solo de espacios no salen en el mensaje', () => {
      const limpia = servicio.normalizar({ ...SOLICITUD, observaciones: '   ' });

      expect(servicio.construirMensaje(limpia)).not.toContain('Observaciones');
    });

    it('recorta textos y observaciones', () => {
      const limpia = servicio.normalizar({
        ...SOLICITUD,
        nombre: '  Ana ',
        localidad: ' Silla  ',
        observaciones: '\n hola \n',
      });

      expect(limpia.nombre).toBe('Ana');
      expect(limpia.localidad).toBe('Silla');
      expect(limpia.observaciones).toBe('hola');
    });
  });

  describe('construirEnlace', () => {
    it('con un teléfono válido construye la URL de wa.me', () => {
      expect(servicio.construirEnlace('34600000000', 'Hola')).toBe(
        'https://wa.me/34600000000?text=Hola',
      );
    });

    it('codifica & # + % acentos apóstrofes · emojis y saltos de línea', () => {
      const mensaje = "Café & té #1 +5% d'Alcúdia · 🎺\nlínea 2";
      const enlace = servicio.construirEnlace('34600000000', mensaje)!;
      const texto = enlace.split('?text=')[1];

      expect(texto).not.toMatch(/[&#+ \n]/);
      expect(decodeURIComponent(texto)).toBe(mensaje);
    });

    it('con el mensaje real el enlace se decodifica al mensaje', () => {
      const mensaje = servicio.construirMensaje(SOLICITUD);
      const enlace = servicio.construirEnlace('34600000000', mensaje)!;

      expect(decodeURIComponent(enlace.split('?text=')[1])).toBe(mensaje);
    });

    it('acepta 15 dígitos y rechaza 16', () => {
      expect(servicio.construirEnlace('1'.repeat(15), 'Hola')).not.toBeNull();
      expect(servicio.construirEnlace('1'.repeat(16), 'Hola')).toBeNull();
    });

    it.each(['', '+34600000000', '34 600 000 000', '3460000000a', '1234567'])(
      'teléfono %j → null',
      (telefono) => {
        expect(servicio.construirEnlace(telefono, 'Hola')).toBeNull();
      },
    );
  });

  describe('abrir', () => {
    it('abre el enlace en una pestaña nueva con noopener', () => {
      const abrir = vi.fn();
      const documento = TestBed.inject(DOCUMENT);
      vi.spyOn(documento, 'defaultView', 'get').mockReturnValue({ open: abrir } as never);

      servicio.abrir('https://wa.me/34600000000?text=Hola');

      expect(abrir).toHaveBeenCalledExactlyOnceWith(
        'https://wa.me/34600000000?text=Hola',
        '_blank',
        'noopener',
      );
    });
  });
});
