import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { InstitucionResumen, InstitucionService } from '../institucion.service';

@Component({
  selector: 'app-listado-instituciones-rol',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './listado-instituciones-rol.html',
  styleUrl: './listado-instituciones-rol.css',
})
export class ListadoInstitucionesRol implements OnInit {
  private readonly instituciones = inject(InstitucionService);
  private readonly router = inject(Router);

  readonly modo = input.required<'organizador' | 'profesor'>();

  protected readonly lista = signal<InstitucionResumen[]>([]);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    const consulta =
      this.modo() === 'organizador'
        ? this.instituciones.listarOrganizadas()
        : this.instituciones.listarComoProfesor();
    consulta.subscribe({
      next: (lista) => {
        this.lista.set(lista);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        this.lista.set([]);
        if (error instanceof HttpErrorResponse && error.status === 401) {
          void this.router.navigateByUrl('/login');
          return;
        }
        this.error.set('No pudimos cargar tus instituciones. Revisá la conexión e intentá de nuevo.');
      },
    });
  }

  protected abrir(id: string): void {
    const destino =
      this.modo() === 'organizador' ? `/instituciones/${id}` : `/profesor/instituciones/${id}`;
    void this.router.navigateByUrl(destino);
  }
}
