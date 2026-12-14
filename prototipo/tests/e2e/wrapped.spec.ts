import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { plan } from '../../src/data/roadmap';
import { IDS, rutas } from '../../src/domain/manifiesto';

test('Wrapped avanza con botones, flechas y toques, y vuelve al inicio desde el resumen', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(rutas.wrapped());
  const carrusel = page.getByRole('region', { name: 'Wrapped 2026', exact: true });
  const tarjeta = carrusel.locator('[data-region="tarjeta"]:visible');
  const anuncio = carrusel.locator('[data-region="anuncio"]');
  const siguiente = carrusel.getByRole('button', { name: 'Siguiente', exact: true });
  const anterior = carrusel.getByRole('button', { name: 'Anterior', exact: true });
  await expect(carrusel).toHaveAttribute('aria-roledescription', 'carrusel');
  await expect(carrusel.locator('[data-region="tramo"]')).toHaveCount(5);
  await expect(tarjeta).toHaveCount(1);
  await expect(tarjeta.getByRole('heading')).toHaveText('El Imperio en 2026');
  await expect(anterior).toBeDisabled();

  await siguiente.click();
  await expect(tarjeta.getByRole('heading')).toHaveText('Tu personaje del Roadmap');
  await expect(anuncio).toHaveText('Tarjeta 2 de 5');
  await expect(tarjeta).toHaveAttribute('data-clase', 'mercenario');
  await expect(tarjeta.getByText('Agencia. Abres conversaciones para conseguir tus primeros clientes.')).toBeVisible();
  await siguiente.focus();
  await page.keyboard.press('ArrowRight');
  await expect(tarjeta.getByRole('heading')).toHaveText('Tu personalidad imperial');
  await expect(tarjeta.getByText('La Prospectora')).toBeVisible();
  await expect(siguiente).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(tarjeta.getByRole('heading')).toHaveText('Tu personaje del Roadmap');
  await anterior.click();
  await expect(tarjeta.getByRole('heading')).toHaveText('El Imperio en 2026');

  const caja = await tarjeta.boundingBox();
  if (!caja) throw new Error('La tarjeta activa debe tener un área visible');
  const derecha = { x: Math.round(caja.width * 0.9), y: 8 };
  const izquierda = { x: 8, y: 8 };
  if (hasTouch) await tarjeta.tap({ position: derecha });
  else await tarjeta.click({ position: derecha });
  await expect(tarjeta.getByRole('heading')).toHaveText('Tu personaje del Roadmap');
  if (hasTouch) await tarjeta.tap({ position: izquierda });
  else await tarjeta.click({ position: izquierda });
  await expect(tarjeta.getByRole('heading')).toHaveText('El Imperio en 2026');

  for (let i = 0; i < 3; i++) await siguiente.click();
  await expect(tarjeta.getByRole('heading')).toHaveText('Tu año en cifras');
  await expect(tarjeta.getByText('Top 43 %')).toBeVisible();
  await siguiente.click();
  const resumen = carrusel.getByRole('region', { name: 'Tu resumen de 2026' });
  await expect(resumen).toBeVisible();
  await expect(anuncio).toHaveText('Tarjeta 5 de 5');
  await expect(siguiente).toBeDisabled();
  await expect(resumen.getByRole('link', { name: 'Volver a Hoy', exact: true })).toHaveAttribute('href', rutas.hoy());
  await expect(carrusel.getByRole('link', { name: 'Cerrar Wrapped y volver a Hoy' })).toBeVisible();
  const repetir = resumen.getByRole('button', { name: 'Ver de nuevo' });
  await repetir.press('Enter');
  await expect(tarjeta.getByRole('heading')).toHaveText('El Imperio en 2026');
  await expect(siguiente).toBeFocused();
  await expect(anuncio).toHaveText('Tarjeta 1 de 5');
});

