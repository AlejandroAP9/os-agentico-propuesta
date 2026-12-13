/**
 * Isla «Guardar». Solicita el cambio al adaptador y sincroniza el botón con la confirmación.
 * Selectores que comparte con BotonGuardar.astro:
 *   <div data-isla="guardar">
 *     <button data-action="guardar" data-fuente="<id>" aria-pressed="false|true">…</button>
 *     <p data-region="aviso" role="status"></p>
 *   </div>
 * La isla controla: aria-pressed, aria-busy durante la espera, el texto del aviso y la reversión si falla (P23).
 * BotonGuardar.astro aplica estilos con [aria-pressed="true"], [aria-busy="true"] y [data-estado="error"] sobre el botón.
 */
import type { DatosOS } from '../domain/datos';
import { recordarOrigenGuardado } from './fuente';
import { identidadActual, marcarGuardado, marcarPrimerPaso, suscribirEstado } from './estado-demo';

export function montarGuardar(raiz: HTMLElement, datos: Pick<DatosOS, 'guardar'>) {
  const boton = raiz.querySelector<HTMLButtonElement>('[data-action="guardar"]');
  const aviso = raiz.querySelector<HTMLElement>('[data-region="aviso"]');
  if (!boton) return;
  const fuenteId = boton.dataset['fuente'] ?? '';

  let identidad = identidadActual();
  let cambiosDeIdentidad = 0;
  suscribirEstado(({ miembroId, guardados }) => {
    if (identidad !== miembroId) {
      identidad = miembroId;
      cambiosDeIdentidad++;
      if (aviso) aviso.textContent = '';
      boton.removeAttribute('data-estado');
    }
    boton.setAttribute('aria-pressed', String(guardados.includes(fuenteId)));
  });

  boton.addEventListener('click', async () => {
    if (boton.getAttribute('aria-busy') === 'true') return;
    const miembroId = identidadActual();
    const version = cambiosDeIdentidad;
    const confirmado = boton.getAttribute('aria-pressed') === 'true';
    const deseado = !confirmado;
    boton.setAttribute('aria-busy', 'true');
    boton.removeAttribute('data-estado');
    if (aviso) aviso.textContent = deseado ? 'Guardando…' : 'Quitando…';

    const r = await datos.guardar(fuenteId, deseado).catch(() => ({
      ok: false as const, fallo: { mensaje: 'No pudimos guardar.', reintentable: true },
    }));
    const sigueActiva = () => version === cambiosDeIdentidad && identidadActual() === miembroId;
    if (!sigueActiva() || !r.ok) boton.removeAttribute('aria-busy');
    if (!sigueActiva()) return;
    if (r.ok) {
      recordarOrigenGuardado(r.dato.fuenteId, r.dato.activo, miembroId);
      await marcarGuardado(r.dato.fuenteId, r.dato.activo, miembroId);
      if (r.dato.activo && sigueActiva()) await marcarPrimerPaso('pp-guardar', miembroId);
      boton.removeAttribute('aria-busy');
      if (!sigueActiva()) return;
      if (aviso) aviso.textContent = r.dato.activo ? 'Guardado en Mis cosas.' : 'Quitado de Mis cosas.';
      raiz.dispatchEvent(new CustomEvent('osa:guardado', { bubbles: true, detail: r.dato }));
    } else {
      // Conserva el estado confirmado, incluso si llegó un cambio desde otra pestaña.
      boton.setAttribute('data-estado', 'error');
      if (aviso) aviso.textContent = r.fallo.mensaje + (r.fallo.reintentable ? ' Toca de nuevo para reintentar.' : '');
    }
  });
  raiz.dataset['montado'] = 'true';
}
