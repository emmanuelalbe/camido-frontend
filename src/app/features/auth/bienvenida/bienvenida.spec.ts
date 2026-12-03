import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { Bienvenida } from './bienvenida';

describe('Bienvenida navegación institucional', () => {
  beforeEach(() => {
    history.replaceState({}, '');
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Bienvenida],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  it('sin instituciones muestra crear institución', () => {
    const fixture = TestBed.createComponent(Bienvenida);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http.expectOne(`${environment.apiBaseUrl}/instituciones/mias`).flush([]);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/como-profesor`).flush([]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Crear institución');
    expect(fixture.nativeElement.textContent).not.toContain('Elegí la institución');
    http.verify();
  });

  it('con una institución redirige al dashboard', async () => {
    const fixture = TestBed.createComponent(Bienvenida);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    http.expectOne(`${environment.apiBaseUrl}/instituciones/mias`).flush([
      {
        id: 'inst-1',
        nombre: 'Dojo Central',
        codigo: 'DOJO-CENTRAL-AB12',
        estado: 'ACTIVA',
      },
    ]);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/como-profesor`).flush([]);
    await fixture.whenStable();

    expect(navigateSpy).toHaveBeenCalledWith('/instituciones/inst-1');
    http.verify();
  });

  it('al volver desde el panel no rebota al dashboard', async () => {
    history.replaceState({ permanecer: true }, '');
    const fixture = TestBed.createComponent(Bienvenida);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    http.expectOne(`${environment.apiBaseUrl}/instituciones/mias`).flush([
      {
        id: 'inst-1',
        nombre: 'Dojo Central',
        codigo: 'DOJO-CENTRAL-AB12',
        estado: 'ACTIVA',
      },
    ]);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/como-profesor`).flush([]);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(navigateSpy).not.toHaveBeenCalled();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Dojo Central');
    expect(texto).toContain('Crear otra institución');
    expect(texto).toContain('Solicitar ser profesor');
    expect(texto).toContain('Cerrar sesión');
    http.verify();
  });

  it('con varias instituciones muestra selector', () => {
    const fixture = TestBed.createComponent(Bienvenida);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    http.expectOne(`${environment.apiBaseUrl}/instituciones/mias`).flush([
      { id: 'i1', nombre: 'Dojo Norte', codigo: 'NORTE-1', estado: 'ACTIVA' },
      { id: 'i2', nombre: 'Dojo Sur', codigo: 'SUR-1', estado: 'ACTIVA' },
    ]);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/como-profesor`).flush([]);
    fixture.detectChanges();

    expect(navigateSpy).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Elegí la institución');
    expect(fixture.nativeElement.textContent).toContain('Dojo Norte');
    expect(fixture.nativeElement.textContent).toContain('Dojo Sur');
    expect(fixture.nativeElement.textContent).toContain('Crear otra institución');
    http.verify();
  });

  it('un profesor sin instituciones organizadas entra a su panel sin crear una', async () => {
    const fixture = TestBed.createComponent(Bienvenida);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    http.expectOne(`${environment.apiBaseUrl}/instituciones/mias`).flush([]);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/como-profesor`).flush([
      { id: 'inst-9', nombre: 'Dojo Este', codigo: 'ESTE-1', estado: 'ACTIVA' },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(navigateSpy).not.toHaveBeenCalled();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Dojo Este');
    expect(texto).toContain('Panel de profesor');
    expect(texto).not.toContain('Crear institución');
    http.verify();
  });

  it('error de red no se trata como lista vacía', () => {
    const fixture = TestBed.createComponent(Bienvenida);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    http
      .expectOne(`${environment.apiBaseUrl}/instituciones/mias`)
      .error(new ProgressEvent('error'), { status: 0, statusText: 'Unknown Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No pudimos cargar tus instituciones');
    expect(fixture.nativeElement.textContent).toContain('Reintentar');
    expect(fixture.nativeElement.textContent).not.toContain('Crear institución');
    http.verify({ ignoreCancelled: true });
  });
});
