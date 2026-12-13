import type { Escenario, EstadoGuardado, Fallo, Resultado } from '../domain/contratos';
import { esBusqueda, esDetalleHallazgo, esEventoIA, esFallo, esGuardado, esPaginaMiembros, esRanking, objeto } from '../domain/validacion';
import type { DatosOS, EventoConversacion } from '../domain/datos';
import { esEscenario, escenarioActual, escenarioParaOperacion } from '../domain/escenario';
import { IDS } from '../domain/manifiesto';
import { claveSesion, identidadActual } from './estado-demo';
import { almacenSeguro } from '../domain/almacenamiento.js';

const falloRed: Fallo = {
  codigo: 'temporal',
  mensaje: 'Se interrumpió la conexión. Intenta de nuevo.',
  reintentable: true,
};

// El guion de 40 s puede dejar casi 20 s entre dos eventos útiles.
const LIMITE_SIN_PROGRESO_MS = 22_000;
const LIMITE_TOTAL_MS = 60_000;
const falloDuracion: Fallo = {
  codigo: 'temporal',
  mensaje: 'BenjaBot superó el tiempo máximo de respuesta. Intenta de nuevo.',
  reintentable: true,
};
const falloInactividad: Fallo = {
  codigo: 'temporal',
  mensaje: 'BenjaBot dejó de responder. Intenta de nuevo.',
  reintentable: true,
};

function url(ruta: string, valores: Record<string, string | null> = {}, escenario: Escenario = escenarioActual()) {
  const params = new URLSearchParams({ escenario });
  for (const [clave, valor] of Object.entries(valores)) {
    if (valor !== null) params.set(clave, valor);
  }
  return `${ruta}?${params}`;
}

const tipoContenido = (respuesta: Response) =>
  respuesta.headers.get('Content-Type')?.split(';')[0]?.trim().toLowerCase();

const LIMITE_HTTP_MS = 10_000;

function plazoHttp(signal?: AbortSignal) {
  const plazo = AbortSignal.timeout(LIMITE_HTTP_MS);
  return signal ? AbortSignal.any([signal, plazo]) : plazo;
}

async function resultado<T>(ruta: string, validar: (dato: unknown) => dato is T, opciones: RequestInit): Promise<Resultado<T>> {
  try {
    const respuesta = await fetch(ruta, opciones);
    if (tipoContenido(respuesta) !== 'application/json') return { ok: false, fallo: falloRed };
    const cuerpo: unknown = await respuesta.json();
    if (objeto(cuerpo)) {
      if (cuerpo['ok'] === false && esFallo(cuerpo['fallo'])) return { ok: false, fallo: cuerpo['fallo'] };
      if (respuesta.ok && cuerpo['ok'] === true && validar(cuerpo['dato'])) return { ok: true, dato: cuerpo['dato'] };
    }
  } catch {
    // Cualquier respuesta que no se pueda leer se trata como fallo de conexión.
  }
  return { ok: false, fallo: falloRed };
}

/** Lee tramas completas aunque el navegador divida una línea o un carácter UTF-8. */
export async function* leerSSE(
  stream: ReadableStream<Uint8Array>, signal: AbortSignal,
) {
  const lector = stream.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  const cancelar = () => { void lector.cancel().catch(() => {}); };
  signal.addEventListener('abort', cancelar, { once: true });
  const maximaLongitudTrama = 65_536;
  let buffer = '';
  try {
    while (!signal.aborted) {
      const lectura = await lector.read();
      if (signal.aborted) return;
      buffer += lectura.done ? decoder.decode() : decoder.decode(lectura.value, { stream: true });
      let separador = /\r?\n\r?\n/.exec(buffer);
      while (separador && !signal.aborted) {
        if (separador.index > maximaLongitudTrama) throw new Error('Trama de BenjaBot demasiado grande.');
        const trama = buffer.slice(0, separador.index);
        buffer = buffer.slice(separador.index + separador[0].length);
        const datos = trama.split(/\r?\n/)
          .filter((linea) => linea === 'data' || linea.startsWith('data:'))
          .map((linea) => linea.slice(5).replace(/^ /, ''));
        if (datos.length) {
          const evento: unknown = JSON.parse(datos.join('\n'));
          if (!esEventoIA(evento)) throw new Error('Evento de BenjaBot inválido.');
          yield evento;
        }
        separador = /\r?\n\r?\n/.exec(buffer);
      }
      if (buffer.length > maximaLongitudTrama) throw new Error('Trama de BenjaBot demasiado grande.');
      if (lectura.done) return;
    }
  } finally {
    signal.removeEventListener('abort', cancelar);
    cancelar();
    lector.releaseLock();
  }
}

