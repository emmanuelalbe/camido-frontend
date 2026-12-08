import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { esAccesoDenegado } from '../error-http';
import { EventoDetalle, EventoService, fechaCivil, horaCivil } from './evento.service';

@Component({
  selector: 'app-detalle-evento',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './detalle-evento.html',
  styleUrls: ['../sede-panel.css', './eventos.css'],
})
export class DetalleEvento implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly eventos = inject(EventoService);
  private readonly auth = inject(AuthService);

  protected readonly institucionId = signal('');
  protected readonly evento = signal<EventoDetalle | null>(null);
  protected readonly cargando = signal(true);
  protected readonly publicando = signal(false);
  protected readonly error = signal('');
  protected readonly mensaje = signal('');
  protected readonly errorSesion = signal(false);

  ngOnInit(): void {
    const institucionId = this.route.snapshot.paramMap.get('institucionId');
    const eventoId = this.route.snapshot.paramMap.get('eventoId');
    if (!institucionId || !eventoId) {
      this.cargando.set(false);
      this.error.set('No encontramos el examen.');
      return;
    }
    this.institucionId.set(institucionId);
    this.auth.asegurarCsrf().subscribe();
    this.eventos.detalle(institucionId, eventoId).subscribe({
      next: (evento) => {
        this.evento.set(evento);
        this.cargando.set(false);
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        this.error.set(this.mensajeError(error));
      },
    });
  }

  protected fecha(valor: string): string {
    return fechaCivil(valor);
  }

  protected hora(valor: string): string {
    return horaCivil(valor);
  }

  protected edad(evento: EventoDetalle): string {
    if (evento.edadMinima == null && evento.edadMaxima == null) {
      return 'Sin restricción de edad';
    }
    if (evento.edadMinima != null && evento.edadMaxima != null) {
      return `${evento.edadMinima} a ${evento.edadMaxima} años a la fecha del examen`;
    }
    return evento.edadMinima != null
      ? `Desde ${evento.edadMinima} años a la fecha del examen`
      : `Hasta ${evento.edadMaxima} años a la fecha del examen`;
  }

  protected publicar(): void {
    const actual = this.evento();
    if (!actual || actual.estado !== 'BORRADOR' || this.publicando()) {
      return;
    }
    this.publicando.set(true);
    this.mensaje.set('');
    this.eventos.publicar(this.institucionId(), actual.id).subscribe({
      next: (publicado) => {
        this.evento.set(publicado);
        this.publicando.set(false);
        this.mensaje.set('Examen publicado.');
      },
      error: (error: unknown) => {
        this.publicando.set(false);
        this.mensaje.set(this.mensajeError(error));
      },
    });
  }

  private mensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
      return 'No tenés permiso de organizador para ver este examen.';
    }
    if (error instanceof HttpErrorResponse && error.error && typeof error.error.mensaje === 'string') {
      return error.error.mensaje;
    }
    return 'No pudimos cargar el examen.';
  }
}
