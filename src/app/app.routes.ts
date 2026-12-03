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
