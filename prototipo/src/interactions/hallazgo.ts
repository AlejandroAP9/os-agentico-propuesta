/** Región de Hoy [data-hoy-hallazgo], con los estados de Region y un botón reintentar. */
import { escenarioParaOperacion } from '../domain/escenario';
import { accion, region, regiones } from './regiones';

export function montarHallazgo(raiz: HTMLElement) {
  const mostrar = regiones(raiz);
  if (escenarioParaOperacion('hallazgo', 'error-region') === 'error-region') {
    mostrar('error', 'No pudimos traer lo que encontró BenjaBot. Tu misión y tus sesiones siguen funcionando.');
  }
  const reintentar = accion(raiz, 'reintentar');
  reintentar?.addEventListener('click', () => {
    if (raiz.dataset['estado'] !== 'error') return;
    escenarioParaOperacion('hallazgo', 'error-region');
    mostrar('cargando', 'Cargando lo que encontró BenjaBot…');
    window.setTimeout(() => {
      mostrar('lleno', 'Listo: se cargó lo que encontró BenjaBot.');
      const titulo = region(raiz, 'lleno')?.querySelector('h3');
      if (titulo) {
        titulo.tabIndex = -1;
        titulo.focus();
      }
    }, 900);
  });
  raiz.dataset['montado'] = 'true';
}