test('Wrapped pausa con espacio y al perder el foco, y respeta el movimiento reducido', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.clock.install();
  await page.addInitScript(() => {
    let conFoco = true;
    Object.defineProperty(document, 'hasFocus', { value: () => conFoco });
    window.addEventListener('prueba:salir', () => {
      conFoco = false;
      window.dispatchEvent(new Event('blur'));
    });
    window.addEventListener('prueba:volver', () => {
      conFoco = true;
      window.dispatchEvent(new Event('focus'));
    });
  });
  await page.goto(rutas.wrapped());
  const carrusel = page.getByRole('region', { name: 'Wrapped 2026', exact: true });
  const primera = carrusel.getByRole('heading', { name: 'El Imperio en 2026' });
  const segunda = carrusel.getByRole('heading', { name: 'Tu personaje del Roadmap' });
  const pausar = carrusel.getByRole('button', { name: 'Pausar', exact: true });
  const reanudar = carrusel.getByRole('button', { name: 'Reanudar', exact: true });
  await pausar.press('Space');
  await expect(reanudar).toBeFocused();
  await page.clock.runFor(7000);
  await expect(primera).toBeVisible();

  await reanudar.press('Space');
  await expect(pausar).toBeFocused();
  await page.clock.runFor(2000);
  await page.evaluate(() => window.dispatchEvent(new Event('prueba:salir')));
  await page.clock.runFor(7000);
  await expect(primera).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('prueba:volver')));
  await page.clock.runFor(5000);
  await expect(segunda).toBeVisible();
  await expect(carrusel.locator('[data-region="anuncio"]')).toBeEmpty();

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(reanudar).toBeDisabled();
  await page.clock.runFor(7000);
  await expect(segunda).toBeVisible();
});

test('Wrapped actualiza puntos y jefes en abierto cuando vences al jefe en otra pestaña', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(rutas.wrapped());
  const carrusel = page.getByRole('region', { name: 'Wrapped 2026', exact: true });
  await carrusel.getByRole('link', { name: 'Saltar al final' }).click();
  const resumen = carrusel.getByRole('region', { name: 'Tu resumen de 2026' });
  const puntos = resumen.locator('[data-wrapped-puntos]');
  const jefes = resumen.locator('[data-wrapped-jefes]');
  await expect(puntos).toHaveText('4.870 pts');
  await expect(jefes).toHaveText('1');

  const recorrido = await context.newPage();
  const principal = recorrido.getByRole('main');
  const mision = plan.misiones.find(({ id }) => id === IDS.misionEnCurso)!;
  const pendiente = mision.pasos.find(({ hecho }) => !hecho)!;
  const jefe = plan.jefes.find(({ id }) => id === IDS.jefe)!;
  await recorrido.goto(rutas.hoy());
  await principal.getByRole('link', { name: 'Continuar', exact: true }).click();
  await expect(principal.locator(`[data-mision="${mision.id}"]`)).toHaveAttribute('data-montado', 'true');
  await principal.getByRole('checkbox', { name: pendiente.texto, exact: true }).check();
  await principal.getByRole('link', { name: 'Enfrentar al jefe', exact: true }).click();
  const dialogo = principal.getByRole('dialog', { name: 'Registra tu prueba' });
  for (const golpe of jefe.golpes.filter(({ estado }) => estado !== 'dado')) {
    const fila = principal.getByRole('listitem').filter({ has: recorrido.getByRole('heading', { name: golpe.titulo, exact: true }) });
    await fila.getByRole('button', { name: 'Dar el golpe', exact: true }).click();
    if (golpe.final) {
      await dialogo.getByRole('textbox', { name: '¿Qué problema descubriste?' }).fill('Detecté solicitudes repetidas que retrasaban las respuestas.');
      await dialogo.getByRole('textbox', { name: '¿Qué acordaron hacer después?' }).fill('Acordamos revisar su volumen semanal.');
    } else {
      await dialogo.getByRole('textbox', { name: /^(Nota de evidencia|Tu nota)$/ }).fill('Acordamos revisar las solicitudes el lunes a las 17:00.');
    }
    await dialogo.getByRole('button', { name: 'Dar el golpe', exact: true }).click();
  }
  await expect(principal.getByRole('progressbar', { name: 'Vida del jefe' })).toHaveAttribute('aria-valuenow', '0');
  await expect(puntos).toHaveText('5.040 pts');
  await expect(jefes).toHaveText('2');
  await carrusel.getByRole('button', { name: 'Ver de nuevo' }).click();
  for (let i = 0; i < 3; i++) await carrusel.getByRole('button', { name: 'Siguiente', exact: true }).click();
  await expect(carrusel.locator('[data-tarjeta="ano"] [data-cifra="puntos"]')).toHaveText('5.040 pts');
  await expect(carrusel.locator('[data-tarjeta="ano"] [data-cifra="racha"]')).toHaveText('7');
});

