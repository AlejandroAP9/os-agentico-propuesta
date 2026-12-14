import { expect, test, type Locator } from '@playwright/test';
import { plan } from '../../src/data/roadmap';
import { IDS, rutas } from '../../src/domain/manifiesto';

/**
 * El marcador de Hoy: saluda por el nombre, muestra la racha y lo que falta para el próximo nivel,
 * y se actualiza solo al avanzar un paso o al cambiar de identidad.
 */

async function pulsar(control: Locator) {
  await control.page().waitForLoadState('domcontentloaded');
  await expect(control).toBeVisible();
  await control.click();
}

test('Hoy saluda por el nombre y la racha de la cabecera sube al avanzar un paso', async ({ page }) => {
  const mision = plan.misiones.find((m) => m.id === IDS.misionEnCurso)!;
  const pendiente = mision.pasos.find((p) => !p.hecho)!;

  await page.goto(rutas.hoy());
  const principal = page.getByRole('main');
  const marcador = page.locator('#marcador-detalle');
  await expect(principal.getByRole('heading', { level: 1, name: 'Hola, Camila' })).toBeVisible();
  const llama = page.getByRole('banner').getByRole('button', { name: /^Racha de 6 días seguidos/ });
  await pulsar(llama);
  await expect(marcador).toBeVisible();
  await expect(marcador.locator('[data-marcador="racha-dias"]')).toHaveText('6');
  await expect(marcador).toContainText('Un paso de hoy la lleva a 7 días.');
  await page.keyboard.press('Escape');
  await expect(marcador).toBeHidden();
  await expect(marcador).toContainText('Faltan 630 pts para el nivel 7');

  await pulsar(principal.getByRole('link', { name: 'Continuar', exact: true }));
  const casilla = principal.getByRole('checkbox', { name: pendiente.texto, exact: true });
  await expect(casilla.locator('xpath=ancestor::*[@data-isla="pasos"][1]')).toHaveAttribute('data-montado', 'true');
  await casilla.check();
  await expect(casilla).toBeChecked();

  await page.goto(rutas.hoy());
  await expect(page.getByRole('banner').getByRole('button', { name: /^Racha de 7 días seguidos/ })).toBeVisible();
  await expect(marcador.locator('[data-marcador="racha-dias"]')).toHaveText('7');
  await expect(marcador).toContainText('Hoy ya sumaste. Llevas 7 días seguidos.');
  await expect(marcador).toContainText('Faltan 580 pts para el nivel 7');
  await expect(marcador.locator('[data-marcador-dia][data-hoy="true"]')).toHaveAttribute('data-activo', 'true');
});

test('El marcador muestra la racha y la meta de Tomás al elegirlo en Probar', async ({ page }) => {
  await page.goto(`${rutas.hoy()}?muestra=1#contenido`);
  const principal = page.getByRole('main');
  const marcador = page.locator('#marcador-detalle');
  await expect(principal.getByRole('heading', { level: 1, name: 'Hola, Camila' })).toBeVisible();

  await pulsar(page.getByRole('banner').getByRole('button', { name: 'Probar', exact: true }));
  await pulsar(page.getByRole('dialog', { name: 'Probar estados' }).getByRole('button', { name: 'Tomás', pressed: false }));

  await expect(principal.getByRole('heading', { level: 1, name: 'Hola, Tomás' })).toBeVisible();
  await expect(marcador.locator('[data-marcador="racha-dias"]')).toHaveText('0');
  await expect(marcador).toContainText('Un paso de 3 min hoy enciende tu racha.');
  await expect(marcador).toContainText('Faltan 140 pts para el nivel 4');
});
