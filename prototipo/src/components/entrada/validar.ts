/**
 * Validación de los formularios de entrada (Opus · pantallas A). Usa la validación nativa del navegador
 * (required, type=email, minlength, pattern) pero muestra el error junto al campo, en tuteo, unido con
 * aria-describedby, y lleva el foco al primer campo con problema. No envía nada a ningún servidor.
 */

function etiquetaDe(campo: HTMLInputElement): string {
  const etiqueta = campo.labels?.[0]?.textContent?.trim() ?? '';
  return etiqueta.charAt(0).toLowerCase() + etiqueta.slice(1);
}

export function mensajeDe(campo: HTMLInputElement): string {
  const v = campo.validity;
  if (v.valid) return '';
  if (campo.type === 'checkbox') return campo.dataset['falta'] ?? 'Marca esta casilla para seguir.';
  if (v.valueMissing) return campo.dataset['falta'] ?? `Escribe tu ${etiquetaDe(campo)}.`;
  if (v.typeMismatch) return 'Revisa el correo: tiene que verse como nombre@dominio.cl.';
  if (v.tooShort) {
    const faltan = campo.minLength - campo.value.length;
    return `Usa al menos ${campo.minLength} caracteres. Te ${faltan === 1 ? 'falta 1' : `faltan ${faltan}`}.`;
  }
  if (v.patternMismatch) return campo.dataset['formato'] ?? 'Revisa el formato.';
  return 'Revisa este campo.';
}

function pintar(campo: HTMLInputElement, mensaje: string) {
  const error = campo.form?.querySelector<HTMLElement>(`[data-error-de="${campo.id}"]`);
  if (error) error.textContent = mensaje;
  if (mensaje) campo.setAttribute('aria-invalid', 'true');
  else campo.removeAttribute('aria-invalid');
}

/** Devuelve true si todo está bien. Si no, muestra cada error y enfoca el primero. */
export function validarFormulario(form: HTMLFormElement): boolean {
  const campos = [...form.querySelectorAll<HTMLInputElement>('input')].filter((c) => c.type !== 'hidden');
  let primero: HTMLInputElement | null = null;
  for (const campo of campos) {
    const mensaje = mensajeDe(campo);
    pintar(campo, mensaje);
    if (mensaje && !primero) primero = campo;
  }
  primero?.focus();
  return primero === null;
}

/** Quita el error de un campo en cuanto queda válido, sin gritar mientras se escribe. */
export function limpiarAlCorregir(form: HTMLFormElement) {
  form.addEventListener('input', (evento) => {
    const campo = evento.target;
    if (campo instanceof HTMLInputElement && campo.getAttribute('aria-invalid') === 'true' && campo.validity.valid) {
      pintar(campo, '');
    }
  });
  form.addEventListener('change', (evento) => {
    const campo = evento.target;
    if (campo instanceof HTMLInputElement && campo.type === 'checkbox' && campo.validity.valid) pintar(campo, '');
  });
}
