import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface EventoListado {
  id: string;
  nombre: string;
  fecha: string;
  horaInicio: string;
  lugar: string;
  categoriaMinima: string;
  categoriaMaxima: string;
  estado: 'BORRADOR' | 'PUBLICADO';
}

export interface TurnoEvento {
  hora: string;
  categorias: string[];
}

export interface EventoDetalle extends EventoListado {
  institucionId: string;
  institucionNombre: string;
  tipo: string;
  sedeId: string | null;
  direccion: string;
  informacion: string | null;
  categoriasHabilitadas: string[];
  edadMinima: number | null;
  edadMaxima: number | null;
  inscripcionAbre: string | null;
  inscripcionCierra: string | null;
  modoHorario: 'GENERAL' | 'POR_CATEGORIA';
  turnos: TurnoEvento[];
  publicadoEn: string | null;
}

export interface CrearExamen {
  nombre: string;
  fecha: string;
  horaInicio: string;
  sedeId: string | null;
  lugarNombre: string | null;
  direccion: string;
  informacion: string | null;
  categoriaMinimaId: string;
  categoriaMaximaId: string;
  edadMinima: number | null;
  edadMaxima: number | null;
  inscripcionAbre: string | null;
  inscripcionCierra: string | null;
  modoHorario: 'GENERAL' | 'POR_CATEGORIA';
  turnos: { hora: string; categoriaIds: string[] }[];
}

@Injectable({ providedIn: 'root' })
export class EventoService {
  private readonly http = inject(HttpClient);

  listar(institucionId: string): Observable<EventoListado[]> {
    return this.http.get<EventoListado[]>(`${environment.apiBaseUrl}/instituciones/${institucionId}/eventos`);
  }

  detalle(institucionId: string, eventoId: string): Observable<EventoDetalle> {
    return this.http.get<EventoDetalle>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/eventos/${eventoId}`,
    );
  }

  crear(institucionId: string, datos: CrearExamen): Observable<EventoDetalle> {
    return this.http.post<EventoDetalle>(`${environment.apiBaseUrl}/instituciones/${institucionId}/eventos`, datos);
  }

  publicar(institucionId: string, eventoId: string): Observable<EventoDetalle> {
    return this.http.post<EventoDetalle>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/eventos/${eventoId}/publicar`,
      {},
    );
  }
}

export function fechaCivil(iso: string): string {
  const [anio, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  if (!anio || !mes || !dia) {
    return iso;
  }
  return new Intl.DateTimeFormat('es-AR', { day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(anio, mes - 1, dia),
  );
}

export function horaCivil(valor: string): string {
  return valor.slice(0, 5);
}
