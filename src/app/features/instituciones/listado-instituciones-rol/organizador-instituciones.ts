import { Component } from '@angular/core';
import { ListadoInstitucionesRol } from './listado-instituciones-rol';

@Component({
  selector: 'app-organizador-instituciones',
  imports: [ListadoInstitucionesRol],
  template: '<app-listado-instituciones-rol modo="organizador" />',
})
export class OrganizadorInstituciones {}
