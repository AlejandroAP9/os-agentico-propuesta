import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test, vi } from 'vitest';
import { debeMostrarAvisoInstalar, esSafariEnIOS } from '../../src/interactions/instalar';
import { limpiarCacheNavegacion } from '../../src/interactions/pwa';

const ahora = Date.UTC(2026, 11, 13);
const treintaDias = 30 * 24 * 60 * 60 * 1000;
const avisoDisponible = { instalada: false, cerradoEn: null, ahora, webdriver: false, plataforma: 'android' } as const;

test.each([
  ['Android con evento disponible', {}, true],
  ['Safari en iOS', { plataforma: 'safari' }, true],
  ['navegador sin opción de instalación', { plataforma: null }, false],
  ['app instalada', { instalada: true }, false],
  ['cierre reciente', { cerradoEn: ahora - treintaDias + 1 }, false],
  ['cierre hace exactamente 30 días', { cerradoEn: ahora - treintaDias }, true],
  ['cierre hace más de 30 días', { cerradoEn: ahora - treintaDias - 1 }, true],
  ['automatización', { webdriver: true }, false],
  ['diálogo o popover abierto', { superpuesto: true }, false],
  ['pantalla sin conexión', { sinConexion: true }, false],
  ['escritorio', { escritorio: true }, false],
  ['campo de texto enfocado', { campoEnFoco: true }, false],
  ['BenjaBot respondiendo', { respondiendo: true }, false],
  ['conversación abierta', { conversacion: true }, false],
] satisfies [string, Partial<Parameters<typeof debeMostrarAvisoInstalar>[0]>, boolean][])(
  'aviso de instalación: %s',
  (_caso, estado, esperado) => {
    expect(debeMostrarAvisoInstalar({ ...avisoDisponible, ...estado })).toBe(esperado);
  },
);

const safari = 'Version/18.0 Mobile/15E148 Safari/604.1';
test.each([
  ['iPhone', safari, 5, true],
  ['iPad', safari, 5, true],
  ['Macintosh', safari, 5, true],
  ['Macintosh', safari, 0, false],
  ['iPhone', 'CriOS/130.0 Safari/604.1', 5, false],
  ['iPhone', `FxiOS/130.0 ${safari}`, 5, false],
  ['iPhone', `EdgiOS/130.0 ${safari}`, 5, false],
])('detecta Safari de instalación en %s con %s y %s puntos táctiles', (equipo, navegador, toques, esperado) => {
  expect(esSafariEnIOS(`Mozilla/5.0 (${equipo}) AppleWebKit/605.1.15 ${navegador}`, toques)).toBe(esperado);
});

const origen = 'https://os.test';
type Estrategia = (url: string, metodo: string, modo: string) => 'red' | 'cache-primero' | 'red-primero-html';
type Peticion = Pick<Request, 'url' | 'method' | 'mode'>;
type CacheWorker = {
  put: (peticion: Peticion, respuesta: Response) => Promise<void>;
  delete: (peticion: Peticion) => Promise<boolean>;
  keys: () => Promise<Peticion[]>;
};
type Guardar = (cache: CacheWorker, peticion: Peticion, respuesta: Response) => Promise<Response>;
type EventoWorker = { waitUntil: (promesa: Promise<void>) => void };
type Worker = {
  estrategia: Estrategia;
  guardar: Guardar;
  guardarNavegacion: Guardar;
  RECURSOS: string;
  NAVEGACIONES: string;
};

const codigo = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');

function leerWorker(version = 'prueba', nombres: string[] = []) {
  const modulo = { exports: {} as Worker };
  const eventos = new Map<string, (evento: EventoWorker) => void>();
  const eliminar = vi.fn(async (_nombre: string) => true);
  const reclamar = vi.fn(async () => {});
  runInNewContext(codigo.replace('__VERSION_SW__', version), {
    module: modulo,
    URL,
    location: new URL(origen),
    self: {
      addEventListener: (tipo: string, callback: (evento: EventoWorker) => void) => eventos.set(tipo, callback),
      clients: { claim: reclamar },
    },
    caches: { keys: async () => nombres, delete: eliminar },
  });
  return { ...modulo.exports, eventos, eliminar, reclamar };
}

