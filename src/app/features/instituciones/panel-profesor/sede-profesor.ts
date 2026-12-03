import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { esAccesoDenegado } from '../error-http';
import { InstitucionService, SedeProfesor } from '../institucion.service';

@Component({
  selector: 'app-sede-profesor',
  imports: [RouterLink],
  templateUrl: './sede-profesor.html',
  styleUrl: './sede-profesor.css',
})
export class SedeProfesorVista implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly instituciones = inject(InstitucionService);

  protected readonly sede = signal<SedeProfesor | null>(null);
  protected readonly institucionId = signal('');
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);

  ngOnInit(): void {
    const institucionId = this.route.snapshot.paramMap.get('institucionId');
    const sedeId = this.route.snapshot.paramMap.get('sedeId');
    if (!institucionId || !sedeId) {
      this.cargando.set(false);
      this.error.set('No encontramos la sede.');
      return;
    }
    this.institucionId.set(institucionId);
    this.instituciones.sedeProfesor(institucionId, sedeId).subscribe({
      next: (sede) => {
        this.sede.set(sede);
        this.cargando.set(false);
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

  protected salir(): void {
    this.auth.logout().subscribe({
      next: () => void this.router.navigateByUrl('/login'),
    });
  }
}
