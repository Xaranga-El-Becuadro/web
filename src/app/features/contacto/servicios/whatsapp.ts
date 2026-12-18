import { DOCUMENT } from '@angular/common';
import { inject, Injectable } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';
import { TIPOS_EVENTO } from '../contacto.data';
import { ConsultaExcepcional, SolicitudContacto } from '../contacto.model';
import { finDeActuacion, formatearDuracion } from '../contacto.utilidades';

const TELEFONO_VALIDO = /^\d{8,15}$/;

const CLAVES_MOTIVO: Record<ConsultaExcepcional, string> = {
  'sin-horas': 'contacto.mensaje.motivos.sinHoras',
  'sin-comprobar': 'contacto.mensaje.motivos.sinComprobar',
  'mas-24h': 'contacto.mensaje.motivos.mas24h',
};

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
    const conDuracion = solicitud.duracionMin > 0;
    const conHora = solicitud.hora !== '';

    const lineas = [
      t('contacto.mensaje.saludo'),
      '',
      t('contacto.mensaje.intro'),
      '',
      `${t('contacto.mensaje.nombre')} ${solicitud.nombre}`,
      `${t('contacto.mensaje.evento')} ${evento ? t(evento.clave) : porDeterminar}`,
      `${t('contacto.mensaje.fecha')} ${this.formatearFecha(solicitud.fecha)}`,
      `${t('contacto.mensaje.localidad')} ${solicitud.localidad}`,
      `${t('contacto.mensaje.hora')} ${conHora ? solicitud.hora : porDeterminar}`,
      `${t('contacto.mensaje.duracion')} ${conDuracion ? formatearDuracion(solicitud.duracionMin) : porDeterminar}`,
    ];
    if (conHora && conDuracion) {
      const fin = finDeActuacion(solicitud.fecha, solicitud.hora, solicitud.duracionMin);
      lineas.push(
        `${t('contacto.mensaje.finalizacion')} ${this.formatearFecha(fin.fecha)} ${fin.hora}`,
      );
    }
    if (solicitud.consulta) {
      lineas.push('', `${t('contacto.mensaje.consulta')} ${t(CLAVES_MOTIVO[solicitud.consulta])}`);
    }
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
