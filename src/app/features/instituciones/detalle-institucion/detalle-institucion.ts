import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { esAccesoDenegado } from '../error-http';
import { AvisosInternos } from '../avisos-internos/avisos-internos';
import { AvisoInterno, InstitucionDashboard, InstitucionService, SolicitudProfesorItem } from '../institucion.service';

@Component({
    selector: 'app-detalle-institucion',
    imports: [RouterLink, AvisosInternos, CabeceraSesion],
  templateUrl: './detalle-institucion.html',
  styleUrl: './detalle-institucion.css',
})
export class DetalleInstitucion implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly instituciones = inject(InstitucionService);

  protected readonly dashboard = signal<InstitucionDashboard | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);
  protected readonly solicitudes = signal<SolicitudProfesorItem[]>([]);
  protected readonly mensajeSolicitudes = signal('');
  protected readonly confirmacion = signal<{ id: string; accion: 'aprobar' | 'rechazar' } | null>(null);
  protected readonly resolviendo = signal(false);
  protected readonly puedeVerPanelProfesor = signal(false);
  protected readonly avisos = signal<AvisoInterno[]>([]);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.cargando.set(false);
      this.error.set('No encontramos la institución.');
      return;
    }
    this.instituciones.dashboard(id).subscribe({
      next: (resumen) => {
        this.dashboard.set(resumen);
        this.cargando.set(false);
        this.cargarSolicitudes(resumen.id);
        this.marcarPanelProfesor(resumen.id);
        this.instituciones.avisos().subscribe({
          next: (lista) => this.avisos.set(lista.filter((aviso) => aviso.institucionId === resumen.id)),
          error: () => this.avisos.set([]),
        });
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.errorSesion.set(true);
          this.error.set('Tu sesión expiró. Volvé a iniciar sesión.');
          return;
        }
        if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
          this.error.set('No tenés permiso de organizador para ver este panel.');
          return;
        }
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.error.set('No encontramos la institución o no tenés acceso.');
          return;
        }
        if (error instanceof HttpErrorResponse && (error.status >= 500 || error.status === 0)) {
          this.error.set('No pudimos cargar el panel institucional por un error del servidor o de la red.');
          return;
        }
        this.error.set('No pudimos cargar el panel institucional. Intentá de nuevo.');
      },
    });
  }

  protected pedirConfirmacion(id: string, accion: 'aprobar' | 'rechazar'): void {
    if (this.resolviendo()) {
      return;
    }
    this.confirmacion.set({ id, accion });
    this.mensajeSolicitudes.set('');
  }

  protected cancelarConfirmacion(): void {
    if (!this.resolviendo()) {
      this.confirmacion.set(null);
    }
  }

  protected confirmar(): void {
    const panel = this.dashboard();
    const pendiente = this.confirmacion();
    if (!panel || !pendiente || this.resolviendo()) {
      return;
    }
    this.resolviendo.set(true);
    const operacion =
      pendiente.accion === 'aprobar'
        ? this.instituciones.aprobarSolicitudProfesor(panel.id, pendiente.id)
        : this.instituciones.rechazarSolicitudProfesor(panel.id, pendiente.id);
    operacion.subscribe({
      next: () => {
        this.solicitudes.update((lista) => lista.filter((item) => item.id !== pendiente.id));
        this.confirmacion.set(null);
        this.resolviendo.set(false);
        this.mensajeSolicitudes.set(
          pendiente.accion === 'aprobar'
            ? 'Profesor aprobado. No quedó a cargo de una sede.'
            : 'Solicitud rechazada. La cuenta y los otros roles no cambiaron.',
        );
      },
      error: (error: unknown) => {
        this.resolviendo.set(false);
        this.mensajeSolicitudes.set(this.mensajeResolucion(error));
      },
    });
  }

  private marcarPanelProfesor(institucionId: string): void {
    this.instituciones.listarComoProfesor().subscribe({
      next: (lista) => this.puedeVerPanelProfesor.set(lista.some((item) => item.id === institucionId)),
      error: () => this.puedeVerPanelProfesor.set(false),
    });
  }

  private cargarSolicitudes(institucionId: string): void {
    this.instituciones.solicitudesProfesor(institucionId).subscribe({
      next: (lista) => this.solicitudes.set(lista),
      error: (error: unknown) => this.mensajeSolicitudes.set(this.mensajeResolucion(error)),
    });
  }

  private mensajeResolucion(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No pudimos actualizar las solicitudes.';
    }
    if (error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error.status === 409) {
      return 'Esa solicitud ya fue resuelta. Actualizá el panel.';
    }
    if (error.status === 403) {
      const cuerpo = error.error;
      const codigo =
        cuerpo !== null && typeof cuerpo === 'object' && 'codigo' in cuerpo
          ? String((cuerpo as { codigo: unknown }).codigo)
          : '';
      if (codigo === 'ACCESO_DENEGADO') {
        return 'No tenés permiso de organizador.';
      }
    }
    if (error.status >= 500 || error.status === 0) {
      return 'No pudimos completar la operación por un error del servidor o de la red.';
    }
    return 'No pudimos actualizar las solicitudes.';
  }
}
