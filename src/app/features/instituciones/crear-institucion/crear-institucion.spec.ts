import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { CrearInstitucion } from './crear-institucion';

describe('CrearInstitucion', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CrearInstitucion],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  it('valida el nombre y evita doble envío', async () => {
    const fixture = TestBed.createComponent(CrearInstitucion);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
    http.expectOne('/api/auth/csrf').flush('');
    http.expectOne('/api/categorias').flush([{ id: 'c1', codigo: 'BLANCO', nombre: 'Blanco', orden: 1 }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('a[href="/organizador/instituciones"]')).toBeTruthy();

    const componente = fixture.componentInstance as CrearInstitucion;
    componente['enviar']();
    expect(componente['enviando']()).toBe(false);

    componente['form'].setValue({ nombre: 'Dojo Central', categoriaId: '' });
    componente['enviar']();
    expect(componente['enviando']()).toBe(true);
    componente['enviar']();

    const alta = http.expectOne('/api/instituciones');
    expect(alta.request.body).toEqual({ nombre: 'Dojo Central' });
    alta.flush({
      id: 'i1',
      nombre: 'Dojo Central',
      codigo: 'DOJO-CENTRAL-AB12',
      estado: 'ACTIVA',
      roles: ['ORGANIZADOR', 'PROFESOR'],
      sedePrincipal: {
        id: 's1',
        nombre: 'Sede Principal',
        esPrincipal: true,
        profesorResponsableUsuarioId: 'u1',
        profesorResponsableMembresiaId: 'm1',
      },
    });
    await fixture.whenStable();
    http.verify();
  });

  it('pide categoría cuando el backend responde CATEGORIA_REQUERIDA', () => {
    const fixture = TestBed.createComponent(CrearInstitucion);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne('/api/auth/csrf').flush('');
    http.expectOne('/api/categorias').flush([{ id: 'c1', codigo: 'BLANCO', nombre: 'Blanco', orden: 1 }]);

    const componente = fixture.componentInstance as CrearInstitucion;
    componente['form'].setValue({ nombre: 'Dojo Sur', categoriaId: '' });
    componente['enviar']();

    http.expectOne('/api/instituciones').flush(
      { mensaje: 'Debés declarar tu categoría', codigo: 'CATEGORIA_REQUERIDA' },
      { status: 422, statusText: 'Unprocessable Entity' },
    );
    fixture.detectChanges();

    expect(componente['pedirCategoria']()).toBe(true);
    expect(componente['error']()).toContain('declarar tu categoría');
    http.verify();
  });

  it('navega a la institución creada', async () => {
    const fixture = TestBed.createComponent(CrearInstitucion);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();
    http.expectOne('/api/auth/csrf').flush('');
    http.expectOne('/api/categorias').flush([]);

    const componente = fixture.componentInstance as CrearInstitucion;
    componente['form'].setValue({ nombre: 'Dojo Este', categoriaId: '' });
    componente['enviar']();
    http.expectOne('/api/instituciones').flush({
      id: 'inst-99',
      nombre: 'Dojo Este',
      codigo: 'DOJO-ESTE-ZZ99',
      estado: 'ACTIVA',
      roles: ['ORGANIZADOR', 'PROFESOR'],
      sedePrincipal: {
        id: 's1',
        nombre: 'Sede Principal',
        esPrincipal: true,
        profesorResponsableUsuarioId: 'u1',
        profesorResponsableMembresiaId: 'm1',
      },
    });
    await fixture.whenStable();

    expect(navigateSpy).toHaveBeenCalledWith('/instituciones/inst-99');
    http.verify();
  });
});
