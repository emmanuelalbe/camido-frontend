import { Component } from '@angular/core';
import { ListadoInstitucionesRol } from './listado-instituciones-rol';

@Component({
  selector: 'app-profesor-instituciones-lista',
  imports: [ListadoInstitucionesRol],
  template: '<app-listado-instituciones-rol modo="profesor" />',
})
export class ProfesorInstitucionesLista {}
