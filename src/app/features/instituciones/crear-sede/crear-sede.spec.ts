import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { CrearSede } from './crear-sede';

describe('CrearSede errores', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CrearSede],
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

  function textoTrasCarga(status: number, cuerpo: object): string {
    const fixture = TestBed.createComponent(CrearSede);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/profesores-disponibles`)
      .flush(cuerpo, { status, statusText: 'Error' });
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    http.verify();
    return texto;
  }

  it('la carga distingue permiso, otro 403 y error de servidor', () => {
    expect(textoTrasCarga(403, { codigo: 'ACCESO_DENEGADO' })).toContain('permiso de organizador');
    expect(textoTrasCarga(403, {})).not.toContain('permiso');
    expect(textoTrasCarga(500, {})).toContain('error del servidor');
  });

  it('el alta distingue validacion, permiso y error de servidor', () => {
    const fixture = TestBed.createComponent(CrearSede);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes/profesores-disponibles`)
      .flush([{ membresiaId: 'm-1', usuarioId: 'u-1', nombreCompleto: 'Ana Paz' }]);
    fixture.detectChanges();

    fixture.componentInstance['form'].setValue({
      nombre: 'Sede Norte',
      profesorResponsableMembresiaId: 'm-1',
    });
    fixture.componentInstance['enviar']();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes`).flush(
      {},
      { status: 500, statusText: 'Server Error' },
    );
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('error del servidor');
    expect(texto).not.toContain('permiso');
    http.verify();
  });
});
