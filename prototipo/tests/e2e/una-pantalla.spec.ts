import { expect, test } from '@playwright/test';

const pantallas = [
  '/demo/hoy/',
  '/demo/buscar/',
  '/demo/roadmap/plan/r1/semana/2/',
  '/demo/roadmap/plan/r1/semana/2/?vista=jefe',
  '/demo/comunidad/',
  '/demo/comunidad/ranking/',
  '/demo/comunidad/radar/',
  '/demo/perfil/',
  '/demo/perfil/ajustes/',
  '/demo/sesiones/',
  '/demo/mis-cosas/',
  '/demo/menu/',
  '/demo/beneficios/',
  '/demo/wrapped/2026/',
  '/demo/primera-vez/',
  '/demo/ingresar/',
];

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

    for (const ruta of pantallas) {
      await page.goto(ruta);
      const alto = await page.evaluate(async () => {
        await document.fonts.ready;
        return document.documentElement.scrollHeight;
      });
      if (alto > limite) desbordes.push(`${ruta} (${alto} px)`);
    }

    expect(desbordes, `Rutas que superan los ${limite} px de alto:\n${desbordes.join('\n')}`).toEqual([]);
  });
}
