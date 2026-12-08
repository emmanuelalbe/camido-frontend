import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { AvisosInternos } from '../avisos-internos/avisos-internos';
import { esAccesoDenegado } from '../error-http';
import {
  AlumnoIncorporado,
  AvisoInterno,
  CategoriaPendiente,
  InstitucionService,
  SedeProfesor,
  SolicitudAlumnoItem,
} from '../institucion.service';

@Component({
  selector: 'app-sede-profesor',
  imports: [RouterLink, AvisosInternos, CabeceraSesion],
  templateUrl: './sede-profesor.html',
  styleUrl: './sede-profesor.css',
})
export class SedeProfesorVista implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly instituciones = inject(InstitucionService);

  protected readonly sede = signal<SedeProfesor | null>(null);
  protected readonly institucionId = signal('');
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);
  protected readonly sedeId = signal('');
  protected readonly espera = signal<SolicitudAlumnoItem[]>([]);
  protected readonly alumnos = signal<AlumnoIncorporado[]>([]);
  protected readonly avisos = signal<AvisoInterno[]>([]);
  protected readonly categorias = signal<CategoriaPendiente[]>([]);
  protected readonly confirmacion = signal<{ id: string; accion: 'aprobar' | 'rechazar' } | null>(null);
  protected readonly confirmacionCategoria = signal<string | null>(null);
  protected readonly resolviendo = signal(false);
  protected readonly mensaje = signal('');

  ngOnInit(): void {
    const institucionId = this.route.snapshot.paramMap.get('institucionId');
    const sedeId = this.route.snapshot.paramMap.get('sedeId');
    if (!institucionId || !sedeId) {
      this.cargando.set(false);
      this.error.set('No encontramos la sede.');
      return;
    }
    this.institucionId.set(institucionId);
    this.sedeId.set(sedeId);
    this.instituciones.sedeProfesor(institucionId, sedeId).subscribe({
      next: (sede) => {
        this.sede.set(sede);
        this.cargando.set(false);
        this.cargarListas();
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.errorSesion.set(true);
          this.error.set('Tu sesión expiró. Volvé a iniciar sesión.');
          return;
        }
        if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
          this.error.set('No tenés permiso de profesor para ver esta sede.');
          return;
        }
        if (error instanceof HttpErrorResponse && (error.status >= 500 || error.status === 0)) {
          this.error.set('No pudimos cargar la sede por un error del servidor o de la red.');
          return;
        }
        this.error.set('No encontramos la sede o no está a tu cargo.');
      },
    });
  }

  protected pedirConfirmacion(id: string, accion: 'aprobar' | 'rechazar'): void {
    if (!this.resolviendo()) {
      this.confirmacion.set({ id, accion });
      this.mensaje.set('');
    }
  }

  protected cancelarConfirmacion(): void {
    if (!this.resolviendo()) {
      this.confirmacion.set(null);
    }
  }

  protected confirmar(): void {
    const pendiente = this.confirmacion();
    if (!pendiente || this.resolviendo()) {
      return;
    }
    this.resolviendo.set(true);
    const operacion =
      pendiente.accion === 'aprobar'
        ? this.instituciones.aprobarSolicitudAlumno(this.institucionId(), pendiente.id)
        : this.instituciones.rechazarSolicitudAlumno(this.institucionId(), pendiente.id);
    operacion.subscribe({
      next: () => {
        this.espera.update((lista) => lista.filter((item) => item.id !== pendiente.id));
        this.confirmacion.set(null);
        this.resolviendo.set(false);
        this.mensaje.set(
          pendiente.accion === 'aprobar'
            ? 'Alumno incorporado. La categoría declarada no quedó reconocida.'
            : 'Solicitud rechazada.',
        );
        this.cargarAlumnos();
      },
      error: (error: unknown) => {
        this.resolviendo.set(false);
        this.mensaje.set(this.mensajeError(error));
      },
    });
  }

  protected pedirConfirmacionCategoria(membresiaId: string): void {
    if (!this.resolviendo()) {
      this.confirmacionCategoria.set(membresiaId);
      this.mensaje.set('');
    }
  }

  protected cancelarConfirmacionCategoria(): void {
    if (!this.resolviendo()) {
      this.confirmacionCategoria.set(null);
    }
  }

  protected confirmarCategoria(): void {
    const membresiaId = this.confirmacionCategoria();
    if (!membresiaId || this.resolviendo()) {
      return;
    }
    this.resolviendo.set(true);
    this.instituciones.reconocerCategoria(this.institucionId(), this.sedeId(), membresiaId).subscribe({
      next: () => {
        this.categorias.update((lista) => lista.filter((item) => item.membresiaId !== membresiaId));
        this.confirmacionCategoria.set(null);
        this.resolviendo.set(false);
        this.mensaje.set('Categoría reconocida. La declaración original no cambió.');
        this.cargarAlumnos();
      },
      error: (error: unknown) => {
        this.resolviendo.set(false);
        this.mensaje.set(this.mensajeError(error));
      },
    });
  }

  protected categoriaDeclarada(nombre: string | null): string {
    return nombre ? `${nombre}. No reconocida oficialmente.` : 'Sin categoría declarada.';
  }

  protected cinturonActual(alumno: AlumnoIncorporado): string {
    if (alumno.categoriaReconocida && alumno.categoriaInstitucional) {
      return alumno.categoriaInstitucional;
    }
    return 'Pendiente de reconocimiento';
  }

  private cargarListas(): void {
    this.instituciones.solicitudesAlumno(this.institucionId(), this.sedeId()).subscribe({
      next: (lista) => this.espera.set(lista),
      error: (error: unknown) => this.mensaje.set(this.mensajeError(error)),
    });
    this.cargarAlumnos();
    this.instituciones.categoriasPendientes(this.institucionId(), this.sedeId()).subscribe({
      next: (lista) => this.categorias.set(lista),
      error: (error: unknown) => this.mensaje.set(this.mensajeError(error)),
    });
    this.instituciones.avisos().subscribe({
      next: (lista) => this.avisos.set(lista.filter((aviso) => aviso.institucionId === this.institucionId())),
      error: () => this.avisos.set([]),
    });
  }

  private cargarAlumnos(): void {
    this.instituciones.alumnosDeSede(this.institucionId(), this.sedeId()).subscribe({
      next: (lista) => this.alumnos.set(lista),
      error: () => this.alumnos.set([]),
    });
  }

  private mensajeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No pudimos actualizar los alumnos.';
    }
    if (error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error.status === 409) {
      const cuerpo = error.error;
      if (cuerpo !== null && typeof cuerpo === 'object' && 'mensaje' in cuerpo) {
        return String((cuerpo as { mensaje: unknown }).mensaje);
      }
      return 'Esa solicitud ya fue resuelta.';
    }
    if (error.status === 403 && esAccesoDenegado(error)) {
      return 'No podés resolver esta solicitud.';
    }
    if (error.status >= 500 || error.status === 0) {
      return 'No pudimos completar la operación por un error del servidor o de la red.';
    }
    return 'No pudimos actualizar los alumnos.';
  }
}
