import { InjectionToken } from '@angular/core';

export interface ContactoConfig {
  /** Teléfono en formato internacional sin "+" ni espacios (p. ej. 34600000000). Vacío hasta disponer del dato real. */
  readonly telefonoWhatsapp: string;
  readonly correo: string;
}

export const CONTACTO_CONFIG = {
  telefonoWhatsapp: '34681894826',
  correo: '',
} as const satisfies ContactoConfig;

/** Teléfono de WhatsApp que usa el formulario. Un test puede sustituirlo sin tocar `CONTACTO_CONFIG`. */
export const TELEFONO_WHATSAPP = new InjectionToken<string>('TELEFONO_WHATSAPP', {
  providedIn: 'root',
  factory: () => CONTACTO_CONFIG.telefonoWhatsapp,
});
