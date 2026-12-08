import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CabeceraSesion } from '../../auth/cabecera-sesion/cabecera-sesion';

@Component({
  selector: 'app-solicitudes-menu',
  imports: [RouterLink, CabeceraSesion],
  templateUrl: './solicitudes-menu.html',
  styleUrl: './solicitudes-menu.css',
})
export class SolicitudesMenu {}
