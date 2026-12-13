import type { APIContext, APIRoute } from 'astro';
import { buscarMiembros } from '../../../servidor/catalogo';
import { errorJson, json, leerEscenario, leerPagina, simularLectura } from '../../../servidor/http';

export const prerender = false;

export const GET = (async ({ url, request }: Pick<APIContext, 'url' | 'request'>) => {
  const pagina = leerPagina(url);
  if (pagina === null) return errorJson('invalido', 'Vuelve a la primera página del directorio.');

  await simularLectura(leerEscenario(url), request.signal);
  return json(buscarMiembros(url.searchParams.get('q') ?? '', pagina));
}) satisfies APIRoute;
