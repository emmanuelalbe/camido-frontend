import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { esAccesoDenegado } from '../error-http';
import { enlaceBusquedaGoogleMaps } from '../enlace-google-maps';
import {
  DIA_SEMANA_ETIQUETA,
  DIA_SEMANA_VALOR,
  DiaSemana,
  InstitucionService,
  ProfesorSedeOpcion,
  SedeDetalle,
  SedeResponsableHistorialItem,
} from '../institucion.service';

type HorarioFormGroup = FormGroup<{
  diaSemana: FormControl<number>;
  horaInicio: FormControl<string>;
  horaFin: FormControl<string>;
  descripcion: FormControl<string>;
}>;

@Component({
  selector: 'app-detalle-sede',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './detalle-sede.html',
  styleUrl: './detalle-sede.css',
})
export class DetalleSede implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly instituciones = inject(InstitucionService);
  private readonly auth = inject(AuthService);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly sede = signal<SedeDetalle | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);
  protected readonly editando = signal(false);
  protected readonly guardando = signal(false);
  protected readonly subiendoFoto = signal(false);
  protected readonly mensajeOperacion = signal('');
  protected readonly profesores = signal<ProfesorSedeOpcion[]>([]);
  protected readonly historial = signal<SedeResponsableHistorialItem[]>([]);
  protected readonly cambiandoResponsable = signal(false);
  protected readonly confirmandoCambio = signal(false);
  protected readonly enviandoCambio = signal(false);
  protected readonly profesorElegidoId = signal('');

  protected readonly institucionId = signal('');
  protected readonly sedeId = signal('');

  protected readonly form = this.formBuilder.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    direccion: ['', Validators.maxLength(300)],
    localidad: ['', Validators.maxLength(150)],
    horarios: this.formBuilder.array<HorarioFormGroup>([]),
  });

  protected readonly enlaceMaps = computed(() => {
    const detalle = this.sede();
    if (!detalle) {
      return null;
    }
    return enlaceBusquedaGoogleMaps(detalle.direccion, detalle.localidad);
  });

  protected readonly diasSemana = Object.entries(DIA_SEMANA_ETIQUETA) as [DiaSemana, string][];
  protected readonly valoresDia = DIA_SEMANA_VALOR;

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
    this.recargar();
  }

  protected get horarios(): FormArray<HorarioFormGroup> {
    return this.form.controls.horarios;
  }

  protected etiquetaDia(dia: DiaSemana): string {
    return DIA_SEMANA_ETIQUETA[dia];
  }

  protected urlFoto(fotoId: string): string {
    return this.instituciones.urlFotografiaSede(this.institucionId(), this.sedeId(), fotoId);
  }

  protected iniciarEdicion(): void {
    const detalle = this.sede();
    if (!detalle) {
      return;
    }
    this.rellenarFormulario(detalle);
    this.editando.set(true);
    this.mensajeOperacion.set('');
  }

  protected cancelarEdicion(): void {
    this.editando.set(false);
    this.mensajeOperacion.set('');
  }

  protected agregarHorario(): void {
    this.horarios.push(this.crearHorarioGrupo(1, '09:00', '11:00', ''));
  }

  protected quitarHorario(indice: number): void {
    this.horarios.removeAt(indice);
  }

  protected guardar(): void {
    if (this.form.invalid || this.guardando()) {
      this.form.markAllAsTouched();
      return;
    }
    const valores = this.form.getRawValue();
    this.guardando.set(true);
    this.mensajeOperacion.set('');
    this.instituciones
      .actualizarSede(this.institucionId(), this.sedeId(), {
        nombre: valores.nombre.trim(),
        direccion: valores.direccion.trim() || null,
        localidad: valores.localidad.trim() || null,
        horarios: valores.horarios.map((h) => ({
          diaSemana: Number(h.diaSemana),
          horaInicio: h.horaInicio,
          horaFin: h.horaFin,
          descripcion: h.descripcion.trim() || null,
        })),
      })
      .subscribe({
        next: (actualizada) => {
          this.sede.set(actualizada);
          this.guardando.set(false);
          this.editando.set(false);
          this.mensajeOperacion.set('Cambios guardados.');
        },
        error: (err: unknown) => {
          this.guardando.set(false);
          this.mensajeOperacion.set(this.mensajeActualizacion(err));
        },
      });
  }

  protected onArchivoFoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const archivo = input.files?.[0];
    if (!archivo || this.subiendoFoto()) {
      return;
    }
    const detalle = this.sede();
    if (!detalle?.fotografiasSubidaHabilitada) {
      this.mensajeOperacion.set(
        'La subida de fotografías no está configurada en el servidor (CAMIDO_SEDE_FOTOS_DIR o Supabase Storage).',
      );
      input.value = '';
      return;
    }
    const permitidos = ['image/jpeg', 'image/png', 'image/webp'];
    if (!permitidos.includes(archivo.type) || archivo.size > 5 * 1024 * 1024) {
      this.mensajeOperacion.set('Usá JPEG, PNG o WebP de hasta 5 MB.');
      input.value = '';
      return;
    }
    this.subiendoFoto.set(true);
    this.mensajeOperacion.set('');
    this.instituciones.subirFotografiaSede(this.institucionId(), this.sedeId(), archivo).subscribe({
      next: (actualizada) => {
        this.sede.set(actualizada);
        this.subiendoFoto.set(false);
        input.value = '';
        this.mensajeOperacion.set('Fotografía subida.');
      },
      error: (err: unknown) => {
        this.subiendoFoto.set(false);
        input.value = '';
        if (err instanceof HttpErrorResponse && err.status === 503) {
          this.mensajeOperacion.set('La subida de fotografías no está disponible en el servidor.');
          return;
        }
        this.mensajeOperacion.set('No pudimos subir la fotografía.');
      },
    });
  }

  protected eliminarFoto(fotoId: string): void {
    if (this.subiendoFoto()) {
      return;
    }
    this.subiendoFoto.set(true);
    this.instituciones.eliminarFotografiaSede(this.institucionId(), this.sedeId(), fotoId).subscribe({
      next: (actualizada) => {
        this.sede.set(actualizada);
        this.subiendoFoto.set(false);
        this.mensajeOperacion.set('Fotografía eliminada.');
      },
      error: () => {
        this.subiendoFoto.set(false);
        this.mensajeOperacion.set('No pudimos eliminar la fotografía.');
      },
    });
  }

  private recargar(): void {
    this.cargando.set(true);
    this.instituciones.obtenerSede(this.institucionId(), this.sedeId()).subscribe({
      next: (detalle) => {
        this.sede.set(detalle);
        this.cargando.set(false);
        this.cargarHistorial();
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.errorSesion.set(true);
          this.error.set('Tu sesión expiró. Volvé a iniciar sesión.');
          return;
        }
        if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
          this.error.set('No tenés permiso de organizador para ver esta sede.');
          return;
        }
        if (error instanceof HttpErrorResponse && error.status === 404) {
          this.error.set('No encontramos la sede o no tenés acceso.');
          return;
        }
        if (error instanceof HttpErrorResponse && (error.status >= 500 || error.status === 0)) {
          this.error.set('No pudimos cargar la sede por un error del servidor o de la red.');
          return;
        }
        this.error.set('No pudimos cargar la sede. Intentá de nuevo.');
      },
    });
  }

  private rellenarFormulario(detalle: SedeDetalle): void {
    this.form.reset({
      nombre: detalle.nombre,
      direccion: detalle.direccion ?? '',
      localidad: detalle.localidad ?? '',
    });
    this.horarios.clear();
    for (const horario of detalle.horarios) {
      this.horarios.push(
        this.crearHorarioGrupo(
          DIA_SEMANA_VALOR[horario.diaSemana],
          horario.horaInicio.slice(0, 5),
          horario.horaFin.slice(0, 5),
          horario.descripcion ?? '',
        ),
      );
    }
  }

  private crearHorarioGrupo(
    diaSemana: number,
    inicio: string,
    fin: string,
    descripcion: string,
  ): HorarioFormGroup {
    return this.formBuilder.nonNullable.group({
      diaSemana: [diaSemana, Validators.required],
      horaInicio: [inicio, Validators.required],
      horaFin: [fin, Validators.required],
      descripcion: [descripcion, Validators.maxLength(200)],
    });
  }

  protected otrosProfesores(): ProfesorSedeOpcion[] {
    const actual = this.sede()?.profesorResponsable.membresiaId;
    return this.profesores().filter((profesor) => profesor.membresiaId !== actual);
  }

  protected nombreElegido(): string {
    return this.profesores().find((profesor) => profesor.membresiaId === this.profesorElegidoId())?.nombreCompleto
      ?? '';
  }

  protected abrirCambioResponsable(): void {
    this.mensajeOperacion.set('');
    this.profesorElegidoId.set('');
    this.confirmandoCambio.set(false);
    this.cambiandoResponsable.set(true);
    this.instituciones.profesoresDisponibles(this.institucionId()).subscribe({
      next: (lista) => this.profesores.set(lista),
      error: (err: unknown) => this.mensajeOperacion.set(this.mensajeCambio(err)),
    });
  }

  protected elegirProfesor(event: Event): void {
    this.profesorElegidoId.set((event.target as HTMLSelectElement).value);
    this.confirmandoCambio.set(false);
  }

  protected pedirConfirmacion(): void {
    if (!this.profesorElegidoId() || this.enviandoCambio()) {
      return;
    }
    this.confirmandoCambio.set(true);
  }

  protected cancelarCambio(): void {
    this.cambiandoResponsable.set(false);
    this.confirmandoCambio.set(false);
    this.profesorElegidoId.set('');
  }

  protected confirmarCambio(): void {
    if (!this.profesorElegidoId() || this.enviandoCambio()) {
      return;
    }
    this.enviandoCambio.set(true);
    this.mensajeOperacion.set('');
    this.instituciones
      .cambiarProfesorResponsable(this.institucionId(), this.sedeId(), this.profesorElegidoId())
      .subscribe({
        next: (actualizada) => {
          this.sede.set(actualizada);
          this.enviandoCambio.set(false);
          this.cancelarCambio();
          this.mensajeOperacion.set('Profesor responsable actualizado.');
          this.cargarHistorial();
        },
        error: (err: unknown) => {
          this.enviandoCambio.set(false);
          this.mensajeOperacion.set(this.mensajeCambio(err));
        },
      });
  }

  private cargarHistorial(): void {
    this.instituciones.historialResponsables(this.institucionId(), this.sedeId()).subscribe({
      next: (items) => this.historial.set(items),
      error: () => this.historial.set([]),
    });
  }

  private mensajeCambio(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No pudimos cambiar el profesor responsable.';
    }
    if (error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error.status === 400) {
      return 'Ese profesor no puede quedar a cargo de esta sede.';
    }
    if (error.status === 409) {
      return 'Otro cambio se guardó al mismo tiempo. Recargá la ficha e intentá de nuevo.';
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
    if (error.status >= 500) {
      return 'No pudimos cambiar el profesor por un error del servidor.';
    }
    return 'No pudimos cambiar el profesor responsable.';
  }

  private mensajeActualizacion(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Revisá el nombre y los horarios (inicio debe ser anterior al fin).';
    }
    if (error instanceof HttpErrorResponse && error.status === 403) {
      const cuerpo = error.error;
      const codigo =
        cuerpo !== null && typeof cuerpo === 'object' && 'codigo' in cuerpo
          ? String((cuerpo as { codigo: unknown }).codigo)
          : '';
      if (codigo === 'ACCESO_DENEGADO') {
        return 'No tenés permiso de organizador.';
      }
      return 'No pudimos guardar los cambios.';
    }
    return 'No pudimos guardar los cambios.';
  }
}