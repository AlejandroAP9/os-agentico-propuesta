/** [data-isla="sesion"], controles de identidad y diálogo confirmacion. Ver docs/islas.md. */
import type { DatosOS } from '../domain/datos';
import { IDS, rutas } from '../domain/manifiesto';
import { montarDialogo } from './dialogo';
import { cerrarSesion, entrarDemo, identidadActual, suscribirEstado, vigilarSalida } from './estado-demo';
import { limpiarCacheNavegacion } from './pwa';
import { accion, region } from './regiones';

export function montarSesion(raiz: HTMLElement, _datos: DatosOS) {
  const dialogo = region<HTMLDialogElement>(raiz, 'confirmacion');
  const boton = accion(raiz, 'cerrar-sesion');
  if (dialogo && boton) {
    const { abrir } = montarDialogo(dialogo);
    boton.addEventListener('click', () => abrir(boton));
    accion(dialogo, 'confirmar-salida')?.addEventListener('click', async () => {
      await cerrarSesion();
      await limpiarCacheNavegacion();
      location.replace(rutas.ingresar());
    });
  }
  const comprobar = vigilarSalida(() => {
    if (location.pathname !== rutas.ingresar()) location.replace(rutas.ingresar());
  });
  comprobar();

  const identidades = raiz.querySelectorAll<HTMLButtonElement>('[data-action="identidad"]');
  suscribirEstado(({ miembroId }) => {
    for (const control of identidades) control.setAttribute('aria-pressed', String(miembroId === control.dataset['miembro']));
  });
  for (const control of identidades) control.addEventListener('click', () => {
    const id = control.dataset['miembro'];
    if ((id === IDS.yo || id === IDS.otraIdentidad) && id !== identidadActual()) {
      if (entrarDemo(id)) location.assign(rutas.hoy());
    }
  });
  raiz.dataset['montado'] = 'true';
}
