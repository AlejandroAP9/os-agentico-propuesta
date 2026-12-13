import { expect, it, vi } from 'vitest';
import { ESCENARIOS } from '../../src/domain/contratos';
import { ESTADOS_DE_PRUEBA, estadoDePrueba, montarProbar, urlDePrueba } from '../../src/interactions/probar';

it('ofrece una opción por escenario y marca el enlace anterior de En vivo como el estado normal', () => {
  expect(Object.keys(ESTADOS_DE_PRUEBA).sort()).toEqual(
    ESCENARIOS.filter((escenario) => escenario !== 'en-vivo').sort(),
  );
  expect(estadoDePrueba('en-vivo')).toBe('normal');
  expect(estadoDePrueba('normal')).toBe('normal');
  expect(estadoDePrueba('antes-del-vivo')).toBe('antes-del-vivo');
  expect(ESTADOS_DE_PRUEBA[estadoDePrueba('en-vivo')]).toBe('Hay sesión en vivo');
});

it('sustituye el escenario y conserva ruta, filtros, hilo y fragmento', () => {
  const origen = 'https://demo.test/demo/buscar/?q=n8n&tipo=clase&escenario=lento&hilo=h-0123456789ab#resultados';
  const url = urlDePrueba(origen, 'antes-del-vivo');
  expect(url.href).toBe(origen.replace('escenario=lento', 'escenario=antes-del-vivo'));
  expect(urlDePrueba(url.href, 'normal').searchParams.getAll('escenario')).toEqual(['normal']);
});

it('monta el diálogo, presenta el escenario activo y cambia el reloj desde el panel', () => {
  const abrir = vi.fn();
  const asignar = vi.fn();
  const enfocar = vi.fn();
  const lanzador = Object.assign(new EventTarget(), { hidden: true, focus: enfocar });
  const enlace = { hidden: false };
  const marca = { hidden: true };
  const normal = Object.assign(new EventTarget(), {
    dataset: { escenarioPrueba: 'normal' }, setAttribute: vi.fn(), querySelector: () => marca,
  });
  const antes = Object.assign(new EventTarget(), {
    dataset: { escenarioPrueba: 'antes-del-vivo' }, setAttribute: vi.fn(), querySelector: () => ({ hidden: true }),
  });
  const dialogo = Object.assign(new EventTarget(), {
    showModal: abrir,
    querySelector: () => null,
    querySelectorAll: (selector: string) => selector === '[data-escenario-prueba]' ? [normal, antes] : [],
  });
  const nodos = new Map<string, object>([
    ['[data-action="abrir-probar"]', lanzador], ['[data-action="evaluar"]', enlace], ['dialog', dialogo],
  ]);

  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', { documentElement: { dataset: { escenario: 'en-vivo' } } });
  vi.stubGlobal('localStorage', { getItem: () => null });
  vi.stubGlobal('location', { href: 'https://demo.test/demo/hoy/?escenario=en-vivo#contenido', assign: asignar });
  try {
    const raiz = { dataset: {}, querySelector: (selector: string) => nodos.get(selector) };
    montarProbar(raiz as unknown as HTMLElement);
    expect(raiz.dataset).toEqual({ montado: 'true' });
    expect(enlace.hidden).toBe(true);
    expect(lanzador.hidden).toBe(false);
    expect(normal.setAttribute).toHaveBeenCalledWith('aria-pressed', 'true');
    expect(marca.hidden).toBe(false);
    expect(antes.setAttribute).toHaveBeenCalledWith('aria-pressed', 'false');
    lanzador.dispatchEvent(new Event('click'));
    expect(abrir).toHaveBeenCalledOnce();
    dialogo.dispatchEvent(new Event('close'));
    expect(enfocar).toHaveBeenCalledOnce();
    antes.dispatchEvent(new Event('click'));
    expect(asignar).toHaveBeenCalledWith(new URL('https://demo.test/demo/hoy/?escenario=antes-del-vivo#contenido'));
  } finally {
    vi.unstubAllGlobals();
  }
});
