import type { APIContext, APIRoute } from 'astro';
import { consultarRanking } from '../../../servidor/catalogo';
import { errorJson, json, leerEscenario, simularLectura } from '../../../servidor/http';

export const prerender = false;

export const GET = (async ({ url, request }: Pick<APIContext, 'url' | 'request'>) => {
  const periodo = url.searchParams.get('periodo') || '30d';
  if (periodo !== '7d' && periodo !== '30d' && periodo !== 'historico') {
    return errorJson('invalido', 'Elige un período del Ranking.');
  }

  await simularLectura(leerEscenario(url), request.signal);
  return json(consultarRanking(periodo, url.searchParams.get('miembro')));
}) satisfies APIRoute;
