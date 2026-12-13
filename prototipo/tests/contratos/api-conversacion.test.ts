import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fuente } from '../../src/data/catalogo';
import type { Escenario, EventoIA } from '../../src/domain/contratos';
import { IDS } from '../../src/domain/manifiesto';
import { MAX_FLUJOS_IDENTIDAD, MAX_FLUJOS_INSTANCIA, POST } from '../../src/pages/api/conversaciones/[id]/turnos';
import { eventosTurno } from '../../src/servidor/conversacion';
import { responderPorEventos } from '../../src/servidor/sse';

const intentoId = '4ea480be-9fd2-4d2e-ac5b-9d8187c127b8';
const turnoId = 'turno-de-prueba';
const pregunta = () => fuente(IDS.fuenteHallazgo)!.titulo;

async function leerEventos(escenario: Escenario, consulta = pregunta()) {
  const eventos: { tiempo: number; evento: EventoIA }[] = [];
  const inicio = Date.now();
  const lectura = (async () => {
    for await (const evento of eventosTurno(turnoId, consulta, escenario, new AbortController().signal)) {
      eventos.push({ tiempo: Date.now() - inicio, evento });
    }
  })();
  await vi.runAllTimersAsync();
  await lectura;
  expect(eventos.map(({ evento }) => evento.seq)).toEqual(eventos.map((_, i) => i + 1));
  return eventos;
}

