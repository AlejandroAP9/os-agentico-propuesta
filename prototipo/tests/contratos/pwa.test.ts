import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';
import { debeMostrarAvisoInstalar, esSafariEnIOS } from '../../src/interactions/instalar';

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
const modulo = { exports: {} as { estrategia: Estrategia } };
const codigo = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
runInNewContext(codigo, { module: modulo, URL, location: new URL(origen) });
const { estrategia } = modulo.exports;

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
  ['GET', '/demo/buscar/?q=agentes', 'navigate', 'red-primero-html'],
  ['GET', '/sin-conexion/', 'navigate', 'red-primero-html'],
  ['GET', '/demo/hoy/', 'cors', 'red'],
])('%s %s (%s) usa %s', (metodo, ruta, modo, esperada) => {
  expect(estrategia(new URL(ruta, origen).href, metodo, modo)).toBe(esperada);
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
