import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { OrganizadorInstituciones } from './organizador-instituciones';
import { ProfesorInstitucionesLista } from './profesor-instituciones';

describe('Listado de instituciones por rol', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OrganizadorInstituciones, ProfesorInstitucionesLista],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  it('organizador sin instituciones ofrece crear', () => {
    const fixture = TestBed.createComponent(OrganizadorInstituciones);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/mias`).flush([]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Todavía no organizás ninguna institución');
    expect(texto).toContain('Crear institución');
    expect(texto).toContain('Cerrar sesión');
    http.verify();
  });

  it('organizador con instituciones lista y permite crear otra', () => {
    const fixture = TestBed.createComponent(OrganizadorInstituciones);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/mias`).flush([
      { id: 'i1', nombre: 'Dojo Norte', codigo: 'NORTE-1', estado: 'ACTIVA' },
    ]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Dojo Norte');
    expect(texto).toContain('Crear otra institución');
    expect(navigateSpy).not.toHaveBeenCalled();
    http.verify();
  });

  it('varias instituciones organizadas aparecen en el listado y abren el dashboard', () => {
    const fixture = TestBed.createComponent(OrganizadorInstituciones);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/mias`).flush([
      { id: 'i1', nombre: 'Dojo Norte', codigo: 'NORTE-1', estado: 'ACTIVA' },
      { id: 'i2', nombre: 'Dojo Sur', codigo: 'SUR-1', estado: 'ACTIVA' },
    ]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Dojo Norte');
    expect(texto).toContain('Dojo Sur');
    expect(texto).not.toContain('Panel de profesor');
    (fixture.nativeElement.querySelectorAll('button.accion')[0] as HTMLButtonElement).click();
    expect(navigateSpy).toHaveBeenCalledWith('/instituciones/i1');
    http.verify();
  });

  it('el listado de profesor no mezcla instituciones organizadas ni ofrece crear', () => {
    const fixture = TestBed.createComponent(ProfesorInstitucionesLista);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/como-profesor`).flush([
      { id: 'inst-9', nombre: 'Dojo Este', codigo: 'ESTE-1', estado: 'ACTIVA' },
    ]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Dojo Este');
    expect(texto).not.toContain('Crear institución');
    expect(texto).not.toContain('Crear otra institución');
    (fixture.nativeElement.querySelector('button.accion') as HTMLButtonElement).click();
    expect(navigateSpy).toHaveBeenCalledWith('/profesor/instituciones/inst-9');
    http.verify();
  });

  it('profesor vacío no ofrece crear institución', () => {
    const fixture = TestBed.createComponent(ProfesorInstitucionesLista);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/instituciones/como-profesor`).flush([]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Todavía no sos profesor');
    expect(texto).not.toContain('Crear institución');
    http.verify();
  });

  it('error de red no se trata como lista vacía', () => {
    const fixture = TestBed.createComponent(OrganizadorInstituciones);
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
