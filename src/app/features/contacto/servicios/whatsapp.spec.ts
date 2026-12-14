import { TestBed } from '@angular/core/testing';
import { Whatsapp } from './whatsapp';

describe('Whatsapp', () => {
  let servicio: Whatsapp;

  beforeEach(() => {
    servicio = TestBed.inject(Whatsapp);
  });

  it('construye un enlace wa.me con el mensaje codificado', () => {
    const enlace = servicio.construirEnlace('34600000000', {
      nombre: 'Ana',
      mensaje: 'Hola & adiós',
    });

    expect(enlace).toBe('https://wa.me/34600000000?text=Ana%0AHola%20%26%20adi%C3%B3s');
  });
});