const { estrategia, guardar, guardarNavegacion } = leerWorker();
test.each([
  ['POST', '/demo/hoy/', 'navigate', 'red'],
  ['HEAD', '/_astro/estilo.css', 'cors', 'red'],
  ['GET', '/api/', 'navigate', 'red'],
  ['GET', '/api', 'navigate', 'red'],
  ['GET', '/api/contenidos/', 'cors', 'red'],
  ['GET', '/api/ejemplo.woff2', 'cors', 'red'],
  ['GET', 'https://otro.test/_astro/archivo.js', 'cors', 'red'],
  ['GET', 'https://otro.test/demo/hoy/', 'navigate', 'red'],
  ['GET', '/demo/hoy/?escenario=', 'navigate', 'red'],
  ['GET', '/_astro/archivo.js?x=1&escenario=vacio', 'cors', 'red'],
  ['GET', '/_astro/archivo.js', 'cors', 'cache-primero'],
  ['GET', '/pwa/icono-192.png', 'no-cors', 'cache-primero'],
  ['GET', '/marca/corona.webp', 'no-cors', 'cache-primero'],
  ['GET', '/tipografia/manrope.woff2?v=1', 'cors', 'cache-primero'],
  ['GET', '/demo/hoy/', 'navigate', 'red-primero-html'],
  ['GET', '/demo/buscar/', 'navigate', 'red-primero-html'],
  ['GET', '/demo/roadmap/plan/r1/semana/2/', 'navigate', 'red-primero-html'],
  ['GET', '/demo/buscar/?q=agentes', 'navigate', 'red'],
  ['GET', '/demo/buscar/?', 'navigate', 'red'],
  ['GET', '/demo/hoy/?hilo=h-ab1234567890', 'navigate', 'red'],
  ['GET', '/demo/contenido/v-101/?desde=nueva&hilo=h-ab1234567890', 'navigate', 'red'],
  ['GET', '/demo/buscar/conversacion/c1/', 'navigate', 'red'],
  ['GET', '/demo/hoy-extra/', 'navigate', 'red'],
  ['GET', '/demo/ingresar/', 'navigate', 'red'],
  ['GET', '/sin-conexion/', 'navigate', 'red-primero-html'],
  ['GET', '/demo/hoy/', 'cors', 'red'],
])('%s %s (%s) usa %s', (metodo, ruta, modo, esperada) => {
  expect(estrategia(new URL(ruta, origen).href, metodo, modo)).toBe(esperada);
});

function navegacion(ruta: string): Peticion {
  return { url: new URL(ruta, origen).href, method: 'GET', mode: 'navigate' };
}

function respuestaHtml(url: string, directivas: string) {
  const respuesta = new Response('<h1>Demo</h1>', {
    headers: { 'Cache-Control': directivas, 'Content-Type': 'text/html; charset=utf-8' },
  });
  Object.defineProperty(respuesta, 'url', { value: url });
  return respuesta;
}

function crearCache() {
  const entradas = new Map<string, Peticion>();
  return {
    put: vi.fn(async (peticion: Peticion) => { entradas.set(peticion.url, peticion); }),
    delete: vi.fn(async (peticion: Peticion) => entradas.delete(peticion.url)),
    keys: async () => [...entradas.values()],
  };
}

