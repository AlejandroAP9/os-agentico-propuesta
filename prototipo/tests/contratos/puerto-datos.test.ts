import { afterEach, describe, expect, it, vi } from 'vitest';
import type { EventoIA, Fallo, ResultadoBusqueda } from '../../src/domain/contratos';
import type { DatosOS } from '../../src/domain/datos';
import { AHORA_DEMO, IDS } from '../../src/domain/manifiesto';
import { adaptadorHttp } from '../../src/interactions/adaptador-http';
import { GET as getRanking } from '../../src/pages/api/ranking';
import { GET as getHallazgo } from '../../src/pages/api/yo/hallazgo';
import { POST } from '../../src/pages/api/conversaciones/[id]/turnos';
import { PUT } from '../../src/pages/api/yo/guardados/[id]';

function sinCoincidencias(q: string, tipo: ResultadoBusqueda['tipo']): ResultadoBusqueda {
  return { q, tipo, elementos: [], siguiente: null, total: 0, facetas: { post: 0, comentario: 0, clase: 0, video: 0 } };
}

const cursorInvalido: Fallo = {
  codigo: 'invalido',
  mensaje: 'Vuelve a la primera página de resultados.',
  reintentable: false,
};

function enMemoria(): DatosOS {
  const guardados = new Set<string>();
  const fuente = {
    id: 'fuente-remota', tipo: 'clase', titulo: 'Una clase nueva', autorNombre: 'Autora remota',
  } as const;
  return {
    async buscar(q, tipo, cursor) {
      return cursor === null ? { ok: true, dato: sinCoincidencias(q, tipo) } : { ok: false, fallo: cursorInvalido };
    },
    async miembros() {
      return { ok: true, dato: { elementos: [], siguiente: null } };
    },
    async hallazgo() {
      return { ok: true, dato: { conversacionId: 'hilo-remoto', motivo: 'Para preparar la llamada', fecha: AHORA_DEMO, fuente } };
    },
    async ranking(periodo) {
      return { ok: true, dato: { periodo, top: [], tuFila: {
        puesto: 1, miembroId: 'miembro-remoto', puntos: 0, nombre: 'Persona remota', iniciales: 'PR',
      } } };
    },
    async *responder(id, pregunta, signal) {
      const textoParcial = signal.aborted ? '' : `Respuesta a «${pregunta}».`;
      if (textoParcial) yield { seq: 1, tipo: 'texto', fragmento: textoParcial };
      const seq = textoParcial ? 2 : 1;
      if (signal.aborted) {
        yield { seq, tipo: 'detenido', textoParcial };
        return;
      }
      yield { seq, tipo: 'fuente', fuente };
      yield { seq: seq + 1, tipo: 'fin', turno: { id, rol: 'benjabot', texto: textoParcial, fuentes: [fuente], fecha: AHORA_DEMO } };
    },
    async guardar(fuenteId, activo) {
      if (fuenteId !== IDS.fuenteHallazgo) {
        return { ok: false, fallo: { codigo: 'no_existe', mensaje: 'No encontramos esa fuente.', reintentable: false } };
      }
      if (activo) guardados.add(fuenteId);
      else guardados.delete(fuenteId);
      return { ok: true, dato: { fuenteId, activo: guardados.has(fuenteId) } };
    },
  };
}

function porHttp(): DatosOS {
  vi.stubGlobal('document', { documentElement: { dataset: { escenario: 'normal' } } });
  vi.stubGlobal('localStorage', { getItem: () => null });
  // Sustituye la conexión de red. Las escrituras y el flujo SSE pasan por sus rutas reales.
  vi.stubGlobal('fetch', async (ruta: string, opciones?: RequestInit) => {
    const url = new URL(ruta, 'https://os.example');
    const request = new Request(url, opciones);
    const [, api, recurso, segmento, idGuardado] = url.pathname.split('/');
    if (api === 'api' && request.method === 'GET' && recurso === 'contenidos') {
      return url.searchParams.has('cursor')
        ? Response.json({ ok: false, fallo: cursorInvalido }, { status: 400 })
        : Response.json({ ok: true, dato: sinCoincidencias(url.searchParams.get('q') ?? '', 'todos') });
    }
    if (api === 'api' && request.method === 'GET' && recurso === 'ranking') {
      return getRanking({ url, request });
    }
    if (api === 'api' && request.method === 'GET' && recurso === 'yo' && segmento === 'hallazgo') {
      return getHallazgo({ url, request });
    }
    if (api === 'api' && request.method === 'PUT' && recurso === 'yo' && segmento === 'guardados' && idGuardado) {
      return PUT({ url, request, params: { id: decodeURIComponent(idGuardado) } });
    }
    if (api === 'api' && segmento && request.method === 'POST' && recurso === 'conversaciones') {
      return POST({ url, request, params: { id: decodeURIComponent(segmento) } });
    }
    throw new Error(`Petición inesperada en el contrato: ${request.method} ${url.pathname}`);
  });
  return adaptadorHttp;
}

