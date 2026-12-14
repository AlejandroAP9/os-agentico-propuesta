import { expect, test, type Locator, type Page } from '@playwright/test';
import { rutas } from '../../src/domain/manifiesto';

/**
 * Pruebas de navegador de los casos de «Qué resolví» que sólo se pueden demostrar con la demo abierta:
 * direcciones y Atrás, marco único, cabecera, barra inferior, zonas táctiles, desbordes, entrada y salida.
 * Cada título lo cita src/components/propuesta/problemas.ts y lo verifica tests/contratos/trazabilidad.test.ts.
 */

async function pulsar(control: Locator) {
  await control.page().waitForLoadState('domcontentloaded');
  await expect(control).toBeVisible();
  await control.click();
}

const SECCIONES = [
  rutas.hoy(),
  rutas.buscar(),
  rutas.roadmap({ semana: 2 }),
  rutas.comunidad(),
  rutas.ranking(),
  rutas.radar(),
  rutas.sesiones(),
  rutas.misCosas(),
  rutas.beneficios(),
  rutas.perfil(),
  rutas.menu(),
];

async function sinDesbordeLateral(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
}

test('La semana 2 abre igual desde su dirección en otra pestaña y Atrás vuelve a ella', async ({ page, context }) => {
  await page.goto(rutas.roadmap({ semana: 2 }));
  const titulo = page.getByRole('heading', { name: 'Misiones de la semana 2' });
  await expect(titulo).toBeVisible();
  const direccion = page.url();

  const otra = await context.newPage();
  await otra.goto(direccion);
  await expect(otra.getByRole('heading', { name: 'Misiones de la semana 2' })).toBeVisible();
  await otra.close();

  await page.goto(rutas.ranking());
  await expect(page).toHaveURL((u) => u.pathname === new URL(rutas.ranking(), u).pathname);
  await page.goBack();
  await expect(page).toHaveURL(direccion);
  await expect(titulo).toBeVisible();
});

