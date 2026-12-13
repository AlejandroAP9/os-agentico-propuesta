/** <dialog aria-labelledby>, control autofocus y botón data-action="cancelar". Ver docs/islas.md. */
import { accion } from './regiones';

const enfocable = [
  'a[href]', 'button', 'input:not([type="hidden"])', 'select', 'textarea', '[tabindex]', '[contenteditable="true"]',
].join(',');

export function montarDialogo(dialogo: HTMLDialogElement) {
  let origen: HTMLElement | undefined;
  const cerrar = () => dialogo.close();
  accion(dialogo, 'cancelar')?.addEventListener('click', cerrar);
  dialogo.addEventListener('close', () => {
    origen?.focus({ preventScroll: true });
    origen = undefined;
  });
  dialogo.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const controles = Array.from(dialogo.querySelectorAll<HTMLElement>(enfocable))
      .filter((nodo) => nodo.tabIndex >= 0 && !nodo.matches(':disabled') && nodo.getClientRects().length > 0 &&
        getComputedStyle(nodo).visibility === 'visible');
    const primero = controles[0];
    const ultimo = controles.at(-1);
    if (!primero) {
      e.preventDefault();
      return;
    }
    const activo = document.activeElement;
    const borde = e.shiftKey ? primero : ultimo;
    if (activo === borde || !controles.some((nodo) => nodo === activo)) {
      e.preventDefault();
      (e.shiftKey ? ultimo : primero)?.focus();
    }
  });
  return {
    abrir(control: HTMLElement) {
      if (dialogo.open) return;
      origen = control;
      // showModal hace inerte el fondo, respeta autofocus y gestiona Esc.
      dialogo.showModal();
    },
    cerrar,
  };
}
