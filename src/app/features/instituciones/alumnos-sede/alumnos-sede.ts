import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CategoriaCatalogo } from '../../auth/registro/registro.service';
import { AuthService } from '../../auth/auth.service';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { esAccesoDenegado } from '../error-http';
import {
  AlumnoIncorporado,
  CategoriaHistorialItem,
  CategoriaInstitucionalActual,
  InstitucionService,
  SedeDetalle,
} from '../institucion.service';

@Component({
  selector: 'app-alumnos-sede',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './alumnos-sede.html',
  styleUrls: ['../sede-panel.css', './alumnos-sede.css'],
})
export class AlumnosSede implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly instituciones = inject(InstitucionService);
  private readonly auth = inject(AuthService);

  protected readonly sede = signal<SedeDetalle | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);
  protected readonly institucionId = signal('');
  protected readonly sedeId = signal('');
  protected readonly alumnos = signal<AlumnoIncorporado[]>([]);
  protected readonly textoBusqueda = signal('');
  protected readonly filtroCinturon = signal('todos');
  protected readonly mensajeOperacion = signal('');
  protected readonly correccion = signal<AlumnoIncorporado | null>(null);
  protected readonly categoriaActual = signal<CategoriaInstitucionalActual | null>(null);
  protected readonly catalogo = signal<CategoriaCatalogo[]>([]);
  protected readonly categoriaNuevaId = signal('');
  protected readonly observacion = signal('');
  protected readonly confirmandoCorreccion = signal(false);
  protected readonly enviandoCorreccion = signal(false);
  protected readonly historialCategoria = signal<CategoriaHistorialItem[]>([]);
  protected readonly historialAlumnoId = signal('');

  protected readonly cinturones = computed(() => {
    const nombres = this.alumnos()
      .filter((alumno) => alumno.categoriaReconocida && alumno.categoriaInstitucional)
      .map((alumno) => alumno.categoriaInstitucional as string);
    return [...new Set(nombres)].sort((a, b) => a.localeCompare(b, 'es'));
  });

  protected readonly alumnosVisibles = computed(() => {
    const consulta = this.textoBusqueda().trim().toLocaleLowerCase('es');
    const filtro = this.filtroCinturon();
    return this.alumnos().filter((alumno) => {
      const coincideNombre = !consulta || alumno.nombreCompleto.toLocaleLowerCase('es').includes(consulta);
      if (!coincideNombre) {
        return false;
      }
      if (filtro === 'todos') {
        return true;
      }
      if (filtro === 'pendientes') {
        return !alumno.categoriaReconocida;
      }
      return alumno.categoriaReconocida && alumno.categoriaInstitucional === filtro;
    });
  });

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
    this.auth.asegurarCsrf().subscribe();
    this.instituciones.obtenerSede(institucionId, sedeId).subscribe({
      next: (detalle) => {
        this.sede.set(detalle);
        this.cargando.set(false);
        this.cargarAlumnos();
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        this.error.set(this.mensajeCarga(error));
      },
    });
  }

  protected textoCantidad(): string {
    const cantidad = this.alumnos().length;
    return cantidad === 1 ? '1 alumno' : `${cantidad} alumnos`;
  }

  protected buscarAlumno(event: Event): void {
    this.textoBusqueda.set((event.target as HTMLInputElement).value);
  }

  protected filtrarCinturon(event: Event): void {
    this.filtroCinturon.set((event.target as HTMLSelectElement).value);
  }

  protected textoCinturon(alumno: AlumnoIncorporado): string {
    if (alumno.categoriaReconocida && alumno.categoriaInstitucional) {
      return alumno.categoriaInstitucional;
    }
    return 'Pendiente de reconocimiento';
  }

  protected abrirCorreccion(alumno: AlumnoIncorporado): void {
    if (!alumno.categoriaReconocida || this.enviandoCorreccion()) {
      return;
    }
    this.correccion.set(alumno);
    this.categoriaNuevaId.set('');
    this.observacion.set('');
    this.confirmandoCorreccion.set(false);
    this.historialAlumnoId.set('');
    this.historialCategoria.set([]);
    this.mensajeOperacion.set('');
    this.instituciones.categoriaInstitucional(this.institucionId(), this.sedeId(), alumno.membresiaId).subscribe({
      next: (actual) => this.categoriaActual.set(actual),
      error: (error: unknown) => this.mensajeOperacion.set(this.mensajeCorreccion(error)),
    });
    this.instituciones.categorias().subscribe({
      next: (lista) => this.catalogo.set(lista),
      error: () => this.catalogo.set([]),
    });
  }

  protected elegirCategoriaNueva(event: Event): void {
    this.categoriaNuevaId.set((event.target as HTMLSelectElement).value);
    this.confirmandoCorreccion.set(false);
  }

  protected actualizarObservacion(event: Event): void {
    this.observacion.set((event.target as HTMLTextAreaElement).value);
  }

  protected revisarCorreccion(): void {
    if (this.categoriaNuevaId() && this.categoriaActual()) {
      this.confirmandoCorreccion.set(true);
    }
  }

  protected cancelarCorreccion(): void {
    if (this.enviandoCorreccion()) {
      return;
    }
    this.correccion.set(null);
    this.categoriaActual.set(null);
    this.confirmandoCorreccion.set(false);
  }

  protected confirmarCorreccion(): void {
    const alumno = this.correccion();
    const actual = this.categoriaActual();
    if (!alumno || !actual || !this.categoriaNuevaId() || this.enviandoCorreccion()) {
      return;
    }
    this.enviandoCorreccion.set(true);
    this.instituciones
      .corregirCategoria(
        this.institucionId(),
        this.sedeId(),
        alumno.membresiaId,
        actual.categoriaId,
        this.categoriaNuevaId(),
        this.observacion(),
      )
      .subscribe({
        next: () => {
          this.enviandoCorreccion.set(false);
          this.cancelarCorreccion();
          this.mensajeOperacion.set('Categoría institucional actualizada.');
          this.cargarAlumnos();
        },
        error: (error: unknown) => {
          this.enviandoCorreccion.set(false);
          this.mensajeOperacion.set(this.mensajeCorreccion(error));
        },
      });
  }

  protected verHistorialCategoria(membresiaId: string): void {
    this.historialAlumnoId.set(membresiaId);
    this.instituciones.historialCategoria(this.institucionId(), this.sedeId(), membresiaId).subscribe({
      next: (items) => this.historialCategoria.set(items),
      error: (error: unknown) => this.mensajeOperacion.set(this.mensajeCorreccion(error)),
    });
  }

  protected nombreCategoriaNueva(): string {
    return this.catalogo().find((categoria) => categoria.id === this.categoriaNuevaId())?.nombre ?? '';
  }

  private cargarAlumnos(): void {
    this.instituciones.alumnosDeSede(this.institucionId(), this.sedeId()).subscribe({
      next: (lista) => this.alumnos.set(lista),
      error: () => this.alumnos.set([]),
    });
  }

  private mensajeCarga(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
      return 'No tenés permiso de organizador para ver esta sede.';
    }
    if (error instanceof HttpErrorResponse && (error.status >= 500 || error.status === 0)) {
      return 'No pudimos cargar la sede por un error del servidor o de la red.';
    }
    return 'No pudimos cargar los alumnos de la sede.';
  }

  private mensajeCorreccion(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No pudimos corregir la categoría.';
    }
    if (error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error.status === 0) {
      return 'No pudimos conectar con el servidor. Revisá la conexión e intentá de nuevo.';
    }
    const codigo = this.codigoCorreccion(error);
    if (error.status === 403 && (codigo === 'ACCESO_DENEGADO' || esAccesoDenegado(error))) {
      return 'No tenés permiso de organizador para corregir esta categoría.';
    }
    if (error.status === 403) {
      return 'La sesión no pudo confirmar la corrección. Recargá la página e intentá de nuevo.';
    }
    if (error.status === 404) {
      return 'No encontramos al alumno en esta sede.';
    }
    if (error.status === 409 || error.status === 400) {
      const mensaje = this.mensajeCuerpo(error);
      if (mensaje) {
        return mensaje;
      }
      if (codigo === 'CATEGORIA_SIN_CAMBIO') {
        return 'La categoría elegida es la misma que la actual.';
      }
      if (codigo === 'CATEGORIA_DESACTUALIZADA') {
        return 'La categoría cambió mientras revisabas. Volvé a consultarla.';
      }
      if (codigo === 'SIN_CATEGORIA_RECONOCIDA') {
        return 'Ese alumno todavía no tiene una categoría institucional reconocida.';
      }
      if (codigo === 'CATEGORIA_NO_DISPONIBLE' || codigo === 'DATOS_INVALIDOS') {
        return 'La categoría elegida no está disponible.';
      }
    }
    if (error.status >= 500) {
      return 'No pudimos corregir la categoría por un error del servidor.';
    }
    return 'No pudimos corregir la categoría.';
  }

  private codigoCorreccion(error: HttpErrorResponse): string {
    const cuerpo = error.error;
    if (cuerpo !== null && typeof cuerpo === 'object' && 'codigo' in cuerpo) {
      return String((cuerpo as { codigo: unknown }).codigo);
    }
    return '';
  }

  private mensajeCuerpo(error: HttpErrorResponse): string {
    const cuerpo = error.error;
    if (cuerpo !== null && typeof cuerpo === 'object' && 'mensaje' in cuerpo) {
      const mensaje = (cuerpo as { mensaje: unknown }).mensaje;
      return typeof mensaje === 'string' && mensaje.trim() ? mensaje : '';
    }
    return '';
  }
}
