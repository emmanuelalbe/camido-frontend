import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { CategoriaCatalogo } from '../../auth/registro/registro.service';
import {
  InstitucionBusqueda,
  InstitucionService,
  MiSolicitudProfesor,
} from '../institucion.service';

@Component({
  selector: 'app-solicitar-profesor',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './solicitar-profesor.html',
  styleUrl: './solicitar-profesor.css',
})
export class SolicitarProfesor {
  private readonly instituciones = inject(InstitucionService);

  protected readonly texto = signal('');
  protected readonly resultados = signal<InstitucionBusqueda[]>([]);
  protected readonly elegida = signal<InstitucionBusqueda | null>(null);
  protected readonly solicitud = signal<MiSolicitudProfesor | null>(null);
  protected readonly categorias = signal<CategoriaCatalogo[]>([]);
  protected readonly categoriaId = signal('');
  protected readonly pedirCategoria = signal(false);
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
    this.solicitud.set(null);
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
    this.solicitud.set(null);
    this.mensaje.set('');
    this.pedirCategoria.set(false);
    this.instituciones.miSolicitudProfesor(institucion.id).subscribe({
      next: (estado) => this.solicitud.set(estado),
      error: (error: unknown) => this.mensaje.set(this.mensajeError(error, 'No pudimos consultar tu solicitud.')),
    });
    if (this.categorias().length === 0) {
      this.instituciones.categorias().subscribe({
        next: (lista) => this.categorias.set([...lista].sort((a, b) => a.orden - b.orden)),
        error: () => this.mensaje.set('No pudimos cargar las categorías.'),
      });
    }
  }

  protected elegirCategoria(event: Event): void {
    this.categoriaId.set((event.target as HTMLSelectElement).value);
  }

  protected solicitar(): void {
    const institucion = this.elegida();
    if (!institucion || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.mensaje.set('');
    this.instituciones.solicitarProfesor(institucion.id, this.categoriaId() || null).subscribe({
      next: (creada) => {
        this.solicitud.set(creada);
        this.enviando.set(false);
        this.pedirCategoria.set(false);
        this.mensaje.set('Solicitud enviada. Todavía no tenés permisos de profesor.');
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        if (error instanceof HttpErrorResponse && error.status === 422) {
          this.pedirCategoria.set(true);
          this.mensaje.set('Elegí tu categoría actual para continuar. No es un reconocimiento oficial.');
          return;
        }
        this.mensaje.set(this.mensajeError(error, 'No pudimos enviar la solicitud.'));
      },
    });
  }

  protected etiquetaEstado(estado: MiSolicitudProfesor['estado']): string {
    if (estado === 'PENDIENTE') {
      return 'Pendiente de aprobación. Todavía no sos profesor de esta institución.';
    }
    if (estado === 'APROBADA') {
      return 'Aprobada. Ya sos profesor. No quedaste a cargo de una sede.';
    }
    if (estado === 'RECHAZADA') {
      return 'Rechazada. Podés volver a solicitarla.';
    }
    return '';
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
    if (error.status === 403) {
      const cuerpo = error.error;
      const codigo =
        cuerpo !== null && typeof cuerpo === 'object' && 'codigo' in cuerpo
          ? String((cuerpo as { codigo: unknown }).codigo)
          : '';
      if (codigo === 'ACCESO_DENEGADO') {
        return 'No tenés permiso de organizador.';
      }
    }
    if (error.status === 400) {
      return 'Revisá el nombre, el código o la categoría.';
    }
    if (error.status >= 500 || error.status === 0) {
      return 'No pudimos completar la operación por un error del servidor o de la red.';
    }
    return generico;
  }
}
