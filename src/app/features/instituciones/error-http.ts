import { HttpErrorResponse } from '@angular/common/http';

export function codigoRespuesta(error: HttpErrorResponse): string {
  const cuerpo = error.error;
  if (cuerpo !== null && typeof cuerpo === 'object' && 'codigo' in cuerpo) {
    return String((cuerpo as { codigo: unknown }).codigo);
  }
  return '';
}

export function esAccesoDenegado(error: HttpErrorResponse): boolean {
  return error.status === 403 && codigoRespuesta(error) === 'ACCESO_DENEGADO';
}
