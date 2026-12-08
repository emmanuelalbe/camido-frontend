import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CategoriaCatalogo } from '../auth/registro/registro.service';

export type RolInstitucional = 'ORGANIZADOR' | 'PROFESOR' | 'ALUMNO';

export interface SedePrincipalDetalle {
  id: string;
  nombre: string;
  esPrincipal: boolean;
  profesorResponsableUsuarioId: string;
  profesorResponsableMembresiaId: string;
}

export interface InstitucionDetalle {
  id: string;
  nombre: string;
  codigo: string;
  estado: 'ACTIVA' | 'INACTIVA';
  roles: RolInstitucional[];
  sedePrincipal: SedePrincipalDetalle;
}

export interface SedeResumenDashboard {
  id: string;
  nombre: string;
  esPrincipal: boolean;
}

export interface SedeIngreso {
  id: string;
  nombre: string;
  esPrincipal: boolean;
  localidad: string | null;
}

export interface MiSolicitudAlumno {
  solicitudId: string | null;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | null;
  sedeId: string | null;
  sedeNombre: string | null;
  categoriaDeclarada: string | null;
}

export interface SolicitudAlumnoItem {
  id: string;
  solicitanteNombre: string;
  sedeId: string;
  sedeNombre: string;
  categoriaDeclarada: string | null;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
  fechaSolicitud: string | null;
}

export interface AlumnoIncorporado {
  membresiaId: string;
  nombreCompleto: string;
  categoriaDeclarada: string | null;
  categoriaInstitucional: string | null;
  categoriaReconocida: boolean;
}

export interface CategoriaInstitucionalActual {
  membresiaId: string;
  categoriaId: string;
  categoriaNombre: string;
  alumnoNombre: string;
  sedeNombre: string;
  institucionNombre: string;
}

export interface CategoriaHistorialItem {
  id: string;
  categoriaAnterior: string;
  categoriaNueva: string;
  organizadorNombre: string;
  observacion: string | null;
  cambiadoEn: string | null;
}

export interface AvisoInterno {
  id: string;
  institucionId: string;
  institucionNombre: string;
  alumnoNombre: string;
  sedeNombre: string;
  categoriaAnterior: string;
  categoriaNueva: string;
  fecha: string | null;
}

export interface CategoriaPendiente {
  membresiaId: string;
  nombreCompleto: string;
  sedeNombre: string;
  categoriaDeclarada: string | null;
}

export interface InstitucionBusqueda {
  id: string;
  nombre: string;
  codigo: string;
}

export interface MiSolicitudProfesor {
  solicitudId: string | null;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA' | null;
  categoriaNombre: string | null;
}

export interface SolicitudProfesorItem {
  id: string;
  solicitanteNombre: string;
  categoriaNombre: string | null;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
  fechaSolicitud: string | null;
}

export interface InstitucionDashboard {
  id: string;
  nombre: string;
  codigo: string;
  sedesActivas: number;
  profesoresActivos: number;
  alumnosActivos: number;
  sedePrincipal: SedeResumenDashboard;
}

export type DiaSemana =
  | 'LUNES'
  | 'MARTES'
  | 'MIERCOLES'
  | 'JUEVES'
  | 'VIERNES'
  | 'SABADO'
  | 'DOMINGO';

export const DIA_SEMANA_VALOR: Record<DiaSemana, number> = {
  LUNES: 1,
  MARTES: 2,
  MIERCOLES: 3,
  JUEVES: 4,
  VIERNES: 5,
  SABADO: 6,
  DOMINGO: 7,
};

export const DIA_SEMANA_ETIQUETA: Record<DiaSemana, string> = {
  LUNES: 'Lunes',
  MARTES: 'Martes',
  MIERCOLES: 'Miércoles',
  JUEVES: 'Jueves',
  VIERNES: 'Viernes',
  SABADO: 'Sábado',
  DOMINGO: 'Domingo',
};

export interface ProfesorResponsableSede {
  membresiaId: string;
  usuarioId: string;
  nombreCompleto: string;
}

export interface SedeHorario {
  id: string;
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFin: string;
  descripcion: string | null;
}

export interface SedeFotografia {
  id: string;
  nombreArchivo: string;
  tipoMime: string;
  tamanoBytes: number;
  orden: number;
}

export interface SedeDetalle {
  id: string;
  institucionId: string;
  institucionNombre: string;
  nombre: string;
  esPrincipal: boolean;
  estado: 'ACTIVA' | 'INACTIVA';
  profesorResponsable: ProfesorResponsableSede;
  direccion: string | null;
  localidad: string | null;
  horarios: SedeHorario[];
  fotografias: SedeFotografia[];
  fotografiasSubidaHabilitada: boolean;
}

export interface SedeListadoItem {
  id: string;
  nombre: string;
  esPrincipal: boolean;
  estado: 'ACTIVA' | 'INACTIVA';
  profesorResponsableNombre: string;
  ubicacionResumen: string | null;
}