test.each([
  ['/demo/buscar/', 'public, max-age=60', true, false],
  ['/demo/buscar/?q=agentes', 'public', false, false],
  ['/demo/sesiones/s1/?desde=nueva&hilo=h-ab1234567890', 'public', false, false],
  ['/demo/buscar/conversacion/c1/', 'public', false, false],
  ['/demo/hoy/', 'max-age=60, PRIVATE="Set-Cookie"', false, true],
  ['/demo/hoy/', 'no-store', false, true],
  ['/demo/hoy/', 'private, no-store', false, true],
] as const)('guardar la navegación %s con %s: %s', async (ruta, directivas, guardada, eliminar) => {
  const cache = crearCache();
  const peticion = navegacion(ruta);
  const respuesta = respuestaHtml(peticion.url, directivas);
  expect(await guardar(cache, peticion, respuesta)).toBe(respuesta);
  expect(cache.put).toHaveBeenCalledTimes(guardada ? 1 : 0);
  expect(cache.delete).toHaveBeenCalledTimes(eliminar ? 1 : 0);
});

test('conserva hasta 30 navegaciones y retira primero las más antiguas', async () => {
  const cache = crearCache();
  const peticiones = Array.from({ length: 32 }, (_, i) => navegacion(`/demo/sesiones/s-${i}/`));
  await Promise.all(peticiones.map((peticion) =>
    guardarNavegacion(cache, peticion, respuestaHtml(peticion.url, 'public'))));
  expect(await cache.keys()).toEqual(peticiones.slice(2));
  expect(cache.delete.mock.calls.flat()).toEqual(peticiones.slice(0, 2));
});

test('la activación de una compilación borra los cachés del worker anterior', async () => {
  const anterior = leerWorker('compilacion-a');
  const siguiente = leerWorker('compilacion-b', [
    anterior.RECURSOS, anterior.NAVEGACIONES, 'os-agentico-v1',
    'os-agentico-recursos-compilacion-b', 'os-agentico-navegacion-compilacion-b', 'otra-app',
  ]);

  expect(siguiente.RECURSOS).not.toBe(anterior.RECURSOS);
  expect(siguiente.NAVEGACIONES).not.toBe(anterior.NAVEGACIONES);
  let activacion: Promise<void> | undefined;
  siguiente.eventos.get('activate')!({ waitUntil: (promesa) => { activacion = promesa; } });
  await activacion;

  expect(siguiente.eliminar.mock.calls.flat()).toEqual([anterior.RECURSOS, anterior.NAVEGACIONES, 'os-agentico-v1']);
  expect(siguiente.reclamar).toHaveBeenCalledOnce();
});

test('limpiar navegación conserva los recursos de la PWA y los cachés ajenos', async () => {
  const { RECURSOS, NAVEGACIONES } = leerWorker();
  const eliminar = vi.fn(async (_nombre: string) => true);
  vi.stubGlobal('caches', {
    keys: async () => [RECURSOS, NAVEGACIONES, 'os-agentico-v1', 'otra-app'],
    delete: eliminar,
  });
  try {
    await limpiarCacheNavegacion();
    expect(eliminar.mock.calls.flat()).toEqual([NAVEGACIONES, 'os-agentico-v1']);
  } finally {
    vi.unstubAllGlobals();
  }
});

test('el manifiesto define la app independiente, su entrada y sus íconos', () => {
  interface Icono {
    src: string;
    sizes: string;
    purpose?: string;
  }
  interface Manifiesto {
    icons: Icono[];
  }

  const archivo = new URL('../../public/manifest.webmanifest', import.meta.url);
  const manifiesto = JSON.parse(readFileSync(archivo, 'utf8')) as Manifiesto;
  expect(manifiesto).toMatchObject({
    name: expect.stringMatching(/\S/),
    short_name: expect.stringMatching(/\S/),
    start_url: '/demo/hoy/',
    scope: '/',
    id: '/demo/hoy/',
    display: 'standalone',
    theme_color: expect.stringMatching(/\S/),
    background_color: expect.stringMatching(/\S/),
    icons: expect.arrayContaining([
      expect.objectContaining({ src: expect.stringMatching(/^\/pwa\//), sizes: '192x192' }),
      expect.objectContaining({ src: expect.stringMatching(/^\/pwa\//), sizes: '512x512' }),
    ]),
  });
  expect(manifiesto.icons.some(({ purpose }) => purpose?.split(/\s+/).includes('maskable'))).toBe(true);
});
