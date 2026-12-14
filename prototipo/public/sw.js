/* El archivo se sirve sin compilar. Cambia la versión al modificar el caché de la demo. */
const PREFIJO_CACHE = 'os-agentico-';
const CACHE = PREFIJO_CACHE + 'v1';
const ORIGEN = globalThis.location?.origin;
const HOY = '/demo/hoy/';
const SIN_CONEXION = '/sin-conexion/';
const OPCIONALES = [
  '/manifest.webmanifest',
  '/pwa/icono-192.png',
  '/pwa/icono-512.png',
  '/pwa/icono-maskable-512.png',
  '/pwa/apple-touch-icon.png',
];

function estrategia(url, metodo, modo) {
  const destino = new URL(url, ORIGEN);
  const ruta = destino.pathname;
  if (metodo !== 'GET' || destino.origin !== ORIGEN || /^\/api(?:\/|$)/.test(ruta)
    || destino.searchParams.has('escenario')) return 'red';
  if (/^\/(?:_astro|pwa|marca)\//.test(ruta) || ruta.endsWith('.woff2')) return 'cache-primero';
  return modo === 'navigate' ? 'red-primero-html' : 'red';
}

if (typeof module !== 'undefined') module.exports = { estrategia };

if (typeof self !== 'undefined') {
  self.addEventListener('install', (evento) => {
    evento.waitUntil((async () => {
      const cache = await caches.open(CACHE);
      await Promise.all([
        prepararPantallas(cache),
        Promise.allSettled(OPCIONALES.map((ruta) => cache.add(ruta))),
      ]);
      await self.skipWaiting();
    })());
  });

  self.addEventListener('activate', (evento) => {
    evento.waitUntil((async () => {
      const nombres = await caches.keys();
      await Promise.all(nombres
        .filter((nombre) => nombre.startsWith(PREFIJO_CACHE) && nombre !== CACHE)
        .map((nombre) => caches.delete(nombre)));
      await self.clients.claim();
    })());
  });

  self.addEventListener('fetch', (evento) => {
    const peticion = evento.request;
    const politica = estrategia(peticion.url, peticion.method, peticion.mode);
    if (politica === 'cache-primero') evento.respondWith(cachePrimero(peticion));
    if (politica === 'red-primero-html') evento.respondWith(navegacion(peticion));
  });
}

async function prepararPantallas(cache) {
  // En la primera visita el worker todavía no controla las peticiones del documento.
  const vistos = new Set();
  async function preparar(ruta, seguirReferencias) {
    const url = new URL(ruta, ORIGEN);
    if (vistos.has(url.href)) return;
    vistos.add(url.href);
    await cache.add(url.href);
    if (!seguirReferencias) return;

    const respuesta = await cache.match(url.href);
    const cuerpo = await respuesta.text();
    // Astro enlaza recursos absolutos en HTML y fragmentos relativos desde JS y CSS compilados.
    const rutas = cuerpo.match(/(?:\/(?:_astro|marca)\/|\.\/)[\w./~%-]+\.(?:css|m?js|woff2|png|webp|avif|svg|ico)\b/g) ?? [];
    await Promise.allSettled(rutas.map((ref) => {
      const recurso = new URL(ref, url);
      if (estrategia(recurso.href, 'GET', 'same-origin') !== 'cache-primero') return;
      return preparar(recurso.href, /\.(?:css|m?js)$/.test(recurso.pathname));
    }));
  }
  await Promise.all([preparar(HOY, true), preparar(SIN_CONEXION, true)]);
}

async function guardar(cache, peticion, respuesta) {
  if (cache && respuesta.ok && !respuesta.redirected
    && new URL(respuesta.url).origin === ORIGEN) {
    await cache.put(peticion, respuesta.clone()).catch(() => {});
  }
  return respuesta;
}

async function cachePrimero(peticion) {
  const cache = await caches.open(CACHE).catch(() => undefined);
  const guardada = await cache?.match(peticion);
  return guardada ?? guardar(cache, peticion, await fetch(peticion));
}

async function navegacion(peticion) {
  const cache = await caches.open(CACHE).catch(() => undefined);
  let respuesta;
  try {
    respuesta = await fetch(peticion);
  } catch {
    return await cache?.match(peticion) ?? await cache?.match(SIN_CONEXION) ?? Response.error();
  }
  return guardar(cache, peticion, respuesta);
}
