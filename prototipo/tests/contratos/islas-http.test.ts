import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { conEvento } from '../../src/interactions/conversacion';
import { responderPorEventos } from '../../src/servidor/sse';
import type { EventoIA } from '../../src/domain/contratos';
import { adaptadorHttp, leerSSE } from '../../src/interactions/adaptador-http';

const encoder = new TextEncoder();
const trama = (evento: EventoIA) => `id: ${evento.seq}\r\ndata: ${JSON.stringify(evento)}\r\n\r\n`;
const fragmento: EventoIA = { seq: 1, tipo: 'texto', fragmento: 'Reunión con BenjaBot.' };
const recolectar = async (eventos: AsyncIterable<EventoIA>) => {
  const recibidos: EventoIA[] = [];
  for await (const evento of eventos) recibidos.push(evento);
  return recibidos;
};
const stream = (piezas: Uint8Array[]) => new ReadableStream<Uint8Array>({
  start(control) {
    piezas.forEach((pieza) => control.enqueue(pieza));
    control.close();
  },
});

beforeEach(() => {
  const sesion = new Map<string, string>();
  vi.stubGlobal('sessionStorage', {
    getItem: (clave: string) => sesion.get(clave) ?? null,
    setItem: (clave: string, valor: string) => sesion.set(clave, valor),
  });
  vi.stubGlobal('document', { documentElement: { dataset: { escenario: 'ia-corte' } } });
  vi.stubGlobal('localStorage', { getItem: () => null });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('propaga el escenario, los parámetros, la señal y el estado confirmado', async () => {
  const fetch = vi.fn().mockImplementation(() => Response.json({
    ok: true, dato: { fuenteId: 'v-101', activo: true },
  }));
  vi.stubGlobal('fetch', fetch);
  const signal = new AbortController().signal;
  await adaptadorHttp.buscar('reunión & ventas', 'video', 'p2', signal);
  await adaptadorHttp.miembros('agencia', 'p20', signal);
  await adaptadorHttp.ranking('7d', signal);
  expect(await adaptadorHttp.guardar('v-101', true)).toMatchObject({ ok: true, dato: { activo: true } });
  expect(fetch.mock.calls).toEqual([
    ['/api/contenidos/?escenario=ia-corte&q=reuni%C3%B3n+%26+ventas&tipo=video&cursor=p2', { signal }],
    ['/api/miembros/?escenario=ia-corte&q=agencia&cursor=p20', { signal }],
    ['/api/ranking/?escenario=ia-corte&periodo=7d', { signal }],
    ['/api/yo/guardados/v-101/?escenario=ia-corte', expect.objectContaining({ method: 'PUT', body: '{"activo":true}' })],
  ]);
});

it('reconstruye eventos SSE aunque UTF-8 y el separador lleguen en fragmentos distintos', async () => {
  const fuente = { tipo: 'fuente', seq: 2, fuente: {
    id: 'ajena-al-catalogo', tipo: 'clase', titulo: 'Título remoto', autorNombre: 'Autora remota',
  } } as const;
  const bytes = encoder.encode(`: un comentario\r\n\r\n${trama(fragmento)}${trama(fuente)}`);
  const trozos = Array.from(bytes, (byte) => Uint8Array.of(byte));
  expect(await recolectar(leerSSE(stream(trozos), new AbortController().signal))).toEqual([fragmento, fuente]);
});

it('envía la pregunta por POST y convierte un EOF incompleto en fallo con texto parcial', async () => {
  const fetch = vi.fn().mockResolvedValue(new Response(stream([encoder.encode(trama(fragmento))]), {
    headers: { 'Content-Type': 'text/event-stream' },
  }));
  vi.stubGlobal('fetch', fetch);
  const signal = new AbortController().signal;
  const r = await recolectar(adaptadorHttp.responder('nueva', '¿Cómo preparo la reunión?', signal));
  expect(fetch).toHaveBeenCalledWith('/api/conversaciones/nueva/turnos/?escenario=ia-corte',
    expect.objectContaining({ method: 'POST', signal: expect.any(AbortSignal), body: expect.stringMatching(/^\{"pregunta":"¿Cómo preparo la reunión\?","intentoId":"[a-f0-9-]{36}"\}$/) }));
  expect(r).toEqual([fragmento, expect.objectContaining({ tipo: 'fallo', seq: 2, textoParcial: fragmento.fragmento })]);
});

it('aborta la lectura y conserva el texto ya recibido', async () => {
  const cancelar = vi.fn();
  const flujo = new ReadableStream<Uint8Array>({
    start: (control) => control.enqueue(encoder.encode(trama(fragmento))),
    cancel: cancelar,
  });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(flujo, { headers: { 'Content-Type': 'text/event-stream' } })));
  const control = new AbortController();
  const recibidos: EventoIA[] = [];
  for await (const evento of adaptadorHttp.responder('c1', 'Preparar la reunión', control.signal)) {
    recibidos.push(evento);
    if (evento.tipo === 'texto') control.abort();
  }
  expect(cancelar).toHaveBeenCalledOnce();
  expect(recibidos).toEqual([fragmento, { tipo: 'detenido', seq: 2, textoParcial: fragmento.fragmento }]);
});

