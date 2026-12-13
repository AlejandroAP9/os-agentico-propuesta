/** Enlace [data-regreso] con [data-regreso-texto] y data-conversaciones. */
import { almacenSeguro } from '../domain/almacenamiento.js';
import { rutas } from '../domain/manifiesto';
import { claveSesion, identidadActual, suscribirEstado } from './estado-demo';
import { fuenteDesdeConversacion, leerHilo, regresoDeFuente } from './enlaces';

const sesion = almacenSeguro('sessionStorage');

export function recordarOrigenGuardado(id: string, activo: boolean, miembro: string) {
  const clave = claveSesion(miembro, `origen-guardado:${id}`);
  const params = new URLSearchParams(location.search);
  const desde = params.get('desde');
  const hilo = leerHilo(params.get('hilo'));
  if (activo && desde && (desde !== 'nueva' || hilo)) {
    sesion.setItem(clave, fuenteDesdeConversacion(id, desde, hilo));
  } else {
    sesion.removeItem(clave);
  }
}

function origenGuardado(id: string, miembro: string) {
  const base = rutas.fuente(id);
  const valor = sesion.getItem(claveSesion(miembro, `origen-guardado:${id}`));
  if (!valor?.startsWith(base + '?')) return base;
  const params = new URLSearchParams(valor.slice(base.length));
  const desde = params.get('desde');
  const hilo = leerHilo(params.get('hilo'));
  return desde && (desde !== 'nueva' || hilo) ? fuenteDesdeConversacion(id, desde, hilo) : base;
}

/** Proyecta el origen del guardado en las filas de Mis cosas. */
export function montarOrigenGuardados(raiz: HTMLElement) {
  const proyectar = () => {
    const miembro = identidadActual();
    for (const fila of raiz.querySelectorAll<HTMLElement>('[data-guardado]')) {
      const id = fila.dataset['guardado'];
      const enlace = fila.querySelector<HTMLAnchorElement>('a[href]');
      if (id && enlace) enlace.href = origenGuardado(id, miembro);
    }
  };
  suscribirEstado(proyectar);
  window.addEventListener('pageshow', proyectar);
  raiz.dataset['montado'] = 'true';
}

export function montarRegresoFuente(enlace: HTMLAnchorElement) {
  const conversaciones = (enlace.dataset['conversaciones'] ?? '').split(' ');
  const regreso = regresoDeFuente(new URLSearchParams(location.search), conversaciones);
  if (!regreso) return;
  const etiqueta = enlace.querySelector('[data-regreso-texto]');
  if (etiqueta) etiqueta.textContent = regreso.texto;
  enlace.href = regreso.ruta;
  enlace.hidden = false;
}
