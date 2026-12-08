import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SolicitudesMenu } from './solicitudes-menu';

describe('Menú de solicitudes', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SolicitudesMenu],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();
  });

  it('abre los flujos existentes y vuelve a bienvenida', () => {
    const fixture = TestBed.createComponent(SolicitudesMenu);
    fixture.detectChanges();
    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Solicitar ser profesor');
    expect(texto).toContain('Solicitar ingreso como alumno');
    expect(texto).not.toContain('Crear institución');
    expect(fixture.nativeElement.querySelector('a[href="/profesor/solicitar"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[href="/alumno/solicitar"]')).toBeTruthy();
    expect(fixture.nativeElement.querySelector('a[href="/bienvenida"]')).toBeTruthy();
    const cierres = Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>).filter(
      (boton) => boton.textContent?.includes('Cerrar sesión'),
    );
    expect(cierres).toHaveLength(1);
  });
});