export interface ProfesorSedeOpcion {
  membresiaId: string;
  usuarioId: string;
  nombreCompleto: string;
}

export interface SedeResponsableHistorialItem {
  id: string;
  membresiaAnteriorId: string;
  profesorAnteriorNombre: string;
  membresiaNuevaId: string;
  profesorNuevoNombre: string;
  cambiadoEn: string;
  organizadorNombre: string;
}

export interface CrearSedeDatos {
  nombre: string;
  profesorResponsableMembresiaId: string;
}

export interface ActualizarSedeDatos {
  nombre: string;
  direccion: string | null;
  localidad: string | null;
  horarios: {
    diaSemana: number;
    horaInicio: string;
    horaFin: string;
    descripcion?: string | null;
  }[];
}

export interface CrearInstitucionDatos {
  nombre: string;
  categoriaId?: string;
}

export interface InstitucionResumen {
  id: string;
  nombre: string;
  codigo: string;
  estado: 'ACTIVA' | 'INACTIVA';
}

export interface CategoriaDeclaradaPanel {
  id: string;
  codigo: string;
  nombre: string;
}

export interface SedeProfesor {
  id: string;
  nombre: string;
  esPrincipal: boolean;
  estado: 'ACTIVA' | 'INACTIVA';
  direccion: string | null;
  localidad: string | null;
}

export interface PanelProfesor {
  institucionId: string;
  institucionNombre: string;
  institucionCodigo: string;
  nombre: string;
  apellido: string;
  email: string;
  categoriaDeclarada: CategoriaDeclaradaPanel | null;
  sedesACargo: number;
  sedes: SedeProfesor[];
}

@Injectable({ providedIn: 'root' })
export class InstitucionService {
  private readonly http = inject(HttpClient);

  crear(datos: CrearInstitucionDatos): Observable<InstitucionDetalle> {
    return this.http.post<InstitucionDetalle>(`${environment.apiBaseUrl}/instituciones`, datos);
  }

  listarOrganizadas(): Observable<InstitucionResumen[]> {
    return this.http.get<InstitucionResumen[]>(`${environment.apiBaseUrl}/instituciones/mias`);
  }

  listarComoProfesor(): Observable<InstitucionResumen[]> {
    return this.http.get<InstitucionResumen[]>(`${environment.apiBaseUrl}/instituciones/como-profesor`);
  }

