import type { APIContext, APIRoute } from 'astro';
import { buscarContenidos } from '../../../servidor/catalogo';
import { errorJson, json, leerEscenario, leerPagina, simularLectura } from '../../../servidor/http';

export const prerender = false;

export const GET = (async ({ url, request }: Pick<APIContext, 'url' | 'request'>) => {
  const q = url.searchParams.get('q') ?? '';
  const tipo = url.searchParams.get('tipo') || 'todos';
  const pagina = leerPagina(url);
  if (tipo !== 'todos' && tipo !== 'post' && tipo !== 'comentario' && tipo !== 'clase' && tipo !== 'video') {
    return errorJson('invalido', 'Elige un tipo de contenido de la lista.');
  }
  if (pagina === null) return errorJson('invalido', 'Vuelve a la primera página de resultados.');

  const escenario = leerEscenario(url);
  await simularLectura(escenario, request.signal);
  return json(buscarContenidos(q, tipo, pagina, escenario));
}) satisfies APIRoute;
