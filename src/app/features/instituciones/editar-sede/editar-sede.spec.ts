import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { EditarSede } from './editar-sede';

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
  horarios: [],
  fotografias: [],
  fotografiasSubidaHabilitada: false,
};

describe('EditarSede', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EditarSede],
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

  function cargar() {
    const fixture = TestBed.createComponent(EditarSede);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1`).flush(sede);
    fixture.detectChanges();
    return { fixture, http };
  }

  it('abre la edición de la sede y conserva el cambio de responsable aparte del formulario', () => {
    const { fixture, http } = cargar();
    const contenido = fixture.nativeElement.textContent as string;
    expect(contenido).toContain('Editar Sede Principal');
    expect(contenido).toContain('Sede Principal');
    expect(contenido).toContain('ACTIVA');
    expect(contenido).toContain('Ana Paz');
    expect(contenido).toContain('El almacenamiento no está configurado');
    expect(contenido).not.toContain('CAMIDO_SEDE_FOTOS_DIR');
    expect(fixture.nativeElement.querySelector('a[href="/instituciones/inst-1/sedes/sede-1"]')?.textContent).toContain(
      'Volver a la sede',
    );
    const formulario = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    expect(formulario.querySelector('[formControlName="nombre"], input[formcontrolname="nombre"]')).toBeTruthy();
    expect(formulario.textContent).not.toContain('Cambiar profesor responsable');

    ([...fixture.nativeElement.querySelectorAll('button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Cambiar profesor responsable'),
    ) as HTMLButtonElement).click();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/profesores-disponibles`).flush([
      { membresiaId: 'm1', usuarioId: 'u1', nombreCompleto: 'Ana Paz' },
      { membresiaId: 'm2', usuarioId: 'u2', nombreCompleto: 'Emmanuel Malve' },
    ]);
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('section select') as HTMLSelectElement;
    select.value = 'm2';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    ([...fixture.nativeElement.querySelectorAll('button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Continuar'),
    ) as HTMLButtonElement).click();
    fixture.detectChanges();
    ([...fixture.nativeElement.querySelectorAll('button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Confirmar cambio'),
    ) as HTMLButtonElement).click();

    const cambio = http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1/profesor-responsable`);
    expect(cambio.request.method).toBe('PUT');
    expect(cambio.request.body).toEqual({ profesorResponsableMembresiaId: 'm2' });
    cambio.flush({
      ...sede,
      profesorResponsable: { membresiaId: 'm2', usuarioId: 'u2', nombreCompleto: 'Emmanuel Malve' },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Profesor responsable actualizado.');
    expect(fixture.nativeElement.textContent).toContain('Emmanuel Malve');
    http.verify();
  });

  it('guarda nombre, dirección y horarios sin enviar el profesor responsable', () => {
    const { fixture, http } = cargar();
    (fixture.nativeElement.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    const guardado = http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/sede-1`);
    expect(guardado.request.method).toBe('PUT');
    expect(guardado.request.body).toEqual({
      nombre: 'Sede Principal',
      direccion: 'Calle 1',
      localidad: 'Rosario',
      horarios: [],
    });
    expect(guardado.request.body.profesorResponsableMembresiaId).toBeUndefined();
    guardado.flush(sede);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Cambios guardados.');
    http.verify();
  });
});
