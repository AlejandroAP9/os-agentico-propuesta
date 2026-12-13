import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * axe-core sobre las pantallas principales de la demo y de la propuesta. Falla con cualquier problema
 * «serious» o «critical» de WCAG 2.2 A y AA. Corre en los tres perfiles (celular y escritorio).
 */
const pantallas = [
  '/', '/mapa/', '/navegacion/', '/entrada/', '/pantallas/', '/que-resolvi/', '/evaluar/', '/antes-y-despues/', '/ficha-tecnica/', '/sistema/', '/por-que-asi/',
  '/demo/primera-vez/', '/demo/ingresar/', '/demo/hoy/', '/demo/buscar/', '/demo/buscar/?q=primera%20reuni%C3%B3n',
  '/demo/roadmap/plan/r1/semana/2/', '/demo/roadmap/plan/r1/semana/2/?vista=jefe', '/demo/sesiones/', '/demo/menu/',
  '/demo/mis-cosas/', '/demo/comunidad/ranking/', '/demo/comunidad/radar/', '/demo/perfil/',
];

for (const ruta of pantallas) {
  test(`sin problemas graves de accesibilidad en ${ruta}`, async ({ page }) => {
    // Contra un despliegue (PW_BASE_URL) también vigila que la política de seguridad no bloquee nada del sitio.
    const bloqueos: string[] = [];
    page.on('console', (m) => { if (/Content Security Policy/i.test(m.text())) bloqueos.push(m.text().slice(0, 160)); });
    await page.goto(ruta, { waitUntil: 'networkidle' });
    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const graves = violations
      .filter((v) => v.impact === 'serious' || v.impact === 'critical')
      .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} nodo(s), p. ej. ${v.nodes[0]?.target.join(' ')}`);
    expect(graves, graves.join('\n')).toEqual([]);
    expect(bloqueos, bloqueos.join('\n')).toEqual([]);
  });
}
