export interface RedSocial {
  readonly id: 'instagram' | 'facebook' | 'youtube' | 'tiktok';
  /** URL del perfil. Vacía hasta disponer del enlace real. */
  readonly url: string;
}

export const REDES_SOCIALES = [
  { id: 'instagram', url: 'https://www.instagram.com/xarangaelbecuadro/' },
  { id: 'facebook', url: '' },
  { id: 'youtube', url: '' },
  { id: 'tiktok', url: 'https://www.tiktok.com/@xarangaelbecuadro' },
] as const satisfies readonly RedSocial[];
