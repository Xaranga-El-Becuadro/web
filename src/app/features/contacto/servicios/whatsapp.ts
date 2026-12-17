import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { DURACIONES, TIPOS_EVENTO } from '../contacto.data';
import { SolicitudContacto } from '../contacto.model';

const TELEFONO_VALIDO = /^\d{8,15}$/;

@Injectable({ providedIn: 'root' })
export class Whatsapp {
  private readonly traductor = inject(TranslateService);
  private readonly documento = inject(DOCUMENT);

  /** Recorta los textos; el resto de campos ya llega con valores de lista o de formato fijo. */
  normalizar(solicitud: SolicitudContacto): SolicitudContacto {
    return {
      ...solicitud,
      nombre: solicitud.nombre.trim(),
      localidad: solicitud.localidad.trim(),
      hora: solicitud.hora.trim(),
      observaciones: solicitud.observaciones.trim(),
    };
  }

  /** Mensaje en el idioma activo, sin ids ni claves de traducción. */
  construirMensaje(solicitud: SolicitudContacto): string {
    const t = (clave: string) => this.traductor.instant(clave);
    const porDeterminar = t('contacto.mensaje.porDeterminar');
    const evento = TIPOS_EVENTO.find((tipo) => tipo.id === solicitud.tipoEvento);
    const duracion = DURACIONES.find((opcion) => opcion.id === solicitud.duracion);

    const lineas = [
      t('contacto.mensaje.saludo'),
      '',
      t('contacto.mensaje.intro'),
      '',
      `${t('contacto.mensaje.nombre')} ${solicitud.nombre}`,
      `${t('contacto.mensaje.evento')} ${evento ? t(evento.clave) : porDeterminar}`,
      `${t('contacto.mensaje.fecha')} ${this.formatearFecha(solicitud.fecha)}`,
      `${t('contacto.mensaje.localidad')} ${solicitud.localidad}`,
      `${t('contacto.mensaje.hora')} ${solicitud.hora || porDeterminar}`,
      `${t('contacto.mensaje.duracion')} ${duracion ? t(duracion.clave) : porDeterminar}`,
    ];
    if (solicitud.observaciones) {
      lineas.push('', `${t('contacto.mensaje.observaciones')} ${solicitud.observaciones}`);
    }
    lineas.push('', t('contacto.mensaje.despedida'));
    return lineas.join('\n');
  }

  telefonoValido(telefono: string): boolean {
    return TELEFONO_VALIDO.test(telefono);
  }

  /** Enlace `wa.me` con el mensaje codificado, o `null` si el teléfono no es válido. No abre nada. */
  construirEnlace(telefono: string, mensaje: string): string | null {
    if (!this.telefonoValido(telefono)) {
      return null;
    }
    return `https://wa.me/${telefono}?text=${encodeURIComponent(mensaje)}`;
  }

  /** Única operación de navegador: se abre en pestaña nueva y sin referencia a la web. */
  abrir(enlace: string): void {
    this.documento.defaultView?.open(enlace, '_blank', 'noopener');
  }

  /** `AAAA-MM-DD` → `DD/MM/AAAA` sin pasar por `Date`, para evitar desfases de zona horaria. */
  private formatearFecha(fecha: string): string {
    const [anio, mes, dia] = fecha.split('-');
    return `${dia}/${mes}/${anio}`;
  }
}
