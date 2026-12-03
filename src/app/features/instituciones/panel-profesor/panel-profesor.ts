import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { esAccesoDenegado } from '../error-http';
import { InstitucionService, PanelProfesor } from '../institucion.service';

@Component({
  selector: 'app-panel-profesor',
  imports: [RouterLink],
  templateUrl: './panel-profesor.html',
  styleUrl: './panel-profesor.css',
})
export class PanelProfesorVista implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly instituciones = inject(InstitucionService);

  protected readonly panel = signal<PanelProfesor | null>(null);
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
    this.instituciones.panelProfesor(id).subscribe({
      next: (panel) => {
        this.panel.set(panel);
        this.cargando.set(false);
      },
      error: (error: unknown) => this.fallo(error, 'No pudimos cargar el panel de profesor.'),
    });
  }

  protected salir(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
    });
  }

  private fallo(error: unknown, generico: string): void {
    this.cargando.set(false);
    if (!(error instanceof HttpErrorResponse)) {
      this.error.set(generico);
      return;
    }
    if (error.status === 401) {
      this.errorSesion.set(true);
      this.error.set('Tu sesión expiró. Volvé a iniciar sesión.');
      return;
    }
    if (esAccesoDenegado(error)) {
      this.error.set('No tenés permiso de profesor para ver este panel.');
      return;
    }
    if (error.status === 404) {
      this.error.set('No encontramos la institución o no tenés acceso.');
      return;
    }
    if (error.status >= 500 || error.status === 0) {
      this.error.set('No pudimos cargar el panel de profesor por un error del servidor o de la red.');
      return;
    }
    this.error.set(generico);
  }
}