test('Atrás conserva la consulta escrita sin Enter antes de cambiar el filtro', async ({ page }) => {
  const q = 'primera reunión';
  await page.goto(rutas.buscar());
  const buscar = page.locator('[data-isla="buscar"]');
  await expect(buscar).toHaveAttribute('data-montado', 'true');
  const consulta = buscar.getByRole('searchbox', { name: 'Buscar', exact: true });
  const videos = buscar.getByRole('button', { name: /^Videos/ });
  await consulta.fill(q);
  await pulsar(videos);
  await expect(page).toHaveURL(new RegExp(`${rutas.buscar()}\\?q=.+&tipo=video$`));
  await expect(videos).toHaveAttribute('aria-pressed', 'true');

  await page.goBack();
  await expect(page).toHaveURL((url) =>
    url.pathname === rutas.buscar() && url.searchParams.get('q') === q && !url.searchParams.has('tipo'));
  await expect(consulta).toHaveValue(q);
  await expect(buscar.getByRole('button', { name: 'Todo', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(buscar.getByRole('link', { name: 'Recordatorio respetuoso antes de una primera reunión' })).toBeVisible();
});

test('Volver a los resultados recupera la tercera tanda y el desplazamiento', async ({ page }) => {
  await page.goto(rutas.buscar({ q: 'para' }));
  const principal = page.getByRole('main');
  const filas = principal.locator('[data-region="lista"] > li');
  const verMas = principal.getByRole('button', { name: 'Ver más resultados' });
  await expect(filas).toHaveCount(10);
  await pulsar(verMas);
  await expect(filas).toHaveCount(20);
  await pulsar(verMas);
  await expect(filas.nth(20)).toBeVisible();
  const cantidad = await filas.count();
  const fuente = filas.nth(20).getByRole('link');
  await page.evaluate(() => document.fonts.ready);
  const posicion = await fuente.evaluate((elemento) => {
    elemento.scrollIntoView({ block: 'center', behavior: 'instant' });
    return window.scrollY;
  });
  expect(posicion).toBeGreaterThan(0);
  await pulsar(fuente);
  await pulsar(principal.getByRole('link', { name: 'Volver a los resultados' }));

  await expect(page).toHaveURL((url) => url.pathname === rutas.buscar() && url.searchParams.get('q') === 'para');
  await expect(filas).toHaveCount(cantidad);
  await expect.poll(() => page.evaluate((y) => Math.abs(window.scrollY - y), posicion)).toBeLessThanOrEqual(8);
  await expect(fuente).toBeInViewport();
});

test('Desde el Ranking, el perfil de otro miembro abre dentro del mismo OS', async ({ page }) => {
  await page.goto(rutas.ranking());
  const primero = page.getByRole('main').locator('a[data-region="enlace"]').first();
  const nombre = (await primero.textContent())?.trim() ?? '';
  await pulsar(primero);
  await expect(page).toHaveURL(/\/demo\/miembros\/[^/]+\/$/);
  await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toContainText(nombre);
  // El mismo marco: la navegación principal del OS sigue ahí, no una interfaz aparte.
  await expect(
    page.getByRole('navigation', { name: 'Destinos principales' }).or(page.getByRole('navigation', { name: 'Secciones' })).first(),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: /Mi perfil/ })).toBeAttached();
});

test('El avatar de la cabecera abre Mi perfil y la marca vuelve a Hoy', async ({ page }) => {
  await page.goto(rutas.buscar());
  // En celular la marca va en la cabecera; en compu, arriba del menú lateral.
  const marca = page.getByRole('link', { name: 'OS Agéntico' }).locator('visible=true').first();
  await expect(marca).toBeVisible();
  await pulsar(page.getByRole('banner').getByRole('link', { name: /Mi perfil/ }));
  await expect(page).toHaveURL(new RegExp(`${rutas.perfil()}$`));
  await page.goto(rutas.buscar());
  await pulsar(page.getByRole('link', { name: 'OS Agéntico' }).locator('visible=true').first());
  await expect(page).toHaveURL(new RegExp(`${rutas.hoy()}$`));
});

test('La franja En vivo acompaña a las demás secciones y lleva a la sesión', async ({ page }) => {
  for (const ruta of [rutas.buscar(), rutas.roadmap({ semana: 2 }), rutas.comunidad(), rutas.perfil()]) {
    await page.goto(ruta);
    const franja = page.locator('a.franja');
    await expect(franja, `franja en ${ruta}`).toBeVisible();
    await expect(franja).toContainText('En vivo');
  }
  await pulsar(page.locator('a.franja'));
  await expect(page).toHaveURL(/\/demo\/sesiones\/[^/]+\/$/);
});

test('En celular la barra inferior tiene cinco destinos con zonas táctiles de 44 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'La barra inferior es del celular');
  await page.goto(rutas.hoy());
  const destinos = page.getByRole('navigation', { name: 'Destinos principales' }).getByRole('link');
  await expect(destinos).toHaveCount(5);
  for (const destino of await destinos.all()) {
    const caja = await destino.boundingBox();
    expect(caja, 'cada destino se ve').not.toBeNull();
    expect(caja!.width).toBeGreaterThanOrEqual(44);
    expect(caja!.height).toBeGreaterThanOrEqual(44);
    const texto = await destino.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const etiqueta = el.querySelector(':scope > span:not(.barra__joya):not([aria-hidden])');
      const s = etiqueta?.getBoundingClientRect();
      return { dentro: !!s && s.left >= r.left - 1 && s.right <= r.right + 1, nombre: etiqueta?.textContent ?? '' };
    });
    expect(texto.dentro, `«${texto.nombre}» cabe en su destino`).toBe(true);
  }
});

