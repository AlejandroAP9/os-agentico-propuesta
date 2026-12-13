/** Raíz [data-isla="reiniciar"] con botón [data-action="reiniciar-demo"]. */
import { reiniciarDemo } from '../domain/escenario';
import { accion } from './regiones';

export function montarReiniciar(raiz: HTMLElement) {
  const boton = accion(raiz, 'reiniciar-demo');
  if (!boton) return;
  boton.addEventListener('click', () => {
    reiniciarDemo();
    location.reload();
  });
  raiz.dataset['montado'] = 'true';
}
