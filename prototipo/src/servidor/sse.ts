import { eventosTurno, type armarGuion } from './conversacion';
import type { Escenario } from '../domain/contratos';

export function responderPorEventos(
  turnoId: string, pregunta: string, escenario: Escenario, signal: AbortSignal,
  guion?: ReturnType<typeof armarGuion>,
) {
  const cancelacion = new AbortController();
  const signalTurno = AbortSignal.any([signal, cancelacion.signal]);
  const eventos = eventosTurno(turnoId, pregunta, escenario, signalTurno, guion);
  const encoder = new TextEncoder();
  const latido = encoder.encode(': latido\n\n');
  let intervalo: ReturnType<typeof setInterval> | undefined;
  const detenerLatidos = () => {
    clearInterval(intervalo);
    signalTurno.removeEventListener('abort', detenerLatidos);
  };
  const flujo = new ReadableStream<Uint8Array>({
    start(controller) {
      if (signalTurno.aborted) return;
      intervalo = setInterval(() => {
        if ((controller.desiredSize ?? 0) > 0) controller.enqueue(latido);
      }, 5000);
      signalTurno.addEventListener('abort', detenerLatidos, { once: true });
    },
    async pull(controller) {
      const evento = await eventos.next();
      if (cancelacion.signal.aborted) return;
      if (evento.done || signal.aborted) {
        detenerLatidos();
        controller.close();
      } else {
        controller.enqueue(encoder.encode(`id: ${evento.value.seq}\ndata: ${JSON.stringify(evento.value)}\n\n`));
      }
    },
    async cancel() {
      detenerLatidos();
      cancelacion.abort();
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