afterEach(() => vi.unstubAllGlobals());

describe.each([
  { nombre: 'memoria', crear: enMemoria },
  { nombre: 'HTTP', crear: porHttp },
])('Puerto DatosOS con adaptador en $nombre', ({ crear }) => {
  it('distingue una búsqueda vacía de un fallo', async () => {
    const datos = crear();
    const q = 'consulta sin coincidencias';
    expect(await datos.buscar(q, 'todos', null)).toEqual({
      ok: true, dato: { q, tipo: 'todos', elementos: [], siguiente: null, total: 0,
        facetas: { post: 0, comentario: 0, clase: 0, video: 0 } },
    });
    expect(await datos.buscar(q, 'todos', 'invalido')).toEqual({ ok: false, fallo: cursorInvalido });
  });

  it('emite un solo evento detenido con el texto recibido y cierra el turno', async () => {
    const datos = crear();
    const control = new AbortController();
    const eventos: EventoIA[] = [];
    for await (const evento of datos.responder('nueva', 'primera reunión', control.signal)) {
      eventos.push(evento);
      if (evento.tipo === 'texto') control.abort();
    }
    const texto = eventos.find((evento) => evento.tipo === 'texto');
    if (!texto) throw new Error('Se esperaba texto antes de detener.');
    expect(texto.fragmento.length).toBeGreaterThan(0);
    expect(eventos.filter(({ tipo }) => tipo !== 'en_curso')).toEqual([
      texto, { seq: texto.seq + 1, tipo: 'detenido', textoParcial: texto.fragmento },
    ]);
  });

  it('entrega los datos de presentación de la fila propia y del hallazgo', async () => {
    const datos = crear();
    expect(await datos.ranking('7d')).toMatchObject({
      ok: true, dato: { periodo: '7d', tuFila: {
        miembroId: expect.any(String), nombre: expect.stringMatching(/\S/), iniciales: expect.stringMatching(/\S/),
      } },
    });
    expect(await datos.hallazgo()).toMatchObject({
      ok: true, dato: { conversacionId: expect.any(String), motivo: expect.any(String), fuente: {
        id: expect.any(String), titulo: expect.stringMatching(/\S/), tipo: expect.any(String), autorNombre: expect.stringMatching(/\S/),
      } },
    });
  });

  it('entrega citas completas durante el flujo y en el turno final', async () => {
    const datos = crear();
    const eventos: EventoIA[] = [];
    for await (const evento of datos.responder('nueva', 'primera reunión', new AbortController().signal)) {
      eventos.push(evento);
    }
    const citas = eventos.flatMap((evento) => evento.tipo === 'fuente' ? [evento.fuente] : []);
    expect(citas[0]).toMatchObject({
      id: expect.any(String), titulo: expect.stringMatching(/\S/), tipo: expect.any(String), autorNombre: expect.stringMatching(/\S/),
    });
    expect(eventos.at(-1)).toMatchObject({ tipo: 'fin', turno: { fuentes: citas } });
  }, 12_000);

  it('confirma el guardado y su retirada y distingue una fuente inexistente', async () => {
    const datos = crear();
    const fuenteId = IDS.fuenteHallazgo;
    expect(await datos.guardar(fuenteId, true)).toEqual({ ok: true, dato: { fuenteId, activo: true } });
    expect(await datos.guardar(fuenteId, false)).toEqual({ ok: true, dato: { fuenteId, activo: false } });
    expect(await datos.guardar('sin-fuente', true)).toEqual({
      ok: false, fallo: { codigo: 'no_existe', mensaje: 'No encontramos esa fuente.', reintentable: false },
    });
  });
});
