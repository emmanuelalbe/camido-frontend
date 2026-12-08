import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { esAccesoDenegado } from '../error-http';
import { formatoInstanteLocal } from '../formato-instante';
import { enlaceBusquedaGoogleMaps } from '../enlace-google-maps';
import {
  DIA_SEMANA_ETIQUETA,
  DiaSemana,
  InstitucionService,
  SedeDetalle,
  SedeResponsableHistorialItem,
} from '../institucion.service';

@Component({
  selector: 'app-detalle-sede',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './detalle-sede.html',
  styleUrls: ['../sede-panel.css', './detalle-sede.css'],
})
export class DetalleSede implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly instituciones = inject(InstitucionService);
  private readonly auth = inject(AuthService);

  protected readonly sede = signal<SedeDetalle | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');
  protected readonly errorSesion = signal(false);
  protected readonly institucionId = signal('');
  protected readonly sedeId = signal('');
  protected readonly cantidadAlumnos = signal(0);
  protected readonly historialAbierto = signal(false);
  protected readonly historial = signal<SedeResponsableHistorialItem[]>([]);
  protected readonly errorHistorial = signal('');

  private historialPedido = false;

  ngOnInit(): void {
    const institucionId = this.route.snapshot.paramMap.get('institucionId');
    const sedeId = this.route.snapshot.paramMap.get('sedeId');
    if (!institucionId || !sedeId) {
      this.cargando.set(false);
      this.error.set('No encontramos la sede.');
      return;
    }
    this.institucionId.set(institucionId);
    this.sedeId.set(sedeId);
    this.auth.asegurarCsrf().subscribe();
    this.instituciones.obtenerSede(institucionId, sedeId).subscribe({
      next: (detalle) => {
        this.sede.set(detalle);
        this.cargando.set(false);
        this.cargarCantidad();
      },
      error: (error: unknown) => {
        this.cargando.set(false);
        this.error.set(this.mensajeCarga(error));
      },
    });
  }

  protected etiquetaDia(dia: DiaSemana): string {
    return DIA_SEMANA_ETIQUETA[dia];
  }

  protected enlaceMaps(): string | null {
    const detalle = this.sede();
    return detalle ? enlaceBusquedaGoogleMaps(detalle.direccion, detalle.localidad) : null;
  }

  protected textoCantidad(): string {
    const cantidad = this.cantidadAlumnos();
    return cantidad === 1 ? '1 alumno incorporado' : `${cantidad} alumnos incorporados`;
  }

  protected alternarHistorial(): void {
    const abrir = !this.historialAbierto();
    this.historialAbierto.set(abrir);
    if (!abrir || this.historialPedido) {
      return;
    }
    this.historialPedido = true;
    this.instituciones.historialResponsables(this.institucionId(), this.sedeId()).subscribe({
      next: (items) => {
        this.historial.set(
          items.slice().sort((a, b) => Date.parse(b.cambiadoEn) - Date.parse(a.cambiadoEn)),
        );
      },
      error: () => this.errorHistorial.set('No pudimos cargar el historial de responsables.'),
    });
  }

  protected fechaCambio(iso: string): string {
    return formatoInstanteLocal(iso);
  }

  private cargarCantidad(): void {
    this.instituciones.alumnosDeSede(this.institucionId(), this.sedeId()).subscribe({
      next: (lista) => this.cantidadAlumnos.set(lista.length),
      error: () => this.cantidadAlumnos.set(0),
    });
  }

  private mensajeCarga(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 401) {
      this.errorSesion.set(true);
      return 'Tu sesión expiró. Volvé a iniciar sesión.';
    }
    if (error instanceof HttpErrorResponse && esAccesoDenegado(error)) {
      return 'No tenés permiso de organizador para ver esta sede.';
    }
    if (error instanceof HttpErrorResponse && error.status === 404) {
      return 'No encontramos la sede o no tenés acceso.';
    }
    if (error instanceof HttpErrorResponse && (error.status >= 500 || error.status === 0)) {
      return 'No pudimos cargar la sede por un error del servidor o de la red.';
    }
    return 'No pudimos cargar la sede. Intentá de nuevo.';
  }
}