  panelProfesor(institucionId: string): Observable<PanelProfesor> {
    return this.http.get<PanelProfesor>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/panel-profesor`,
    );
  }

  sedeProfesor(institucionId: string, sedeId: string): Observable<SedeProfesor> {
    return this.http.get<SedeProfesor>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/panel-profesor/sedes/${sedeId}`,
    );
  }

  dashboard(id: string): Observable<InstitucionDashboard> {
    return this.http.get<InstitucionDashboard>(`${environment.apiBaseUrl}/instituciones/${id}/dashboard`);
  }

  listarSedes(institucionId: string): Observable<SedeListadoItem[]> {
    return this.http.get<SedeListadoItem[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes`,
    );
  }

  profesoresDisponibles(institucionId: string): Observable<ProfesorSedeOpcion[]> {
    return this.http.get<ProfesorSedeOpcion[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/profesores-disponibles`,
    );
  }

  crearSede(institucionId: string, datos: CrearSedeDatos): Observable<SedeDetalle> {
    return this.http.post<SedeDetalle>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes`,
      datos,
    );
  }

  obtenerSede(institucionId: string, sedeId: string): Observable<SedeDetalle> {
    return this.http.get<SedeDetalle>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}`,
    );
  }

  cambiarProfesorResponsable(
    institucionId: string,
    sedeId: string,
    profesorResponsableMembresiaId: string,
  ): Observable<SedeDetalle> {
    return this.http.put<SedeDetalle>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/profesor-responsable`,
      { profesorResponsableMembresiaId },
    );
  }

  historialResponsables(institucionId: string, sedeId: string): Observable<SedeResponsableHistorialItem[]> {
    return this.http.get<SedeResponsableHistorialItem[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/responsables-historial`,
    );
  }

  actualizarSede(institucionId: string, sedeId: string, datos: ActualizarSedeDatos): Observable<SedeDetalle> {
    return this.http.put<SedeDetalle>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}`,
      datos,
    );
  }

  subirFotografiaSede(institucionId: string, sedeId: string, archivo: File): Observable<SedeDetalle> {
    const form = new FormData();
    form.append('archivo', archivo);
    return this.http.post<SedeDetalle>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/fotografias`,
      form,
    );
  }

  eliminarFotografiaSede(institucionId: string, sedeId: string, fotoId: string): Observable<SedeDetalle> {
    return this.http.delete<SedeDetalle>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/fotografias/${fotoId}`,
    );
  }

  urlFotografiaSede(institucionId: string, sedeId: string, fotoId: string): string {
    return `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/fotografias/${fotoId}/archivo`;
  }

  buscarInstituciones(texto: string): Observable<InstitucionBusqueda[]> {
    return this.http.get<InstitucionBusqueda[]>(`${environment.apiBaseUrl}/instituciones/buscar`, {
      params: { q: texto },
    });
  }

  solicitarProfesor(institucionId: string, categoriaId: string | null): Observable<MiSolicitudProfesor> {
    return this.http.post<MiSolicitudProfesor>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-profesor`,
      categoriaId ? { categoriaId } : {},
    );
  }

  miSolicitudProfesor(institucionId: string): Observable<MiSolicitudProfesor> {
    return this.http.get<MiSolicitudProfesor>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-profesor/mia`,
    );
  }

  solicitudesProfesor(institucionId: string): Observable<SolicitudProfesorItem[]> {
    return this.http.get<SolicitudProfesorItem[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-profesor`,
    );
  }

  aprobarSolicitudProfesor(institucionId: string, solicitudId: string): Observable<SolicitudProfesorItem> {
    return this.http.post<SolicitudProfesorItem>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-profesor/${solicitudId}/aprobar`,
      {},
    );
  }

  rechazarSolicitudProfesor(institucionId: string, solicitudId: string): Observable<SolicitudProfesorItem> {
    return this.http.post<SolicitudProfesorItem>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-profesor/${solicitudId}/rechazar`,
      {},
    );
  }

  sedesParaIngreso(institucionId: string): Observable<SedeIngreso[]> {
    return this.http.get<SedeIngreso[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes-para-ingreso`,
    );
  }

  solicitarAlumno(institucionId: string, sedeId: string): Observable<MiSolicitudAlumno> {
    return this.http.post<MiSolicitudAlumno>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-alumno`,
      { sedeId },
    );
  }

  miSolicitudAlumno(institucionId: string): Observable<MiSolicitudAlumno> {
    return this.http.get<MiSolicitudAlumno>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-alumno/mia`,
    );
  }

  solicitudesAlumno(institucionId: string, sedeId: string): Observable<SolicitudAlumnoItem[]> {
    return this.http.get<SolicitudAlumnoItem[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/solicitudes-alumno`,
    );
  }

  aprobarSolicitudAlumno(institucionId: string, solicitudId: string): Observable<SolicitudAlumnoItem> {
    return this.http.post<SolicitudAlumnoItem>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-alumno/${solicitudId}/aprobar`,
      {},
    );
  }

  rechazarSolicitudAlumno(institucionId: string, solicitudId: string): Observable<SolicitudAlumnoItem> {
    return this.http.post<SolicitudAlumnoItem>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/solicitudes-alumno/${solicitudId}/rechazar`,
      {},
    );
  }

  categoriasPendientes(institucionId: string, sedeId: string): Observable<CategoriaPendiente[]> {
    return this.http.get<CategoriaPendiente[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/categorias-pendientes`,
    );
  }

  reconocerCategoria(institucionId: string, sedeId: string, membresiaId: string): Observable<AlumnoIncorporado> {
    return this.http.post<AlumnoIncorporado>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/alumnos/${membresiaId}/reconocer-categoria`,
      {},
    );
  }

  alumnosDeSede(institucionId: string, sedeId: string): Observable<AlumnoIncorporado[]> {
    return this.http.get<AlumnoIncorporado[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/alumnos`,
    );
  }

  categoriaInstitucional(
    institucionId: string,
    sedeId: string,
    membresiaId: string,
  ): Observable<CategoriaInstitucionalActual> {
    return this.http.get<CategoriaInstitucionalActual>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/alumnos/${membresiaId}/categoria-institucional`,
    );
  }

  corregirCategoria(
    institucionId: string,
    sedeId: string,
    membresiaId: string,
    categoriaActualId: string,
    categoriaNuevaId: string,
    observacion: string,
  ): Observable<CategoriaInstitucionalActual> {
    return this.http.post<CategoriaInstitucionalActual>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/alumnos/${membresiaId}/corregir-categoria`,
      { categoriaActualId, categoriaNuevaId, observacion: observacion.trim() || null },
    );
  }

  historialCategoria(
    institucionId: string,
    sedeId: string,
    membresiaId: string,
  ): Observable<CategoriaHistorialItem[]> {
    return this.http.get<CategoriaHistorialItem[]>(
      `${environment.apiBaseUrl}/instituciones/${institucionId}/sedes/${sedeId}/alumnos/${membresiaId}/categoria-historial`,
    );
  }

  avisos(): Observable<AvisoInterno[]> {
    return this.http.get<AvisoInterno[]>(`${environment.apiBaseUrl}/avisos`);
  }

  categorias(): Observable<CategoriaCatalogo[]> {
    return this.http.get<CategoriaCatalogo[]>(`${environment.apiBaseUrl}/categorias`);
  }
}
