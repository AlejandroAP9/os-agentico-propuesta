import { expect, test, type Locator } from '@playwright/test';
import { plan } from '../../src/data/roadmap';
import { IDS, rutas } from '../../src/domain/manifiesto';
import { rutaConversacion } from '../../src/interactions/enlaces';

async function pulsar(control: Locator) {
  // Las islas son módulos: corren antes de DOMContentLoaded. Esperarlo evita tocar un botón aún sin su lógica.
  await control.page().waitForLoadState('domcontentloaded');
  await expect(control).toBeVisible();
  await control.click();
}

test('El modelo elegido se recuerda sólo en su hilo y para su identidad', async ({ page }) => {
  const primero = rutaConversacion('nueva', 'h-0123456789ab');
  const segundo = rutaConversacion('nueva', 'h-abcdef012345');
  const principal = page.getByRole('main');
  const modelo = principal.locator('[data-modelo-actual]');
  await page.goto(primero);
  await pulsar(principal.locator('.modelo__resumen'));
  await principal.getByRole('radio', { name: /Fable 5.2/ }).check();
  await expect(modelo).toHaveText('Fable 5.2');

  await page.goto(segundo);
  await expect(modelo).toHaveText('Opus 5.5');
  await page.goto(primero);
  await expect(modelo).toHaveText('Fable 5.2');

  await page.goto(`${rutas.hoy()}?muestra=1`);
  await pulsar(page.getByRole('banner').getByRole('button', { name: 'Probar', exact: true }));
  await pulsar(page.getByRole('dialog', { name: 'Probar estados' }).getByRole('button', { name: 'Tomás', pressed: false }));
  await expect(principal.getByRole('heading', { name: 'Hola, Tomás' })).toBeVisible();
  await page.goto(primero);
  await expect(modelo).toHaveText('Opus 5.5');
});