type DatosHttp = Omit<DatosOS, 'responder'> & {
  responder(id: string, pregunta: string, signal: AbortSignal, turno?: number, intentoId?: string): AsyncGenerator<EventoConversacion>;
};

export const adaptadorHttp: DatosHttp = {
  buscar: (q, tipo, cursor, signal) =>
    resultado(url('/api/contenidos/', { q, tipo, cursor }), esBusqueda, { signal: plazoHttp(signal) }),
  miembros: (q, cursor, signal) =>
    resultado(url('/api/miembros/', { q, cursor }), esPaginaMiembros, { signal: plazoHttp(signal) }),
  hallazgo() {
    const escenario = escenarioParaOperacion('hallazgo', 'error-region');
    return resultado(url('/api/yo/hallazgo/', {}, escenario), esDetalleHallazgo, {
      signal: plazoHttp(),
    });
  },
  ranking(periodo, signal) {
    const miembro = identidadActual() === IDS.otraIdentidad ? IDS.otraIdentidad : null;
    return resultado(url('/api/ranking/', { periodo, miembro }), esRanking, { signal: plazoHttp(signal) });
  },
  guardar(id, activo) {
    const identidad = identidadActual();
    const escenario = escenarioParaOperacion(JSON.stringify(['guardar', identidad, id, activo]), 'error-guardado');
    const validaConfirmacion = (dato: unknown): dato is EstadoGuardado =>
      esGuardado(dato) && dato.fuenteId === id && dato.activo === activo;
    return resultado(url(`/api/yo/guardados/${encodeURIComponent(id)}/`, {}, escenario), validaConfirmacion, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Identidad-Demo': identidad },
      body: JSON.stringify({ activo }),
      signal: plazoHttp(),
    });
  },
  async *responder(id, pregunta, signal, turno, intentoId) {
    if (signal.aborted) {
      yield { seq: 1, tipo: 'detenido', textoParcial: '' };
      return;
    }
    const identidad = identidadActual();
    const sesion = almacenSeguro('sessionStorage');
    const operacion = JSON.stringify(['responder', identidad, id, turno ?? pregunta]);
    const intento = intentoId ?? crypto.randomUUID();
    const clave = claveSesion(identidad, `intento:${intento}`);
    const anterior = sesion.getItem(clave);
    const escenario = esEscenario(anterior) ? anterior : escenarioParaOperacion(operacion, 'ia-corte', 'ia-falla');
    const recuperarFalloSimulado = Boolean(intentoId) && (escenario === 'ia-corte' || escenario === 'ia-falla');

    let reanudarEnNormal = false;
    for await (const evento of transmitir(id, pregunta, signal, identidad, intento, escenario, Boolean(intentoId))) {
      const terminal = evento.tipo === 'fin' || evento.tipo === 'fallo' || evento.tipo === 'detenido';
      if (evento.tipo === 'fallo' && evento.repetirIntento) sesion.setItem(clave, escenario);
      else if (terminal) sesion.removeItem(clave);

      // Al recuperar un fallo simulado, el replay sólo confirma el resultado del intento anterior.
      // El próximo intento es normal y sus eventos empiezan una secuencia nueva para la isla.
      if (recuperarFalloSimulado && evento.tipo === 'fallo' && !evento.repetirIntento && evento.fallo.reintentable) {
        reanudarEnNormal = true;
        break;
      }
      if (!recuperarFalloSimulado || terminal) yield evento;
    }
    if (reanudarEnNormal) {
      const siguiente = crypto.randomUUID();
      const claveSiguiente = claveSesion(identidad, `intento:${siguiente}`);
      for await (const evento of transmitir(id, pregunta, signal, identidad, siguiente, 'normal', true)) {
        if (evento.tipo === 'fallo' && evento.repetirIntento) sesion.setItem(claveSiguiente, 'normal');
        yield evento;
      }
    }
  },
};

