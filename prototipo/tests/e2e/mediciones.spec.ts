import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { MEDICIONES } from '../../src/components/propuesta/mediciones';

function medir(id: keyof typeof MEDICIONES) {
  return async ({ page }: { page: Page }, testInfo: TestInfo) => {
    const proyecto = testInfo.project.name;
    test.skip(proyecto !== 'chromium-movil' && proyecto !== 'chromium-escritorio', 'Sólo en Chromium');
    const celular = proyecto === 'chromium-movil';
    const { ruta, despuesMaximo } = MEDICIONES[id];
    const tope = celular ? despuesMaximo.celular : despuesMaximo.escritorio;
    await page.setViewportSize(celular ? { width: 390, height: 844 } : { width: 1440, height: 900 });

    const respuesta = await page.goto(ruta);
    expect(respuesta?.ok(), `La ruta ${ruta} debe abrir correctamente`).toBe(true);
    const { pathname, search } = new URL(page.url());
    expect(pathname + search).toBe(ruta);
    const alto = await page.evaluate(async () => {
      await document.fonts.ready;
      return document.documentElement.scrollHeight;
    });
    expect(alto, `${ruta} mide ${alto} px en ${proyecto}; el tope es ${tope} px`).toBeLessThanOrEqual(tope);
  };
}

test('Qué me perdí mide menos de su tope en celular y en compu', medir('que-me-perdi'));
test('Ranking mide menos de su tope en celular y en compu', medir('leaderboard'));
test('El catálogo de Beneficios mide menos de su tope en celular y en compu', medir('beneficios-catalogo'));
test('Las plantillas de Beneficios miden menos de su tope en celular y en compu', medir('beneficios-templates'));
test('Roadmap mide menos de su tope en celular y en compu', medir('roadmap-plan'));
test('Radar mide menos de su tope en celular y en compu', medir('radar'));
test('Mi perfil mide menos de su tope en celular y en compu', medir('mi-perfil'));
