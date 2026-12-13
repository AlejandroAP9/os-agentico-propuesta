import { afterEach, expect, it, vi } from 'vitest';
import { escenarioParaOperacion, reiniciarDemo, SCRIPT_ESCENARIO } from '../../src/domain/escenario';
import { crearHilo, fuenteDesdeBusqueda, fuenteDesdeConversacion, regresoDeFuente } from '../../src/interactions/enlaces';

function almacenamiento(pares: [string, string][] = []) {
  const datos = new Map(pares);
  return {
    get length() { return datos.size; },
    key: (i: number) => [...datos.keys()][i] ?? null,
    setItem: (k: string, v: string) => datos.set(k, v),
    getItem: (k: string) => datos.get(k) ?? null,
    removeItem: (k: string) => datos.delete(k),
  };
}

afterEach(() => vi.unstubAllGlobals());

it('el Hallazgo falla una vez por entrada y reactivar el escenario repone el fallo', () => {
  vi.stubGlobal('document', { documentElement: { dataset: {} } });
  const sesion = almacenamiento([['osa:m-yo:guardado', 'v-101']]);
  vi.stubGlobal('sessionStorage', sesion);

  for (const search of ['?escenario=error-region', '', '?escenario=error-region']) {
    vi.stubGlobal('location', { search });
    Function(SCRIPT_ESCENARIO)();
    expect(escenarioParaOperacion('hallazgo', 'error-region')).toBe(search ? 'error-region' : 'normal');
    expect(escenarioParaOperacion('hallazgo', 'error-region')).toBe('normal');
  }
  expect(sesion.getItem('osa:m-yo:guardado')).toBe('v-101');
});

it.each(['primera-vez', 'en-vivo', 'antes-del-vivo', 'vacio', 'lento', 'ia-40s'])('conserva %s entre operaciones y páginas', (escenario) => {
  vi.stubGlobal('document', { documentElement: { dataset: {} } });
  vi.stubGlobal('sessionStorage', almacenamiento());
  vi.stubGlobal('location', { search: `?escenario=${escenario}` });
  Function(SCRIPT_ESCENARIO)();
  vi.stubGlobal('location', { search: '' });
  Function(SCRIPT_ESCENARIO)();
  expect(escenarioParaOperacion('hallazgo', 'error-region')).toBe(escenario);
  expect(escenarioParaOperacion('hallazgo', 'error-region')).toBe(escenario);
});

it('reinicia sólo claves de la demo en ambos almacenamientos y retira el escenario de la URL', () => {
  const sesion = almacenamiento([['osa:escenario', 'ia-corte'], ['osa:intentos:prueba', '2'], ['externa', '1']]);
  const local = almacenamiento([['osa:identidad', 'm-yo'], ['osa:guardado', '1'], ['externa', '2']]);
  const replaceState = vi.fn();
  vi.stubGlobal('document', { documentElement: { dataset: { escenario: 'ia-corte' } } });
  vi.stubGlobal('sessionStorage', sesion);
  vi.stubGlobal('localStorage', local);
  vi.stubGlobal('location', new URL('https://example.test/evaluar/?escenario=ia-corte&otro=1'));
  vi.stubGlobal('history', { state: null, replaceState });
  reiniciarDemo();
  expect(sesion.length).toBe(1);
  expect(local.length).toBe(1);
  expect(sesion.getItem('externa')).toBe('1');
  expect(local.getItem('externa')).toBe('2');
  expect(document.documentElement.dataset['escenario']).toBeUndefined();
  expect(replaceState).toHaveBeenCalledWith(null, '', new URL('https://example.test/evaluar/?otro=1'));
});

it('conserva la consulta y el filtro entre Buscar y Fuente', () => {
  const enlace = fuenteDesdeBusqueda('v-101', 'primera reunión?', 'video');
  expect(enlace).toBe('/demo/contenido/v-101/?q=primera+reuni%C3%B3n%3F&tipo=video');
  expect(regresoDeFuente(new URL(enlace, 'https://example.test').searchParams, [])).toEqual({
    ruta: '/demo/buscar/?q=primera+reuni%C3%B3n%3F&tipo=video', texto: 'Volver a los resultados',
  });
});

it('conserva la identidad del hilo local y la URL estable del ejemplo', () => {
  const hilo = crearHilo();
  expect(hilo).toMatch(/^h-[a-f0-9]{12}$/);
  expect(crearHilo()).not.toBe(hilo);
  const permitidos = ['nueva', 'c1'];
  const params = (ruta: string) => new URL(ruta, 'https://example.test').searchParams;
  expect(regresoDeFuente(params(fuenteDesdeConversacion('v-101', 'nueva', hilo)), permitidos)?.ruta)
    .toBe(`/demo/buscar/conversacion/nueva/?hilo=${hilo}`);
  expect(regresoDeFuente(params(fuenteDesdeConversacion('v-101', 'c1', null)), permitidos)?.ruta)
    .toBe('/demo/buscar/conversacion/c1/');
});