describe('POST turnos de BenjaBot', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it.each([['normal', 6], ['ia-40s', 40], ['error-guardado', 6], ['lento', 6], ['vacio', 6]] as const)(
    'emite texto, fuentes y un turno completo en orden para %s',
    async (escenario, duracion) => {
      const eventos = await leerEventos(escenario);
      const tipos = eventos.map(({ evento }) => evento.tipo);
      expect(tipos.join(' ')).toMatch(/^en_curso(?: texto)+(?: fuente)+ fin$/);
      expect(eventos[0]).toEqual({ tiempo: 0, evento: { seq: 1, tipo: 'en_curso', duracionTipicaSeg: duracion } });
      expect(eventos[1]!.tiempo).toBeLessThan(2000);
      const ultimo = eventos.at(-1)!;
      expect(Math.abs(ultimo.tiempo - duracion * 1000)).toBeLessThan(10);
      const fragmentos = eventos.filter(({ evento }) => evento.tipo === 'texto');
      expect(fragmentos.at(-1)!.tiempo).toBeGreaterThan(duracion * 500);
      const texto = fragmentos.flatMap(({ evento }) => evento.tipo === 'texto' ? [evento.fragmento] : []).join('');
      const fuentes = eventos.flatMap(({ evento }) => evento.tipo === 'fuente' ? [evento.fuente] : []);
      expect(texto).toContain(pregunta());
      expect(fuentes).toContainEqual({
        id: IDS.fuenteHallazgo, tipo: 'video', titulo: pregunta(),
        autorNombre: 'María José Valenzuela de la Fuente', duracionMin: 34,
      });
      expect(ultimo.evento).toMatchObject({ turno: { id: turnoId, rol: 'benjabot', texto, fuentes } });
    },
  );

  it('da una salida útil cuando no hay fuentes y termina sin citas', async () => {
    const eventos = await leerEventos('normal', 'zzconsultaquenoexistezz');
    expect(eventos.some(({ evento }) => evento.tipo === 'fuente')).toBe(false);
    expect(eventos.at(-1)?.evento).toMatchObject({
      tipo: 'fin', turno: { texto: expect.stringContaining('Prueba con'), fuentes: [] },
    });
  });

  it('en ia-corte conserva sólo el texto emitido y permite reintentar', async () => {
    const eventos = await leerEventos('ia-corte');
    expect(eventos.map(({ evento }) => evento.tipo).join(' ')).toMatch(/^en_curso(?: texto)+ fallo$/);
    expect(Math.abs(eventos.at(-1)!.tiempo - 3000)).toBeLessThan(10);
    const textoParcial = eventos.flatMap(({ evento }) => evento.tipo === 'texto' ? [evento.fragmento] : []).join('');
    expect(eventos.at(-1)?.evento).toMatchObject({ tipo: 'fallo', textoParcial, fallo: { reintentable: true } });
  });

  it('en ia-falla emite fallo antes del primer texto', async () => {
    const eventos = await leerEventos('ia-falla');
    expect(eventos.map(({ evento }) => evento.tipo)).toEqual(['en_curso', 'fallo']);
    expect(eventos[1]?.evento).toMatchObject({ tipo: 'fallo', textoParcial: '', fallo: { reintentable: true } });
  });

  it('expone tramas SSE y libera el temporizador cuando se aborta la petición', async () => {
    const peticion = new AbortController();
    const respuesta = responderPorEventos(turnoId, 'zzconsultaquenoexistezz', 'ia-40s', peticion.signal);
    expect(respuesta.headers.get('content-type')).toContain('text/event-stream');
    expect(respuesta.headers.get('cache-control')).toContain('no-store');
    expect(respuesta.headers.get('x-accel-buffering')).toBe('no');
    const lector = respuesta.body!.getReader();
    const inicial = await lector.read();
    expect(new TextDecoder().decode(inicial.value)).toBe(
      'id: 1\ndata: {"seq":1,"tipo":"en_curso","duracionTipicaSeg":40}\n\n',
    );
    const fragmento = lector.read();
    await vi.advanceTimersByTimeAsync(800);
    expect(new TextDecoder().decode((await fragmento).value)).toContain('"tipo":"texto"');
    for (const ms of [4200, 5000]) {
      const latido = lector.read();
      await vi.advanceTimersByTimeAsync(ms);
      expect(new TextDecoder().decode((await latido).value)).toBe(': latido\n\n');
    }
    const pendiente = lector.read();
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(2);
    peticion.abort();
    expect(await pendiente).toEqual({ done: true, value: undefined });
    expect(vi.getTimerCount()).toBe(0);
  });

  it('cancela la espera al cerrar el lector y no emite si la señal ya estaba abortada', async () => {
    const peticion = new AbortController();
    const lector = responderPorEventos(turnoId, pregunta(), 'ia-40s', peticion.signal).body!.getReader();
    await lector.read();
    await vi.advanceTimersByTimeAsync(0);
    expect(vi.getTimerCount()).toBe(2);
    await lector.cancel();
    expect(vi.getTimerCount()).toBe(0);

    const eventos = eventosTurno(turnoId, pregunta(), 'normal', AbortSignal.abort());
    expect(await eventos.next()).toEqual({ done: true, value: undefined });
  });

  it('admite el primer turno de la ruta nueva y distingue errores de la transmisión', async () => {
    const peticion = new AbortController();
    const enviar = (id: string, cuerpo: unknown) => {
      const url = new URL(`https://example.test/api/conversaciones/${id}/turnos/?escenario=ia-40s`);
      const request = new Request(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo), signal: peticion.signal });
      return POST({ url, request, params: { id } });
    };

    const desconocida = await enviar('conversacion-inexistente', { pregunta: pregunta() });
    expect(desconocida.status).toBe(404);
    expect(await desconocida.json()).toMatchObject({ ok: false, fallo: { codigo: 'no_existe' } });
    const sinPregunta = await enviar('nueva', { pregunta: '  ' });
    expect(sinPregunta.status).toBe(400);
    expect(await sinPregunta.json()).toMatchObject({ ok: false, fallo: { codigo: 'invalido' } });

    const nueva = await enviar('h-123456abcdef', { pregunta: pregunta(), intentoId });
    expect(nueva.status).toBe(200);
    const lector = nueva.body!.getReader();
    expect(new TextDecoder().decode((await lector.read()).value)).toContain('"duracionTipicaSeg":40');
    peticion.abort();
    expect(await lector.read()).toEqual({ done: true, value: undefined });
  });
});

