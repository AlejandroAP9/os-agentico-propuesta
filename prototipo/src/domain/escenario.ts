/**
 * Cómo viaja el escenario de la demo.
 * 1. El jurado abre un enlace con `?escenario=<nombre>` (lista en /evaluar/).
 * 2. Un script en línea del <head> (layouts) lo copia a `document.documentElement.dataset.escenario` antes de pintar,
 *    y lo guarda en sessionStorage (`osa:escenario`) para que siga vivo al navegar dentro de la pestaña.
 *    `?escenario=normal` lo limpia.
 * 3. El HTML estático trae las variantes que dependen del escenario y el CSS muestra la que toca:
 *    `[data-escenario="en-vivo"] .si-en-vivo { display: revert }` (ver base.css).
 * 4. Cada operación consume su fallo simulado una vez por entrada explícita a un escenario.
 */
import { almacenSeguro } from './almacenamiento.js';
import fuenteAlmacen from './almacenamiento.js?raw';
import { ESCENARIOS, type Escenario } from './contratos';

export const CLAVE_ESCENARIO = 'osa:escenario';
const PREFIJO_INTENTOS = 'osa:intentos:';
const almacen = () => almacenSeguro('sessionStorage');
type EscenarioDeFallo = 'error-guardado' | 'ia-corte' | 'ia-falla' | 'error-region';
let reiniciando = false;

export function esEscenario(v: unknown): v is Escenario {
  return typeof v === 'string' && (ESCENARIOS as readonly string[]).includes(v);
}

/** Sólo en el navegador. */
export function escenarioActual(): Escenario {
  const v = document.documentElement.dataset['escenario'];
  return esEscenario(v) ? v : 'normal';
}

export function escenarioParaOperacion(operacion: string, ...fallos: EscenarioDeFallo[]): Escenario {
  const escenario = escenarioActual();
  switch (escenario) {
    case 'error-guardado':
    case 'ia-corte':
    case 'ia-falla':
    case 'error-region': {
      if (!fallos.includes(escenario)) return escenario;
      const clave = PREFIJO_INTENTOS + JSON.stringify([escenario, operacion]);
      const consumido = almacen().getItem(clave) === '1';
      almacen().setItem(clave, '1');
      return consumido ? 'normal' : escenario;
    }
    default: return escenario;
  }
}

export function demoReiniciando() {
  return reiniciando;
}

/** Limpia esta pestaña y los datos locales de la demo en este origen. */
export function reiniciarDemo() {
  reiniciando = true;
  delete document.documentElement.dataset['escenario'];
  for (const tipo of ['sessionStorage', 'localStorage'] as const) {
    almacenSeguro(tipo).limpiar((clave) => clave.startsWith('osa:'));
  }
  const url = new URL(location.href);
  url.searchParams.delete('escenario');
  if (url.href !== location.href) history.replaceState(history.state, '', url);
}

/** Script en línea para el <head>; se inserta con `set:html`. Sin dependencias. */
export const SCRIPT_ESCENARIO = `(()=>{
  ${fuenteAlmacen.replace(/^export /m, '')}
  const almacen = almacenSeguro('sessionStorage');
  const clave = '${CLAVE_ESCENARIO}';
  const validos = ${JSON.stringify(ESCENARIOS)};
  const pedido = new URLSearchParams(location.search).get('escenario');
  if (validos.includes(pedido)) {
    almacen.limpiar((key) => key.startsWith('${PREFIJO_INTENTOS}'));
    if (pedido === 'normal') almacen.removeItem(clave);
    else almacen.setItem(clave, pedido);
  }
  const guardado = almacen.getItem(clave);
  document.documentElement.dataset.escenario = validos.includes(guardado) ? guardado : 'normal';
})();`;
