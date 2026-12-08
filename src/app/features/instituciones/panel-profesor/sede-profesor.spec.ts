import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { SedeProfesorVista } from './sede-profesor';

describe('SedeProfesor listado de alumnos', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SedeProfesorVista],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'institucionId' ? 'inst-1' : 'sede-1'),
              },
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('muestra el cinturón institucional y deja la declaración solo si está pendiente', () => {
    const fixture = TestBed.createComponent(SedeProfesorVista);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/panel-profesor/sedes/sede-1`).flush({
      id: 'sede-1',
      nombre: 'Sede Principal',
      esPrincipal: true,
      estado: 'ACTIVA',
      direccion: null,
      localidad: null,
    });
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/solicitudes-alumno`).flush([
      {
        id: 'sol-1',
        solicitanteNombre: 'Pérez, Leo',
        sedeId: 'sede-1',
        sedeNombre: 'Sede Principal',
        categoriaDeclarada: 'Verde',
        estado: 'PENDIENTE',
        fechaSolicitud: null,
      },
    ]);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/alumnos`).flush([
      {
        membresiaId: 'a1',
        nombreCompleto: 'López, Juan',
        categoriaDeclarada: 'Blanco punta amarilla',
        categoriaInstitucional: 'Azul',
        categoriaReconocida: true,
      },
      {
        membresiaId: 'a2',
        nombreCompleto: 'Gómez, Ana',
        categoriaDeclarada: 'Blanco',
        categoriaInstitucional: null,
        categoriaReconocida: false,
      },
    ]);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/categorias-pendientes`).flush([
      {
        membresiaId: 'a2',
        nombreCompleto: 'Gómez, Ana',
        sedeNombre: 'Sede Principal',
        categoriaDeclarada: 'Blanco',
      },
    ]);
    http.expectOne(`${environment.apiBaseUrl}/avisos`).flush([]);
    fixture.detectChanges();

    const alumnos = fixture.nativeElement.querySelector('[aria-label="Alumnos de la sede"]') as HTMLElement;
    const textoAlumnos = alumnos.textContent ?? '';
    expect(alumnos.querySelectorAll('.encabezado-tabla > span').length).toBe(2);
    expect(textoAlumnos).toContain('López, Juan');
    expect(textoAlumnos).toContain('Azul');
    expect(textoAlumnos).toContain('Reconocida');
    expect(textoAlumnos).not.toContain('Blanco punta amarilla');
    expect(textoAlumnos).toContain('Gómez, Ana');
    expect(textoAlumnos).toContain('Pendiente de reconocimiento');
    expect(textoAlumnos).toContain('Declaró: Blanco');
    expect(alumnos.querySelector('.rotulo')).toBeTruthy();

    const pendientes = fixture.nativeElement.querySelector('[aria-label="Categorías pendientes"]') as HTMLElement;
    expect(pendientes.textContent).toContain('Pendiente de reconocimiento');
    expect(pendientes.textContent).toContain('Declaró: Blanco');
    expect(pendientes.textContent).toContain('Reconocer categoría');

    const espera = fixture.nativeElement.querySelector('[aria-label="Alumnos en espera"]') as HTMLElement;
    expect(espera.textContent).toContain('Aprobar');
    expect(espera.textContent).not.toContain('Reconocer categoría');

    const reconocer = [...pendientes.querySelectorAll('button')].find((boton) =>
      boton.textContent?.includes('Reconocer categoría'),
    ) as HTMLButtonElement;
    reconocer.click();
    fixture.detectChanges();
    expect(pendientes.textContent).toContain('¿Confirmás que reconocés institucionalmente la categoría declarada');
    http.verify();
  });
});
