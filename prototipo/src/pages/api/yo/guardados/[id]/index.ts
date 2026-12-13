import type { APIContext, APIRoute } from 'astro';
import { identidadDeLaPeticion } from '../../../../../servidor/identidad';
import { confirmarGuardado } from '../../../../../servidor/catalogo';
import { errorJson, json, leerCuerpoJson, leerEscenario } from '../../../../../servidor/http';

export const prerender = false;

export const PUT = (async ({ params, request, url }: Pick<APIContext, 'params' | 'request' | 'url'>) => {
  if (!params.id) return errorJson('no_existe', 'No encontramos esa fuente.');

  if (!identidadDeLaPeticion(request)) return errorJson('sin_permiso', 'Entra a la demo para cambiar tus guardados.');

  const entrada = await leerCuerpoJson(request, 1024);
  if (!entrada.ok) return entrada.respuesta;
  const { cuerpo } = entrada;
  if (!cuerpo || typeof cuerpo !== 'object' || !('activo' in cuerpo) || typeof cuerpo.activo !== 'boolean') {
    return errorJson('invalido', 'Indica si quieres guardar o quitar la fuente con un valor booleano en «activo».', 400);
  }

  // La demo sólo confirma la intención. La sesión real debe autorizar la escritura sobre la fuente.
  return json(confirmarGuardado(params.id, cuerpo.activo, leerEscenario(url)));
}) satisfies APIRoute;
