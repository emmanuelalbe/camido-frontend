import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { esAccesoDenegado } from '../error-http';
import { InstitucionService, ProfesorSedeOpcion } from '../institucion.service';

@Component({
  selector: 'app-crear-sede',
  imports: [ReactiveFormsModule, RouterLink, CabeceraSesion],
  templateUrl: './crear-sede.html',
  styleUrl: './crear-sede.css',
})
export class CrearSede implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly instituciones = inject(InstitucionService);
  private readonly formBuilder = inject(FormBuilder);

  protected readonly institucionId = signal('');
  protected readonly profesores = signal<ProfesorSedeOpcion[]>([]);
  protected readonly cargando = signal(true);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);

  protected readonly form = this.formBuilder.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    profesorResponsableMembresiaId: ['', Validators.required],
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('institucionId');
    if (!id) {
      this.cargando.set(false);
      this.error.set('No encontramos la institución.');
      return;
    }
    this.institucionId.set(id);
    this.auth.asegurarCsrf().subscribe();
    this.instituciones.profesoresDisponibles(id).subscribe({
      next: (lista) => {
        this.profesores.set(lista);
        this.cargando.set(false);
        if (lista.length === 0) {
          this.error.set('No hay profesores activos para asignar como responsable.');
        }
      },
      error: (err: unknown) => this.manejarErrorCarga(err),
    });
  }

  protected enviar(): void {
    if (this.form.invalid || this.enviando()) {
      this.form.markAllAsTouched();
      return;
    }
    this.enviando.set(true);
    this.error.set('');
    const valores = this.form.getRawValue();
    this.instituciones
      .crearSede(this.institucionId(), {
        nombre: valores.nombre.trim(),
        profesorResponsableMembresiaId: valores.profesorResponsableMembresiaId,
      })
      .subscribe({
        next: (creada) => {
          this.enviando.set(false);
          void this.router.navigateByUrl(`/instituciones/${this.institucionId()}/sedes/${creada.id}`);
        },
        error: (err: unknown) => {
          this.enviando.set(false);
          this.error.set(this.mensajeEnvio(err));
        },
      });
  }

  private manejarErrorCarga(error: unknown): void {
    this.cargando.set(false);
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.errorSesion.set(true);
      this.error.set('Tu sesión expiró. Volvé a iniciar sesión.');
      return;
    }
    if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
      this.error.set('No tenés permiso de organizador.');
      return;
    }
    if (error instanceof HttpErrorResponse && error.status === 403) {
      this.error.set('No pudimos cargar los profesores. Intentá de nuevo.');
      return;
    }
    if (error instanceof HttpErrorResponse && error.status === 404) {
      this.error.set('No encontramos la institución.');
      return;
    }
    if (error instanceof HttpErrorResponse && error.status >= 500) {
      this.error.set('No pudimos cargar los profesores por un error del servidor. Intentá de nuevo.');
      return;
    }
    this.error.set('No pudimos cargar los profesores. Intentá de nuevo.');
  }

  private mensajeEnvio(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'No pudimos conectar. Revisá tu conexión.';
    }
    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'El profesor o el nombre de la sede no son válidos.';
    }
    if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
      return 'No tenés permiso de organizador.';
    }
    if (error instanceof HttpErrorResponse && error.status >= 500) {
      return 'No pudimos crear la sede por un error del servidor.';
    }
    return 'No pudimos crear la sede. Intentá de nuevo.';
  }
}