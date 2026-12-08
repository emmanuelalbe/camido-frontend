import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { esAccesoDenegado } from '../error-http';
import { InstitucionService, SedeListadoItem } from '../institucion.service';

@Component({
  selector: 'app-listado-sedes',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './listado-sedes.html',
  styleUrl: './listado-sedes.css',
})
export class ListadoSedes implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly instituciones = inject(InstitucionService);

  protected readonly institucionId = signal('');
  protected readonly sedes = signal<SedeListadoItem[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('institucionId');
    if (!id) {
      this.cargando.set(false);
      this.error.set('No encontramos la institución.');
      return;
    }
    this.institucionId.set(id);
    this.instituciones.listarSedes(id).subscribe({
      next: (lista) => {
        this.sedes.set(lista);
        this.cargando.set(false);
      },
      error: (err: unknown) => this.manejarError(err),
    });
  }

  private manejarError(error: unknown): void {
    this.cargando.set(false);
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.errorSesion.set(true);
      this.error.set('Tu sesión expiró. Volvé a iniciar sesión.');
      return;
    }
    if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
      this.error.set('No tenés permiso de organizador para ver estas sedes.');
      return;
    }
    if (error instanceof HttpErrorResponse && (error.status >= 500 || error.status === 0)) {
      this.error.set('No pudimos cargar las sedes por un error del servidor o de la red.');
      return;
    }
    this.error.set('No pudimos cargar las sedes. Intentá de nuevo.');
  }
}