import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { formatoInstanteLocal } from '../formato-instante';
import { DetalleSede } from './detalle-sede';

const sede = {
  id: 'sede-1',
  institucionId: 'inst-1',
  institucionNombre: 'Dojo Norte',
  nombre: 'Sede Principal',
  esPrincipal: true,
  estado: 'ACTIVA',
  profesorResponsable: { membresiaId: 'm1', usuarioId: 'u1', nombreCompleto: 'Ana Paz' },
  direccion: 'Calle 1',
  localidad: 'Rosario',
  horarios: [
    { id: 'h1', diaSemana: 'LUNES', horaInicio: '18:00:00', horaFin: '19:30:00', descripcion: 'Clase' },
  ],
  fotografias: [],
  fotografiasSubidaHabilitada: false,
};

describe('DetalleSede resumen', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleSede],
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

  function textoError(status: number, cuerpo: object): string {
    const fixture = TestBed.createComponent(DetalleSede);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1`)
      .flush(cuerpo, { status, statusText: 'Error' });
    fixture.detectChanges();
    const contenido = fixture.nativeElement.textContent as string;
    http.verify();
    return contenido;
  }

  function cargar(): { fixture: ReturnType<typeof TestBed.createComponent<DetalleSede>>; http: HttpTestingController } {
    const fixture = TestBed.createComponent(DetalleSede);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1`).flush(sede);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/alumnos`).flush([
      {
        membresiaId: 'a1',
        nombreCompleto: 'López, Juan',
        categoriaDeclarada: 'Blanco punta amarilla',
        categoriaInstitucional: 'Azul',
        categoriaReconocida: true,
      },
    ]);
    fixture.detectChanges();
    return { fixture, http };
  }

  it('muestra permiso solo con ACCESO_DENEGADO', () => {
    expect(textoError(403, { codigo: 'ACCESO_DENEGADO' })).toContain('permiso de organizador');
  });

  it('un 403 ajeno y un 500 no se presentan como permiso', () => {
    expect(textoError(403, {})).not.toContain('permiso');
    expect(textoError(500, {})).toContain('error del servidor');
    expect(textoError(500, {})).not.toContain('permiso');
  });

  it('resume la sede y enlaza alumnos y edición sin abrir el historial', () => {
    const { fixture, http } = cargar();
    const contenido = fixture.nativeElement.textContent as string;
    expect(contenido).toContain('Dojo Norte');
    expect(contenido).toContain('Sede Principal');
    expect(contenido).toContain('ACTIVA');
    expect(contenido).toContain('Información de la sede');
    expect(contenido).toContain('Ana Paz');
    expect(contenido).toContain('Calle 1');
    expect(contenido).toContain('Rosario');
    expect(contenido).toContain('Lunes');
    expect(contenido).toContain('18:00');
    expect(contenido).toContain('1 alumno incorporado');
    expect(contenido).not.toContain('López, Juan');
    expect(contenido).not.toContain('Blanco punta amarilla');
    expect(contenido).not.toContain('Corregir categoría');
    expect(contenido).toContain('Ver historial');
    expect(contenido).not.toContain('Ocultar historial');

    const alumnos = fixture.nativeElement.querySelector('a[href="/instituciones/inst-1/sedes/sede-1/alumnos"]');
    const editar = fixture.nativeElement.querySelector('a[href="/instituciones/inst-1/sedes/sede-1/editar"]');
    const volver = fixture.nativeElement.querySelector('a[href="/instituciones/inst-1/sedes"]');
    expect(alumnos?.textContent).toContain('Ver alumnos');
    expect(editar?.textContent).toContain('Editar información');
    expect(volver?.textContent).toContain('Volver');
    http.expectNone(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/responsables-historial`);
    http.verify();
  });

  it('abre y cierra el historial de responsables con la fecha local', () => {
    const { fixture, http } = cargar();
    const iso = '2026-12-07T13:23:00.000Z';
    const boton = [...fixture.nativeElement.querySelectorAll('button')].find((item) =>
      (item as HTMLButtonElement).textContent?.includes('Ver historial'),
    ) as HTMLButtonElement;
    boton.click();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/responsables-historial`).flush([
      {
        id: 'viejo',
        membresiaAnteriorId: 'm0',
        profesorAnteriorNombre: 'Ana Paz',
        membresiaNuevaId: 'm9',
        profesorNuevoNombre: 'Pepe Pepe',
        cambiadoEn: '2026-01-02T15:00:00.000Z',
        organizadorNombre: 'Organizador Viejo',
      },
      {
        id: 'nuevo',
        membresiaAnteriorId: 'm9',
        profesorAnteriorNombre: 'Pepe Pepe',
        membresiaNuevaId: 'm8',
        profesorNuevoNombre: 'Emmanuel Malve',
        cambiadoEn: iso,
        organizadorNombre: 'Emmanuel Malve',
      },
    ]);
    fixture.detectChanges();

    const abierto = fixture.nativeElement.textContent as string;
    expect(abierto).toContain('Ocultar historial');
    expect(abierto).toContain(formatoInstanteLocal(iso));
    expect(abierto).not.toContain(iso);
    expect(abierto).toContain('Profesor anterior: Pepe Pepe');
    expect(abierto).toContain('Nuevo responsable: Emmanuel Malve');
    expect(abierto).toContain('Modificado por: Emmanuel Malve');
    expect(abierto.indexOf('Nuevo responsable: Emmanuel Malve')).toBeLessThan(
      abierto.indexOf('Nuevo responsable: Pepe Pepe'),
    );

    const ocultar = [...fixture.nativeElement.querySelectorAll('button')].find((item) =>
      (item as HTMLButtonElement).textContent?.includes('Ocultar historial'),
    ) as HTMLButtonElement;
    ocultar.click();
    fixture.detectChanges();
    const cerrado = fixture.nativeElement.textContent as string;
    expect(cerrado).toContain('Ver historial');
    expect(cerrado).not.toContain('Emmanuel Malve');
    expect(cerrado).not.toContain('Nuevo responsable');
    http.verify();
  });
});