test('Buscar, preguntar a BenjaBot, guardar una fuente y volver desde Mis cosas', async ({ page, isMobile }) => {
  const consulta = 'primera reunión';
  await page.goto(rutas.buscar());
  const campo = page.getByRole('searchbox', { name: 'Buscar', exact: true });
  await expect(campo).toBeVisible();
  await campo.fill(consulta);
  await pulsar(page.getByRole('search').getByRole('button', { name: 'Buscar', exact: true }));
  await expect(page.getByRole('region', { name: 'Resultados' }).getByRole('status')).toHaveText(/resultados?/);
  await pulsar(page.getByRole('link', { name: `Preguntarle a BenjaBot: ${consulta}` }));

  const principal = page.getByRole('main');
  await expect(principal.getByText(consulta, { exact: true })).toBeVisible();
  await expect(principal.getByRole('status').filter({ hasText: 'BenjaBot terminó de responder.' })).toBeVisible();
  await expect(page).toHaveURL(/\/demo\/buscar\/conversacion\/nueva\/\?hilo=h-[a-f0-9]{12}$/);
  const urlConversacion = page.url();
  const titulo = 'Cómo conseguir tu primera reunión sin parecer vendedor';
  const citada = principal.getByRole('link', { name: titulo, exact: true });
  await expect(citada).toHaveAttribute('href', /[?&]hilo=h-[a-f0-9]{12}$/);
  await pulsar(citada);
  await expect(principal.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
  const urlFuente = new URL(page.url());
  await expect(principal.locator('[data-isla="guardar"]')).toHaveAttribute('data-montado', 'true');
  const [confirmacion] = await Promise.all([
    page.waitForResponse((r) => r.request().method() === 'PUT'
      && new URL(r.url()).pathname === `/api/yo/guardados/${IDS.fuenteHallazgo}/`),
    pulsar(principal.getByRole('button', { name: 'Guardar', exact: true })),
  ]);
  expect(confirmacion.status()).toBe(200);
  expect(await confirmacion.json()).toMatchObject({ ok: true, dato: { fuenteId: IDS.fuenteHallazgo, activo: true } });
  const botonGuardar = principal.locator('[data-action="guardar"]');
  await expect(botonGuardar).toHaveAttribute('aria-pressed', 'true');
  await expect(botonGuardar).toHaveAccessibleName('Guardado');

  if (isMobile) {
    await pulsar(page.getByRole('navigation', { name: 'Destinos principales' }).getByRole('link', { name: 'Menú', exact: true }));
    await pulsar(principal.getByRole('link', { name: /^Mis cosas/ }));
  } else {
    await pulsar(page.getByRole('complementary', { name: 'Menú principal' }).getByRole('link', { name: 'Mis cosas', exact: true }));
  }
  const guardada = principal.getByRole('region', { name: 'Guardados' }).getByRole('link', { name: titulo, exact: true });
  await expect(guardada).toHaveAttribute('href', urlFuente.pathname + urlFuente.search);
  await pulsar(guardada);
  await expect(principal.getByRole('button', { name: 'Guardado', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await pulsar(principal.getByRole('link', { name: 'Volver a la conversación', exact: true }));
  await expect(page).toHaveURL(urlConversacion);
  await expect(citada).toBeVisible();
  await page.goto(rutas.buscar());
  const hiloReciente = principal.getByRole('complementary', { name: 'Tus conversaciones' })
    .getByRole('link', { name: consulta, exact: true });
  await expect(hiloReciente).toHaveAttribute('href', new URL(urlConversacion).pathname + new URL(urlConversacion).search);
  await pulsar(hiloReciente);
  await expect(page).toHaveURL(urlConversacion);
  await expect(citada).toBeVisible();
});

test('Hoy en vivo abre la sesión, muestra su horario y permite entrar a la sala', async ({ page }) => {
  await page.goto(rutas.hoy());
  await expect(page.getByRole('banner').getByRole('link', { name: 'En vivo', exact: true })).toBeVisible();
  const principal = page.getByRole('main');
  const entrar = principal.getByRole('link', { name: 'Entrar', exact: true });
  await expect(entrar).toHaveAttribute('href', rutas.sesion(IDS.sesionEnVivo));
  await pulsar(entrar);
  await expect(page).toHaveURL(new RegExp(rutas.sesion(IDS.sesionEnVivo)));
  const horario = principal.locator('[data-region="horario"]');
  await expect(horario).toBeVisible();
  await expect(horario).toContainText('19:00');
  await expect(horario).toContainText('20:00');
  const acceso = principal.getByRole('button', { name: 'Entrar a la sala de muestra', exact: true });
  await pulsar(acceso);
  await expect(acceso).toHaveAttribute('aria-expanded', 'true');
  await expect(principal.getByText(/^Estás en la sala de muestra/)).toBeVisible();
});

test('Probar estados permite ver el antes, cambiar de identidad y reiniciar', async ({ page, isMobile }) => {
  await page.goto(`${rutas.hoy()}?muestra=1#contenido`);
  const cabecera = page.getByRole('banner');
  const probar = cabecera.getByRole('button', { name: 'Probar', exact: true });
  const dialogo = page.getByRole('dialog', { name: 'Probar estados' });
  const cerrar = dialogo.getByRole('button', { name: 'Cerrar', exact: true });
  const reiniciar = dialogo.getByRole('button', { name: 'Reiniciar la demo', exact: true });
  const principal = page.getByRole('main');

  await pulsar(probar);
  await expect(dialogo).toHaveAttribute('aria-modal', 'true');
  await expect(dialogo.getByRole('button', { name: 'Hay sesión en vivo', pressed: true })).toBeVisible();
  await expect(cerrar).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(reiniciar).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(cerrar).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialogo).not.toBeVisible();
  await expect(probar).toBeFocused();

  await pulsar(probar);
  await pulsar(dialogo.getByRole('button', { name: 'Antes de la sesión', pressed: false }));
  await expect(page).toHaveURL(/muestra=1&escenario=antes-del-vivo#contenido$/);
  await expect(cabecera.getByRole('link', { name: 'Sesiones', exact: true })).toBeVisible();
  await expect(principal.getByText(/Empieza en 20 min/)).toBeVisible();
  if (isMobile) await expect(page.locator('.barra__punto')).toBeHidden();

  await pulsar(probar);
  await expect(dialogo.getByRole('button', { name: 'Antes de la sesión', pressed: true })).toBeVisible();
  await pulsar(dialogo.getByRole('button', { name: 'Tomás', pressed: false }));
  await expect(dialogo).not.toBeVisible();
  await pulsar(probar);
  await expect(dialogo.getByRole('button', { name: 'Tomás', pressed: true })).toBeVisible();
  await pulsar(cerrar);

  await pulsar(principal.getByRole('link', { name: /Soporte en vivo/ }));
  await expect(principal.getByRole('link', { name: 'Agregar a mi calendario' })).toBeVisible();
  await expect(principal.getByRole('button', { name: 'Entrar a la sala de muestra' })).toHaveCount(0);
  await pulsar(probar);
  await pulsar(reiniciar);
  await expect(cabecera.getByRole('link', { name: 'En vivo', exact: true })).toBeVisible();
  await expect(principal.getByRole('button', { name: 'Entrar a la sala de muestra' })).toBeVisible();
  if (isMobile) await expect(page.locator('.barra__punto')).toBeVisible();
});

test('Hoy retoma el paso, permite vencer al jefe y muestra en Hoy la misión desbloqueada', async ({ page, isMobile }) => {
  const mision = plan.misiones.find((m) => m.id === IDS.misionEnCurso)!;
  const pendiente = mision.pasos.find((p) => !p.hecho)!;
  const jefe = plan.jefes.find((j) => j.id === IDS.jefe)!;

  await page.goto(rutas.hoy());
  const principal = page.getByRole('main');
  const continuar = principal.getByRole('link', { name: 'Continuar', exact: true });
  await expect(continuar).toHaveAttribute('href', new RegExp(`#${pendiente.id}$`));
  await pulsar(continuar);
  const casilla = principal.getByRole('checkbox', { name: pendiente.texto, exact: true });
  await expect(casilla).toBeVisible();
  await expect(casilla).not.toBeChecked();
  // Un toque antes de que la isla monte se guarda y se repite al montar; la prueba espera a la isla para medir el cambio.
  await expect(casilla.locator('xpath=ancestor::*[@data-isla="pasos"][1]')).toHaveAttribute('data-montado', 'true');
  await casilla.check();
  await expect(casilla).toBeChecked();
  const progresoLateral = page.getByRole('complementary', { name: 'Menú principal' }).locator('[data-progreso-meta]');
  if (!isMobile) await expect(progresoLateral).toHaveText('Faltan 580 pts para el nivel 7');

  await pulsar(principal.getByRole('link', { name: 'Enfrentar al jefe', exact: true }));
  const vida = principal.getByRole('progressbar', { name: 'Vida del jefe' });
  await expect(vida).toBeVisible();
  await expect(vida).toHaveAttribute('aria-valuenow', String(jefe.vida));
  const dialogo = principal.getByRole('dialog', { name: 'Registra tu prueba' });
  for (const golpe of jefe.golpes.filter((g) => g.estado !== 'dado')) {
    const fila = principal.getByRole('listitem').filter({ has: page.getByRole('heading', { name: golpe.titulo, exact: true }) });
    await pulsar(fila.getByRole('button', { name: 'Dar el golpe', exact: true }));
    if (golpe.final) {
      const problema = dialogo.getByRole('textbox', { name: '¿Qué problema descubriste?' });
      const acuerdo = dialogo.getByRole('textbox', { name: '¿Qué acordaron hacer después?' });
      await expect(problema).toBeVisible();
      await expect(acuerdo).toBeVisible();
      await problema.fill('Detecté solicitudes repetidas que retrasaban las respuestas.');
      await acuerdo.fill('Acordamos revisar su volumen semanal.');
    } else {
      const nota = dialogo.getByRole('textbox', { name: /^(Nota de evidencia|Tu nota)$/ });
      await expect(nota).toBeVisible();
      await nota.fill('Acordamos revisar las solicitudes el lunes a las 17:00.');
    }
    await pulsar(dialogo.getByRole('button', { name: 'Dar el golpe', exact: true }));
  }
  await expect(vida).toHaveAttribute('aria-valuenow', '0');
  if (!isMobile) await expect(progresoLateral).toHaveText('Faltan 460 pts para el nivel 7');
  await expect(principal.getByRole('heading', { name: 'Tus recompensas', exact: true })).toBeVisible();
  // La victoria se ve sin buscarla: el título de las recompensas queda dentro de la pantalla, también en el celular.
  await expect(principal.getByRole('heading', { name: 'Tus recompensas', exact: true })).toBeInViewport();
  for (const recompensa of jefe.recompensas) {
    const enlace = principal.getByRole('link', { name: recompensa.titulo, exact: true });
    await expect(enlace).toBeVisible();
    await expect(enlace).toHaveAttribute('href', recompensa.ruta);
  }
  const plantilla = jefe.recompensas.find((r) => r.tipo === 'beneficio')!;
  const insignia = jefe.recompensas.find((r) => r.tipo === 'insignia')!;
  const nueva = jefe.recompensas.find((r) => r.tipo === 'mision')!;
  await pulsar(principal.getByRole('link', { name: plantilla.titulo, exact: true }));
  await expect(principal.getByRole('heading', { level: 1, name: plantilla.titulo })).toBeVisible();
  const beneficio = principal.locator(`[data-desbloqueo="${jefe.id}"]`);
  await expect(beneficio).toHaveAttribute('data-bloqueada', 'no');
  await expect(beneficio.locator('.candado')).toBeHidden();
  await expect(beneficio.getByRole('button', { name: 'Descargar plantilla' })).toBeVisible();

  await page.goBack();
  await pulsar(principal.getByRole('link', { name: insignia.titulo, exact: true }));
  await expect(principal.getByRole('heading', { level: 1, name: 'Camila Fuentes Arancibia' })).toBeVisible();
  const premio = principal.locator(`#insignias [data-desbloqueo="${jefe.id}"]`);
  await expect(premio).toHaveAttribute('data-bloqueada', 'no');
  await expect(premio.getByText(insignia.titulo, { exact: true })).toBeVisible();
  await expect(premio.locator('.insignia__ganada')).toBeVisible();
  await expect(premio.getByRole('link', { name: 'Ir al jefe' })).toBeHidden();

  await page.goto(rutas.ranking('30d'));
  const filaPropia = principal.locator('[data-region="tu-fila"]');
  await expect(filaPropia.getByText(insignia.titulo, { exact: true })).toBeVisible();
  if (isMobile) {
    const altoPropia = await filaPropia.evaluate((fila) => fila.getBoundingClientRect().height);
    const altoNormal = await principal.locator('tbody tr').last().evaluate((fila) => fila.getBoundingClientRect().height);
    expect(altoPropia).toBeLessThanOrEqual(altoNormal + 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  }

  await page.goto(rutas.hoy());
  await expect(principal.getByRole('heading', { level: 1, name: /^Hola, / })).toBeVisible();
  await expect(principal.getByRole('heading', { name: nueva.titulo, exact: true })).toBeVisible();

  const misionNueva = plan.misiones.find((m) => m.id === nueva.id)!;
  await page.goto(rutas.buscar());
  const sugerencia = principal.getByRole('region', { name: 'Para tu misión en curso' });
  await expect(sugerencia.getByRole('link')).toContainText(nueva.titulo);
  await expect(sugerencia.getByRole('link')).toHaveAttribute('href', rutas.buscar({ q: misionNueva.consultaBenjaBot }));

  await page.goto(nueva.ruta);
  const detalles = principal.locator(`#${nueva.id} > details`);
  await expect(detalles).toHaveJSProperty('open', true);
  await expect(detalles.getByRole('checkbox', { name: misionNueva.pasos[0]!.texto })).toBeVisible();
});
