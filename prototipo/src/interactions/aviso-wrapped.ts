/** [data-isla="aviso-wrapped"] con acción cerrar-wrapped y la región de la fila. Ver docs/islas.md. */
import type { DatosOS } from '../domain/datos';
import { cerrarWrapped, suscribirEstado } from './estado-demo';
import { accion, region, texto } from './regiones';

export function montarAvisoWrapped(raiz: HTMLElement, _datos: DatosOS) {
  const fila = region(raiz, 'aviso-wrapped') ?? raiz;
  suscribirEstado((estado) => {
    const conteniaFoco = fila.contains(document.activeElement);
    fila.hidden = estado.wrappedCerrado;
    if (estado.wrappedCerrado && conteniaFoco) {
      const destino = fila === raiz ? document.querySelector<HTMLElement>('h1') : raiz;
      if (destino) {
        destino.tabIndex = -1;
        destino.focus({ preventScroll: true });
      }
    }
  });
  accion(raiz, 'cerrar-wrapped')?.addEventListener('click', () => {
    void cerrarWrapped();
    texto(raiz, 'aviso', 'Aviso de Wrapped cerrado.');
  });
  raiz.dataset['montado'] = 'true';
}
