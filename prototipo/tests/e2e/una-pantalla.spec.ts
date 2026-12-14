import { expect, test } from '@playwright/test';
import { pantallasDemo } from './pantallas-demo';

const tamanos = [
  { width: 1280, height: 650 },
  { width: 1366, height: 768 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1920, height: 1080 },
];

test.use({ reducedMotion: 'reduce' });

for (const tamano of tamanos) {
  test(`la demo cabe en una pantalla a ${tamano.width} × ${tamano.height}`, async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium-escritorio', 'Sólo en Chromium de escritorio');
    await page.setViewportSize(tamano);

    const limite = tamano.height + 8;
    const desbordes: string[] = [];

    for (const ruta of pantallasDemo) {
      const respuesta = await page.goto(ruta);
      expect(respuesta?.status(), `HTTP de ${ruta}`).toBe(200);
      await expect(page).toHaveURL(ruta);
      await expect(page.getByRole('main').getByRole('heading', { level: 1 }), `Encabezado de ${ruta}`).toBeVisible();
      const alto = await page.evaluate(async () => {
        await document.fonts.ready;
        return document.documentElement.scrollHeight;
      });
      if (alto > limite) desbordes.push(`${ruta} (${alto} px)`);
    }

    expect(desbordes, `Rutas que superan los ${limite} px de alto:\n${desbordes.join('\n')}`).toEqual([]);
  });
}
