// Vuelve a sacar las capturas de la propuesta (y, si existe entregables/, las «después» del antes y después)
// desde el servidor local (4331). Además mide en la pantalla real dónde quedan el menú, las sesiones, el perfil y la
// franja en vivo, y guarda esas posiciones para que los números de la página de navegación caigan siempre encima.
// Uso: node scripts/capturas-propuesta.mjs <raíz del proyecto>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const BASE = 'http://localhost:4331';
const RAIZ = process.argv[2]; // raíz del proyecto
const AD = `${RAIZ}/entregables/antes-despues/`;
const CAP = `${RAIZ}/prototipo/src/assets/capturas/`;
const pares = {
  '01-entrada': '/demo/primera-vez/', '02-inicio-de-sesion': '/demo/ingresar/', '03-buscar': '/demo/buscar/',
  '04-buscar-resultados': '/demo/buscar/?q=primera%20reuni%C3%B3n', '05-resumen': '/demo/comunidad/resumen/',
  '06-mis-cosas': '/demo/mis-cosas/', '07-ranking': '/demo/comunidad/ranking/', '08-beneficios': '/demo/beneficios/',
  '09-roadmap': '/demo/roadmap/plan/r1/semana/2/', '10-radar': '/demo/comunidad/radar/', '11-mi-perfil': '/demo/perfil/',
  '12-wrapped': '/demo/wrapped/2026/', '13-perfil-de-otro-miembro': '/demo/miembros/m-001/',
  '14-pagina-inexistente': '/no-existe/', '15-hoy': '/demo/hoy/',
};
const capturas = {
  'entrada-ingresar': '/demo/ingresar/', 'entrada-primera-vez': '/demo/primera-vez/', 'navegacion': '/demo/buscar/',
  'pantallas-buscar': '/demo/buscar/?q=primera%20reuni%C3%B3n', 'pantallas-hoy': '/demo/hoy/',
  'pantallas-roadmap': '/demo/roadmap/plan/r1/semana/2/', 'portada-hoy': '/demo/hoy/', 'portada-roadmap': '/demo/roadmap/plan/r1/semana/2/',
};
const b = await chromium.launch();
const movil = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const esc2 = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const esc1 = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
async function foto(p, ruta, archivo) {
  await p.goto(BASE + ruta, { waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: archivo });
}
if (fs.existsSync(AD)) for (const [k, r] of Object.entries(pares)) {
  await foto(movil, r, `${AD}${k}-despues-celular.png`);
  await foto(esc2, r, `${AD}${k}-despues-escritorio.png`);
}
for (const [k, r] of Object.entries(capturas)) {
  await foto(movil, r, `${CAP}${k}-390.png`);
  if (!k.startsWith('portada')) await foto(esc1, r, `${CAP}${k}-1440.png`);
}
await foto(movil, '/demo/menu/', `${CAP}navegacion-menu-390.png`);

// Posiciones de las marcas de la página de navegación, en porcentajes de la captura.
async function medir(p, ruta, marcas) {
  await p.goto(BASE + ruta, { waitUntil: 'networkidle' });
  await p.waitForTimeout(700);
  await p.evaluate(() => document.fonts.ready);
  return p.evaluate((marcas) => {
    const { innerWidth: w, innerHeight: h } = window;
    return marcas.map(({ n, selector, lado }) => {
      const el = document.querySelector(selector);
      if (!el) throw new Error(`No se encontró ${selector}`);
      const r = el.getBoundingClientRect();
      // Se guarda la caja del elemento: la página dibuja un recuadro y pone el número en su esquina superior izquierda.
      const pct = (v, total) => +((v / total) * 100).toFixed(2);
      const margen = 3;
      return {
        n,
        x: pct(r.left - margen, w), y: pct(r.top - margen, h),
        w: pct(r.width + margen * 2, w), h: pct(r.height + margen * 2, h),
      };
    });
  }, marcas);
}
const posiciones = {
  celular: await medir(movil, '/demo/buscar/', [
    { n: 1, selector: 'nav[aria-label="Destinos principales"] li:last-child a' },
    { n: 2, selector: '.cabecera__sesiones' },
    { n: 3, selector: '.cabecera__perfil' },
    { n: 4, selector: 'a.franja', lado: 'izquierda' },
    { n: 5, selector: '.cabecera .probar:not([hidden])' },
    { n: 6, selector: '.marca--cabecera', lado: 'izquierda' },
    { n: 7, selector: '.cabecera__racha' },
    { n: 8, selector: '.barra__item--especial' },
  ]),
  escritorio: await medir(esc1, '/demo/buscar/', [
    { n: 1, selector: 'aside.lateral nav', lado: 'izquierda' },
    { n: 2, selector: '.cabecera__sesiones' },
    { n: 3, selector: '.cabecera__perfil' },
    { n: 4, selector: 'a.franja', lado: 'izquierda' },
    { n: 5, selector: '.cabecera .probar:not([hidden])' },
    { n: 6, selector: 'aside.lateral .tuyo', lado: 'izquierda' },
    { n: 7, selector: '.cabecera__racha' },
    { n: 8, selector: '.cabecera__wrapped' },
  ]),
};
fs.writeFileSync(`${CAP}anotaciones-navegacion.json`, JSON.stringify(posiciones, null, 2) + '\n');
await b.close();
console.log('capturas listas');
