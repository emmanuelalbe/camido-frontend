import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { environment } from '../../../../environments/environment';
import { Bienvenida } from './bienvenida';

describe('Bienvenida menú post-login', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Bienvenida],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  it('muestra tres entradas y no redirige al dashboard', () => {
    const fixture = TestBed.createComponent(Bienvenida);
    const http = TestBed.inject(HttpTestingController);
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    fixture.detectChanges();

    http.expectOne(`${environment.apiBaseUrl}/avisos`).flush([]);
    fixture.detectChanges();

    expect(navigateSpy).not.toHaveBeenCalled();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Instituciones que organizo');
    expect(texto).toContain('Instituciones donde soy profesor');
    expect(texto).toContain('Enviar solicitudes');
    expect(texto).toContain('Cerrar sesión');
    expect(texto).not.toContain('Crear institución');
    expect(fixture.nativeElement.querySelector('a[href="/organizador/instituciones"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[href="/profesor/instituciones"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[href="/solicitudes"]')).toBeTruthy();
    const cierres = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).filter(
      (boton) => boton.textContent?.includes('Cerrar sesión'),
    );
    expect(cierres).toHaveLength(1);
    http.verify();
  });
});

