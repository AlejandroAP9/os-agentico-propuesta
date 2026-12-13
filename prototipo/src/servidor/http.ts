import type { CodigoFallo, Escenario, Resultado } from '../domain/contratos';
import { esEscenario } from '../domain/escenario';
import { paginaDeCursor } from '../domain/manifiesto';
import { esperar } from './espera';

const estadoPorFallo: Record<CodigoFallo, number> = {
  invalido: 409,
  sin_permiso: 403,
  no_existe: 404,
  temporal: 503,
};

export function json<T>(resultado: Resultado<T>, status?: number): Response {
  return Response.json(resultado, {
    status: status ?? (resultado.ok ? 200 : estadoPorFallo[resultado.fallo.codigo]),
    headers: { 'Cache-Control': 'no-store' },
  });
}

export function errorJson(codigo: CodigoFallo, mensaje: string, status?: number): Response {
  return json({ ok: false, fallo: { codigo, mensaje, reintentable: codigo === 'temporal' } }, status);
}

export function leerEscenario(url: URL): Escenario {
  const valor = url.searchParams.get('escenario');
  return esEscenario(valor) ? valor : 'normal';
}

export function leerPagina(url: URL): number | null {
  const cursor = url.searchParams.get('cursor');
  if (!cursor) return 1;
  if (!/^p[1-9]\d*$/.test(cursor)) return null;
  const pagina = paginaDeCursor(cursor);
  return Number.isSafeInteger(pagina) ? pagina : null;
}

export async function simularLectura(escenario: Escenario, signal: AbortSignal) {
  if (escenario === 'lento') await esperar(2500, signal);
}

/** Limita los bytes realmente recibidos, incluso si la petición omite Content-Length. */
export async function leerCuerpoJson(request: Request, maxBytes: number): Promise<
  { ok: true; cuerpo: unknown } | { ok: false; respuesta: Response }
> {
  const rechazar = (status: number, mensaje: string) => ({
    ok: false as const, respuesta: errorJson('invalido', mensaje, status),
  });
  const tipo = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  if (tipo !== 'application/json') return rechazar(415, 'Envía los datos como application/json.');
  const grande = () => rechazar(413, 'Los datos enviados superan el tamaño máximo permitido.');
  if (Number(request.headers.get('content-length')) > maxBytes) return grande();
  if (!request.body) return rechazar(400, 'Envía un cuerpo JSON válido.');

  const lector = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let texto = '';
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await lector.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) return grande();
      texto += decoder.decode(value, { stream: true });
    }
    const cuerpo: unknown = JSON.parse(texto + decoder.decode());
    return { ok: true, cuerpo };
  } catch {
    return rechazar(400, 'Envía un cuerpo JSON válido.');
  } finally {
    void lector.cancel().catch(() => {});
    lector.releaseLock();
  }
}
