import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { ListadoSedes } from './listado-sedes';

describe('ListadoSedes errores', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ListadoSedes],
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

  function cargar(status: number, cuerpo: object): string {
    const fixture = TestBed.createComponent(ListadoSedes);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes`)
      .flush(cuerpo, { status, statusText: 'Error' });
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    http.verify();
    return texto;
  }

  it('muestra permiso solo con ACCESO_DENEGADO', () => {
    expect(cargar(403, { codigo: 'ACCESO_DENEGADO' })).toContain('permiso de organizador');
  });

  it('un 403 sin ese codigo y un 500 no se presentan como permiso', () => {
    expect(cargar(403, {})).not.toContain('permiso');
    expect(cargar(500, {})).toContain('error del servidor');
    expect(cargar(500, {})).not.toContain('permiso');
  });
});
