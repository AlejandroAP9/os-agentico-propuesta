/**
 * Agrega cabeceras de seguridad a todas las respuestas del despliegue en Vercel.
 * El adaptador de Astro genera .vercel/output/config.json y no lee vercel.json, así que se insertan aquí, después
 * de compilar. Los scripts y estilos en línea son del propio sitio (arranque del escenario y estilos de componentes).
 */
import { readFile, writeFile } from 'node:fs/promises';

const ruta = new URL('../.vercel/output/config.json', import.meta.url);
const cabeceras = {
  'Content-Security-Policy': [
    "default-src 'self'", "script-src 'self' 'unsafe-inline'", "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:", "font-src 'self' data:", "connect-src 'self'", "object-src 'none'",
    "manifest-src 'self'", "worker-src 'self'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ].join('; '),
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

const config = JSON.parse(await readFile(ruta, 'utf8'));
config.routes = (config.routes ?? []).filter((r) => !r.headers?.['Content-Security-Policy']);
config.routes.unshift({ src: '/(.*)', headers: cabeceras, continue: true });
await writeFile(ruta, JSON.stringify(config, null, 2));
console.log('Cabeceras de seguridad agregadas a .vercel/output/config.json');