test('En celular ninguna sección se desplaza de lado y los controles miden al menos 24 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Medición a 390 px');
  const fallas: string[] = [];
  for (const ruta of SECCIONES) {
    await page.goto(ruta);
    await page.evaluate(() => document.fonts.ready);
    if (!(await sinDesbordeLateral(page))) fallas.push(`${ruta}: desborde lateral`);
    const chicos = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('main a, main button, main input, main select, nav a')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const visible = r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
          // Los enlaces dentro de un párrafo quedan exentos (WCAG 2.5.8, excepción «en línea»).
          const enLinea = el.tagName === 'A' && getComputedStyle(el).display === 'inline';
          // Una casilla dentro de su etiqueta se toca por toda la etiqueta: se mide la etiqueta.
          const etiqueta = el.tagName === 'INPUT' ? el.closest('label')?.getBoundingClientRect() : undefined;
          const zona = etiqueta ?? r;
          return visible && !enLinea && (zona.width < 24 || zona.height < 24);
        })
        .map((el) => `${el.tagName.toLowerCase()}.${el.className} ${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)} ${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)}`),
    );
    if (chicos.length) fallas.push(`${ruta}: ${chicos.join(', ')}`);
  }
  expect(fallas, fallas.join('\n')).toEqual([]);
});

test('En celular Hoy y el Roadmap muestran la misión en la primera pantalla', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Primera pantalla del celular');
  const alto = page.viewportSize()!.height;
  await page.goto(rutas.hoy());
  const tituloHoy = page.getByRole('main').getByRole('heading', { name: 'Abre conversación con cinco prospectos' }).first();
  await expect(tituloHoy).toBeVisible();
  expect((await tituloHoy.boundingBox())!.y).toBeLessThan(alto);
  await page.goto(rutas.roadmap({ semana: 2 }));
  const continuar = page.getByRole('main').getByRole('button', { name: 'Continuar' }).or(
    page.getByRole('main').getByRole('link', { name: 'Continuar' }),
  ).first();
  await expect(continuar).toBeVisible();
  const caja = (await continuar.boundingBox())!;
  expect(caja.y + caja.height).toBeLessThanOrEqual(alto);
});

test('La entrada nombra el OS, explica para qué sirve y entra con la cuenta de muestra', async ({ page }) => {
  await page.goto(rutas.ingresar());
  await expect(page.getByRole('heading', { level: 1, name: 'Inicia sesión' })).toBeVisible();
  await expect(page.getByText('OS Agéntico').first()).toBeVisible();
  expect(await sinDesbordeLateral(page)).toBe(true);
  await page.goto(rutas.primeraVez());
  await expect(page.getByText('Roadmap', { exact: false }).first()).toBeVisible();
  expect(await sinDesbordeLateral(page)).toBe(true);
  await page.goto(rutas.ingresar());
  await pulsar(page.locator('[data-action="entrar-demo"]').first());
  await expect(page).toHaveURL(new RegExp(`${rutas.hoy()}`));
  await expect(page.getByRole('heading', { level: 1, name: /^Hola, / })).toBeVisible();
});

test('Después de cerrar sesión, otra pestaña y Atrás llevan a la entrada', async ({ page, context }) => {
  await page.goto(rutas.perfil());
  await page.goto(rutas.menu());
  await pulsar(page.getByRole('main').locator('[data-action="cerrar-sesion"]').first());
  await pulsar(page.locator('[data-action="confirmar-salida"]').first());
  await expect(page).toHaveURL(new RegExp(`${rutas.ingresar()}$`));

  const otra = await context.newPage();
  await otra.goto(rutas.perfil());
  await expect(otra).toHaveURL(new RegExp(`${rutas.ingresar()}$`));
  await otra.close();

  await page.goBack();
  await expect(page).toHaveURL(new RegExp(`${rutas.ingresar()}$`));
});

test('Regenerar plan abre un diálogo que se puede cancelar sin perder la semana', async ({ page }) => {
  await page.goto(rutas.roadmap({ semana: 2 }));
  await pulsar(page.getByRole('button', { name: 'Regenerar plan' }));
  const dialogo = page.getByRole('dialog');
  await expect(dialogo).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialogo).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Misiones de la semana 2' })).toBeVisible();
});

test('En compu el menú lateral no repite la lista de sesiones', async ({ page, isMobile }) => {
  test.skip(isMobile, 'El menú lateral es de compu');
  await page.goto(rutas.buscar());
  const lateral = page.getByRole('navigation', { name: 'Secciones' });
  await expect(lateral).toBeVisible();
  await expect(lateral.getByRole('link', { name: 'Sesiones' })).toHaveCount(1);
  await expect(lateral).not.toContainText('Soporte en vivo');
});

