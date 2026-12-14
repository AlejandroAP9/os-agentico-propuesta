import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, test } from 'vitest';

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
