import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvisosInternos } from '../../instituciones/avisos-internos/avisos-internos';
import { AvisoInterno, InstitucionService } from '../../instituciones/institucion.service';
import { AuthService } from '../auth.service';
import { CabeceraSesion } from '../cabecera-sesion/cabecera-sesion';

@Component({
  selector: 'app-bienvenida',
  imports: [RouterLink, AvisosInternos, CabeceraSesion],
  templateUrl: './bienvenida.html',
  styleUrl: './bienvenida.css',
})
export class Bienvenida implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly instituciones = inject(InstitucionService);

  protected readonly sesion = this.auth.sesion;
  protected readonly avisos = signal<AvisoInterno[]>([]);

  ngOnInit(): void {
    this.instituciones.avisos().subscribe({
      next: (lista) => this.avisos.set(lista),
      error: () => this.avisos.set([]),
    });
  }
}
