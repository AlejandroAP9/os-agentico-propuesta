/** Panel de evaluación del marco. Ver docs/islas.md. */
import type { Escenario } from '../domain/contratos';
import { escenarioActual, esEscenario } from '../domain/escenario';
import { montarDialogo } from './dialogo';
import { entrarDemo, identidadActual, suscribirEstado } from './estado-demo';
import { montarReiniciar } from './reiniciar';
import { accion } from './regiones';

export const ESTADOS_DE_PRUEBA = {
  normal: 'Hay sesión en vivo',
  'antes-del-vivo': 'Antes de la sesión',
  'ia-40s': 'BenjaBot tarda 40 s',
  'ia-corte': 'BenjaBot se corta',
  'ia-falla': 'BenjaBot falla',
  'error-guardado': 'Falla el guardado',
  'error-region': 'Falla una tarjeta de Hoy',
  vacio: 'Sin resultados',
  lento: 'Todo lento',
  'primera-vez': 'Cuenta nueva',
} as const satisfies Record<Exclude<Escenario, 'en-vivo'>, string>;

export function estadoDePrueba(escenario: Escenario): keyof typeof ESTADOS_DE_PRUEBA {
  return escenario === 'en-vivo' ? 'normal' : escenario;
}

export function urlDePrueba(href: string, escenario: Escenario): URL {
  const url = new URL(href);
  url.searchParams.set('escenario', escenario);
  return url;
}

export function montarProbar(raiz: HTMLElement) {
  const boton = accion(raiz, 'abrir-probar');
  const dialogo = raiz.querySelector('dialog');
  if (!boton || !dialogo || typeof dialogo.showModal !== 'function') return;

  const { abrir } = montarDialogo(dialogo);
  boton.addEventListener('click', () => abrir(boton));
  boton.hidden = false;
  const enlace = accion(raiz, 'evaluar');
  if (enlace) enlace.hidden = true;

  for (const control of dialogo.querySelectorAll<HTMLButtonElement>('[data-escenario-prueba]')) {
    const escenario = control.dataset['escenarioPrueba'];
    if (!esEscenario(escenario)) continue;
    const activo = escenario === estadoDePrueba(escenarioActual());
    control.setAttribute('aria-pressed', String(activo));
    const marca = control.querySelector<HTMLElement>('[data-activo]');
    if (marca) marca.hidden = !activo;
    control.addEventListener('click', () => {
      const url = urlDePrueba(location.href, escenario);
      if (url.href === location.href) location.reload();
      else location.assign(url);
    });
  }

  const identidades = dialogo.querySelectorAll<HTMLButtonElement>('[data-identidad-prueba]');
  suscribirEstado(({ miembroId }) => {
    for (const control of identidades) {
      const activo = miembroId === control.dataset['identidadPrueba'];
      control.setAttribute('aria-pressed', String(activo));
      const marca = control.querySelector<HTMLElement>('[data-activo]');
      if (marca) marca.hidden = !activo;
    }
  });
  for (const control of identidades) control.addEventListener('click', () => {
    const id = control.dataset['identidadPrueba'];
    if (id && id !== identidadActual() && entrarDemo(id)) location.reload();
  });

  montarReiniciar(dialogo);
  raiz.dataset['montado'] = 'true';
}
