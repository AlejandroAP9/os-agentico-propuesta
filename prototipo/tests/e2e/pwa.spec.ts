import { expect, test } from '@playwright/test';

const hoy = '/demo/hoy/';
const rutaSinVisitar = '/demo/perfil/ajustes/';
const api = '/api/contenidos/?q=agentes';

test.use({ serviceWorkers: 'allow' });

test('la PWA conserva Hoy y muestra una salida para rutas sin guardar', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Sólo en Chromium');

  await page.goto(hoy);
  await expect.poll(() => page.evaluate(async () => {
    const registro = await navigator.serviceWorker.getRegistration();
    return new URL(registro?.active?.scriptURL ?? location.href).pathname;
  })).toBe('/sw.js');

  await page.reload();
  await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);

  // Una respuesta válida en línea y una entrada de caché deliberada comprueban que la API la ignora.
  const apiEnLinea = await page.evaluate(async (ruta) => (await fetch(ruta, { cache: 'no-store' })).ok, api);
  expect(apiEnLinea).toBe(true);
  await page.evaluate(async (ruta) => {
    const nombre = (await caches.keys()).find((clave) => clave.startsWith('os-agentico-'));
    if (!nombre) throw new Error('Falta el caché del service worker');
    await (await caches.open(nombre)).put(ruta, new Response('Respuesta de caché'));
  }, api);

  await context.setOffline(true);
  try {
    const hoyOffline = await page.reload({ waitUntil: 'domcontentloaded' });
    expect(hoyOffline?.fromServiceWorker()).toBe(true);
    await expect(page.getByRole('heading', { level: 1, name: 'Hola, Camila' })).toBeVisible();

    const apiOffline = await page.evaluate(async (ruta) => {
      try {
        await fetch(ruta, { cache: 'no-store' });
        return 'respondió';
      } catch {
        return 'sin red';
      }
    }, api);
    expect(apiOffline).toBe('sin red');

    const salida = await page.goto(rutaSinVisitar, { waitUntil: 'domcontentloaded' });
    expect(salida?.fromServiceWorker()).toBe(true);
    await expect(page.getByRole('heading', { level: 1, name: 'Sin conexión' })).toBeVisible();
  } finally {
    await context.setOffline(false);
  }

  await page.getByRole('button', { name: 'Reintentar', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Ajustes' })).toBeVisible();
});
