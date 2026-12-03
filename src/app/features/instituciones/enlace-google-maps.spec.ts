import { enlaceBusquedaGoogleMaps } from './enlace-google-maps';

describe('enlaceBusquedaGoogleMaps', () => {
  it('arma una URL de búsqueda con dirección y localidad codificadas', () => {
    const url = enlaceBusquedaGoogleMaps('Calle 1 & 2 #4', 'CABA');
    expect(url).toBe(
      'https://www.google.com/maps/search/?api=1&query=' +
        encodeURIComponent('Calle 1 & 2 #4, CABA'),
    );
    expect(url).not.toContain(' & ');
    expect(url?.startsWith('https://www.google.com/maps/search/?api=1&query=')).toBe(true);
  });

  it('no genera enlace si no hay dirección ni localidad', () => {
    expect(enlaceBusquedaGoogleMaps(null, null)).toBeNull();
    expect(enlaceBusquedaGoogleMaps('   ', '')).toBeNull();
    expect(enlaceBusquedaGoogleMaps(undefined, '  ')).toBeNull();
  });

  it('usa solo el dato presente', () => {
    expect(enlaceBusquedaGoogleMaps('Av. Siempre Viva 742', null)).toContain(
      encodeURIComponent('Av. Siempre Viva 742'),
    );
  });
});