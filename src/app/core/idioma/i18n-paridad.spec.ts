import es from '../../../../public/i18n/es.json';
import ca from '../../../../public/i18n/ca.json';

function aplanar(objeto: object, prefijo = ''): string[] {
  return Object.entries(objeto).flatMap(([clave, valor]) => {
    const ruta = prefijo ? `${prefijo}.${clave}` : clave;
    return typeof valor === 'object' && valor !== null ? aplanar(valor, ruta) : [ruta];
  });
}

describe('paridad de claves i18n', () => {
  it('es.json y ca.json tienen las mismas claves', () => {
    const clavesEs = aplanar(es).sort();
    const clavesCa = aplanar(ca).sort();
    const faltanEnCa = clavesEs.filter((c) => !clavesCa.includes(c));
    const sobranEnCa = clavesCa.filter((c) => !clavesEs.includes(c));

    expect(
      { faltanEnCa, sobranEnCa },
      `Faltan en ca.json: ${faltanEnCa.join(', ') || '-'}. Sobran en ca.json: ${sobranEnCa.join(', ') || '-'}`,
    ).toEqual({ faltanEnCa: [], sobranEnCa: [] });
  });
});
