export type Proporcion = `${number}/${number}`;

export const PROPORCIONES = {
  video: '16/9',
  horizontal: '16/9',
  vertical: '9/16',
  grupal: '3/2',
  servicio: '4/5',
  cuadrada: '1/1',
  logotipo: '2/1',
} as const satisfies Record<string, Proporcion>;

export interface ImagenVisor {
  readonly origen: string;
  readonly alt: string;
}

const FORMATO_ID_YOUTUBE = /^[A-Za-z0-9_-]{11}$/;

/** Único sitio que conoce el formato de un id de vídeo de YouTube. */
export function idYoutubeValido(id: string | null | undefined): id is string {
  return typeof id === 'string' && FORMATO_ID_YOUTUBE.test(id);
}

const FORMATO_ID_TIKTOK = /^\d{15,25}$/;

/** Único sitio que conoce el formato de un id de vídeo de TikTok. */
export function idTiktokValido(id: string | null | undefined): id is string {
  return typeof id === 'string' && FORMATO_ID_TIKTOK.test(id);
}
