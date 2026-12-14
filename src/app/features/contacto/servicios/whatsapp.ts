import { Injectable } from '@angular/core';
import { SolicitudContacto } from '../contacto.model';

@Injectable({ providedIn: 'root' })
export class Whatsapp {
  /** Construye el enlace `wa.me` con el mensaje codificado. No abre WhatsApp. */
  construirEnlace(telefono: string, solicitud: SolicitudContacto): string {
    const texto = `${solicitud.nombre}\n${solicitud.mensaje}`.trim();
    return `https://wa.me/${telefono}?text=${encodeURIComponent(texto)}`;
  }
}
