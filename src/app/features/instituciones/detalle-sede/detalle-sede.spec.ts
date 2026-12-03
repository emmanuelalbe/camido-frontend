import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { DetalleSede } from './detalle-sede';

describe('DetalleSede carga', () => {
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

  function texto(status: number, cuerpo: object): string {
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

  it('muestra permiso solo con ACCESO_DENEGADO', () => {
    expect(texto(403, { codigo: 'ACCESO_DENEGADO' })).toContain('permiso de organizador');
  });

  it('un 403 ajeno y un 500 no se presentan como permiso', () => {
    expect(texto(403, {})).not.toContain('permiso');
    expect(texto(500, {})).toContain('error del servidor');
    expect(texto(500, {})).not.toContain('permiso');
  });
});
