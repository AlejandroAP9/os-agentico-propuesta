import { expect, test } from '@playwright/test';
import { plan } from '../../src/data/roadmap';
import { IDS, rutas } from '../../src/domain/manifiesto';

test('Tomás conserva su identidad y sus cifras al recorrer la demo', async ({ page }) => {
  const nombre = 'Tomás Riquelme';
  const nivel = 'Nivel 3, Recluta';
  const meta = 'Faltan 140 pts para el nivel 4';
  const principal = page.getByRole('main');
  const cabecera = page.getByRole('banner');
  const marcador = page.locator('#marcador-detalle');

  await page.goto(`${rutas.hoy()}?muestra=1#contenido`);
  await page.waitForLoadState('domcontentloaded');
  await cabecera.getByRole('button', { name: 'Probar', exact: true }).click();
  await page.getByRole('dialog', { name: 'Probar estados' }).getByRole('button', { name: 'Tomás', pressed: false }).click();
  await expect(principal.getByRole('heading', { level: 1, name: 'Hola, Tomás' })).toBeVisible();
  await expect(cabecera.locator('.cabecera__perfil [data-avatar-demo]:not([hidden])')).toHaveText('TR');
  await expect(marcador.locator('[data-marcador="racha-dias"]')).toHaveText('0');
  await expect(marcador.locator('[data-marcador="nivel"]')).toHaveText(nivel);
  await expect(marcador.locator('[data-marcador="meta"]')).toHaveText(meta);

  await page.goto(rutas.menu());
  const perfilMenu = principal.locator('[data-menu-perfil]');
  const avatarMenu = perfilMenu.getByRole('img', { name: `${nombre}, nivel 3` });
  await expect(avatarMenu).toBeVisible();
  await expect(avatarMenu.locator('.avatar__iniciales')).toHaveText('TR');
  await expect(perfilMenu.locator('[data-menu-nombre]')).toHaveText(nombre);
  await expect(perfilMenu.locator('[data-marcador="nivel"]')).toHaveText(nivel);
  await expect(perfilMenu.locator('[data-menu-puntos]')).toHaveText('860 pts');
  await expect(perfilMenu.locator('[data-marcador="meta"]')).toHaveText(meta);

  await principal.getByRole('link', { name: /^Comunidad/ }).click();
  const filaComunidad = principal.locator('[data-comunidad-tu-fila]');
  await expect(filaComunidad.getByRole('link', { name: nombre })).toBeVisible();
  await expect(filaComunidad.locator('[data-comunidad-puesto]')).toHaveText('434.º');
  await expect(filaComunidad.locator('[data-comunidad-puntos]')).toHaveText('860 pts');
  await expect(cabecera.getByRole('button', { name: /Nivel 3, Recluta/ })).toBeVisible();

  await filaComunidad.getByRole('link', { name: nombre }).click();
  await expect(principal.getByRole('heading', { level: 1, name: nombre })).toBeVisible();
  await expect(principal.getByRole('heading', { name: 'Nivel 3 Recluta' })).toBeVisible();
  await expect(principal.locator('.nivel__puntos')).toHaveText('860 pts');
  await expect(principal.locator('.nivel__meta')).toHaveText(meta);
  await expect(principal.locator('[data-perfil-puesto]')).toHaveText('434.º');

  await principal.getByRole('link', { name: 'Wrapped 2026', exact: true }).click();
  await principal.getByRole('link', { name: 'Saltar al final' }).click();
  const resumen = principal.getByRole('region', { name: 'Tu resumen de 2026' });
  await expect(resumen.getByText(nombre, { exact: true })).toBeVisible();
  await expect(resumen.locator('[data-cifra="nivel"]')).toHaveText(nivel);
  await expect(resumen.locator('[data-wrapped-puntos]')).toHaveText('860 pts');
  await expect(resumen.locator('[data-cifra="top"]')).toHaveText('Top 87 %');
  await expect(resumen.locator('[data-cifra="personalidad"]')).toHaveText('El Explorador');
  await expect(resumen.locator('[data-wrapped-misiones]')).toHaveText('0');
  await expect(resumen.locator('[data-wrapped-jefes]')).toHaveText('0');
});

