import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CategoriaCatalogo } from '../../auth/registro/registro.service';
import { AuthService } from '../../auth/auth.service';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';
import { InstitucionService, SedeListadoItem } from '../institucion.service';
import { CrearExamen, EventoService } from './evento.service';

@Component({
  selector: 'app-crear-evento',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './crear-evento.html',
  styleUrls: ['../sede-panel.css', './eventos.css'],
})
export class CrearEvento implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventos = inject(EventoService);
  private readonly instituciones = inject(InstitucionService);
  private readonly auth = inject(AuthService);

  protected readonly institucionId = signal('');
  protected readonly catalogo = signal<CategoriaCatalogo[]>([]);
  protected readonly sedes = signal<SedeListadoItem[]>([]);
  protected readonly nombre = signal('');
  protected readonly fecha = signal('');
  protected readonly horaInicio = signal('');
  protected readonly usarSede = signal(true);
  protected readonly sedeId = signal('');
  protected readonly lugarNombre = signal('');
  protected readonly direccion = signal('');
  protected readonly informacion = signal('');
  protected readonly categoriaMinimaId = signal('');
  protected readonly categoriaMaximaId = signal('');
  protected readonly edadMinima = signal('');
  protected readonly edadMaxima = signal('');
  protected readonly inscripcionAbre = signal('');
  protected readonly inscripcionCierra = signal('');
  protected readonly modoHorario = signal<'GENERAL' | 'POR_CATEGORIA'>('GENERAL');
  protected readonly horas = signal<Record<string, string>>({});
  protected readonly revisando = signal(false);
  protected readonly enviando = signal(false);
  protected readonly mensaje = signal('');

  protected readonly categorias = computed(() =>
    this.catalogo().slice().sort((a, b) => a.orden - b.orden),
  );

  protected readonly rango = computed(() => {
    const lista = this.categorias();
    const minima = lista.find((categoria) => categoria.id === this.categoriaMinimaId());
    const maxima = lista.find((categoria) => categoria.id === this.categoriaMaximaId());
    if (!minima || !maxima || minima.orden > maxima.orden) {
      return [];
    }
    return lista.filter((categoria) => categoria.orden >= minima.orden && categoria.orden <= maxima.orden);
  });

  ngOnInit(): void {
    const institucionId = this.route.snapshot.paramMap.get('institucionId');
    if (!institucionId) {
      this.mensaje.set('No encontramos la institución.');
      return;
    }
    this.institucionId.set(institucionId);
    this.auth.asegurarCsrf().subscribe();
    this.instituciones.categorias().subscribe({
      next: (lista) => this.catalogo.set(lista),
      error: () => this.catalogo.set([]),
    });
    this.instituciones.listarSedes(institucionId).subscribe({
      next: (lista) => this.sedes.set(lista),
      error: () => this.sedes.set([]),
    });
  }

  protected actualizarHora(categoriaId: string, event: Event): void {
    const hora = (event.target as HTMLInputElement).value;
    this.horas.update((actual) => ({ ...actual, [categoriaId]: hora }));
  }

  protected revisar(): void {
    const error = this.validar();
    this.mensaje.set(error);
    this.revisando.set(!error);
  }

  protected volverAlFormulario(): void {
    if (!this.enviando()) {
      this.revisando.set(false);
    }
  }

  protected guardar(publicar: boolean): void {
    if (this.enviando() || this.validar()) {
      return;
    }
    this.enviando.set(true);
    this.mensaje.set('');
    this.eventos.crear(this.institucionId(), this.pedido()).subscribe({
      next: (creado) => {
        if (!publicar) {
          void this.router.navigate(['/instituciones', this.institucionId(), 'eventos', creado.id]);
          return;
        }
        this.eventos.publicar(this.institucionId(), creado.id).subscribe({
          next: (publicado) => {
            void this.router.navigate(['/instituciones', this.institucionId(), 'eventos', publicado.id]);
          },
          error: (error: unknown) => {
            this.enviando.set(false);
            this.mensaje.set(this.mensajeError(error));
          },
        });
      },
      error: (error: unknown) => {
        this.enviando.set(false);
        this.mensaje.set(this.mensajeError(error));
      },
    });
  }

  protected nombreCategoria(id: string): string {
    return this.categorias().find((categoria) => categoria.id === id)?.nombre ?? '';
  }

  protected nombreSede(): string {
    return this.sedes().find((sede) => sede.id === this.sedeId())?.nombre ?? '';
  }

  protected lugarResumen(): string {
    return this.usarSede() ? this.nombreSede() : this.lugarNombre().trim();
  }

  protected edadResumen(): string {
    const minima = this.numero(this.edadMinima());
    const maxima = this.numero(this.edadMaxima());
    if (minima == null && maxima == null) {
      return 'Sin restricción de edad';
    }
    if (minima != null && maxima != null) {
      return `${minima} a ${maxima} años`;
    }
    return minima != null ? `Desde ${minima} años` : `Hasta ${maxima} años`;
  }

  private pedido(): CrearExamen {
    const grupos = new Map<string, string[]>();
    if (this.modoHorario() === 'POR_CATEGORIA') {
      for (const categoria of this.rango()) {
        const hora = this.horas()[categoria.id];
        const ids = grupos.get(hora) ?? [];
        ids.push(categoria.id);
        grupos.set(hora, ids);
      }
    }
    return {
      nombre: this.nombre().trim(),
      fecha: this.fecha(),
      horaInicio: this.horaInicio(),
      sedeId: this.usarSede() ? this.sedeId() : null,
      lugarNombre: this.usarSede() ? null : this.lugarNombre().trim(),
      direccion: this.direccion().trim(),
      informacion: this.informacion().trim() || null,
      categoriaMinimaId: this.categoriaMinimaId(),
      categoriaMaximaId: this.categoriaMaximaId(),
      edadMinima: this.numero(this.edadMinima()),
      edadMaxima: this.numero(this.edadMaxima()),
      inscripcionAbre: this.inscripcionAbre() || null,
      inscripcionCierra: this.inscripcionCierra() || null,
      modoHorario: this.modoHorario(),
      turnos: [...grupos.entries()].map(([hora, categoriaIds]) => ({ hora, categoriaIds })),
    };
  }

  private validar(): string {
    if (!this.nombre().trim() || !this.fecha() || !this.horaInicio() || !this.direccion().trim()) {
      return 'Completá el nombre, la fecha, la hora y la dirección.';
    }
    if (this.usarSede() && !this.sedeId()) {
      return 'Elegí la sede del examen.';
    }
    if (!this.usarSede() && !this.lugarNombre().trim()) {
      return 'Indicá el nombre del lugar externo.';
    }
    if (!this.categoriaMinimaId() || !this.categoriaMaximaId() || this.rango().length === 0) {
      return 'Elegí un rango de categorías válido.';
    }
    const minima = this.numero(this.edadMinima());
    const maxima = this.numero(this.edadMaxima());
    if ((this.edadMinima().trim() && minima == null) || (this.edadMaxima().trim() && maxima == null)) {
      return 'Las edades tienen que ser números enteros.';
    }
    if (minima != null && maxima != null && minima > maxima) {
      return 'La edad mínima no puede ser mayor que la máxima.';
    }
    if (this.inscripcionAbre() && this.inscripcionCierra() && this.inscripcionCierra() < this.inscripcionAbre()) {
      return 'El cierre de inscripción no puede ser anterior a la apertura.';
    }
    const inicio = `${this.fecha()}T${this.horaInicio()}`;
    if (this.inscripcionCierra() && this.inscripcionCierra() > inicio) {
      return 'El cierre de inscripción no puede ser posterior al inicio del examen.';
    }
    if (this.modoHorario() === 'POR_CATEGORIA' && this.rango().some((categoria) => !this.horas()[categoria.id])) {
      return 'Asigná un horario a cada categoría habilitada.';
    }
    return '';
  }

  private numero(valor: string): number | null {
    const limpio = valor.trim();
    if (!limpio) {
      return null;
    }
    const numero = Number(limpio);
    return Number.isInteger(numero) && numero >= 0 ? numero : null;
  }

  private mensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const cuerpo = error.error;
      if (cuerpo && typeof cuerpo === 'object' && 'mensaje' in cuerpo && typeof cuerpo.mensaje === 'string') {
        return cuerpo.mensaje;
      }
    }
    return 'No pudimos guardar el examen.';
  }
}
