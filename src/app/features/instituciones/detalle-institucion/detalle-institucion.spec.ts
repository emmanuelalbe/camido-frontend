import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { DetalleInstitucion } from './detalle-institucion';

describe('DetalleInstitucion dashboard', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleInstitucion],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: {
                get: (key: string) => (key === 'id' ? 'inst-1' : null),
              },
            },
          },
        },
      ],
    }).compileComponents();
  });

  it('muestra nombre, código e indicadores del dashboard', () => {
    const fixture = TestBed.createComponent(DetalleInstitucion);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/api/instituciones/inst-1/dashboard').flush({
      id: 'inst-1',
      nombre: 'Dojo Central',
      codigo: 'DOJO-CENTRAL-AB12',
      sedesActivas: 1,
      profesoresActivos: 1,
      alumnosActivos: 0,
      sedePrincipal: { id: 'sede-1', nombre: 'Sede Principal', esPrincipal: true },
    });
    http.expectOne('/api/instituciones/inst-1/solicitudes-profesor').flush([]);
    http.expectOne('/api/instituciones/como-profesor').flush([]);
    http.expectOne(`${environment.apiBaseUrl}/avisos`).flush([]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Dojo Central');
    expect(texto).toContain('DOJO-CENTRAL-AB12');
    expect(texto).toContain('Sedes activas');
    expect(texto).toContain('Profesores activos');
    expect(texto).toContain('Alumnos activos');
    expect(texto).toContain('Sede Principal');
    expect(texto).toContain('Disponible en un módulo posterior');

    const enlaceSede = fixture.nativeElement.querySelector(
      'a[href="/instituciones/inst-1/sedes/sede-1"]',
    ) as HTMLAnchorElement | null;
    expect(enlaceSede).toBeTruthy();
    const enlaceEventos = fixture.nativeElement.querySelector(
      'a[href="/instituciones/inst-1/eventos"]',
    ) as HTMLAnchorElement | null;
    expect(enlaceEventos?.textContent).toContain('Eventos');
    http.verify();
  });

  it('maneja sesión expirada', () => {
    const fixture = TestBed.createComponent(DetalleInstitucion);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http
      .expectOne('/api/instituciones/inst-1/dashboard')
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('sesión expiró');
    http.verify();
  });

  it('maneja acceso denegado', () => {
    const fixture = TestBed.createComponent(DetalleInstitucion);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne('/api/instituciones/inst-1/dashboard').flush(
      { mensaje: 'No tenés permiso', codigo: 'ACCESO_DENEGADO' },
      { status: 403, statusText: 'Forbidden' },
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('permiso de organizador');
    http.verify();
  });

  it('un 403 sin codigo de acceso no se muestra como falta de permiso', () => {
    const fixture = TestBed.createComponent(DetalleInstitucion);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http
      .expectOne('/api/instituciones/inst-1/dashboard')
      .flush({}, { status: 403, statusText: 'Forbidden' });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).not.toContain('permiso de organizador');
    expect(texto).toContain('No pudimos cargar el panel');
    http.verify();
  });

  it('un error del servidor no se muestra como falta de permiso', () => {
    const fixture = TestBed.createComponent(DetalleInstitucion);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http
      .expectOne('/api/instituciones/inst-1/dashboard')
      .flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('error del servidor');
    expect(texto).not.toContain('permiso');
    http.verify();
  });

  it('volver no entra de nuevo al panel y cerrar sesion usa el logout existente', () => {
    const fixture = TestBed.createComponent(DetalleInstitucion);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    http.expectOne('/api/instituciones/inst-1/dashboard').flush({
      id: 'inst-1',
      nombre: 'Dojo Central',
      codigo: 'DOJO',
      sedesActivas: 1,
      profesoresActivos: 1,
      alumnosActivos: 0,
      sedePrincipal: { id: 'sede-1', nombre: 'Sede Principal', esPrincipal: true },
    });
    http.expectOne('/api/instituciones/inst-1/solicitudes-profesor').flush([]);
    http.expectOne('/api/instituciones/como-profesor').flush([]);
    http.expectOne(`${environment.apiBaseUrl}/avisos`).flush([]);
    fixture.detectChanges();

    const volver = fixture.nativeElement.querySelector('a[href="/organizador/instituciones"]') as HTMLAnchorElement;
    expect(volver).toBeTruthy();
    const cierres = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).filter(
      (boton) => boton.textContent?.includes('Cerrar sesión'),
    );
    expect(cierres).toHaveLength(1);

    cierres[0].click();
    http.expectOne(`${environment.apiBaseUrl}/auth/logout`).flush('');
    http.verify();
  });
});
