/* El build sustituye esta marca dentro del archivo que sirve Vercel. */
const VERSION = '__VERSION_SW__';
const PREFIJO_CACHE = 'os-agentico-';
const RECURSOS = PREFIJO_CACHE + 'recursos-' + VERSION;
const NAVEGACIONES = PREFIJO_CACHE + 'navegacion-' + VERSION;
const MAX_NAVEGACIONES = 30;
const ORIGEN = globalThis.location?.origin;
const HOY = '/demo/hoy/';
const SIN_CONEXION = '/sin-conexion/';
const RUTAS_PUBLICAS = new Set([
  HOY, SIN_CONEXION, '/demo/buscar/', '/demo/comunidad/', '/demo/comunidad/ranking/',
  '/demo/comunidad/radar/', '/demo/menu/', '/demo/mis-cosas/', '/demo/perfil/',
  '/demo/perfil/ajustes/', '/demo/sesiones/', '/demo/beneficios/', '/demo/wrapped/2026/',
]);
const PREFIJOS_PUBLICOS = ['/demo/roadmap/plan/', '/demo/sesiones/'];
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
  if (modo === 'navigate') {
    const rutaPublica = RUTAS_PUBLICAS.has(ruta) || PREFIJOS_PUBLICOS.some((prefijo) => ruta.startsWith(prefijo));
    const tieneConsulta = destino.href.split('#', 1)[0].includes('?');
    return rutaPublica && !tieneConsulta ? 'red-primero-html' : 'red';
  }
  return /^\/(?:_astro|pwa|marca)\//.test(ruta) || ruta.endsWith('.woff2') ? 'cache-primero' : 'red';
}

if (typeof module !== 'undefined') module.exports = { estrategia, guardar, guardarNavegacion, RECURSOS, NAVEGACIONES };

if (typeof self !== 'undefined') {
  self.addEventListener('install', (evento) => {
    evento.waitUntil((async () => {
      const [recursos, navegaciones] = await Promise.all([caches.open(RECURSOS), caches.open(NAVEGACIONES)]);
      await prepararPantallas(recursos, navegaciones);
      await self.skipWaiting();
    })());
  });

  self.addEventListener('activate', (evento) => {
    evento.waitUntil((async () => {
      const nombres = await caches.keys();
      await Promise.all(nombres
        .filter((nombre) => nombre.startsWith(PREFIJO_CACHE) && nombre !== RECURSOS && nombre !== NAVEGACIONES)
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

async function prepararPantallas(recursos, navegaciones) {
  // En la primera visita el worker todavía no controla las peticiones del documento.
  const vistos = new Set();
  async function preparar(ruta, seguirReferencias, cache = recursos, modo = 'same-origin') {
    const url = new URL(ruta, ORIGEN);
    if (vistos.has(url.href)) return;
    vistos.add(url.href);
    const peticion = new Request(url, { cache: 'reload' });
    const respuesta = await fetch(peticion);
    if (!respuesta.ok) throw new Error(`No se pudo precargar ${url.pathname}`);
    await guardar(cache, peticion, respuesta, modo);
    if (!seguirReferencias) return;

    const cuerpo = await respuesta.text();
    // Astro enlaza recursos absolutos en HTML y fragmentos relativos desde JS y CSS compilados.
    const rutas = cuerpo.match(/(?:\/(?:_astro|marca)\/|\.\/)[\w./~%-]+\.(?:css|m?js|woff2|png|webp|avif|svg|ico)\b/g) ?? [];
    await Promise.allSettled(rutas.map((ref) => {
      const recurso = new URL(ref, url);
      if (estrategia(recurso.href, 'GET', 'same-origin') !== 'cache-primero') return;
      return preparar(recurso.href, /\.(?:css|m?js)$/.test(recurso.pathname));
    }));
  }
  await Promise.all([
    preparar(HOY, true, navegaciones, 'navigate'),
    preparar(SIN_CONEXION, true, recursos, 'navigate'),
    Promise.allSettled(OPCIONALES.map((ruta) => preparar(ruta, false))),
  ]);
}

async function guardar(cache, peticion, respuesta, modo = peticion.mode) {
  if (!cache || !respuesta.ok || respuesta.redirected || !respuesta.url
    || new URL(respuesta.url).origin !== ORIGEN) return respuesta;
  const directivas = respuesta.headers.get('Cache-Control') ?? '';
  const privada = /(?:^|,)\s*(?:private|no-store)\s*(?:=|,|$)/i.test(directivas);
  if (modo === 'navigate') {
    if (estrategia(peticion.url, peticion.method, modo) !== 'red-primero-html') return respuesta;
    if (privada) await cache.delete(peticion).catch(() => {});
    if (!/^text\/html(?:\s*;|$)/i.test(respuesta.headers.get('Content-Type') ?? '')) return respuesta;
  }
  if (!privada) await cache.put(peticion, respuesta.clone()).catch(() => {});
  return respuesta;
}

let escrituras = Promise.resolve();

async function guardarNavegacion(cache, peticion, respuesta) {
  // Serializa la escritura y el recorte para que las navegaciones simultáneas respeten el límite.
  const escritura = escrituras.then(async () => {
    await guardar(cache, peticion, respuesta);
    const claves = await cache.keys();
    await Promise.all(claves.slice(0, Math.max(0, claves.length - MAX_NAVEGACIONES))
      .map((clave) => cache.delete(clave)));
  });
  escrituras = escritura.catch(() => {});
  await escrituras;
  return respuesta;
}

async function cachePrimero(peticion) {
  const cache = await caches.open(RECURSOS).catch(() => undefined);
  const guardada = await cache?.match(peticion);
  return guardada ?? guardar(cache, peticion, await fetch(peticion));
}

async function navegacion(peticion) {
  const cache = await caches.open(NAVEGACIONES).catch(() => undefined);
  let respuesta;
  try {
    respuesta = await fetch(peticion);
  } catch {
    return await cache?.match(peticion)
      ?? await caches.match(SIN_CONEXION, { cacheName: RECURSOS }).catch(() => undefined)
      ?? Response.error();
  }
  if (cache && new URL(peticion.url).pathname !== SIN_CONEXION) {
    return guardarNavegacion(cache, peticion, respuesta);
  }
  return respuesta;
}
