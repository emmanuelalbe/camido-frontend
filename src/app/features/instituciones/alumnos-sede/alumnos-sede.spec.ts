import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { AlumnosSede } from './alumnos-sede';

const sede = {
  id: 'sede-1',
  institucionId: 'inst-1',
  institucionNombre: 'Dojo Norte',
  nombre: 'Sede Principal',
  esPrincipal: true,
  estado: 'ACTIVA',
  profesorResponsable: { membresiaId: 'm1', usuarioId: 'u1', nombreCompleto: 'Ana Paz' },
  direccion: null,
  localidad: null,
  horarios: [],
  fotografias: [],
  fotografiasSubidaHabilitada: false,
};

const alumnos = [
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
];

describe('AlumnosSede', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlumnosSede],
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

  function cargar(lista = alumnos) {
    const fixture = TestBed.createComponent(AlumnosSede);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1`).flush(sede);
    const pedido = http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/alumnos`);
    expect(pedido.request.method).toBe('GET');
    pedido.flush(lista);
    fixture.detectChanges();
    return { fixture, http };
  }

  it('lista solo los alumnos de la sede, con cinturón vigente y filtro', () => {
    const { fixture, http } = cargar();
    const contenido = fixture.nativeElement.textContent as string;
    expect(contenido).toContain('Alumnos de Sede Principal');
    expect(contenido).toContain('Dojo Norte');
    expect(contenido).toContain('2 alumnos');
    expect(contenido).toContain('Azul');
    expect(contenido).toContain('Reconocida');
    expect(contenido).not.toContain('Blanco punta amarilla');
    expect(contenido).toContain('Pendiente de reconocimiento');
    expect(contenido).toContain('Declaró: Blanco');
    expect(contenido).toContain('Corregir categoría');
    expect(contenido).toContain('Ver historial');
    expect(fixture.nativeElement.querySelector('a[href="/instituciones/inst-1/sedes/sede-1"]')?.textContent).toContain(
      'Volver a la sede',
    );
    expect(fixture.nativeElement.querySelector('.encabezado-tabla')?.children.length).toBe(3);
    expect(fixture.nativeElement.querySelector('.rotulo')).toBeTruthy();

    const busqueda = fixture.nativeElement.querySelector('input[type="search"]') as HTMLInputElement;
    busqueda.value = 'gómez';
    busqueda.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Gómez, Ana');
    expect(fixture.nativeElement.textContent).not.toContain('López, Juan');

    busqueda.value = '';
    busqueda.dispatchEvent(new Event('input'));
    const filtro = fixture.nativeElement.querySelector('select') as HTMLSelectElement;
    filtro.value = 'Azul';
    filtro.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('López, Juan');
    expect(fixture.nativeElement.textContent).not.toContain('Gómez, Ana');
    expect(fixture.nativeElement.textContent).not.toContain('Declaró:');

    filtro.value = 'pendientes';
    filtro.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Gómez, Ana');
    expect(fixture.nativeElement.textContent).toContain('Declaró: Blanco');
    expect(fixture.nativeElement.textContent).not.toContain('López, Juan');
    http.verify();
  });

  it('mantiene la corrección y el historial de categoría', () => {
    const { fixture, http } = cargar([alumnos[0]]);
    expect(fixture.nativeElement.textContent).toContain('Azul');
    expect(fixture.nativeElement.textContent).not.toContain('Blanco punta amarilla');

    (fixture.nativeElement.querySelector('.acciones button') as HTMLButtonElement).click();
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/alumnos/a1/categoria-institucional`)
      .flush({
        membresiaId: 'a1',
        categoriaId: 'cat-azul',
        categoriaNombre: 'Azul',
        alumnoNombre: 'López, Juan',
        sedeNombre: 'Sede Principal',
        institucionNombre: 'Dojo Norte',
      });
    http.expectOne(`${environment.apiBaseUrl}/categorias`).flush([{ id: 'cat-amarillo', codigo: 'AMARILLO', nombre: 'Amarillo' }]);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('.panel-alumno select') as HTMLSelectElement;
    select.value = 'cat-amarillo';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    ([...fixture.nativeElement.querySelectorAll('button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Revisar'),
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    ([...fixture.nativeElement.querySelectorAll('button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Confirmar corrección'),
    ) as HTMLButtonElement).click();

    const correccion = http.expectOne(
      `${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/alumnos/a1/corregir-categoria`,
    );
    expect(correccion.request.body).toEqual({
      categoriaActualId: 'cat-azul',
      categoriaNuevaId: 'cat-amarillo',
      observacion: null,
    });
    correccion.flush({
      membresiaId: 'a1',
      categoriaId: 'cat-amarillo',
      categoriaNombre: 'Amarillo',
      alumnoNombre: 'López, Juan',
      sedeNombre: 'Sede Principal',
      institucionNombre: 'Dojo Norte',
    });
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/alumnos`).flush([
      { ...alumnos[0], categoriaInstitucional: 'Amarillo' },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Amarillo');
    expect(fixture.nativeElement.textContent).not.toContain('Blanco punta amarilla');

    ([...fixture.nativeElement.querySelectorAll('button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Ver historial'),
    ) as HTMLButtonElement).click();
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/alumnos/a1/categoria-historial`)
      .flush([
        {
          id: 'h1',
          categoriaAnterior: 'Azul',
          categoriaNueva: 'Amarillo',
          organizadorNombre: 'Ana Paz',
          observacion: null,
          cambiadoEn: '2026-12-07T13:23:00.000Z',
        },
      ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Azul → Amarillo');
    http.verify();
  });

  it('muestra el conflicto de categoría que devuelve el backend', () => {
    const { fixture, http } = cargar([alumnos[0]]);
    (fixture.nativeElement.querySelector('.acciones button') as HTMLButtonElement).click();
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/alumnos/a1/categoria-institucional`)
      .flush(
        { mensaje: 'La categoría cambió mientras revisabas. Volvé a consultarla', codigo: 'CATEGORIA_DESACTUALIZADA' },
        { status: 409, statusText: 'Conflict' },
      );
    http.expectOne(`${environment.apiBaseUrl}/categorias`).flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('La categoría cambió mientras revisabas');
    expect(fixture.nativeElement.textContent).not.toContain('error del servidor');
    http.verify();
  });
});