test('Con «reducir movimiento» no queda ninguna animación corriendo en Hoy ni en el jefe', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const ruta of [rutas.hoy(), rutas.jefe(2)]) {
    await page.goto(ruta);
    await page.waitForTimeout(400);
    const corriendo = await page.evaluate(() =>
      document.getAnimations().filter((a) => a.playState === 'running' && Number(a.effect?.getTiming().duration ?? 0) > 50).length,
    );
    expect(corriendo, `animaciones en ${ruta}`).toBe(0);
  }
});

test('En una cuenta nueva los primeros pasos se marcan solos al hacerlos', async ({ page }) => {
  await page.goto(`${rutas.hoy()}?escenario=primera-vez`);
  const pasos = page.locator('[data-hoy-primeros-pasos]');
  await expect(pasos).toBeVisible();
  await expect(pasos.locator('[data-region="cuenta"]')).toContainText('0 de 3');
  // Sin plan propio, el Roadmap ofrece el plan de ejemplo; abrirlo cuenta como el tercer paso.
  await page.goto(rutas.roadmap());
  await expect(page.getByRole('heading', { level: 1, name: 'Todavía no tienes un plan' })).toBeVisible();
  const ejemplo = page.getByRole('main').locator('a[href*="ejemplo=1"]').first();
  await pulsar(ejemplo);
  await expect(page).toHaveURL(/ejemplo=1/);
  await page.waitForLoadState('networkidle');
  await page.goto(`${rutas.hoy()}?escenario=primera-vez`);
  await expect(pasos.locator('[data-primer-paso="pp-roadmap"]')).toHaveAttribute('data-hecho', 'true');
  await expect(pasos.locator('[data-region="cuenta"]')).toContainText('1 de 3');
});

test('El aviso del Wrapped se cierra y no vuelve al navegar', async ({ page }) => {
  await page.goto(`${rutas.hoy()}?escenario=antes-del-vivo`);
  const aviso = page.locator('[data-region="aviso-wrapped"]');
  await expect(aviso).toBeVisible();
  await pulsar(page.getByRole('button', { name: 'Cerrar aviso de Wrapped' }));
  await expect(aviso).toBeHidden();
  await page.goto(rutas.buscar());
  await page.goto(`${rutas.hoy()}?escenario=antes-del-vivo`);
  await expect(page.getByRole('heading', { level: 1, name: /^Hola, / })).toBeVisible();
  await expect(aviso).toBeHidden();
});

test('En la cabecera del celular nada se pisa, de 360 a 430 px', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Cabecera del celular');
  for (const ancho of [360, 390, 430]) {
    await page.setViewportSize({ width: ancho, height: 844 });
    await page.goto(rutas.hoy());
    await page.evaluate(() => document.fonts.ready);
    const cajas = await page.locator('.cabecera').evaluate((cabecera) => {
      const piezas = [
        cabecera.querySelector('.marca--cabecera'),
        cabecera.querySelector('.cabecera__sesiones'),
        cabecera.querySelector('.probar:not([hidden])'),
        cabecera.querySelector('.cabecera__racha'),
        cabecera.querySelector('.cabecera__perfil'),
      ].filter((el): el is Element => Boolean(el));
      // Se mide lo que se ve: el texto y los íconos de cada pieza, no su zona táctil.
      return piezas.map((pieza) => {
        const r = document.createRange();
        r.selectNodeContents(pieza);
        const { left, right } = r.getBoundingClientRect();
        return { nombre: pieza.className, left, right };
      });
    });
    // Entre la marca y lo demás se exigen 16 px: en un iPhone real el texto sale más ancho que en el navegador de prueba.
    for (let i = 1; i < cajas.length; i++) {
      const aire = i === 1 ? 16 : 0;
      expect(cajas[i]!.left, `${ancho} px: ${cajas[i - 1]!.nombre} y ${cajas[i]!.nombre}`).toBeGreaterThanOrEqual(cajas[i - 1]!.right + aire);
    }
  }
});
