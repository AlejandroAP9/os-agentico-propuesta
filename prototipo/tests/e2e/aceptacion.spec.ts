import { expect, test, type Locator, type Page } from '@playwright/test';
import { rutas } from '../../src/domain/manifiesto';
import { pantallasDemo } from './pantallas-demo';

const paginasPropuesta = [
  '/',
  '/mapa/',
  '/navegacion/',
  '/entrada/',
  '/pantallas/',
  '/que-resolvi/',
  '/antes-y-despues/',
  '/por-que-asi/',
  '/evaluar/',
  '/ficha-tecnica/',
];

test.use({ reducedMotion: 'reduce' });

test('La demo y la propuesta no se desplazan de lado a 320 px', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'chromium-movil', 'Sólo en Chromium móvil');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 320, height: 640 });

  for (const ruta of [...pantallasDemo, ...paginasPropuesta]) {
    await test.step(ruta, async () => {
      const respuesta = await page.goto(ruta);
      expect.soft(respuesta?.ok(), `Carga de ${ruta}`).toBe(true);
      const { ancho, contenido } = await page.evaluate(async () => {
        await document.fonts.ready;
        const raiz = document.documentElement;
        return { ancho: raiz.clientWidth, contenido: raiz.scrollWidth };
      });
      expect.soft(ancho, `Ancho de la página ${ruta}`).toBe(320);
      expect.soft(contenido, `Ancho del contenido de ${ruta}`).toBeLessThanOrEqual(ancho);
    });
  }
});

async function abrirConTeclado(page: Page, boton: Locator, dialogo: Locator) {
  await expect(boton).toBeVisible();
  await expect(boton).toBeEnabled();
  await boton.focus();
  await page.keyboard.press('Enter');
  await expect(dialogo).toBeVisible();
}

async function comprobarFoco(page: Page, dialogo: Locator, boton: Locator, primero: Locator, ultimo: Locator) {
  // Como en teclado.spec.ts, Safari usa Opción+Tab para recorrer todos los controles.
  const tab = page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
  await abrirConTeclado(page, boton, dialogo);
  await expect(primero).toBeFocused();
  await page.keyboard.press(`Shift+${tab}`);
  await expect(ultimo).toBeFocused();
  await page.keyboard.press(tab);
  await expect(primero).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(boton).toBeFocused();
}

test('Los diálogos de Regenerar plan, Probar estados y el golpe final encierran y devuelven el foco', async ({ page }) => {
  await test.step('Regenerar plan', async () => {
    await page.goto(rutas.roadmap({ semana: 2 }));
    const nombre = 'Regenerar plan';
    const boton = page.getByRole('button', { name: nombre, exact: true });
    const dialogo = page.getByRole('dialog', { name: '¿Regenerar el plan?', exact: true });
    await comprobarFoco(page, dialogo, boton,
      dialogo.getByRole('button', { name: 'Mantener mi plan', exact: true }),
      dialogo.getByRole('button', { name: nombre, exact: true }));
  });

  await test.step('Probar estados', async () => {
    await page.goto(`${rutas.hoy()}?muestra=1#contenido`);
    const boton = page.getByRole('banner').getByRole('button', { name: 'Probar', exact: true });
    const dialogo = page.getByRole('dialog', { name: 'Probar estados', exact: true });
    await comprobarFoco(page, dialogo, boton,
      dialogo.getByRole('button', { name: 'Cerrar', exact: true }),
      dialogo.getByRole('button', { name: 'Reiniciar la demo', exact: true }));
  });

  await test.step('Golpe final', async () => {
    await page.goto(rutas.jefe());
    const principal = page.getByRole('main');
    const golpe = (titulo: string) => principal.getByRole('listitem')
      .filter({ has: page.getByRole('heading', { name: titulo, exact: true }) })
      .getByRole('button', { name: 'Dar el golpe', exact: true });
    const dialogo = page.getByRole('dialog', { name: 'Registra tu prueba', exact: true });
    const final = golpe('Reunión hecha');
    await expect(final).toBeDisabled();
    await abrirConTeclado(page, golpe('Cita acordada'), dialogo);
    await dialogo.getByRole('textbox', { name: 'Tu nota', exact: true })
      .fill('Acordamos una cita el jueves a las 11 para revisar las solicitudes.');
    await dialogo.getByRole('button', { name: 'Dar el golpe', exact: true }).press('Enter');
    await expect(dialogo).toBeHidden();
    await comprobarFoco(page, dialogo, final,
      dialogo.getByRole('textbox', { name: '¿Qué problema descubriste?', exact: true }),
      dialogo.getByRole('button', { name: 'Dar el golpe', exact: true }));
  });
});
