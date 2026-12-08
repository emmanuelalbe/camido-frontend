import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter } from '@angular/router';
import { environment } from '../../../../environments/environment';
import { CrearEvento } from './crear-evento';
import { DetalleEvento } from './detalle-evento';
import { ListadoEventos } from './listado-eventos';

function ruta(params: Record<string, string>) {
  return {
    provide: ActivatedRoute,
    useValue: {
      snapshot: {
        paramMap: {
          get: (key: string) => params[key] ?? null,
        },
      },
    },
  };
}

describe('Eventos del organizador', () => {
  it('lista los exámenes de la institución y enlaza el alta', async () => {
    await TestBed.configureTestingModule({
      imports: [ListadoEventos],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), ruta({ institucionId: 'inst-1' })],
    }).compileComponents();
    const fixture = TestBed.createComponent(ListadoEventos);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/eventos`).flush([
      {
        id: 'ev-1',
        nombre: 'Examen de diciembre',
        fecha: '2026-12-07',
        horaInicio: '10:00:00',
        lugar: 'Sede Principal',
        categoriaMinima: 'Blanco',
        categoriaMaxima: 'Amarillo',
        estado: 'BORRADOR',
      },
    ]);
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Examen de diciembre');
    expect(texto).toContain('Sede Principal');
    expect(texto).toContain('Blanco a Amarillo');
    expect(texto).toContain('Borrador');
    expect(fixture.nativeElement.querySelector('a[href="/instituciones/inst-1/eventos/nuevo"]')?.textContent).toContain(
      'Crear examen',
    );
    expect(fixture.nativeElement.querySelector('a[href="/instituciones/inst-1/eventos/ev-1"]')?.textContent).toContain(
      'Ver detalle',
    );
    expect(fixture.nativeElement.querySelector('a[href="/instituciones/inst-1"]')?.textContent).toContain('Volver');
    http.verify();
  });

  it('el detalle muestra la configuración y no ofrece inscripción ni notas', async () => {
    await TestBed.configureTestingModule({
      imports: [DetalleEvento],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        ruta({ institucionId: 'inst-1', eventoId: 'ev-1' }),
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(DetalleEvento);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/eventos/ev-1`).flush({
      id: 'ev-1',
      institucionId: 'inst-1',
      institucionNombre: 'Dojo Norte',
      tipo: 'EXAMEN',
      nombre: 'Examen de diciembre',
      fecha: '2026-12-07',
      horaInicio: '10:00:00',
      sedeId: 'sede-1',
      lugar: 'Sede Principal',
      direccion: 'Calle 10',
      informacion: 'Traer dobok',
      categoriaMinima: 'Blanco',
      categoriaMaxima: 'Amarillo',
      categoriasHabilitadas: ['Blanco', 'Blanco punta amarilla', 'Amarillo'],
      edadMinima: 8,
      edadMaxima: null,
      inscripcionAbre: null,
      inscripcionCierra: null,
      modoHorario: 'POR_CATEGORIA',
      turnos: [{ hora: '09:00:00', categorias: ['Blanco', 'Blanco punta amarilla'] }],
      estado: 'BORRADOR',
      publicadoEn: null,
    });
    fixture.detectChanges();

    const texto = fixture.nativeElement.textContent as string;
    expect(texto).toContain('Dojo Norte');
    expect(texto).toContain('Calle 10');
    expect(texto).toContain('Blanco, Blanco punta amarilla, Amarillo');
    expect(texto).toContain('09:00');
    expect(texto).toContain('Desde 8 años');
    expect(texto).toContain('Publicar examen');
    expect(texto).not.toContain('Inscribir');
    expect(texto).not.toContain('nota');
    http.verify();
  });

  it('revisa el examen y guarda el borrador con el orden del catálogo', async () => {
    await TestBed.configureTestingModule({
      imports: [CrearEvento],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([{ path: 'instituciones/:institucionId/eventos/:eventoId', component: DetalleEvento }]),
        ruta({ institucionId: 'inst-1' }),
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(CrearEvento);
    const http = TestBed.inject(HttpTestingController);
    fixture.detectChanges();
    http.expectOne(`${environment.apiBaseUrl}/auth/csrf`).flush('');
    http.expectOne(`${environment.apiBaseUrl}/categorias`).flush([
      { id: 'cat-amarillo', codigo: 'AMARILLO', nombre: 'Amarillo', orden: 3 },
      { id: 'cat-blanco', codigo: 'BLANCO', nombre: 'Blanco', orden: 1 },
    ]);
    http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/sedes`).flush([
      { id: 'sede-1', nombre: 'Sede Principal', esPrincipal: true, estado: 'ACTIVA', profesorResponsableNombre: 'Ana', ubicacionResumen: null },
    ]);
    fixture.detectChanges();

    const opciones = [...fixture.nativeElement.querySelectorAll('select')]
      .find((select) => (select as HTMLSelectElement).textContent?.includes('Amarillo')) as HTMLSelectElement;
    const textos = [...opciones.options].map((opcion) => opcion.text);
    expect(textos.indexOf('Blanco')).toBeLessThan(textos.indexOf('Amarillo'));

    const componente = fixture.componentInstance as unknown as {
      nombre: { set(valor: string): void };
      fecha: { set(valor: string): void };
      horaInicio: { set(valor: string): void };
      sedeId: { set(valor: string): void };
      direccion: { set(valor: string): void };
      categoriaMinimaId: { set(valor: string): void };
      categoriaMaximaId: { set(valor: string): void };
    };
    componente.nombre.set('Examen de diciembre');
    componente.fecha.set('2026-12-07');
    componente.horaInicio.set('10:00');
    componente.sedeId.set('sede-1');
    componente.direccion.set('Calle 10');
    componente.categoriaMinimaId.set('cat-blanco');
    componente.categoriaMaximaId.set('cat-amarillo');
    fixture.detectChanges();
    ([...fixture.nativeElement.querySelectorAll('button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Revisar examen'),
    ) as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Resumen');
    expect(fixture.nativeElement.textContent).toContain('Blanco a Amarillo');
    ([...fixture.nativeElement.querySelectorAll('button')].find((boton) =>
      (boton as HTMLButtonElement).textContent?.includes('Guardar borrador'),
    ) as HTMLButtonElement).click();

    const alta = http.expectOne(`${environment.apiBaseUrl}/instituciones/inst-1/eventos`);
    expect(alta.request.method).toBe('POST');
    expect(alta.request.body.modoHorario).toBe('GENERAL');
    expect(alta.request.body.turnos).toEqual([]);
    expect(alta.request.body.categoriaMinimaId).toBe('cat-blanco');
    expect(alta.request.body.categoriaMaximaId).toBe('cat-amarillo');
    expect(alta.request.body.sedeId).toBe('sede-1');
    expect(alta.request.body.lugarNombre).toBeNull();
    alta.flush({ id: 'ev-1' });
    http.verify();
  });
});
