import { expect, test, type Locator, type Page } from '@playwright/test';
import { plan } from '../../src/data/roadmap';
import { IDS, rutas } from '../../src/domain/manifiesto';

/** Safari sólo recorre enlaces y botones con Opción+Tab; los demás navegadores, con Tab. */
function tab(page: Page) {
  return page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
}

async function hastaEnfocar(page: Page, control: Locator) {
  await expect(control).toBeVisible();
  for (let paso = 0; paso < 80; paso++) {
    if (await control.evaluate((nodo) => nodo === nodo.ownerDocument.activeElement)) return;
    await page.keyboard.press(tab(page));
  }
  await expect(control).toBeFocused();
}

async function activar(page: Page, control: Locator, tecla = 'Enter') {
  await hastaEnfocar(page, control);
  await page.keyboard.press(tecla);
}

test('el primer Tab permite saltar al contenido y deja el foco allí', async ({ page }) => {
  await page.goto(rutas.hoy());
  const salto = page.getByRole('link', { name: 'Saltar al contenido' });
  await page.keyboard.press(tab(page));
  await expect(salto).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#contenido$/);
  await expect(page.getByRole('main')).toBeFocused();
});

test('el menú da acceso al diálogo de sesión y Esc devuelve el foco', async ({ page, isMobile }) => {
  await page.goto(rutas.hoy());
  const principal = page.getByRole('main');
  if (isMobile) {
    const barra = page.getByRole('navigation', { name: 'Destinos principales' });
    await activar(page, barra.getByRole('link', { name: 'Menú', exact: true }));
    await expect(principal.getByRole('heading', { name: 'Menú', exact: true })).toBeVisible();
  } else {
    const menu = page.getByRole('complementary', { name: 'Menú principal' });
    await activar(page, menu.locator(`a[href="${rutas.perfil()}"]`));
    await activar(page, principal.getByRole('link', { name: 'Ajustes de la cuenta' }));
    await expect(principal.getByRole('heading', { name: 'Ajustes', exact: true })).toBeVisible();
  }

  await expect(principal.locator('[data-isla="sesion"]')).toHaveAttribute('data-montado', 'true');
  const cerrarSesion = principal.getByRole('button', { name: 'Cerrar sesión', exact: true });
  await activar(page, cerrarSesion);
  const dialogo = page.getByRole('dialog', { name: '¿Cerrar sesión?' });
  await expect(dialogo).toBeVisible();
  await expect(dialogo.getByRole('button', { name: isMobile ? 'Cancelar' : 'Seguir aquí' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(cerrarSesion).toBeFocused();

  if (isMobile) {
    const barra = page.getByRole('navigation', { name: 'Destinos principales' });
    await activar(page, barra.getByRole('link', { name: 'Hoy', exact: true }));
    await expect(principal.getByRole('heading', { level: 1, name: /^Hola, / })).toBeVisible();
  }
});

test('Buscar confirma con Enter la consulta escrita con teclado', async ({ page }) => {
  await page.goto(rutas.buscar());
  const buscar = page.locator('[data-isla="buscar"]');
  await expect(buscar).toHaveAttribute('data-montado', 'true');
  const consulta = buscar.getByRole('searchbox', { name: 'Buscar', exact: true });
  await hastaEnfocar(page, consulta);
  const historial = await page.evaluate(() => history.length);
  await page.keyboard.insertText('primera reunión');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => history.length)).toBe(historial + 1);
  await expect(consulta).toHaveValue('primera reunión');
  await expect(buscar.getByRole('link', { name: 'Cómo conseguir tu primera reunión sin parecer vendedor' })).toBeVisible();
});

test('el diálogo del golpe final encierra el foco en ambos sentidos', async ({ page }) => {
  const jefe = plan.jefes.find(({ id }) => id === IDS.jefe)!;
  await page.goto(rutas.jefe());
  const isla = page.locator('[data-isla="jefe"]');
  await expect(isla).toHaveAttribute('data-montado', 'true');
  const dialogo = page.getByRole('dialog', { name: 'Registra tu prueba' });
  for (const golpe of jefe.golpes.filter(({ estado, final }) => estado !== 'dado' && !final)) {
    await activar(page, isla.locator(`[data-golpe="${golpe.id}"]`));
    await expect(dialogo.getByRole('textbox', { name: 'Tu nota' })).toBeFocused();
    await page.keyboard.insertText('Propuse dos horarios y confirmamos la reunión por mensaje.');
    await activar(page, dialogo.getByRole('button', { name: 'Dar el golpe' }));
    await expect(dialogo).toBeHidden();
  }

  const final = jefe.golpes.find(({ final }) => final)!;
  const disparador = isla.locator(`[data-golpe="${final.id}"]`);
  await activar(page, disparador);
  const primero = dialogo.getByRole('textbox', { name: '¿Qué problema descubriste?' });
  const ultimo = dialogo.getByRole('button', { name: 'Dar el golpe' });
  await expect(primero).toBeFocused();
  await page.keyboard.press(`Shift+${tab(page)}`);
  await expect(ultimo).toBeFocused();
  await page.keyboard.press(tab(page));
  await expect(primero).toBeFocused();
  await page.keyboard.press(tab(page));
  await expect(dialogo.getByRole('textbox', { name: '¿Qué acordaron hacer después?' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(disparador).toBeFocused();
});

test('si la API está bloqueada, Buscar y Hoy ofrecen reintentar sin errores no capturados', async ({ page }) => {
  const errores: string[] = [];
  const peticiones: string[] = [];
  let bloqueada = true;
  page.on('pageerror', (error) => errores.push(error.message));
  await page.route('**/api/**', (route) => {
    peticiones.push(new URL(route.request().url()).pathname);
    return bloqueada ? route.abort() : route.continue();
  });

  for (const vista of [
    { ruta: rutas.buscar({ q: 'primera reunión' }), titulo: 'Buscar', api: '/api/contenidos/', region: 'resultados',
      recuperado: 'Cómo conseguir tu primera reunión sin parecer vendedor' },
    { ruta: rutas.hoy(), titulo: 'Hola, Camila', api: '/api/yo/hallazgo/', region: 'hallazgo', recuperado: 'Abrir fuente' },
  ]) {
    bloqueada = true;
    peticiones.length = 0;
    await page.goto(vista.ruta);
    const principal = page.getByRole('main');
    const panel = principal.locator(`[data-region="${vista.region}"]`);
    await expect(principal.getByRole('heading', { name: vista.titulo, exact: true })).toBeVisible();
    await expect(panel).toHaveAttribute('data-estado', 'error');
    await expect(panel.locator('[data-region="mensaje-error"]')).toHaveText(/No pudimos|Se interrumpió/);
    if (vista.region === 'hallazgo') {
      await expect(principal.getByRole('link', { name: 'Continuar', exact: true })).toBeVisible();
    }

    const reintentar = panel.getByRole('button', { name: 'Reintentar' });
    await activar(page, reintentar);
    await expect.poll(() => peticiones.filter((ruta) => ruta === vista.api).length).toBe(2);
    await expect(panel).toHaveAttribute('data-estado', 'error');

    bloqueada = false;
    await activar(page, reintentar);
    await expect(panel).toHaveAttribute('data-estado', 'lleno');
    await expect(panel.getByRole('link', { name: vista.recuperado, exact: true })).toBeVisible();
  }
  expect(errores).toEqual([]);
});