test('Wrapped comparte la personalidad activa y el enlace limpio con el sistema', async ({ page }) => {
  await page.addInitScript((id) => {
    localStorage.setItem('osa:identidad', id);
    Object.defineProperty(navigator, 'share', {
      value: async (datos: ShareData) => { sessionStorage.setItem('prueba:compartido', JSON.stringify(datos)); },
    });
  }, IDS.otraIdentidad);
  await page.goto(`${rutas.wrapped()}?muestra=1`);
  await page.getByRole('link', { name: 'Saltar al final' }).click();
  await page.getByRole('button', { name: 'Compartir', exact: true }).press('Space');
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('prueba:compartido') ?? 'null'))).toEqual({
    title: 'Mi Wrapped Agéntico 2026',
    text: 'Soy El Explorador en el Imperio. ¿Y tú? Descubre el tuyo.',
    url: new URL(rutas.wrapped(), page.url()).href,
  });
});

test('Wrapped copia el enlace y anuncia Enlace copiado como respaldo', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      value: async () => { throw new DOMException('Prueba sin panel de compartir', 'NotAllowedError'); },
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (url: string) => { sessionStorage.setItem('prueba:copiado', url); } },
    });
  });
  await page.goto(rutas.wrapped());
  await page.getByRole('link', { name: 'Saltar al final' }).click();
  await page.getByRole('button', { name: 'Compartir', exact: true }).click();
  await expect(page.locator('[data-region="estado-compartir"]')).toHaveText('Enlace copiado');
  expect(await page.evaluate(() => sessionStorage.getItem('prueba:copiado'))).toBe(new URL(rutas.wrapped(), page.url()).href);
});

test('Wrapped respeta la cancelación de Compartir', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', {
      value: async () => { throw new DOMException('Compartir cancelado', 'AbortError'); },
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async () => { sessionStorage.setItem('prueba:copiado', 'sí'); } },
    });
  });
  await page.goto(rutas.wrapped());
  await page.getByRole('link', { name: 'Saltar al final' }).click();
  await page.getByRole('button', { name: 'Compartir', exact: true }).click();
  await expect(page.locator('[data-region="estado-compartir"]')).toBeEmpty();
  await expect(page.getByRole('textbox', { name: 'Enlace para compartir' })).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem('prueba:copiado'))).toBeNull();
});

test('Wrapped ofrece un enlace seleccionable si no hay panel de compartir ni portapapeles', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await page.goto(rutas.wrapped());
  await page.getByRole('link', { name: 'Saltar al final' }).click();
  const compartir = page.getByRole('button', { name: 'Compartir', exact: true });
  await compartir.press('Enter');
  const campo = page.getByRole('textbox', { name: 'Enlace para compartir' });
  await expect(campo).toHaveValue(new URL(rutas.wrapped(), page.url()).href);
  await expect(campo).toHaveAttribute('readonly', '');
  await campo.press('ArrowLeft');
  await expect(campo).toBeVisible();
});

test.describe('Wrapped sin JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('muestra las cinco tarjetas y permite seguir el enlace al resumen', async ({ page }) => {
    await page.goto(rutas.wrapped());
    const region = page.getByRole('region', { name: 'Wrapped 2026', exact: true });
    await expect(region.locator('[data-region="tarjeta"]:visible')).toHaveCount(5);
    await expect(region.getByRole('group', { name: 'Controles del recorrido' })).toBeHidden();
    await region.getByRole('link', { name: 'Saltar al final' }).click();
    await expect(page).toHaveURL(/#final$/);
    await expect(region.getByRole('link', { name: 'Volver a Hoy', exact: true })).toBeVisible();
  });
});

test('Wrapped cabe en pantalla y pasa axe en las cinco tarjetas', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(rutas.wrapped());
  const carrusel = page.getByRole('region', { name: 'Wrapped 2026', exact: true });
  await expect(carrusel).toHaveAttribute('aria-roledescription', 'carrusel');
  for (let paso = 0; paso < 5; paso++) {
    if (paso > 0) await carrusel.getByRole('button', { name: 'Siguiente', exact: true }).click();
    await expect(carrusel.getByRole('heading', { name: 'Wrapped 2026', level: 1 })).toBeVisible();
    const tamanos = isMobile ? [{ width: 320, height: 640 }, { width: 390, height: 844 }]
      : [{ width: 1280, height: 650 }, { width: 1920, height: 1080 }];
    for (const { width, height } of tamanos) {
      await page.setViewportSize({ width, height });
      const { ancho, alto, vista } = await page.evaluate(async () => {
        await document.fonts.ready;
        return { ancho: document.documentElement.scrollWidth, alto: document.documentElement.scrollHeight, vista: document.documentElement.clientWidth };
      });
      expect(ancho).toBeLessThanOrEqual(vista);
      if (!isMobile) expect(alto).toBeLessThanOrEqual(height + 8);
    }
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(violations.filter(({ impact }) => impact === 'serious' || impact === 'critical')).toEqual([]);
  }
});
