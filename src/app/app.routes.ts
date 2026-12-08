import { Routes } from '@angular/router';
import { authGuard } from './features/auth/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./inicio/inicio').then((m) => m.Inicio),
  },
  {
    path: 'verificar-email',
    loadComponent: () =>
      import('./features/auth/verificar-email/verificar-email').then((m) => m.VerificarEmail),
  },
  {
    path: 'login',
    loadComponent: () => import('./features/auth/login/login').then((m) => m.Login),
  },
  {
    path: 'registro',
    loadComponent: () => import('./features/auth/registro/registro').then((m) => m.Registro),
  },
  {
    path: 'bienvenida',
    canActivate: [authGuard],
    loadComponent: () => import('./features/auth/bienvenida/bienvenida').then((m) => m.Bienvenida),
  },
  {
    path: 'organizador/instituciones',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/listado-instituciones-rol/organizador-instituciones').then(
        (m) => m.OrganizadorInstituciones,
      ),
  },
  {
    path: 'profesor/instituciones',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/listado-instituciones-rol/profesor-instituciones').then(
        (m) => m.ProfesorInstitucionesLista,
      ),
  },
  {
    path: 'solicitudes',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/solicitudes-menu/solicitudes-menu').then((m) => m.SolicitudesMenu),
  },
  {
    path: 'profesor/instituciones/:institucionId/sedes/:sedeId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/panel-profesor/sede-profesor').then((m) => m.SedeProfesorVista),
  },
  {
    path: 'profesor/instituciones/:institucionId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/panel-profesor/panel-profesor').then((m) => m.PanelProfesorVista),
  },
  {
    path: 'alumno/solicitar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/solicitar-alumno/solicitar-alumno').then((m) => m.SolicitarAlumno),
  },
  {
    path: 'profesor/solicitar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/solicitar-profesor/solicitar-profesor').then(
        (m) => m.SolicitarProfesor,
      ),
  },
  {
    path: 'instituciones/nueva',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/crear-institucion/crear-institucion').then(
        (m) => m.CrearInstitucion,
      ),
  },
  {
    path: 'instituciones/:institucionId/eventos/nuevo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/eventos/crear-evento').then((m) => m.CrearEvento),
  },
  {
    path: 'instituciones/:institucionId/eventos/:eventoId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/eventos/detalle-evento').then((m) => m.DetalleEvento),
  },
  {
    path: 'instituciones/:institucionId/eventos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/eventos/listado-eventos').then((m) => m.ListadoEventos),
  },
  {
    path: 'instituciones/:institucionId/sedes/nueva',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/crear-sede/crear-sede').then((m) => m.CrearSede),
  },
  {
    path: 'instituciones/:institucionId/sedes',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/listado-sedes/listado-sedes').then((m) => m.ListadoSedes),
  },
  {
    path: 'instituciones/:institucionId/sedes/:sedeId/alumnos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/alumnos-sede/alumnos-sede').then((m) => m.AlumnosSede),
  },
  {
    path: 'instituciones/:institucionId/sedes/:sedeId/editar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/editar-sede/editar-sede').then((m) => m.EditarSede),
  },
  {
    path: 'instituciones/:institucionId/sedes/:sedeId',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/detalle-sede/detalle-sede').then((m) => m.DetalleSede),
  },
  {
    path: 'instituciones/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/instituciones/detalle-institucion/detalle-institucion').then(
        (m) => m.DetalleInstitucion,
      ),
  },
];
