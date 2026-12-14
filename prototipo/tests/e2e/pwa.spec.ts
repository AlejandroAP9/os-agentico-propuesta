import { expect, test } from '@playwright/test';

const hoy = '/demo/hoy/';
const rutaSinVisitar = '/demo/perfil/ajustes/';
const api = '/api/contenidos/?q=agentes';

test.use({ serviceWorkers: 'allow' });

test('el aviso explica la instalación en iPhone y recuerda el cierre', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'webkit-movil', 'Sólo en WebKit móvil');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });
  await page.goto(hoy);

  const aviso = page.getByRole('dialog', { name: 'Instala el OS en tu celular' });
  await expect(aviso).toBeVisible({ timeout: 8000 });
  await expect(aviso.getByText('Toca Compartir y luego Agregar a inicio.', { exact: true })).toBeVisible();
  await aviso.getByRole('button', { name: 'Cerrar', exact: true }).click();
  await expect(aviso).toBeHidden();

  await page.clock.install();
  await page.reload();
  await page.clock.runFor(4500);
  await expect(aviso).toBeHidden();
});

test('el aviso ofrece instalar cuando Chromium móvil recibe beforeinstallprompt', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-movil', 'Sólo en Chromium móvil');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });
  await page.goto(hoy);
  await page.evaluate(() => {
    const evento = new Event('beforeinstallprompt', { cancelable: true });
    window.dispatchEvent(Object.assign(evento, {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: 'accepted' }),
    }));
  });

  const aviso = page.getByRole('dialog', { name: 'Instala el OS en tu celular' });
  const instalar = aviso.getByRole('button', { name: 'Instalar', exact: true });
  await expect(instalar).toBeVisible({ timeout: 8000 });
  await instalar.click();
  await expect(aviso).toBeHidden();
});

test('el aviso se oculta durante la edición sin recordar un cierre', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'webkit-movil', 'Sólo en WebKit móvil');
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });
  await page.clock.install();
  await page.goto('/demo/buscar/');
  await expect(page.locator('[data-isla="aviso-instalar"]')).toHaveAttribute('data-montado', 'true');

  const campo = page.getByRole('searchbox', { name: 'Buscar' });
  const aviso = page.getByRole('dialog', { name: 'Instala el OS en tu celular' });
  await campo.focus();
  await page.clock.runFor(4500);
  await expect(aviso).toBeHidden();

  await campo.blur();
  await expect(aviso).toBeVisible();
  await campo.focus();
  await expect(aviso).toBeHidden();
  await campo.blur();
  await expect(aviso).toBeVisible();
});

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
