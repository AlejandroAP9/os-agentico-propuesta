import type { APIContext, APIRoute } from 'astro';
import { esIntentoId } from '../../../../../domain/validacion';
import { conversacion } from '../../../../../data/catalogo';
import { errorJson, leerCuerpoJson, leerEscenario } from '../../../../../servidor/http';
import { responderPorEventos } from '../../../../../servidor/sse';
import { identidadDeLaPeticion } from '../../../../../servidor/identidad';
import { registrarIntento } from '../../../../../servidor/intentos';

export const prerender = false;

export const POST = (async ({ params, request, url }: Pick<APIContext, 'params' | 'request' | 'url'>) => {
  const id = params.id;
  if (!id || (id !== 'nueva' && !/^h-[a-f0-9]{12}$/.test(id) && !conversacion(id))) {
    return errorJson('no_existe', 'No encontramos esa conversación.');
  }

  const identidad = identidadDeLaPeticion(request);
  if (!identidad) return errorJson('sin_permiso', 'Entra a la demo para conversar con BenjaBot.');

  const entrada = await leerCuerpoJson(request, 16_384);
  if (!entrada.ok) return entrada.respuesta;
  const { cuerpo } = entrada;
  if (!cuerpo || typeof cuerpo !== 'object' || !('pregunta' in cuerpo) ||
      typeof cuerpo.pregunta !== 'string' || !cuerpo.pregunta.trim()) {
    return errorJson('invalido', 'Escribe una pregunta para BenjaBot.', 400);
  }
  if (cuerpo.pregunta.length > 2000) {
    return errorJson('invalido', 'La pregunta puede tener hasta 2000 caracteres.', 413);
  }
  if (!('intentoId' in cuerpo) || !esIntentoId(cuerpo.intentoId)) {
    return errorJson('invalido', 'Vuelve a enviar la pregunta con un identificador de intento válido.', 400);
  }

  const intento = await registrarIntento(identidad, id, cuerpo.intentoId, cuerpo.pregunta.trim(), leerEscenario(url));
  if (!intento) return errorJson('invalido', 'Ese intento ya corresponde a otra pregunta.', 409);
  return responderPorEventos(intento.id, intento.pregunta, intento.escenario, request.signal, intento.guion);
}) satisfies APIRoute;
