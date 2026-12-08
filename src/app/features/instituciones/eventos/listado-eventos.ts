import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { esAccesoDenegado } from '../error-http';
import { EventoListado, EventoService, fechaCivil, horaCivil } from './evento.service';

@Component({
  selector: 'app-listado-eventos',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './listado-eventos.html',
  styleUrls: ['../sede-panel.css', './eventos.css'],
})
export class ListadoEventos implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly eventos = inject(EventoService);
  private readonly auth = inject(AuthService);

  protected readonly institucionId = signal('');
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);
  protected readonly lista = signal<EventoListado[]>([]);

  ngOnInit(): void {
    const institucionId = this.route.snapshot.paramMap.get('institucionId');
    if (!institucionId) {
      this.cargando.set(false);
      this.error.set('No encontramos la institución.');
      return;
    }
    this.institucionId.set(institucionId);
    this.auth.asegurarCsrf().subscribe();
    this.eventos.listar(institucionId).subscribe({
      next: (lista) => {
        this.lista.set(lista);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        this.error.set(this.mensaje(error));
      },
    });
  }

  protected fecha(valor: string): string {
    return fechaCivil(valor);
  }

  protected hora(valor: string): string {
    return horaCivil(valor);
  }

  private mensaje(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
      return 'No tenés permiso de organizador para ver los eventos.';
    }
    return 'No pudimos cargar los eventos.';
  }
}
