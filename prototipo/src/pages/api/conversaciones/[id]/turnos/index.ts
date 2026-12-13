import type { APIContext, APIRoute } from 'astro';
import { esIntentoId } from '../../../../../domain/validacion';
import { conversacion } from '../../../../../data/catalogo';
import { errorJson, leerCuerpoJson, leerEscenario } from '../../../../../servidor/http';
import { responderPorEventos } from '../../../../../servidor/sse';
import { identidadDeLaPeticion } from '../../../../../servidor/identidad';
import { registrarIntento } from '../../../../../servidor/intentos';

export const prerender = false;

// Límite de admisión para que un cliente no abra flujos sin fin. En la demo, todos los visitantes comparten las dos
// cuentas de muestra, así que el tope por cuenta tiene que admitir a varias personas a la vez; en el OS real, con una
// cuenta por persona, el tope por identidad bajaría a 2.
export const MAX_FLUJOS_IDENTIDAD = 12;
export const MAX_FLUJOS_INSTANCIA = 20;
const flujosPorIdentidad = new Map<string, number>();
let flujosActivos = 0;

function admitirTurno(identidad: string) {
  const deLaCuenta = flujosPorIdentidad.get(identidad) ?? 0;
  if (flujosActivos >= MAX_FLUJOS_INSTANCIA || deLaCuenta >= MAX_FLUJOS_IDENTIDAD) return null;
  flujosActivos++;
  flujosPorIdentidad.set(identidad, deLaCuenta + 1);
  return () => {
    flujosActivos--;
    const pendientes = flujosPorIdentidad.get(identidad) ?? 0;
    if (pendientes <= 1) flujosPorIdentidad.delete(identidad);
    else flujosPorIdentidad.set(identidad, pendientes - 1);
  };
}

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

  const liberar = admitirTurno(identidad);
  if (!liberar) return errorJson('temporal', 'BenjaBot está atendiendo demasiadas preguntas. Espera un momento y vuelve a intentarlo.', 429);
  let flujoAbierto = false;
  try {
    const intento = await registrarIntento(identidad, id, cuerpo.intentoId, cuerpo.pregunta.trim(), leerEscenario(url));
    if (!intento) return errorJson('invalido', 'Ese intento ya corresponde a otra pregunta.', 409);
    const respuesta = responderPorEventos(intento.id, intento.pregunta, intento.escenario, request.signal, intento.guion, liberar);
    flujoAbierto = true;
    return respuesta;
  } finally {
    if (!flujoAbierto) liberar();
  }
}) satisfies APIRoute;
