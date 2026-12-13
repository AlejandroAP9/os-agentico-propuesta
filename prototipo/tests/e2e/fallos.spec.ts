import { expect, test, type Locator, type Page } from '@playwright/test';
import { IDS, rutas } from '../../src/domain/manifiesto';

async function pulsar(control: Locator) {
  await control.page().waitForLoadState('domcontentloaded');
  await expect(control).toBeVisible();
  await control.click();
}

async function preguntar(page: Page, escenario: 'ia-falla' | 'ia-corte') {
  await page.goto(`${rutas.conversacion('nueva')}?escenario=${escenario}`);
  const conversacion = page.getByRole('main').locator('[data-isla="conversacion"]');
  await expect(conversacion).toHaveAttribute('data-montado', 'true');
  await conversacion.getByRole('textbox', { name: 'Tu pregunta para BenjaBot' }).fill('primera reunión');
  await pulsar(conversacion.getByRole('button', { name: 'Enviar pregunta' }));
  return conversacion;
}

test('BenjaBot muestra el fallo inicial y responde al reintentar el mismo turno', async ({ page }) => {
  const conversacion = await preguntar(page, 'ia-falla');
  const alerta = conversacion.locator('[data-region="error"]');
  await expect(alerta).toBeVisible();
  await expect(alerta).toHaveText('No pudimos responder tu pregunta. Puedes volver a intentarlo.');

  const reintentar = conversacion.getByRole('button', { name: 'Reintentar', exact: true });
  await pulsar(reintentar);
  await expect(conversacion.getByRole('status').filter({ hasText: 'BenjaBot terminó de responder.' })).toBeVisible();
  await expect(alerta).toBeHidden();
  await expect(reintentar).toBeHidden();
  await expect(conversacion.locator('[data-region="pregunta"]')).toHaveText(['primera reunión']);
  await expect(conversacion.locator('[data-region="fuentes"]').getByRole('link', {
    name: /Cómo conseguir tu primera reunión sin parecer vendedor/,
  })).toBeVisible();
});

test('BenjaBot conserva el texto parcial cuando se corta la respuesta y ofrece reintentar', async ({ page }) => {
  const conversacion = await preguntar(page, 'ia-corte');
  const alerta = conversacion.getByRole('alert');
  await expect(alerta).toBeVisible();
  await expect(alerta).toHaveText('La respuesta se interrumpió. Puedes volver a intentarlo.');

  const respuesta = conversacion.locator('[data-region="respuesta"]');
  await expect(respuesta).toBeVisible();
  await expect(respuesta).toContainText('Encontré material que puedes revisar para avanzar con tu pregunta.');
  await expect(respuesta).not.toContainText('Abre una de las fuentes para ver el detalle');
  await expect(conversacion.getByRole('button', { name: 'Reintentar', exact: true })).toBeVisible();
});

test('Guardar conserva el estado ante un fallo y confirma el segundo intento', async ({ page }) => {
  await page.goto(`${rutas.fuente(IDS.fuenteHallazgo)}?escenario=error-guardado`);
  const isla = page.getByRole('main').locator('[data-isla="guardar"]');
  await expect(isla).toHaveAttribute('data-montado', 'true');

  const guardar = isla.getByRole('button', { name: 'Guardar', exact: true });
  const aviso = isla.getByRole('status');
  await expect(guardar).toHaveAttribute('aria-pressed', 'false');
  await pulsar(guardar);
  await expect(aviso).toBeVisible();
  await expect(aviso).toHaveText('No pudimos guardar. Tu lista quedó como estaba. Toca de nuevo para reintentar.');
  await expect(guardar).toHaveAttribute('aria-pressed', 'false');

  await pulsar(guardar);
  await expect(aviso).toHaveText('Guardado en Mis cosas.');
  await expect(isla.getByRole('button', { name: 'Guardado', exact: true })).toHaveAttribute('aria-pressed', 'true');
});

test('Hoy aísla el error del hallazgo y permite abrir la sesión en vivo', async ({ page }) => {
  await page.goto(`${rutas.hoy()}?escenario=error-region`);
  const principal = page.getByRole('main');
  const hallazgo = principal.locator('[data-isla="hallazgo"]');
  await expect(hallazgo).toHaveAttribute('data-montado', 'true');
  await expect(hallazgo).toHaveAttribute('data-estado', 'error');
  // El mensaje se ve una sola vez; el aviso de estado lo anuncia a lectores de pantalla sin repetirlo en pantalla.
  await expect(hallazgo.locator('[data-region="mensaje-error"]')).toHaveText(/^No pudimos traer lo que encontró BenjaBot/);
  await expect(hallazgo.locator('[data-region="aviso"]')).toHaveClass(/solo-lectores/);
  await expect(hallazgo.getByRole('button', { name: 'Reintentar', exact: true })).toBeVisible();
  await expect(hallazgo.getByRole('link', { name: 'Abrir fuente' })).toBeHidden();
  await expect(principal.getByRole('link', { name: 'Continuar', exact: true })).toBeVisible();

  await pulsar(principal.getByRole('link', { name: 'Entrar', exact: true }));
  await expect(page).toHaveURL(new RegExp(rutas.sesion(IDS.sesionEnVivo)));
  await expect(principal.getByRole('button', { name: 'Entrar a la sala de muestra' })).toBeVisible();
});

test('Buscar presenta una búsqueda vacía sin mostrar un error', async ({ page }) => {
  await page.goto(`${rutas.buscar()}?escenario=vacio`);
  const buscar = page.getByRole('main').locator('[data-isla="buscar"]');
  await expect(buscar).toHaveAttribute('data-montado', 'true');

  await buscar.getByRole('searchbox', { name: 'Buscar', exact: true }).fill('primera reunión');
  await pulsar(buscar.getByRole('search').getByRole('button', { name: 'Buscar', exact: true }));
  const resultados = buscar.getByRole('region', { name: 'Resultados' });
  await expect(resultados).toHaveAttribute('data-estado', 'vacio');
  await expect(resultados.getByText('No hay coincidencias', { exact: true })).toBeVisible();
  await expect(resultados.getByText('No pudimos buscar', { exact: true })).toBeHidden();
  await expect(resultados.getByRole('button', { name: 'Reintentar', exact: true })).toBeHidden();
});
