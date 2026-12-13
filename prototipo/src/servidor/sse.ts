import { eventosTurno, type armarGuion } from './conversacion';
import type { Escenario } from '../domain/contratos';

export function responderPorEventos(
  turnoId: string, pregunta: string, escenario: Escenario, signal: AbortSignal,
  guion?: ReturnType<typeof armarGuion>, alCerrar?: () => void,
) {
  const cancelacion = new AbortController();
  const signalTurno = AbortSignal.any([signal, cancelacion.signal]);
  const eventos = eventosTurno(turnoId, pregunta, escenario, signalTurno, guion);
  const encoder = new TextEncoder();
  const latido = encoder.encode(': latido\n\n');
  let intervalo: ReturnType<typeof setInterval> | undefined;
  let plazo: ReturnType<typeof setTimeout> | undefined;
  let finalizar: () => void;
  let cerrado = false;

  function limpiar() {
    if (cerrado) return;
    cerrado = true;
    clearInterval(intervalo);
    clearTimeout(plazo);
    signal.removeEventListener('abort', finalizar);
    cancelacion.abort();
    alCerrar?.();
  }

  const flujo = new ReadableStream<Uint8Array>({
    start(controller) {
      finalizar = () => {
        if (cerrado) return;
        limpiar();
        controller.close();
      };
      if (signal.aborted) {
        finalizar();
        return;
      }
      signal.addEventListener('abort', finalizar, { once: true });
      intervalo = setInterval(() => {
        if ((controller.desiredSize ?? 0) > 0) controller.enqueue(latido);
      }, 5000);
      // El guion más largo dura 40 s. Libera plazas también si un lector deja de consumir.
      if (alCerrar) plazo = setTimeout(finalizar, 45_000);
    },
    async pull(controller) {
      try {
        const evento = await eventos.next();
        if (cerrado) return;
        if (evento.done) {
          finalizar();
          return;
        }
        const { value } = evento;
        controller.enqueue(encoder.encode(`id: ${value.seq}\ndata: ${JSON.stringify(value)}\n\n`));
        if (value.tipo === 'fin' || value.tipo === 'fallo' || value.tipo === 'detenido') finalizar();
      } catch (error) {
        if (cerrado) return;
        limpiar();
        controller.error(error);
      }
    },
    async cancel() {
      limpiar();
      await eventos.return(undefined);
    },
  });
  return new Response(flujo, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-store, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
