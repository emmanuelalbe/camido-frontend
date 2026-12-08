import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { CategoriaCatalogo } from '../../auth/registro/registro.service';
import { CrearInstitucionDatos, InstitucionService } from '../institucion.service';

@Component({
  selector: 'app-crear-institucion',
  imports: [ReactiveFormsModule, RouterLink, CabeceraSesion],
  templateUrl: './crear-institucion.html',
  styleUrl: './crear-institucion.css',
})
export class CrearInstitucion implements OnInit {
  private readonly formBuilder = inject(FormBuilder);
  private readonly instituciones = inject(InstitucionService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly categorias = signal<CategoriaCatalogo[]>([]);
  protected readonly cargandoCatalogo = signal(true);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly pedirCategoria = signal(false);

  protected readonly form = this.formBuilder.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(150)]],
    categoriaId: [''],
  });

  ngOnInit(): void {
    this.auth.asegurarCsrf().subscribe();
    this.instituciones.categorias().subscribe({
      next: (categorias) => {
        this.categorias.set([...categorias].sort((a, b) => a.orden - b.orden));
        this.cargandoCatalogo.set(false);
      },
      error: () => {
        this.cargandoCatalogo.set(false);
        this.error.set('No pudimos cargar las categorías. Revisá tu conexión e intentá de nuevo.');
      },
    });
  }

  protected enviar(): void {
    if (this.form.invalid || this.enviando() || this.cargandoCatalogo()) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.pedirCategoria() && !this.form.controls.categoriaId.value) {
      this.form.controls.categoriaId.markAsTouched();
      this.error.set('Declará tu categoría para continuar.');
      return;
    }

    this.enviando.set(true);
    this.error.set('');
    const datos = this.form.getRawValue();
    const body: CrearInstitucionDatos = { nombre: datos.nombre.trim() };
    if (datos.categoriaId) {
      body.categoriaId = datos.categoriaId;
    }

    this.instituciones.crear(body).subscribe({
      next: (creada) => {
        this.enviando.set(false);
        void this.router.navigateByUrl(`/instituciones/${creada.id}`);
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        this.error.set(this.mensaje(error));
      },
    });
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'No pudimos conectar. Revisá tu conexión e intentá de nuevo.';
    }
    if (error instanceof HttpErrorResponse && error.status === 401) {
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error instanceof HttpErrorResponse && error.status === 422) {
      this.pedirCategoria.set(true);
      const codigo = (error.error as { codigo?: string } | null)?.codigo;
      if (codigo === 'CATEGORIA_REQUERIDA') {
        return 'Para crear una institución necesitás declarar tu categoría o cinturón actual.';
      }
    }
    if (error instanceof HttpErrorResponse && error.status === 400) {
      return 'Revisá los datos de la institución e intentá de nuevo.';
    }
    return 'No se pudo crear la institución. Intentá de nuevo.';
  }
}