it('repite el mismo turno para peticiones simultáneas con el mismo intento', async () => {
  vi.useFakeTimers();
  try {
    const enviar = (pregunta: string, escenario: string, identidad: string = IDS.yo) => {
      const url = new URL(`https://example.test/api/conversaciones/nueva/turnos/?escenario=${escenario}`);
      const request = new Request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Identidad-Demo': identidad },
        body: JSON.stringify({ pregunta, intentoId }),
      });
      return POST({ url, request, params: { id: 'nueva' } });
    };
    const primero = await enviar(pregunta(), 'normal');
    expect((await enviar('Una pregunta distinta', 'normal')).status).toBe(409);
    const repetido = await enviar(pregunta(), 'ia-corte');
    const otraCuenta = await enviar(pregunta(), 'normal', IDS.otraIdentidad);
    const cuerpos = Promise.all([primero.text(), repetido.text(), otraCuenta.text()]);
    await vi.runAllTimersAsync();
    const [a, b, otro] = await cuerpos;
    expect(a).toContain('"tipo":"fin"');
    expect(b).toBe(a);
    expect(otro?.match(/"turno":\{"id":"([^"]+)"/)?.[1]).not.toBe(a?.match(/"turno":\{"id":"([^"]+)"/)?.[1]);
  } finally {
    vi.useRealTimers();
  }
});

it('limita los flujos por cuenta e instancia y libera plazas al cancelar, abortar, terminar o vencer', async () => {
  vi.useFakeTimers();
  const flujos: Response[] = [];
  const enviar = async (identidad: string, signal?: AbortSignal) => {
    const url = new URL('https://example.test/api/conversaciones/nueva/turnos/?escenario=ia-40s');
    const respuesta = await POST({
      url,
      request: new Request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Identidad-Demo': identidad },
        body: JSON.stringify({ pregunta: pregunta(), intentoId: crypto.randomUUID() }),
        signal: signal ?? null,
      }),
      params: { id: 'nueva' },
    });
    flujos.push(respuesta);
    return respuesta;
  };
  try {
    // Las cuentas de muestra las comparten todos los visitantes: el tope por cuenta admite a varios a la vez.
    expect(MAX_FLUJOS_IDENTIDAD).toBeGreaterThanOrEqual(8);
    expect(MAX_FLUJOS_INSTANCIA).toBeGreaterThan(MAX_FLUJOS_IDENTIDAD);
    expect(MAX_FLUJOS_INSTANCIA).toBeLessThan(2 * MAX_FLUJOS_IDENTIDAD);
    const control = new AbortController();
    const propios = await Promise.all(Array.from({ length: MAX_FLUJOS_IDENTIDAD }, (_, i) =>
      enviar(IDS.yo, i === 1 ? control.signal : undefined)));
    expect(propios.every((r) => r.status === 200)).toBe(true);
    const a = propios[0]!;
    const porCuenta = await enviar(IDS.yo);
    expect(porCuenta.status).toBe(429);
    expect(await porCuenta.json()).toMatchObject({ ok: false, fallo: {
      codigo: 'temporal', reintentable: true, mensaje: expect.stringContaining('demasiadas preguntas'),
    } });
    const otros = await Promise.all(Array.from({ length: MAX_FLUJOS_INSTANCIA - MAX_FLUJOS_IDENTIDAD }, () =>
      enviar(IDS.otraIdentidad)));
    expect(otros.every((r) => r.status === 200)).toBe(true);
    expect((await enviar(IDS.otraIdentidad)).status).toBe(429);
    await a.body!.cancel();
    const sinConsumir = await enviar(IDS.otraIdentidad);
    expect(sinConsumir.status).toBe(200);
    control.abort();
    const d = await enviar(IDS.yo);
    expect(d.status).toBe(200);
    const lectura = d.text();
    await vi.advanceTimersByTimeAsync(40_000);
    expect(await lectura).toContain('"tipo":"fin"');
    const e = await enviar(IDS.yo);
    expect(e.status).toBe(200);
    await vi.advanceTimersByTimeAsync(5_000);
    expect((await enviar(IDS.otraIdentidad)).status).toBe(200);
  } finally {
    await Promise.all(flujos.filter((r) => !r.bodyUsed).map((r) => r.body?.cancel()));
    vi.useRealTimers();
  }
});
