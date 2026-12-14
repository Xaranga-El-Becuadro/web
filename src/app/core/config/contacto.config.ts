export interface ContactoConfig {
  /** Teléfono en formato internacional sin "+" ni espacios (p. ej. 34600000000). Vacío hasta disponer del dato real. */
  readonly telefonoWhatsapp: string;
  readonly correo: string;
}

export const CONTACTO_CONFIG = {
  telefonoWhatsapp: '',
  correo: '',
} as const satisfies ContactoConfig;
