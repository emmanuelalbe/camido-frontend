import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { PanelProfesorVista } from './panel-profesor';

const PANEL = {
  institucionId: 'inst-1',
  institucionNombre: 'Dojo Norte',
  institucionCodigo: 'NORTE-1',
  nombre: 'Ana',
  apellido: 'Paz',
  email: 'ana@example.com',
  categoriaDeclarada: { id: 'cat-1', codigo: 'VERDE', nombre: 'Verde' },
  sedesACargo: 2,
  sedes: [
    {
      id: 'sede-1',
      nombre: 'Sede Principal',
      esPrincipal: true,
      estado: 'ACTIVA',
      direccion: 'Calle 1',
      localidad: 'Rosario',
    },
    {
      id: 'sede-2',
      nombre: 'Sede Norte',
      esPrincipal: false,
      estado: 'ACTIVA',
      direccion: null,
      localidad: null,
    },
  ],
};

describe('Panel de profesor', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PanelProfesorVista],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: { get: () => 'inst-1' } } },
        },
      ],
    }).compileComponents();
  });

  it('muestra las sedes a cargo y la categoria declarada', () => {
    const fixture = TestBed.createComponent(PanelProfesorVista);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/panel-profesor`).flush(PANEL);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Dojo Norte');
    expect(texto).toContain('Ana Paz');
    expect(texto).toContain('Verde');
    expect(texto).toContain('No es un reconocimiento oficial');
    expect(texto).toContain('Sede Principal');
    expect(texto).toContain('Sede Norte');
    expect(texto).toContain('Sedes a cargo: 2');
    expect(texto).toContain('Cerrar sesión');
    expect(fixture.nativeElement.querySelector('a[href="/profesor/instituciones"]')).toBeTruthy();
    const cierres = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).filter(
      (boton) => boton.textContent?.includes('Cerrar sesión'),
    );
    expect(cierres).toHaveLength(1);
    http.verify();
  });

  it('avisa cuando no hay sedes asignadas', () => {
    const fixture = TestBed.createComponent(PanelProfesorVista);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/panel-profesor`).flush({
      ...PANEL,
      sedesACargo: 0,
      sedes: [],
      categoriaDeclarada: null,
    });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Actualmente no tenés sedes asignadas como profesor responsable en esta institución');
    expect(texto).not.toContain('permiso');
    http.verify();
  });

  it('distingue permiso de un error del servidor', () => {
    const denegado = TestBed.createComponent(PanelProfesorVista);
    const http = TestBed.inject(HttpTestingController);
    denegado.detectChanges();
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/panel-profesor`)
      .flush({ codigo: 'ACCESO_DENEGADO' }, { status: 403, statusText: 'Forbidden' });
    denegado.detectChanges();
    expect(denegado.nativeElement.textContent).toContain('permiso de profesor');

    const servidor = TestBed.createComponent(PanelProfesorVista);
    servidor.detectChanges();
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/panel-profesor`)
      .flush({}, { status: 500, statusText: 'Server Error' });
    servidor.detectChanges();
    expect(servidor.nativeElement.textContent).toContain('error del servidor');
    expect(servidor.nativeElement.textContent).not.toContain('permiso');
    http.verify();
  });
});
