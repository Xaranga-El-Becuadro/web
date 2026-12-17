import { idYoutubeValido, PROPORCIONES } from './multimedia.model';

describe('idYoutubeValido', () => {
  it.each(['dQw4w9WgXcQ', 'abcdefghijk', '-_-_-_-_-_-', '12345678901'])('acepta %s', (id) => {
    expect(idYoutubeValido(id)).toBe(true);
  });

  it.each([
    ['vacío', ''],
    ['null', null],
    ['undefined', undefined],
    ['corto', 'abc'],
    ['largo', 'dQw4w9WgXcQx'],
    ['URL completa', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ'],
    ['con barra', 'dQw4w9/gXcQ'],
    ['con etiqueta', '<script>a</script>'],
    ['con espacios', 'dQw4w9 gXcQ'],
    ['con comillas', 'dQw4w9"gXcQ'],
  ])('rechaza %s', (_caso, id) => {
    expect(idYoutubeValido(id)).toBe(false);
  });
});

describe('PROPORCIONES', () => {
  it('define las siete proporciones del diseño', () => {
    expect(PROPORCIONES).toEqual({
      video: '16/9',
      horizontal: '16/9',
      vertical: '9/16',
      grupal: '3/2',
      servicio: '4/5',
      cuadrada: '1/1',
      logotipo: '2/1',
    });
  });
});
