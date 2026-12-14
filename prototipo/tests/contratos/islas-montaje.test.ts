import { afterEach, expect, it, vi } from 'vitest';
import { SCRIPT_ESPERA_ISLAS } from '../../src/interactions/espera-islas';

const archivos = import.meta.glob<string>(
  '../../src/**/*.{astro,ts}',
  { query: '?raw', import: 'default', eager: true },
);
const leer = (ruta: string) => archivos[`../../src/${ruta}`];

const modulos: Record<string, string> = {
  'aviso-instalar': 'interactions/instalar.ts',
  'guardados-origen': 'interactions/fuente.ts',
  regenerar: 'components/roadmap/PieRoadmap.astro',
  'sala-muestra': 'pages/demo/sesiones/[id]/index.astro',
};

it('cada isla de las plantillas tiene un montaje que señala cuándo quedan listos sus controles', () => {
  const html = Object.entries(archivos).filter(([ruta]) => ruta.endsWith('.astro')).map(([, contenido]) => contenido).join('\n');
  const nombres = new Set([...html.matchAll(/<\w[^<>]*?\sdata-isla="([^"]+)"/g)].map(([, nombre]) => nombre!));
  // La ficha sólo expone la isla cuando la sala ya puede abrirse.
  expect(leer(modulos['sala-muestra']!)).toMatch(/data-isla=\{[^}]*'sala-muestra'/);
  nombres.add('sala-muestra');
  expect(leer('components/BotonGuardar.astro')).toMatch(/data-isla="guardar"[\s\S]*data-action="guardar"/);
  expect(leer(modulos['sala-muestra']!)).toMatch(/'sala-muestra'[^}]*\}[\s\S]*data-action="acceso-demo"/);
  expect(nombres.size).toBeGreaterThanOrEqual(15);
  for (const nombre of nombres) {
    expect(leer(modulos[nombre] ?? `interactions/${nombre}.ts`), nombre)
      .toContain("raiz.dataset['montado'] = 'true'");
  }
  expect(leer('components/ui/EsperaIslas.astro')).toContain('data-espera-islas role="status"');
  expect(leer('pages/demo/buscar/conversacion/[id].astro')?.match(/data-region="tipo-fuente"/g)).toHaveLength(2);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function prepararToques() {
  vi.useFakeTimers();
  const eventos = new EventTarget();
  const aviso = { textContent: '' };
  let cambio = () => {};
  class Observador {
    constructor(callback: () => void) { cambio = callback; }
    observe = vi.fn();
    disconnect = vi.fn();
  }
  vi.stubGlobal('document', Object.assign(eventos, { querySelector: () => aviso }));
  vi.stubGlobal('MutationObserver', Observador);
  Function(SCRIPT_ESPERA_ISLAS)();
  const isla = { dataset: { montado: '' } };
  const boton = {
    closest: (selector: string) => selector === '[data-isla]' ? isla : null,
    isConnected: true,
    hasAttribute: () => false,
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    click: vi.fn(),
  };
  function tocar(control: typeof boton | null) {
    const evento = new Event('click', { cancelable: true });
    Object.defineProperty(evento, 'target', { value: { closest: () => control } });
    eventos.dispatchEvent(evento);
    return evento.defaultPrevented;
  }
  return { aviso, boton, tocar, montar: () => { isla.dataset.montado = 'true'; cambio(); } };
}

it('anuncia la espera y ejecuta el primer toque una sola vez', () => {
  const { aviso, boton, tocar, montar } = prepararToques();
  expect(tocar(boton)).toBe(true);
  expect(tocar(boton)).toBe(true);
  expect(aviso.textContent).toBe('Cargando el control…');
  expect(boton.setAttribute).toHaveBeenCalledWith('aria-busy', 'true');
  expect(boton.click).not.toHaveBeenCalled();
  montar();
  expect(boton.click).toHaveBeenCalledOnce();
  expect(boton.removeAttribute).toHaveBeenCalledWith('aria-busy');
  expect(aviso.textContent).toBe('');
  expect(tocar(boton)).toBe(false);
});

it('deja seguir un enlace y ofrece reintentar si el módulo tarda más de cinco segundos', () => {
  const { aviso, boton, tocar } = prepararToques();
  expect(tocar(null)).toBe(false);
  expect(tocar(boton)).toBe(true);
  vi.advanceTimersByTime(5000);
  expect(aviso.textContent).toContain('Vuelve a intentarlo');
  expect(boton.click).not.toHaveBeenCalled();
});
