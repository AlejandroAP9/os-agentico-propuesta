/** [data-isla="entrar"] con formulario o enlace [data-action="entrar-demo"][data-identidad]. */
import type { Id } from '../domain/contratos';
import { entrarDemo } from './estado-demo';

/** Devuelve la identidad elegida o false si el formulario tiene errores. */
export type PrepararEntrada = (formulario: HTMLFormElement, identidad: Id) => Id | false;

export function montarEntrar(raiz: HTMLElement, preparar?: PrepararEntrada): void {
  const selector = '[data-action="entrar-demo"][data-identidad]';
  const controles = raiz.matches(selector) ? [raiz] : [...raiz.querySelectorAll<HTMLElement>(selector)];
  for (const control of controles) {
    if (control instanceof HTMLFormElement) {
      control.addEventListener('submit', (evento) => {
        if (evento.defaultPrevented) return;
        evento.preventDefault();
        const identidad = control.dataset['identidad'];
        if (!identidad) return;
        const elegida = preparar ? preparar(control, identidad) : control.reportValidity() && identidad;
        if (elegida === false || !entrarDemo(elegida)) return;
        control.reset();
        location.assign(control.action);
      });
    } else if (control instanceof HTMLAnchorElement) {
      control.addEventListener('click', (evento) => {
        if (evento.defaultPrevented) return;
        const identidad = control.dataset['identidad'];
        if (!identidad || !entrarDemo(identidad)) evento.preventDefault();
      });
    }
  }
  raiz.dataset['montado'] = 'true';
}
