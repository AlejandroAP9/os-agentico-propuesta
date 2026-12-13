import type { APIContext, APIRoute } from 'astro';
import { consultarHallazgo } from '../../../../servidor/catalogo';
import { json, leerEscenario, simularLectura } from '../../../../servidor/http';

export const prerender = false;

export const GET = (async ({ url, request }: Pick<APIContext, 'url' | 'request'>) => {
  const escenario = leerEscenario(url);
  await simularLectura(escenario, request.signal);
  return json(consultarHallazgo(escenario));
}) satisfies APIRoute;
