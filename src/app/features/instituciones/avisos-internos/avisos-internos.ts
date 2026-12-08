import { Component, input } from '@angular/core';
import { AvisoInterno } from '../institucion.service';

@Component({
  selector: 'app-avisos-internos',
  templateUrl: './avisos-internos.html',
  styleUrl: './avisos-internos.css',
})
export class AvisosInternos {
  readonly avisos = input<AvisoInterno[]>([]);
}
