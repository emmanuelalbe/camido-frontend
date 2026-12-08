import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { esAccesoDenegado } from '../error-http';
import {
  InstitucionBusqueda,
  InstitucionService,
  MiSolicitudAlumno,
  SedeIngreso,
} from '../institucion.service';

@Component({
  selector: 'app-solicitar-alumno',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './solicitar-alumno.html',
  styleUrl: './solicitar-alumno.css',
})
export class SolicitarAlumno {
  private readonly instituciones = inject(InstitucionService);

  protected readonly texto = signal('');
  protected readonly resultados = signal<InstitucionBusqueda[]>([]);
  protected readonly elegida = signal<InstitucionBusqueda | null>(null);
  protected readonly sedes = signal<SedeIngreso[]>([]);
  protected readonly sedeId = signal('');
  protected readonly solicitud = signal<MiSolicitudAlumno | null>(null);
  protected readonly confirmando = signal(false);
  protected readonly buscando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly mensaje = signal('');
  protected readonly errorSesion = signal(false);

  protected actualizarTexto(event: Event): void {
    this.texto.set((event.target as HTMLInputElement).value);
  }

  protected buscar(): void {
    const consulta = this.texto().trim();
    this.mensaje.set('');
    this.elegida.set(null);
    this.sedes.set([]);
    this.solicitud.set(null);
    this.confirmando.set(false);
    if (consulta.length < 2) {
      this.resultados.set([]);
      this.mensaje.set('Escribí al menos 2 caracteres del nombre o del código.');
      return;
    }
    this.buscando.set(true);
    this.instituciones.buscarInstituciones(consulta).subscribe({
      next: (lista) => {
        this.resultados.set(lista);
        this.buscando.set(false);
        if (lista.length === 0) {
          this.mensaje.set('No encontramos instituciones activas con ese dato.');
        }
      },
      error: (error: unknown) => {
        this.buscando.set(false);
        this.resultados.set([]);
        this.mensaje.set(this.mensajeError(error, 'No pudimos buscar instituciones.'));
      },
    });
  }

  protected elegir(institucion: InstitucionBusqueda): void {
    this.elegida.set(institucion);
    this.sedeId.set('');
    this.confirmando.set(false);
    this.mensaje.set('');
    this.instituciones.sedesParaIngreso(institucion.id).subscribe({
      next: (lista) => this.sedes.set(lista),
      error: (error: unknown) => this.mensaje.set(this.mensajeError(error, 'No pudimos cargar las sedes.')),
    });
    this.instituciones.miSolicitudAlumno(institucion.id).subscribe({
      next: (estado) => this.solicitud.set(estado),
      error: (error: unknown) => this.mensaje.set(this.mensajeError(error, 'No pudimos consultar tu solicitud.')),
    });
  }

  protected elegirSede(event: Event): void {
    this.sedeId.set((event.target as HTMLSelectElement).value);
    this.confirmando.set(false);
  }

  protected pedirConfirmacion(): void {
    if (this.sedeId() && !this.enviando()) {
      this.confirmando.set(true);
    }
  }

  protected solicitar(): void {
    const institucion = this.elegida();
    if (!institucion || !this.sedeId() || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.mensaje.set('');
    this.instituciones.solicitarAlumno(institucion.id, this.sedeId()).subscribe({
      next: (creada) => {
        this.solicitud.set(creada);
        this.enviando.set(false);
        this.confirmando.set(false);
        this.mensaje.set('Solicitud enviada. Todavía no sos alumno de esta sede.');
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        this.mensaje.set(this.mensajeError(error, 'No pudimos enviar la solicitud.'));
      },
    });
  }

  protected etiqueta(estado: MiSolicitudAlumno['estado']): string {
    if (estado === 'PENDIENTE') {
      return 'Pendiente. Todavía no tenés acceso como alumno.';
    }
    if (estado === 'APROBADA') {
      return 'Aprobada. Quedaste en la sede elegida. La categoría declarada no fue reconocida.';
    }
    if (estado === 'RECHAZADA') {
      return 'Rechazada. Podés volver a solicitarla.';
    }
    return '';
  }

  protected nombreSede(): string {
    return this.sedes().find((sede) => sede.id === this.sedeId())?.nombre ?? '';
  }

  private mensajeError(error: unknown, generico: string): string {
    if (!(error instanceof HttpErrorResponse)) {
      return generico;
    }
    if (error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error.status === 409) {
      const cuerpo = error.error;
      if (cuerpo !== null && typeof cuerpo === 'object' && 'mensaje' in cuerpo) {
        return String((cuerpo as { mensaje: unknown }).mensaje);
      }
      return 'Esa solicitud no se puede repetir.';
    }
    if (error.status === 403 && esAccesoDenegado(error)) {
      return 'No tenés permiso para esta operación.';
    }
    if (error.status === 404) {
      return 'No encontramos la institución o la sede.';
    }
    if (error.status >= 500 || error.status === 0) {
      return 'No pudimos completar la operación por un error del servidor o de la red.';
    }
    return generico;
  }
}
