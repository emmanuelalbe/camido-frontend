import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { InstitucionResumen, InstitucionService } from '../../instituciones/institucion.service';
import { AuthService } from '../auth.service';

@Component({
  selector: 'app-bienvenida',
  imports: [RouterLink],
  templateUrl: './bienvenida.html',
  styleUrl: './bienvenida.css',
})
export class Bienvenida implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly instituciones = inject(InstitucionService);
  private readonly router = inject(Router);

  protected readonly sesion = this.auth.sesion;
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly institucionesOrganizadas = signal<InstitucionResumen[]>([]);
  protected readonly institucionesProfesor = signal<InstitucionResumen[]>([]);
  protected readonly permanecer = signal(false);

  ngOnInit(): void {
    const estado = history.state as { permanecer?: boolean } | null;
    this.permanecer.set(estado?.permanecer === true);
    this.cargarInstituciones();
  }

  protected reintentar(): void {
    this.cargarInstituciones();
  }

  protected abrirInstitucion(id: string): void {
    void this.router.navigateByUrl(`/instituciones/${id}`);
  }

  protected abrirProfesor(id: string): void {
    void this.router.navigateByUrl(`/profesor/instituciones/${id}`);
  }

  protected mostrarProfesor(): boolean {
    if (this.institucionesProfesor().length === 0) {
      return false;
    }
    const entraAlPanel = this.institucionesOrganizadas().length === 1 && !this.permanecer();
    return !entraAlPanel;
  }
  protected salir(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
    });
  }

  private cargarInstituciones(): void {
    this.cargando.set(true);
    this.error.set('');
    forkJoin({
      organizadas: this.instituciones.listarOrganizadas(),
      profesor: this.instituciones.listarComoProfesor(),
    }).subscribe({
      next: ({ organizadas, profesor }) => {
        this.institucionesOrganizadas.set(organizadas);
        this.institucionesProfesor.set(profesor);
        this.cargando.set(false);
        if (organizadas.length === 1 && !this.permanecer()) {
          void this.router.navigateByUrl(`/instituciones/${organizadas[0].id}`);
        }
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        this.institucionesOrganizadas.set([]);
        this.institucionesProfesor.set([]);
        if (error instanceof HttpErrorResponse && error.status === 401) {
          void this.router.navigateByUrl('/login');
          return;
        }
        this.error.set('No pudimos cargar tus instituciones. Revisá la conexión e intentá de nuevo.');
      },
    });
  }
}
