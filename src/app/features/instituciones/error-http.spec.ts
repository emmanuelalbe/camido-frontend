import { HttpErrorResponse } from '@angular/common/http';
import { codigoRespuesta, esAccesoDenegado } from './error-http';

describe('error HTTP institucional', () => {
  it('reconoce solo el codigo explicito de acceso denegado', () => {
    const permitido = new HttpErrorResponse({
      status: 403,
      error: { codigo: 'ACCESO_DENEGADO' },
    });
    const otro = new HttpErrorResponse({ status: 403, error: { codigo: 'OTRO' } });
    const vacio = new HttpErrorResponse({ status: 403, error: {} });
    const servidor = new HttpErrorResponse({ status: 500, error: { codigo: 'ACCESO_DENEGADO' } });

    expect(esAccesoDenegado(permitido)).toBe(true);
    expect(esAccesoDenegado(otro)).toBe(false);
    expect(esAccesoDenegado(vacio)).toBe(false);
    expect(esAccesoDenegado(servidor)).toBe(false);
    expect(codigoRespuesta(permitido)).toBe('ACCESO_DENEGADO');
  });
});