test('La cabecera, Menú, Perfil, Comunidad y Ranking reflejan el progreso tras vencer al jefe', async ({ page }) => {
  const mision = plan.misiones.find(({ id }) => id === IDS.misionEnCurso)!;
  const paso = mision.pasos.find(({ hecho }) => !hecho)!;
  const jefe = plan.jefes.find(({ id }) => id === IDS.jefe)!;
  const principal = page.getByRole('main');
  const metaCabecera = page.locator('#marcador-detalle [data-marcador="meta"]');
  const metaFinal = 'Faltan 460 pts para el nivel 7';
  const puntosFinales = '5.040 pts';

  await page.goto(rutas.hoy());
  await principal.getByRole('link', { name: 'Continuar', exact: true }).click();
  await expect(principal.locator(`[data-mision="${mision.id}"]`)).toHaveAttribute('data-montado', 'true');
  await principal.getByRole('checkbox', { name: paso.texto, exact: true }).check();
  await expect(metaCabecera).toHaveText('Faltan 580 pts para el nivel 7');

  await principal.getByRole('link', { name: 'Enfrentar al jefe', exact: true }).click();
  await page.waitForLoadState('domcontentloaded');
  const dialogo = principal.getByRole('dialog', { name: 'Registra tu prueba' });
  for (const golpe of jefe.golpes.filter(({ estado }) => estado !== 'dado')) {
    const fila = principal.getByRole('listitem').filter({ has: page.getByRole('heading', { name: golpe.titulo, exact: true }) });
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
  await expect(metaCabecera).toHaveText(metaFinal);

  await page.goto(rutas.menu());
  await expect(metaCabecera).toHaveText(metaFinal);
  await expect(principal.locator('[data-menu-perfil] [data-marcador="meta"]')).toHaveText(metaFinal);
  await expect(principal.locator('[data-menu-puntos]')).toHaveText(puntosFinales);

  await principal.locator('[data-menu-perfil]').click();
  await expect(metaCabecera).toHaveText(metaFinal);
  await expect(principal.locator('.nivel__meta')).toHaveText(metaFinal);
  await expect(principal.locator('.nivel__puntos')).toHaveText(puntosFinales);

  await page.goto(rutas.comunidad());
  await expect(principal.locator('[data-comunidad-puntos]')).toHaveText(puntosFinales);
  await principal.getByRole('link', { name: 'Ver el ranking' }).click();
  const ranking = principal.locator('[data-region="tu-fila"]');
  await expect(ranking.locator('[data-region="puntos"]')).toHaveText(puntosFinales);
});

test('Cuenta nueva empieza sin historial en Hoy, Perfil, Buscar, Menú, Comunidad, Ranking y Wrapped', async ({ page, isMobile }) => {
  await page.goto(`${rutas.hoy()}?muestra=1`);
  const cabecera = page.getByRole('banner');
  const principal = page.getByRole('main');
  const marcador = page.locator('#marcador-detalle');
  await cabecera.getByRole('button', { name: 'Probar', exact: true }).click();
  await page.getByRole('dialog', { name: 'Probar estados' }).getByRole('button', { name: 'Cuenta nueva' }).click();
  await expect(principal.locator('[data-hoy-primeros-pasos] [data-region="cuenta"]')).toContainText('0 de 3');
  await expect(cabecera.getByRole('button', { name: /^Racha de 0 días seguidos\. Nivel 1\./ })).toBeVisible();
  await expect(marcador.locator('[data-marcador="progreso"]')).toHaveAttribute('aria-valuetext', '0 pts');
  const pie = page.getByRole('complementary', { name: 'Menú principal' });
  if (!isMobile) await expect(pie.locator('[data-progreso-nivel]')).toHaveText('Nivel 1');

  await cabecera.getByRole('link', { name: /Mi perfil/ }).click();
  await expect(principal.getByRole('heading', { name: 'Nivel 1', exact: true })).toBeVisible();
  await expect(principal.locator('.nivel__puntos')).toHaveText('0 pts');
  await expect(principal.locator('[data-perfil-racha]')).toHaveText('0 días');
  await expect(principal.locator('[data-perfil-mejor]')).toHaveText('0 días');
  await expect(principal.locator('[data-perfil-puesto]')).toHaveText('Aún sin puesto');
  await expect(principal.getByText('Todavía no tienes insignias.')).toBeVisible();
  await expect(principal.locator('[data-perfil-insignias]')).toBeHidden();

  await page.goto(rutas.buscar());
  await expect(principal.getByRole('region', { name: 'Para tu misión en curso' })).toBeHidden();
  const conversaciones = principal.getByRole('complementary', { name: 'Tus conversaciones' });
  await expect(conversaciones.getByText('Cuando le preguntes algo a BenjaBot', { exact: false })).toBeVisible();
  await expect(conversaciones.getByRole('link')).toHaveText(['Nueva']);

  if (isMobile) {
    await page.getByRole('navigation', { name: 'Destinos principales' }).getByRole('link', { name: 'Menú', exact: true }).click();
  } else {
    await page.goto(rutas.menu());
  }
  const perfilMenu = principal.locator('[data-menu-perfil]');
  await expect(perfilMenu.locator('[data-marcador="nivel"]')).toHaveText('Nivel 1');
  await expect(perfilMenu.locator('[data-menu-puntos]')).toHaveText('0 pts');
  await expect(cabecera.locator('[data-marcador="racha-dias"]')).toHaveText('0');

  await principal.getByRole('link', { name: /^Comunidad/ }).click();
  await expect(principal.locator('[data-comunidad-puesto]')).toHaveText('Aún sin puesto');
  await expect(principal.locator('[data-comunidad-puntos]')).toHaveText('0 pts');
  await principal.getByRole('link', { name: 'Ver el ranking' }).click();
  const fila = principal.locator('[data-region="tu-fila"]');
  await expect(fila.locator('[data-region="puesto"]')).toHaveText('Aún sin puesto');
  await expect(fila.locator('[data-region="puntos"]')).toHaveText('0 pts');

  await page.goto(rutas.wrapped());
  await principal.getByRole('link', { name: 'Saltar al final' }).click();
  const resumen = principal.getByRole('region', { name: 'Tu resumen de 2026' });
  await expect(resumen.locator('[data-cifra="nombre"]')).toHaveText('Cuenta nueva');
  await expect(resumen.locator('[data-cifra="personalidad"]')).toHaveText('El Recién Llegado');
  await expect(resumen.locator('[data-cifra="top"]')).toHaveText('Aún sin puesto');
});
