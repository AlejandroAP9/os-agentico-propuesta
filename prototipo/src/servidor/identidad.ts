import { IDS } from '../domain/manifiesto';

/** La identidad de demo agrupa datos ficticios. Con sesión real, resolver la cuenta
 * en el servidor y comprobar CSRF y permisos del recurso antes de escribir. */
export function identidadDeLaPeticion(request: Request) {
  const identidad = request.headers.get('X-Identidad-Demo');
  if (identidad === 'sin-sesion') return null;
  return identidad === IDS.otraIdentidad ? IDS.otraIdentidad : IDS.yo;
}
