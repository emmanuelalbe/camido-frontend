/** Enlace de búsqueda de Google Maps (sin API key). `api=1` es el esquema público de Maps URLs. */
export function enlaceBusquedaGoogleMaps(
  direccion: string | null | undefined,
  localidad: string | null | undefined,
): string | null {
  const partes = [direccion, localidad]
    .map((valor) => (valor ?? '').trim())
    .filter((valor) => valor.length > 0);
  if (partes.length === 0) {
    return null;
  }
  const consulta = encodeURIComponent(partes.join(', '));
  return `https://www.google.com/maps/search/?api=1&query=${consulta}`;
}