async function* transmitir(
  id: string, pregunta: string, signal: AbortSignal, identidad: string, intentoId: string,
  escenario: Escenario, recuperando: boolean,
): AsyncGenerator<EventoConversacion> {
  let textoParcial = '';
  let seq = -1;
  let fallo = falloRed;
  let falloHttpTransitorio = false;
  let ultimaPosicion = Infinity;
  let enCurso = false;
  const fuentes = new Set<string>();
  const inactividad = new AbortController();
  const duracion = new AbortController();
  const signalLectura = AbortSignal.any([signal, inactividad.signal, duracion.signal]);
  const limite = setTimeout(() => duracion.abort(), LIMITE_TOTAL_MS);
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const progreso = () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => inactividad.abort(), LIMITE_SIN_PROGRESO_MS);
  };
  try {
    if (!signal.aborted) {
      progreso();
      const respuesta = await fetch(url(`/api/conversaciones/${encodeURIComponent(id)}/turnos/`, {}, escenario), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream', 'X-Identidad-Demo': identidad },
        body: JSON.stringify({ pregunta, intentoId }),
        signal: signalLectura,
      });
      if (respuesta.ok && respuesta.body && tipoContenido(respuesta) === 'text/event-stream') {
        for await (const evento of leerSSE(respuesta.body, signalLectura)) {
          if (evento.seq <= seq) continue;
          seq = evento.seq;
          if (evento.tipo === 'texto') {
            textoParcial += evento.fragmento;
            if (evento.fragmento) progreso();
          }
          if (evento.tipo === 'fuente' && !fuentes.has(evento.fuente.id)) {
            fuentes.add(evento.fuente.id);
            progreso();
          }
          if (evento.tipo === 'en_curso' && !enCurso) {
            enCurso = true;
            progreso();
          }
          if (evento.tipo === 'en_cola' && !enCurso && evento.posicion < ultimaPosicion) {
            ultimaPosicion = evento.posicion;
            progreso();
          }
          if (evento.tipo === 'fallo') {
            yield { seq, tipo: 'fallo', fallo: evento.fallo, textoParcial: evento.textoParcial };
            return;
          }
          yield evento;
          if (evento.tipo === 'fin' || evento.tipo === 'detenido') return;
        }
      } else if (!respuesta.ok && tipoContenido(respuesta) === 'application/json') {
        const cuerpo: unknown = await respuesta.json();
        if (objeto(cuerpo) && cuerpo['ok'] === false && esFallo(cuerpo['fallo'])) {
          fallo = cuerpo['fallo'];
          falloHttpTransitorio = fallo.reintentable;
        }
      }
    }
  } catch {
    // Un corte puede llegar como excepción o como fin prematuro del stream.
  } finally {
    clearTimeout(temporizador);
    clearTimeout(limite);
  }
  const siguiente = Math.max(1, seq + 1);
  if (signal.aborted) {
    yield { seq: siguiente, tipo: 'detenido', textoParcial };
    return;
  }
  const vencimiento = duracion.signal.aborted ? falloDuracion : inactividad.signal.aborted ? falloInactividad : undefined;
  yield {
    seq: siguiente, tipo: 'fallo', fallo: vencimiento ?? fallo, textoParcial,
    ...((vencimiento || fallo === falloRed || (recuperando && falloHttpTransitorio)) && { repetirIntento: intentoId }),
  };
}