it('conserva el error del servidor y distingue una respuesta HTTP ilegible', async () => {
  const fallo = { ok: false, fallo: { codigo: 'invalido', mensaje: 'Elige un período.', reintentable: false } };
  const fetch = vi.fn().mockResolvedValueOnce(Response.json(fallo, { status: 400 }))
    .mockResolvedValueOnce(new Response('Servicio no disponible', { status: 503 }));
  vi.stubGlobal('fetch', fetch);
  expect(await adaptadorHttp.ranking('7d')).toEqual(fallo);
  expect(await adaptadorHttp.ranking('7d')).toMatchObject({ ok: false, fallo: { codigo: 'temporal' } });
});

it('pide la fila propia del Ranking con la identidad alternativa', async () => {
  vi.stubGlobal('localStorage', { getItem: () => 'm-otra' });
  const fetch = vi.fn().mockResolvedValue(Response.json({ ok: true, dato: {} }));
  vi.stubGlobal('fetch', fetch);
  await adaptadorHttp.ranking('historico');
  expect(fetch).toHaveBeenCalledWith('/api/ranking/?escenario=ia-corte&periodo=historico&miembro=m-otra', { signal: null });
});


it('los latidos no cuentan como progreso y el fallo conserva el texto parcial', async () => {
  vi.useFakeTimers();
  const cancelar = vi.fn();
  let enviarLatido!: () => void;
  const flujo = new ReadableStream<Uint8Array>({
    start(control) {
      control.enqueue(encoder.encode(trama(fragmento)));
      enviarLatido = () => control.enqueue(encoder.encode(': latido\n\n'));
    },
    cancel: cancelar,
  });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(flujo, { headers: { 'Content-Type': 'text/event-stream' } })));
  const control = new AbortController();
  const lector = adaptadorHttp.responder('nueva', 'Preparar la reunión', control.signal)[Symbol.asyncIterator]();
  expect((await lector.next()).value).toEqual(fragmento);
  const pendiente = lector.next();
  await vi.advanceTimersByTimeAsync(5000);
  enviarLatido();
  await vi.advanceTimersByTimeAsync(16_999);
  expect(cancelar).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect((await pendiente).value).toMatchObject({
    seq: 2, tipo: 'fallo', textoParcial: fragmento.fragmento,
    fallo: { mensaje: 'BenjaBot dejó de responder. Intenta de nuevo.', reintentable: true },
  });
  expect(cancelar).toHaveBeenCalledOnce();
  expect(control.signal.aborted).toBe(false);
  expect((await lector.next()).done).toBe(true);
});

it.each(['ia-corte', 'ia-falla'])('sólo envía %s en el primer intento del turno', async (escenario) => {
  document.documentElement.dataset['escenario'] = escenario;
  const fetch = vi.fn().mockImplementation(() => new Response(stream([]), { headers: { 'Content-Type': 'text/event-stream' } }));
  vi.stubGlobal('fetch', fetch);
  const { signal } = new AbortController();
  for (const id of ['h-123456abcdef', 'h-123456abcdea']) {
    for (const turno of [0, 0, 1, 1]) {
      await recolectar(adaptadorHttp.responder(id, 'primera reunión', signal, turno));
    }
  }
  expect(fetch.mock.calls.map(([url]) => new URL(url, 'https://example.test').searchParams.get('escenario')))
    .toEqual([escenario, 'normal', escenario, 'normal', escenario, 'normal', escenario, 'normal']);
});

it('envía error-guardado una vez por fuente y acción', async () => {
  document.documentElement.dataset['escenario'] = 'error-guardado';
  const fetch = vi.fn().mockImplementation(() => Response.json({ ok: true, dato: {} }));
  vi.stubGlobal('fetch', fetch);
  await adaptadorHttp.guardar('v-101', true);
  await adaptadorHttp.guardar('v-101', true);
  await adaptadorHttp.guardar('v-101', false);
  await adaptadorHttp.guardar('v-101', false);
  expect(fetch.mock.calls.map(([url]) => new URL(url, 'https://example.test').searchParams.get('escenario')))
    .toEqual(['error-guardado', 'normal', 'error-guardado', 'normal']);
});

it('termina a los 60 s aunque haya progreso continuo', async () => {
  vi.useFakeTimers();
  let enviar!: (evento: EventoIA) => void;
  const cancelar = vi.fn();
  const flujo = new ReadableStream<Uint8Array>({
    start(control) { enviar = (evento) => control.enqueue(encoder.encode(trama(evento))); },
    cancel: cancelar,
  });
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(flujo, { headers: { 'Content-Type': 'text/event-stream' } })));
  const lectura = recolectar(adaptadorHttp.responder('nueva', 'Pregunta de prueba', new AbortController().signal));
  for (let seq = 1; seq <= 5; seq++) {
    await vi.advanceTimersByTimeAsync(10_000);
    enviar({ ...fragmento, seq });
  }
  await vi.advanceTimersByTimeAsync(9999);
  expect(cancelar).not.toHaveBeenCalled();
  await vi.advanceTimersByTimeAsync(1);
  expect((await lectura).at(-1)).toMatchObject({
    seq: 6, tipo: 'fallo', fallo: { mensaje: expect.stringContaining('tiempo máximo'), reintentable: true },
  });
  expect(cancelar).toHaveBeenCalledOnce();
});

it.each([
  '{', '{"tipo":"fin","seq":2,"turno":{"texto":"incompleto"}}', '{"tipo":"texto","seq":2,"fragmento":42}',
  '{"tipo":"desconocido","seq":2}', '{"tipo":"fuente","seq":2,"fuenteId":"v-101"}', '',
])(
  'convierte una trama malformada en fallo reintentable conservando el parcial: %s', async (invalida) => {
    const flujo = stream([encoder.encode(`${trama(fragmento)}data: ${invalida}\n\n`)]);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(flujo, { headers: { 'Content-Type': 'text/event-stream' } })));
    const recibidos = await recolectar(adaptadorHttp.responder('nueva', 'Pregunta', new AbortController().signal));
    expect(recibidos).toEqual([fragmento, expect.objectContaining({
      tipo: 'fallo', textoParcial: fragmento.fragmento, fallo: expect.objectContaining({ reintentable: true }),
    })]);
  },
);

it('rechaza estructuras HTTP incompletas y confirmaciones de otra fuente', async () => {
  const fetch = vi.fn().mockResolvedValueOnce(Response.json({ ok: true, dato: { elementos: [], siguiente: null } }))
    .mockResolvedValueOnce(Response.json({ ok: true, dato: { elementos: [null], siguiente: null } }))
    .mockResolvedValueOnce(Response.json({ ok: true, dato: { periodo: '7d', top: [],
      tuFila: { miembroId: 'remoto', puesto: 1, puntos: 90 },
    } }))
    .mockResolvedValueOnce(Response.json({ ok: true, dato: { fuente: { id: 'v-101' } } }))
    .mockResolvedValueOnce(Response.json({ ok: true, dato: { fuenteId: 'otra', activo: true } }))
    .mockResolvedValueOnce(Response.json({ ok: false }, { status: 503 }))
    .mockResolvedValueOnce(Response.json({ ok: true, dato: { elementos: [], siguiente: null } }));
  vi.stubGlobal('fetch', fetch);
  for (const r of [
    await adaptadorHttp.buscar('reunión', 'todos', null),
    await adaptadorHttp.miembros('agencia', null),
    await adaptadorHttp.ranking('7d'),
    await adaptadorHttp.hallazgo(),
    await adaptadorHttp.guardar('v-101', true),
    await adaptadorHttp.ranking('7d'),
  ]) {
    expect(r).toMatchObject({ ok: false, fallo: { reintentable: true } });
  }
  expect(await adaptadorHttp.miembros('', null)).toEqual({ ok: true, dato: { elementos: [], siguiente: null } });
});

it('reutiliza el intento cuando se pierde la confirmación del turno', async () => {
  const falloServidor: EventoIA = {
    seq: 1, tipo: 'fallo', textoParcial: '',
    fallo: { codigo: 'temporal', mensaje: 'Intenta de nuevo.', reintentable: true },
  };
  const fetch = vi.fn()
    .mockImplementationOnce(() => new Response(stream([]), { headers: { 'Content-Type': 'text/event-stream' } }))
    .mockImplementationOnce(() => new Response(stream([encoder.encode(trama(falloServidor))]), {
      headers: { 'Content-Type': 'text/event-stream' },
    }));
  vi.stubGlobal('fetch', fetch);
  const { signal } = new AbortController();
  const pregunta = '¿Cómo preparo la reunión?';
  const corte = await adaptadorHttp.responder('nueva', pregunta, signal, 0).next();
  if (corte.done || corte.value.tipo !== 'fallo') throw new Error('Se esperaba un fallo de transporte.');
  const turno = conEvento({ pregunta, respuesta: '', fuentes: [], estado: 'en-curso' }, corte.value);
  expect(turno.repetirIntento).toMatch(/^[a-f0-9-]{36}$/);
  const eventos = await recolectar(adaptadorHttp.responder('nueva', pregunta, signal, 0, turno.repetirIntento));
  expect(fetch.mock.calls[0]?.[1].body).toBe(fetch.mock.calls[1]?.[1].body);
  expect(eventos).toEqual([falloServidor]);
});

it('completa la demo de 40 segundos incluso con el guion de dos fragmentos', async () => {
  vi.useFakeTimers();
  const pregunta = 'zzconsultaquenoexistezz';
  document.documentElement.dataset['escenario'] = 'ia-40s';
  const fetch = vi.fn((_url: string, { signal }: { signal: AbortSignal }) =>
    responderPorEventos('demo', pregunta, 'ia-40s', signal));
  vi.stubGlobal('fetch', fetch);
  const lectura = recolectar(adaptadorHttp.responder('nueva', pregunta, new AbortController().signal));
  await vi.advanceTimersByTimeAsync(40_000);
  expect((await lectura).at(-1)).toMatchObject({ tipo: 'fin', turno: { id: 'demo', fuentes: [] } });
});
